/**
 * Single place where HTTP happens. Every service module goes through here.
 *
 * The Django API wraps every response in {success, data} or {success, error},
 * so this layer unwraps it and turns failures into ApiError. Callers only ever
 * see the payload itself.
 */

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

type Envelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

/** An error that is always safe to show to the user. */
export class ApiError extends Error {
  readonly status: number;
  /** Backend error code, e.g. "not_found" or "unsupported_file". */
  readonly code: string;

  constructor(message: string, status = 0, code = "error") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function friendlyMessage(status: number) {
  if (status === 400) return "Some of the information sent was invalid.";
  if (status === 401 || status === 403) return "You are not allowed to do that.";
  if (status === 404) return "We could not find what you were looking for.";
  if (status === 413) return "The upload is too large.";
  if (status >= 500) return "The server had a problem. Please try again.";
  return "Something went wrong. Please try again.";
}

/** Unwraps the envelope, or throws an ApiError carrying the backend's message. */
function unwrap<T>(body: unknown, status: number): T {
  const envelope = body as Envelope<T> | null;

  if (envelope && typeof envelope === "object" && "success" in envelope) {
    if (envelope.success) return envelope.data;
    throw new ApiError(
      envelope.error?.message ?? friendlyMessage(status),
      status,
      envelope.error?.code,
    );
  }

  // Not our envelope — a proxy or gateway answered instead of Django.
  if (status >= 200 && status < 300) return body as T;
  throw new ApiError(friendlyMessage(status), status);
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.");
  }
  return unwrap<T>(await readJson(response), response.status);
}

function jsonRequest<T>(path: string, method: string, body?: unknown) {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => jsonRequest<T>(path, "POST", body),
  patch: <T>(path: string, body?: unknown) => jsonRequest<T>(path, "PATCH", body),
  delete: <T = null>(path: string) => request<T>(path, { method: "DELETE" }),

  /** Multipart upload with progress. Uses XHR because fetch cannot report it. */
  upload: <T>(path: string, form: FormData, onProgress?: (percent: number) => void) =>
    new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_URL}${path}`);
      xhr.upload.onprogress = (event) => {
        if (onProgress && event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        let body: unknown = null;
        try {
          body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          // Leave body null; unwrap falls back to a status-based message.
        }
        try {
          resolve(unwrap<T>(body, xhr.status));
        } catch (error) {
          reject(error);
        }
      };
      xhr.onerror = () => reject(new ApiError("The upload failed. Please try again."));
      xhr.send(form);
    }),
};

/** Turns any thrown value into a message that is safe to render. */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}

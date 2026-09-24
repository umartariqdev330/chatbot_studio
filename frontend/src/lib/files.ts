/** Frontend-side file validation. The frontend never reads document contents. */

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".txt",
  ".csv",
  ".json",
  ".md",
] as const;

/** Value for an <input type="file" accept="..."> attribute. */
export const FILE_ACCEPT = ALLOWED_EXTENSIONS.join(",");

export function fileExtension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

/** Returns a user-friendly error message, or null when the file is acceptable. */
export function validateFile(file: File): string | null {
  const extension = fileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    return `"${file.name}" is not a supported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" is larger than 20 MB.`;
  }
  return null;
}

/** Splits a selection into accepted files and the reasons the rest were rejected. */
export function validateFiles(files: File[]) {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    const error = validateFile(file);
    if (error) errors.push(error);
    else accepted.push(file);
  }
  return { accepted, errors };
}

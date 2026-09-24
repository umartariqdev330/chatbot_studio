"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ALLOWED_EXTENSIONS, FILE_ACCEPT, validateFiles } from "@/lib/files";
import { UploadIcon } from "@/components/ui/icons";

interface Props {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  /** Shown under the drop zone while an upload is running. */
  progress?: number | null;
}

/** Drag-and-drop plus file picker. Validation happens before anything is sent. */
export function FileUploader({ onFiles, disabled = false, progress = null }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  function handleSelection(list: FileList | null) {
    if (!list || list.length === 0) return;
    const { accepted, errors } = validateFiles(Array.from(list));
    setRejected(errors);
    if (accepted.length > 0) onFiles(accepted);
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) handleSelection(event.dataTransfer.files);
        }}
        className={cn(
          "rounded-xl border-2 border-dashed p-8 text-center transition-colors",
          dragging ? "border-brand bg-brand-soft" : "border-border bg-surface-muted",
          disabled && "opacity-60",
        )}
      >
        <UploadIcon className="mx-auto size-8 text-muted" />
        <p className="mt-3 text-sm">
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="font-medium text-brand hover:underline disabled:pointer-events-none"
          >
            Choose files
          </button>{" "}
          <span className="text-muted">or drag and drop them here</span>
        </p>
        <p className="mt-1 text-xs text-muted">
          {ALLOWED_EXTENSIONS.join(", ")} — up to 20 MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={FILE_ACCEPT}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            handleSelection(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {progress !== null && (
        <div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted">Uploading… {progress}%</p>
        </div>
      )}

      {rejected.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-danger">
          {rejected.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

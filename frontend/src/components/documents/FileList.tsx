"use client";

import { FileIcon, TrashIcon } from "@/components/ui/icons";
import { formatBytes } from "@/lib/utils";

/** Files chosen but not yet sent to the API. */
export function FileList({
  files,
  onRemove,
  disabled,
}: {
  files: File[];
  onRemove: (index: number) => void;
  disabled?: boolean;
}) {
  if (files.length === 0) return null;

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {files.map((file, index) => (
        <li key={`${file.name}-${index}`} className="flex items-center gap-3 px-4 py-3">
          <FileIcon className="size-5 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted">{formatBytes(file.size)}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(index)}
            aria-label={`Remove ${file.name}`}
            className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50"
          >
            <TrashIcon className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

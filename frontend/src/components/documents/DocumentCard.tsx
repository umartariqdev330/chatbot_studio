"use client";

import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { AlertIcon, CheckIcon, FileIcon, TrashIcon } from "@/components/ui/icons";
import { formatBytes } from "@/lib/utils";
import type { Document, DocumentStatus } from "@/types";

const statusLabels: Record<DocumentStatus, string> = {
  pending: "Pending",
  uploading: "Uploading",
  processing: "Processing",
  ready: "Ready",
  failed: "Failed",
};

function StatusBadge({ status }: { status: DocumentStatus }) {
  if (status === "ready") {
    return (
      <Badge tone="success">
        <CheckIcon className="size-3.5" />
        {statusLabels.ready}
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge tone="danger">
        <AlertIcon className="size-3.5" />
        {statusLabels.failed}
      </Badge>
    );
  }
  return (
    <Badge tone="warning">
      <Spinner className="size-3.5" />
      {statusLabels[status]}
    </Badge>
  );
}

/** An uploaded knowledge-base file, with the backend's processing status. */
export function DocumentCard({
  document,
  onRemove,
  removing,
}: {
  document: Document;
  onRemove?: (document: Document) => void;
  removing?: boolean;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <FileIcon className="size-5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{document.name}</p>
        <p className="text-xs text-muted">
          {formatBytes(document.size)}
          {document.status === "failed" && document.error ? ` — ${document.error}` : ""}
        </p>
      </div>
      <StatusBadge status={document.status} />
      {onRemove && (
        <button
          type="button"
          disabled={removing}
          onClick={() => onRemove(document)}
          aria-label={`Remove ${document.name}`}
          className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-danger disabled:opacity-50"
        >
          {removing ? <Spinner className="size-4" /> : <TrashIcon className="size-4" />}
        </button>
      )}
    </li>
  );
}

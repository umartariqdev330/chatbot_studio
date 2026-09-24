"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/services/api";
import { deleteDocument, listDocuments, uploadDocuments } from "@/services/documents";
import { useFetch } from "./useFetch";

const POLL_MS = 3000;

/** Knowledge base for one chatbot, including upload progress and processing polling. */
export function useDocuments(chatbotId: string) {
  const fetcher = useCallback(() => listDocuments(chatbotId), [chatbotId]);
  const { data, loading, error, setData, setError, reload } = useFetch(fetcher);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const documents = data ?? [];

  // The backend indexes files asynchronously; a file is "pending" before it is
  // picked up, so keep polling until every document has settled.
  const settling = documents.some(
    (document) => document.status === "pending" || document.status === "processing",
  );
  useEffect(() => {
    if (!settling) return;
    const timer = setInterval(() => void reload(false), POLL_MS);
    return () => clearInterval(timer);
  }, [settling, reload]);

  const upload = useCallback(
    async (files: File[]) => {
      setUploading(true);
      setProgress(0);
      try {
        await uploadDocuments(chatbotId, files, setProgress);
        await reload(false);
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [chatbotId, reload, setError],
  );

  const remove = useCallback(
    async (documentId: string) => {
      setDeletingId(documentId);
      try {
        await deleteDocument(chatbotId, documentId);
        setData((current) => (current ?? []).filter((document) => document.id !== documentId));
        setError(null);
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setDeletingId(null);
      }
    },
    [chatbotId, setData, setError],
  );

  return {
    documents,
    loading,
    error,
    uploading,
    progress,
    deletingId,
    upload,
    remove,
    reload: () => void reload(),
  };
}

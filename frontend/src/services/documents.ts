/** Knowledge-base endpoints. The frontend only selects and sends files. */
import { api } from "./api";
import { toDocument, type ApiDocument } from "./mappers";

export async function listDocuments(chatbotId: string) {
  const documents = await api.get<ApiDocument[]>(`/chatbots/${chatbotId}/documents/`);
  return documents.map(toDocument);
}

export async function uploadDocuments(
  chatbotId: string,
  files: File[],
  onProgress?: (percent: number) => void,
) {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const created = await api.upload<ApiDocument[]>(
    `/chatbots/${chatbotId}/documents/`,
    form,
    onProgress,
  );
  return created.map(toDocument);
}

export async function deleteDocument(chatbotId: string, documentId: string) {
  await api.delete(`/chatbots/${chatbotId}/documents/${documentId}/`);
}

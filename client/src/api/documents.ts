import type { CallRecord } from './calls';
import { apiFetch } from './http';

export interface DocumentItem {
  id: number;
  unique_id: string;
  service_status_id: number | null;
  status_timestamp: string;
  uploaded_at: string;
  filename: string;
  content_type: string | null;
  file_size: number;
  uploaded_by_username: string | null;
}

export async function fetchCallDocuments(
  uniqueId: string
): Promise<{ call: CallRecord; documents: DocumentItem[] }> {
  return apiFetch(`/calls/${encodeURIComponent(uniqueId)}/documents`);
}

export function getDocumentDownloadUrl(id: number, inline = false): string {
  return `/api/documents/${id}/download${inline ? '?inline=1' : ''}`;
}

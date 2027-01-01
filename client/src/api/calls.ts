import { apiFetch } from './http';

export type JobStatus = 'UNASSIGNED' | 'PENDING' | 'CLOSED';

export interface CallRecord {
  id: number;
  unique_id: string;
  timestamp: string;
  customer_mobile: string;
  shop_name: string;
  customer_address: string | null;
  machine: string | null;
  warranty_status: string | null;
  commitment_given: string | null;
  call_received_by: string | null;
  created_by_username: string | null;
  job_status: JobStatus;
  allocated_to_username: string | null;
  allocation_date: string | null;
}

export interface CallWithLatest extends CallRecord {
  latest_visit_status: string | null;
  latest_call_status: string | null;
  latest_service_charges: number | null;
  latest_spare_charges: number | null;
  latest_additional_spare_charges: number | null;
  latest_pending_amount: number | null;
  latest_reason_pending: string | null;
  latest_remarks: string | null;
  latest_update_timestamp: string | null;
  history_count: number;
}

export interface CallStats {
  total: number;
  unassigned: number;
  pending: number;
  closed: number;
}

export interface ServiceStatusRecord {
  id: number;
  unique_id: string;
  timestamp: string;
  visit_status: string | null;
  service_charges: number;
  spare_charges: number;
  additional_spare_charges: number;
  call_status: string | null;
  reason_pending: string | null;
  pending_amount: number;
  remarks: string | null;
  submitted_by_username: string | null;
}

export async function createCall(payload: {
  customer_mobile: string;
  shop_name: string;
  customer_address?: string;
  machine: string;
  warranty_status?: string;
  commitment_given?: string;
  call_received_by?: string;
}): Promise<{ unique_id: string }> {
  return apiFetch('/calls', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCalls(params: {
  scope: 'mine' | 'all';
  status?: string;
  technician?: string;
  q?: string;
}): Promise<{ calls: CallWithLatest[] }> {
  const sp = new URLSearchParams();
  sp.set('scope', params.scope);
  if (params.status) sp.set('status', params.status);
  if (params.technician && params.technician !== 'All') sp.set('technician', params.technician);
  if (params.q) sp.set('q', params.q);
  return apiFetch(`/calls?${sp.toString()}`);
}

export async function fetchCallStats(): Promise<CallStats> {
  return apiFetch('/calls/stats');
}

export async function allocateCall(
  uniqueId: string,
  username: string
): Promise<{ call: CallRecord }> {
  return apiFetch(`/calls/${encodeURIComponent(uniqueId)}/allocate`, {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function fetchCallHistory(
  uniqueId: string
): Promise<{ history: ServiceStatusRecord[] }> {
  return apiFetch(`/calls/${encodeURIComponent(uniqueId)}/history`);
}

export async function submitCallStatus(
  uniqueId: string,
  formData: FormData
): Promise<{
  id: number;
  timestamp: string;
  job_status: JobStatus;
  saved_documents: number;
}> {
  return apiFetch(`/calls/${encodeURIComponent(uniqueId)}/status`, {
    method: 'POST',
    body: formData,
  });
}

import { apiFetch } from './http';

export type OptionCategory =
  | 'shop_name'
  | 'machine'
  | 'warranty_status'
  | 'commitment_given'
  | 'visit_status'
  | 'call_status';

export interface DropdownOption {
  id: number;
  category: OptionCategory;
  name: string;
  active: boolean;
  is_closing: boolean;
}

export async function fetchOptions(
  category: OptionCategory,
  activeOnly = true
): Promise<{ options: DropdownOption[] }> {
  const sp = new URLSearchParams({ category });
  if (activeOnly) sp.set('active', '1');
  return apiFetch(`/options?${sp.toString()}`);
}

export async function createOption(
  category: OptionCategory,
  name: string
): Promise<{ option: DropdownOption }> {
  return apiFetch('/options', {
    method: 'POST',
    body: JSON.stringify({ category, name }),
  });
}

export async function updateOption(
  id: number,
  updates: { name?: string; active?: boolean; is_closing?: boolean }
): Promise<{ option: DropdownOption }> {
  return apiFetch(`/options/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function deleteOption(id: number): Promise<void> {
  return apiFetch(`/options/${id}`, { method: 'DELETE' });
}

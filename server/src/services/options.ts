import { AppError } from '../middleware/errors.js';
import {
  createOption,
  deleteOption,
  findOptionByCategoryAndName,
  findOptionById,
  updateOption,
  type DropdownOptionRow,
  type OptionCategory,
} from '../repositories/options.js';

export async function addDropdownOption(
  category: OptionCategory,
  rawName: string
): Promise<DropdownOptionRow> {
  const name = rawName.trim();
  if (!name) {
    throw new AppError(400, 'EMPTY_OPTION', 'Option name cannot be empty.');
  }

  const existing = await findOptionByCategoryAndName(category, name);
  if (existing) {
    throw new AppError(409, 'DUPLICATE_OPTION', 'That option already exists in this category.');
  }

  return createOption(category, name);
}

export async function patchDropdownOption(
  id: number,
  updates: { name?: string; active?: boolean; is_closing?: boolean }
): Promise<DropdownOptionRow> {
  const current = await findOptionById(id);
  if (!current) {
    throw new AppError(404, 'NOT_FOUND', 'Option not found.');
  }

  const payload: { name?: string; active?: boolean; is_closing?: boolean } = {};

  if (updates.name !== undefined) {
    const trimmed = updates.name.trim();
    if (!trimmed) {
      throw new AppError(400, 'EMPTY_OPTION', 'Option name cannot be empty.');
    }
    if (trimmed !== current.name) {
      const conflict = await findOptionByCategoryAndName(current.category, trimmed);
      if (conflict && conflict.id !== id) {
        throw new AppError(
          409,
          'DUPLICATE_OPTION',
          'Another option in this category already has that name.'
        );
      }
    }
    payload.name = trimmed;
  }

  if (updates.active !== undefined) {
    payload.active = updates.active;
  }

  if (updates.is_closing !== undefined) {
    payload.is_closing = updates.is_closing;
  }

  const updated = await updateOption(id, payload);
  if (!updated) {
    throw new AppError(404, 'NOT_FOUND', 'Option not found.');
  }
  return updated;
}

export async function removeDropdownOption(id: number): Promise<void> {
  const current = await findOptionById(id);
  if (!current) {
    throw new AppError(404, 'NOT_FOUND', 'Option not found.');
  }
  await deleteOption(id);
}

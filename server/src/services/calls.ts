import { AppError } from '../middleware/errors.js';
import {
  allocateCallToTechnician,
  createCallWithSequence,
  findCallByUniqueId,
  type CallRow,
} from '../repositories/calls.js';
import { findUserByUsername } from '../repositories/users.js';

export async function registerCall(
  input: {
    customer_mobile?: string;
    shop_name?: string;
    customer_address?: string | null;
    machine?: string;
    warranty_status?: string | null;
    commitment_given?: string | null;
    call_received_by?: string | null;
  },
  createdByUsername: string
): Promise<{ unique_id: string }> {
  const customer_mobile = (input.customer_mobile ?? '').trim();
  const shop_name = (input.shop_name ?? '').trim();
  const customer_address = input.customer_address ? input.customer_address.trim() || null : null;
  const machine = (input.machine ?? '').trim();
  const warranty_status = input.warranty_status ? input.warranty_status.trim() || null : null;
  const commitment_given = input.commitment_given ? input.commitment_given.trim() || null : null;
  const call_received_by = input.call_received_by ? input.call_received_by.trim() || null : null;

  if (!customer_mobile || !shop_name || !machine) {
    throw new AppError(
      400,
      'MISSING_REQUIRED_FIELDS',
      'Please fill in Customer Mobile Number, Shop Name, and Machine — these are required.'
    );
  }

  return createCallWithSequence({
    customer_mobile,
    shop_name,
    customer_address,
    machine,
    warranty_status,
    commitment_given,
    call_received_by,
    created_by_username: createdByUsername,
  });
}

export async function allocateCall(
  uniqueId: string,
  technicianUsername: string
): Promise<CallRow> {
  const call = await findCallByUniqueId(uniqueId);
  if (!call) {
    throw new AppError(404, 'NOT_FOUND', 'Call not found.');
  }

  const trimmedUsername = technicianUsername.trim();
  const tech = await findUserByUsername(trimmedUsername);
  if (
    !tech ||
    tech.username !== trimmedUsername ||
    tech.role !== 'Service_user' ||
    !tech.active
  ) {
    throw new AppError(400, 'INVALID_TECHNICIAN', 'Assignee must be an active technician.');
  }

  const updated = await allocateCallToTechnician(uniqueId, tech.username);
  if (!updated) {
    throw new AppError(404, 'NOT_FOUND', 'Call not found.');
  }
  return updated;
}

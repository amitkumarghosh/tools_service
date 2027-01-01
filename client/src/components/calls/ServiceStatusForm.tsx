import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { submitCallStatus } from '../../api/calls';
import { ApiError } from '../../api/http';
import { FileDrop } from '../ui/FileDrop';
import { MoneyInput } from '../ui/MoneyInput';
import { OptionSelect } from '../ui/OptionSelect';

export function ServiceStatusForm({ uniqueId }: { uniqueId: string }) {
  const queryClient = useQueryClient();

  const [visitStatus, setVisitStatus] = useState('');
  const [serviceCharges, setServiceCharges] = useState(0);
  const [spareCharges, setSpareCharges] = useState(0);
  const [additionalSpareCharges, setAdditionalSpareCharges] = useState(0);
  const [callStatus, setCallStatus] = useState('');
  const [reasonPending, setReasonPending] = useState('');
  const [pendingAmount, setPendingAmount] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (fd: FormData) => submitCallStatus(uniqueId, fd),
    onSuccess: (res) => {
      setErrorMsg(null);
      const docPart =
        res.saved_documents > 0 ? ` Saved ${res.saved_documents} document(s).` : '';
      setSuccessMsg(
        `Status updated for ${uniqueId}. Call marked as ${callStatus || res.job_status} (${visitStatus || '-'}).${docPart}`
      );
      setFiles([]);
      setReasonPending('');
      setRemarks('');
      setServiceCharges(0);
      setSpareCharges(0);
      setAdditionalSpareCharges(0);
      setPendingAmount(0);
      queryClient.invalidateQueries({ queryKey: ['calls'] });
      queryClient.invalidateQueries({ queryKey: ['history', uniqueId] });
      queryClient.invalidateQueries({ queryKey: ['documents', uniqueId] });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to update job status.'
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const fd = new FormData();
    fd.append('visit_status', visitStatus);
    fd.append('service_charges', String(serviceCharges));
    fd.append('spare_charges', String(spareCharges));
    fd.append('additional_spare_charges', String(additionalSpareCharges));
    fd.append('call_status', callStatus);
    fd.append('reason_pending', reasonPending);
    fd.append('pending_amount', String(pendingAmount));
    fd.append('remarks', remarks);
    for (const file of files) {
      fd.append('files', file);
    }

    mutation.mutate(fd);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div className="grid-2">
        <OptionSelect
          category="visit_status"
          label="Service visit status"
          value={visitStatus}
          onChange={setVisitStatus}
        />

        <OptionSelect
          category="call_status"
          label="Call Status"
          value={callStatus}
          onChange={setCallStatus}
          preferNonClosing
        />
      </div>

      <div className="grid-3">
        <MoneyInput
          label="Service Charges"
          value={serviceCharges}
          onChange={setServiceCharges}
        />
        <MoneyInput
          label="Spare Charges"
          value={spareCharges}
          onChange={setSpareCharges}
        />
        <MoneyInput
          label="Additional spare charges if any"
          value={additionalSpareCharges}
          onChange={setAdditionalSpareCharges}
        />
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Reason for call pending (if any)</label>
          <input
            type="text"
            className="input"
            value={reasonPending}
            onChange={(e) => setReasonPending(e.target.value)}
            placeholder="Reason if pending"
          />
        </div>

        <MoneyInput
          label="Pending amount, if any"
          value={pendingAmount}
          onChange={setPendingAmount}
        />
      </div>

      <div className="field">
        <label>Remarks if any</label>
        <input
          type="text"
          className="input"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional remarks"
        />
      </div>

      <FileDrop files={files} onChange={setFiles} />

      <div>
        <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving...' : 'Submit Status Update'}
        </button>
      </div>
    </form>
  );
}

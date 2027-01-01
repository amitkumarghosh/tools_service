import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCall } from '../../api/calls';
import { ApiError } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { OptionSelect } from '../ui/OptionSelect';

export function CallForm() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [customerMobile, setCustomerMobile] = useState('');
  const [shopName, setShopName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [machine, setMachine] = useState('');
  const [warrantyStatus, setWarrantyStatus] = useState('');
  const [commitmentGiven, setCommitmentGiven] = useState('');
  const [callReceivedBy, setCallReceivedBy] = useState(user?.full_name ?? '');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createCall,
    onSuccess: (data) => {
      setErrorMsg(null);
      setSuccessMsg(`Call registered successfully! Unique ID: ${data.unique_id}`);
      setCustomerMobile('');
      setShopName('');
      setCustomerAddress('');
      setMachine('');
      setWarrantyStatus('');
      setCommitmentGiven('');
      setCallReceivedBy(user?.full_name ?? '');
      queryClient.invalidateQueries({ queryKey: ['calls'] });
    },
    onError: (err) => {
      setSuccessMsg(null);
      setErrorMsg(
        err instanceof ApiError ? err.message : 'Failed to register call.'
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!customerMobile.trim() || !shopName.trim() || !machine.trim()) {
      setErrorMsg(
        'Please fill in Customer Mobile Number, Shop Name, and Machine — these are required.'
      );
      return;
    }

    mutation.mutate({
      customer_mobile: customerMobile,
      shop_name: shopName,
      customer_address: customerAddress,
      machine,
      warranty_status: warrantyStatus,
      commitment_given: commitmentGiven,
      call_received_by: callReceivedBy,
    });
  };

  return (
    <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div className="grid-2">
        <div className="field">
          <label htmlFor="customer_mobile">Customer Mobile Number *</label>
          <input
            id="customer_mobile"
            type="text"
            className="input"
            value={customerMobile}
            onChange={(e) => setCustomerMobile(e.target.value)}
            placeholder="Enter customer mobile number"
          />
        </div>

        <OptionSelect
          category="shop_name"
          label="Name of the Shop"
          value={shopName}
          onChange={setShopName}
          searchable
          required
        />

        <div className="field">
          <label htmlFor="customer_address">Customer Address</label>
          <input
            id="customer_address"
            type="text"
            className="input"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
            placeholder="Enter customer address"
          />
        </div>

        <OptionSelect
          category="machine"
          label="Complain on which Machine"
          value={machine}
          onChange={setMachine}
          required
        />

        <OptionSelect
          category="warranty_status"
          label="Is the machine in warranty?"
          value={warrantyStatus}
          onChange={setWarrantyStatus}
        />

        <OptionSelect
          category="commitment_given"
          label="Any commitment given on the service date given?"
          value={commitmentGiven}
          onChange={setCommitmentGiven}
        />

        <div className="field">
          <label htmlFor="call_received_by">Call received by</label>
          <input
            id="call_received_by"
            type="text"
            className="input"
            value={callReceivedBy}
            onChange={(e) => setCallReceivedBy(e.target.value)}
          />
        </div>
      </div>

      <div>
        <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'Registering...' : 'Register Call'}
        </button>
      </div>
    </form>
  );
}

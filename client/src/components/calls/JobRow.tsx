import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { CallWithLatest } from '../../api/calls';
import { StatusBadges } from '../ui/StatusBadges';
import { ServiceStatusForm } from './ServiceStatusForm';
import { VisitHistory } from './VisitHistory';

export function JobRow({
  call,
  showTechnician = false,
}: {
  call: CallWithLatest;
  showTechnician?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const expanderLabel =
    call.history_count > 0
      ? `Update / history (${call.history_count})`
      : 'Update job status';

  return (
    <div className="card">
      <div className="job-row-header">
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>{call.shop_name}</div>
          <div className="muted" style={{ fontSize: '0.84rem' }}>
            {call.unique_id}
          </div>
        </div>
        <StatusBadges
          jobStatus={call.job_status}
          visitStatus={call.latest_visit_status}
        />
      </div>

      <div className="job-meta-grid">
        <div>
          <span className="muted">Mobile:</span> {call.customer_mobile}
        </div>
        <div>
          <span className="muted">Machine:</span> {call.machine || '-'}
        </div>
        <div>
          <span className="muted">Address:</span> {call.customer_address || '-'}
        </div>
        <div>
          <span className="muted">Warranty:</span> {call.warranty_status || '-'}
        </div>
        <div>
          <span className="muted">Registered:</span> {call.timestamp}
        </div>
        {showTechnician && (
          <div>
            <span className="muted">Technician:</span>{' '}
            {call.allocated_to_username || '-'}
          </div>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          <span>{expanderLabel}</span>
        </button>
      </div>

      {open && (
        <div style={{ marginTop: 14 }}>
          <hr className="divider" />
          {(call.latest_update_timestamp || call.latest_reason_pending) && (
            <div className="alert alert-info" style={{ marginBottom: 12 }}>
              <div>
                <strong>Last updated:</strong> {call.latest_update_timestamp || '-'}
              </div>
              {call.latest_reason_pending && (
                <div>
                  <strong>Pending reason:</strong> {call.latest_reason_pending}
                </div>
              )}
            </div>
          )}

          <ServiceStatusForm uniqueId={call.unique_id} />

          <hr className="divider" />
          <VisitHistory uniqueId={call.unique_id} />
        </div>
      )}
    </div>
  );
}

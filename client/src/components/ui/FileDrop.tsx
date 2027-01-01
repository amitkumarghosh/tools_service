import { Paperclip, X } from 'lucide-react';

export function FileDrop({
  files,
  onChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
}) {
  return (
    <div className="field">
      <label>Upload document(s), if any</label>
      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 14px',
          border: '1px dashed var(--border)',
          borderRadius: 10,
          background: 'var(--input)',
          cursor: 'pointer',
        }}
      >
        <Paperclip size={16} />
        <span className="muted">
          Choose up to 5 files (max 25 MB each)
        </span>
        <input
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            if (picked.length > 0) {
              onChange([...files, ...picked].slice(0, 5));
            }
            e.target.value = '';
          }}
        />
      </label>

      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
          {files.map((f, idx) => (
            <div
              key={`${f.name}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 8,
                background: 'var(--input)',
                border: '1px solid var(--border)',
                fontSize: '0.84rem',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.name} ({(f.size / 1024).toFixed(1)} KB)
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onChange(files.filter((_, i) => i !== idx))}
                aria-label="Remove file"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

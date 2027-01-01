import { Download } from 'lucide-react';
import { getDocumentDownloadUrl, type DocumentItem } from '../../api/documents';

export function DocumentCard({ doc }: { doc: DocumentItem }) {
  const isImage = Boolean(doc.content_type && doc.content_type.startsWith('image/'));
  const sizeKb = (doc.file_size / 1024).toFixed(1);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700 }}>{doc.filename}</div>
          <div className="muted" style={{ fontSize: '0.84rem', marginTop: 2 }}>
            Status update: {doc.status_timestamp} • Uploaded: {doc.uploaded_at}
          </div>
          <div className="muted" style={{ fontSize: '0.84rem' }}>
            Uploaded by: {doc.uploaded_by_username || '-'} • Size: {sizeKb} KB
          </div>
        </div>
        <a
          href={getDocumentDownloadUrl(doc.id, false)}
          className="btn btn-sm btn-primary"
          target="_blank"
          rel="noreferrer"
        >
          <Download size={15} />
          <span>Download</span>
        </a>
      </div>

      {isImage && (
        <div style={{ marginTop: 4 }}>
          <img
            src={getDocumentDownloadUrl(doc.id, true)}
            alt={doc.filename}
            style={{
              maxWidth: '100%',
              maxHeight: 360,
              borderRadius: 10,
              border: '1px solid var(--border)',
              objectFit: 'contain',
              background: 'var(--input)',
            }}
          />
        </div>
      )}
    </div>
  );
}

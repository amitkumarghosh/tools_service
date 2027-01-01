import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchCallDocuments } from '../api/documents';
import { ApiError } from '../api/http';
import { CallSummary } from '../components/documents/CallSummary';
import { DocumentCard } from '../components/documents/DocumentCard';
import { UniqueIdSearch } from '../components/documents/UniqueIdSearch';
import { PageHeader } from '../components/layout/PageHeader';

export function DocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const uniqueId = (searchParams.get('id') ?? '').trim();

  const { data, isLoading, error } = useQuery({
    queryKey: ['documents', uniqueId],
    queryFn: () => fetchCallDocuments(uniqueId),
    enabled: Boolean(uniqueId),
    retry: false,
  });

  return (
    <>
      <PageHeader
        title="Service Documents"
        subtitle="Search uploaded service documents by Unique ID."
      />

      <UniqueIdSearch
        initialValue={uniqueId}
        onSearch={(id) => {
          setSearchParams(id ? { id } : {});
        }}
      />

      {!uniqueId ? (
        <div className="alert alert-info">
          Enter a Unique ID to see uploaded documents.
        </div>
      ) : isLoading ? (
        <div className="muted">Searching documents...</div>
      ) : error ? (
        <div className="alert alert-error">
          {error instanceof ApiError && error.status === 404
            ? 'No call found for this Unique ID.'
            : 'Failed to load documents.'}
        </div>
      ) : data ? (
        <>
          <CallSummary call={data.call} documentCount={data.documents.length} />
          {data.documents.length === 0 ? (
            <div className="alert alert-info">
              No documents uploaded for this Unique ID yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {data.documents.map((doc) => (
                <DocumentCard key={doc.id} doc={doc} />
              ))}
            </div>
          )}
        </>
      ) : null}
    </>
  );
}

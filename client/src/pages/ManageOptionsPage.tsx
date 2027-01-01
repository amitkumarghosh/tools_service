import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchOptions, type OptionCategory } from '../api/options';
import { PageHeader } from '../components/layout/PageHeader';
import { AddOptionForm } from '../components/options/AddOptionForm';
import { CategorySelect } from '../components/options/CategorySelect';
import { OptionRow } from '../components/options/OptionRow';

export function ManageOptionsPage() {
  const [category, setCategory] = useState<OptionCategory>('shop_name');

  const { data, isLoading, error } = useQuery({
    queryKey: ['options', category, 'all'],
    queryFn: () => fetchOptions(category, false),
  });

  const options = data?.options ?? [];

  return (
    <>
      <PageHeader
        title="Manage Dropdown Options"
        subtitle="Control every dropdown list used on the Call Register and Service Status forms."
      />

      <div className="card">
        <CategorySelect value={category} onChange={setCategory} />
      </div>

      <AddOptionForm category={category} />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700 }}>Options ({options.length})</div>
        {isLoading ? (
          <div className="muted">Loading options...</div>
        ) : error ? (
          <div className="alert alert-error">Failed to load options.</div>
        ) : options.length === 0 ? (
          <div className="alert alert-info">No options in this category yet.</div>
        ) : (
          options.map((opt) => <OptionRow key={opt.id} option={opt} />)
        )}
      </div>
    </>
  );
}

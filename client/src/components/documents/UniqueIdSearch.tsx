import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';

export function UniqueIdSearch({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (id: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form className="card" onSubmit={handleSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
      <div className="field" style={{ flex: '1 1 260px' }}>
        <label htmlFor="doc-unique-id">Unique ID</label>
        <input
          id="doc-unique-id"
          type="text"
          className="input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. COM-18-07-2026-01"
        />
      </div>
      <button type="submit" className="btn btn-primary">
        <Search size={16} />
        <span>Search</span>
      </button>
    </form>
  );
}

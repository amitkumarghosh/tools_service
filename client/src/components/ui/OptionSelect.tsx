import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchOptions, type OptionCategory } from '../../api/options';
import { SearchableSelect } from './SearchableSelect';

export function OptionSelect({
  category,
  label,
  value,
  onChange,
  searchable = false,
  required = false,
  preferNonClosing = false,
}: {
  category: OptionCategory;
  label: string;
  value: string;
  onChange: (val: string) => void;
  searchable?: boolean;
  required?: boolean;
  preferNonClosing?: boolean;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['options', category],
    queryFn: () => fetchOptions(category, true),
  });

  const options = data?.options ?? [];

  useEffect(() => {
    if (!isLoading && options.length > 0 && !value) {
      if (preferNonClosing) {
        const nonClosing = options.find((o) => !o.is_closing);
        onChange((nonClosing ?? options[0]).name);
      } else {
        onChange(options[0].name);
      }
    }
  }, [isLoading, options, value, onChange, preferNonClosing]);

  if (!isLoading && options.length === 0) {
    return (
      <div className="field">
        <label>
          {label}
          {required ? ' *' : ''}
        </label>
        <div className="alert alert-info">
          No active options are available for {label}. Ask an Admin to add one.
        </div>
      </div>
    );
  }

  return (
    <div className="field">
      <label>
        {label}
        {required ? ' *' : ''}
      </label>
      {searchable ? (
        <SearchableSelect
          options={options.map((o) => o.name)}
          value={value}
          onChange={onChange}
          placeholder={`Search ${label}...`}
          disabled={isLoading}
        />
      ) : (
        <select
          className="select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={isLoading}
        >
          {options.map((opt) => (
            <option key={opt.id} value={opt.name}>
              {opt.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

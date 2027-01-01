import type { OptionCategory } from '../../api/options';

export const CATEGORY_LABELS: Array<{ value: OptionCategory; label: string }> = [
  { value: 'shop_name', label: 'Name of the Shop' },
  { value: 'machine', label: 'Complain on which Machine' },
  { value: 'warranty_status', label: 'Is the machine in warranty?' },
  {
    value: 'commitment_given',
    label: 'Any commitment given on the service date given?',
  },
  { value: 'visit_status', label: 'Service visit status' },
  { value: 'call_status', label: 'Call Status' },
];

export function CategorySelect({
  value,
  onChange,
}: {
  value: OptionCategory;
  onChange: (cat: OptionCategory) => void;
}) {
  return (
    <div className="field">
      <label htmlFor="option-category">Category</label>
      <select
        id="option-category"
        className="select"
        value={value}
        onChange={(e) => onChange(e.target.value as OptionCategory)}
      >
        {CATEGORY_LABELS.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}

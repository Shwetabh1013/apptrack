import { STATUSES, STATUS_LABELS, SORT_OPTIONS } from '../utils/constants';

export default function Toolbar({ search, status, sort, onSearch, onStatus, onSort, onAdd }) {
  return (
    <div className="toolbar">
      <input
        type="search"
        placeholder="Search company, role or location…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        aria-label="Search applications"
        maxLength={100}
      />
      <select value={status} onChange={(e) => onStatus(e.target.value)} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
        ))}
      </select>
      <select value={sort} onChange={(e) => onSort(e.target.value)} aria-label="Sort">
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <button type="button" className="btn btn-primary" onClick={onAdd}>+ Add application</button>
    </div>
  );
}

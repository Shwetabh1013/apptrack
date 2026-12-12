import { STATUSES, STATUS_LABELS } from '../utils/constants';

// Summary cards; clicking a status card filters the list to that status.
export default function StatsBar({ stats, activeStatus, onSelectStatus }) {
  if (!stats) return null;
  return (
    <section className="stats" aria-label="Summary">
      <div className="stat-card stat-total">
        <span className="stat-value">{stats.total}</span>
        <span className="stat-label">Total tracked</span>
      </div>
      <div className="stat-card">
        <span className="stat-value">{stats.responseRate}%</span>
        <span className="stat-label">Response rate</span>
      </div>
      <div className={`stat-card ${stats.followUpsDue > 0 ? 'stat-warn' : ''}`}>
        <span className="stat-value">{stats.followUpsDue}</span>
        <span className="stat-label">Follow-ups due</span>
      </div>
      <div className="status-chips">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={`chip status-${s.toLowerCase()} ${activeStatus === s ? 'chip-active' : ''}`}
            onClick={() => onSelectStatus(activeStatus === s ? '' : s)}
            aria-pressed={activeStatus === s}
          >
            {STATUS_LABELS[s]} <strong>{stats.byStatus[s]}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}

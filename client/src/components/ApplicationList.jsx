import { STATUSES, STATUS_LABELS } from '../utils/constants';
import { formatDate, isFollowUpDue } from '../utils/format';

export default function ApplicationList({ items, loading, hasFilters, onEdit, onDelete, onStatusChange }) {
  if (!loading && items.length === 0) {
    return (
      <div className="empty">
        {hasFilters ? 'No applications match your filters.' : 'No applications yet. Click “Add application” to start tracking.'}
      </div>
    );
  }

  return (
    <div className={`table-wrap ${loading ? 'is-loading' : ''}`}>
      <table>
        <thead>
          <tr>
            <th>Company / Role</th>
            <th>Status</th>
            <th>Type</th>
            <th>Applied</th>
            <th>Follow-up</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((app) => {
            const due = isFollowUpDue(app);
            return (
              <tr key={app._id}>
                <td>
                  <div className="company">
                    {app.jobUrl ? (
                      <a href={app.jobUrl} target="_blank" rel="noopener noreferrer">{app.company}</a>
                    ) : (
                      app.company
                    )}
                  </div>
                  <div className="role">{app.role}{app.location ? ` · ${app.location}` : ''}</div>
                  {app.notes && <div className="notes" title={app.notes}>{app.notes}</div>}
                </td>
                <td>
                  {/* Quick status change without opening the edit form */}
                  <select
                    className={`status-select status-${app.status.toLowerCase()}`}
                    value={app.status}
                    onChange={(e) => onStatusChange(app, e.target.value)}
                    aria-label={`Status for ${app.company}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </td>
                <td>{app.jobType}</td>
                <td>{formatDate(app.appliedDate)}</td>
                <td className={due ? 'due' : ''}>
                  {formatDate(app.followUpDate)}
                  {due && <span className="badge-due">Due</span>}
                </td>
                <td className="actions">
                  <button type="button" className="btn btn-small" onClick={() => onEdit(app)}>Edit</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(app)}>Delete</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

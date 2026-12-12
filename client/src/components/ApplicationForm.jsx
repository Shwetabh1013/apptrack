import { useState } from 'react';
import { STATUSES, JOB_TYPES, STATUS_LABELS } from '../utils/constants';
import { toInputDate } from '../utils/format';
import { validateForm } from '../utils/validateForm';

// Today's date in the user's local timezone as "YYYY-MM-DD".
// (toISOString() would use UTC, which is "yesterday" in India before 5:30 AM.)
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function initialValues(app) {
  return {
    company: app?.company ?? '',
    role: app?.role ?? '',
    status: app?.status ?? 'Applied',
    jobType: app?.jobType ?? 'Internship',
    location: app?.location ?? '',
    jobUrl: app?.jobUrl ?? '',
    appliedDate: app ? toInputDate(app.appliedDate) : today(),
    followUpDate: app ? toInputDate(app.followUpDate) : '',
    notes: app?.notes ?? '',
  };
}

// Used for both create (no `application`) and edit.
// `onSubmit` must return a promise; if it throws an ApiError with field
// details, those messages are shown next to the matching inputs.
export default function ApplicationForm({ application, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => initialValues(application));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined })); // clear error as user fixes it
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateForm(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    const payload = {
      ...values,
      company: values.company.trim(),
      role: values.role.trim(),
      jobUrl: values.jobUrl.trim(),
      followUpDate: values.followUpDate || null, // empty input clears it
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      // Map server-side field errors back onto the form.
      const fieldErrors = {};
      for (const d of err.details || []) fieldErrors[d.field] = d.message;
      setErrors(fieldErrors);
      setFormError(err.message);
      setSubmitting(false);
    }
  }

  const field = (name, label, input) => (
    <label className={`field ${errors[name] ? 'has-error' : ''}`}>
      <span>{label}</span>
      {input}
      {errors[name] && <small className="field-error" role="alert">{errors[name]}</small>}
    </label>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert-error">{formError}</div>}
      <div className="grid-2">
        {field('company', 'Company *', <input value={values.company} onChange={set('company')} autoFocus />)}
        {field('role', 'Role *', <input value={values.role} onChange={set('role')} />)}
        {field('status', 'Status', (
          <select value={values.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        ))}
        {field('jobType', 'Job type', (
          <select value={values.jobType} onChange={set('jobType')}>
            {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        ))}
        {field('location', 'Location', <input value={values.location} onChange={set('location')} placeholder="e.g. Remote" />)}
        {field('jobUrl', 'Job posting URL', <input value={values.jobUrl} onChange={set('jobUrl')} placeholder="https://…" />)}
        {field('appliedDate', 'Applied date *', <input type="date" value={values.appliedDate} onChange={set('appliedDate')} />)}
        {field('followUpDate', 'Follow-up date', <input type="date" value={values.followUpDate} onChange={set('followUpDate')} min={values.appliedDate} />)}
      </div>
      {field('notes', `Notes (${values.notes.length}/1000)`, <textarea rows={3} value={values.notes} onChange={set('notes')} />)}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : application ? 'Save changes' : 'Add application'}
        </button>
      </div>
    </form>
  );
}

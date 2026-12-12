// "2026-12-10T00:00:00.000Z" -> "10 Dec 2026". Uses UTC so a date picked
// in the form shows as the same day regardless of the viewer's timezone.
export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Date -> "YYYY-MM-DD" for <input type="date">.
export function toInputDate(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

// A follow-up is due if its date is today or earlier and the application
// is still open (not Offer/Rejected). Mirrors the server's stats rule.
export function isFollowUpDue(app, now = new Date()) {
  if (!app.followUpDate || ['Offer', 'Rejected'].includes(app.status)) return false;
  return new Date(app.followUpDate) <= now;
}

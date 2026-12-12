// Client-side checks that mirror the server rules, so most mistakes are
// caught before a request is sent. The server still validates everything.
// Returns { fieldName: message } — empty object means valid.
export function validateForm(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  else if (values.company.trim().length > 100) errors.company = 'Company must be at most 100 characters';

  if (!values.role.trim()) errors.role = 'Role is required';
  else if (values.role.trim().length > 100) errors.role = 'Role must be at most 100 characters';

  if (values.jobUrl && !/^https?:\/\/\S+\.\S+/i.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Enter a full URL starting with http:// or https://';
  }

  if (!values.appliedDate) errors.appliedDate = 'Applied date is required';

  if (values.followUpDate && values.appliedDate && values.followUpDate < values.appliedDate) {
    errors.followUpDate = 'Follow-up date cannot be before the applied date';
  }

  if (values.notes.length > 1000) errors.notes = 'Notes must be at most 1000 characters';
  return errors;
}

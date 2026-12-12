import { describe, expect, test } from 'vitest';
import { validateForm } from '../utils/validateForm';
import { isFollowUpDue, formatDate, toInputDate } from '../utils/format';

const base = { company: 'Frigga', role: 'Intern', jobUrl: '', appliedDate: '2026-12-10', followUpDate: '', notes: '' };

describe('validateForm', () => {
  test('valid form has no errors', () => {
    expect(validateForm(base)).toEqual({});
  });

  test('requires company and role (whitespace does not count)', () => {
    const errors = validateForm({ ...base, company: '   ', role: '' });
    expect(errors.company).toBe('Company is required');
    expect(errors.role).toBe('Role is required');
  });

  test('rejects bad URLs and follow-up before applied date', () => {
    const errors = validateForm({ ...base, jobUrl: 'frigga.cloud', followUpDate: '2026-12-01' });
    expect(errors.jobUrl).toBeDefined();
    expect(errors.followUpDate).toMatch(/cannot be before/);
  });
});

describe('format helpers', () => {
  const now = new Date('2026-12-10T12:00:00Z');

  test('follow-up is due only when past and application still open', () => {
    expect(isFollowUpDue({ status: 'Applied', followUpDate: '2026-12-09' }, now)).toBe(true);
    expect(isFollowUpDue({ status: 'Applied', followUpDate: '2026-12-20' }, now)).toBe(false);
    expect(isFollowUpDue({ status: 'Rejected', followUpDate: '2026-12-09' }, now)).toBe(false);
    expect(isFollowUpDue({ status: 'Applied', followUpDate: null }, now)).toBe(false);
  });

  test('dates format consistently', () => {
    expect(formatDate('2026-12-10T00:00:00.000Z')).toBe('10 Dec 2026');
    expect(formatDate(null)).toBe('—');
    expect(toInputDate('2026-12-10T00:00:00.000Z')).toBe('2026-12-10');
  });
});

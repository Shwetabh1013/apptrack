// Schema validation runs in memory, so no database is needed.
const { Application } = require('../../src/models/Application');

// Resolves to the ValidationError, or undefined if the document is valid.
const errorsOf = (doc) => doc.validate().then(() => undefined, (err) => err);

const valid = { company: 'Frigga', role: 'SDE Intern' };

describe('Application model', () => {
  test('accepts a minimal valid application and applies defaults', async () => {
    const doc = new Application(valid);
    expect(await errorsOf(doc)).toBeUndefined();
    expect(doc.status).toBe('Applied');
    expect(doc.jobType).toBe('Internship');
    expect(doc.appliedDate).toBeInstanceOf(Date);
  });

  test('requires company and role', async () => {
    const err = await errorsOf(new Application({}));
    expect(err.errors.company.message).toBe('Company is required');
    expect(err.errors.role.message).toBe('Role is required');
  });

  test('rejects an unknown status', async () => {
    const err = await errorsOf(new Application({ ...valid, status: 'Ghosted' }));
    expect(err.errors.status.message).toMatch(/Invalid status/);
  });

  test('rejects a non-http job URL but allows empty', async () => {
    const err = await errorsOf(new Application({ ...valid, jobUrl: 'ftp://x.com' }));
    expect(err.errors.jobUrl).toBeDefined();
    expect(await errorsOf(new Application({ ...valid, jobUrl: '' }))).toBeUndefined();
  });

  test('rejects a follow-up date before the applied date', async () => {
    const err = await errorsOf(new Application({ ...valid, appliedDate: '2026-12-10', followUpDate: '2026-12-01' }));
    expect(err.errors.followUpDate.message).toMatch(/cannot be before/);
  });

  test('trims whitespace from text fields', () => {
    const doc = new Application({ company: '  Frigga  ', role: ' Intern ' });
    expect(doc.company).toBe('Frigga');
    expect(doc.role).toBe('Intern');
  });
});

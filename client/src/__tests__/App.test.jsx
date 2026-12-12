// UI workflow tests. `fetch` is replaced with a small fake API so these
// run without the backend.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

const json = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

let db;
function fakeApi(url, options = {}) {
  const method = options.method || 'GET';
  if (url.startsWith('/api/applications/stats')) {
    return json(200, { success: true, data: { total: db.length, byStatus: { Wishlist: 0, Applied: db.length, OA: 0, Interview: 0, Offer: 0, Rejected: 0 }, followUpsDue: 0, responseRate: 0 } });
  }
  if (url.startsWith('/api/applications') && method === 'GET') {
    return json(200, { success: true, data: db, meta: { page: 1, limit: 10, total: db.length, totalPages: 1 } });
  }
  if (url === '/api/applications' && method === 'POST') {
    const body = JSON.parse(options.body);
    if (db.some((a) => a.company.toLowerCase() === body.company.toLowerCase())) {
      return json(409, { success: false, error: { message: 'An application for this role already exists' } });
    }
    const created = { _id: String(db.length + 1), ...body };
    db.push(created);
    return json(201, { success: true, data: created });
  }
  if (method === 'DELETE') {
    const id = url.split('/').pop();
    db = db.filter((a) => a._id !== id);
    return json(200, { success: true, data: { id } });
  }
  return json(404, { success: false, error: { message: 'not found' } });
}

beforeEach(() => {
  db = [{ _id: '1', company: 'Frigga', role: 'SDE Intern', status: 'Applied', jobType: 'Internship', appliedDate: '2026-12-08T00:00:00.000Z', followUpDate: null, location: 'Remote', jobUrl: '', notes: '' }];
  vi.stubGlobal('fetch', vi.fn(fakeApi));
});
afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  test('loads and shows applications', async () => {
    render(<App />);
    expect(await screen.findByText('Frigga')).toBeInTheDocument();
    expect(screen.getByText(/SDE Intern/)).toBeInTheDocument();
  });

  test('blocks submit and shows errors when required fields are empty', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Frigga');
    await user.click(screen.getByRole('button', { name: '+ Add application' }));
    await user.click(screen.getByRole('button', { name: 'Add application' }));
    expect(screen.getByText('Company is required')).toBeInTheDocument();
    // No POST was sent
    expect(fetch.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
  });

  test('adds an application and shows it in the list', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Frigga');
    await user.click(screen.getByRole('button', { name: '+ Add application' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Company *'), 'Acme');
    await user.type(within(dialog).getByLabelText('Role *'), 'ML Intern');
    await user.click(within(dialog).getByRole('button', { name: 'Add application' }));
    expect(await screen.findByText('Acme')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('shows the server error when the API rejects (409 duplicate)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Frigga');
    await user.click(screen.getByRole('button', { name: '+ Add application' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Company *'), 'frigga');
    await user.type(within(dialog).getByLabelText('Role *'), 'SDE Intern');
    await user.click(within(dialog).getByRole('button', { name: 'Add application' }));
    expect(await within(dialog).findByText(/already exists/)).toBeInTheDocument();
  });

  test('deletes after confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Frigga');
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Frigga')).not.toBeInTheDocument());
    expect(screen.getByText(/No applications yet/)).toBeInTheDocument();
  });

  test('shows a helpful message when the server is down', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    render(<App />);
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();
  });
});

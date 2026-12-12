// Thin wrapper around fetch for the AppTrack API. Every function returns
// the parsed `data` (and `meta` for lists) or throws an ApiError the UI
// can show, including per-field details from server validation.

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch only rejects on network failure (server down, offline, CORS).
    throw new ApiError('Cannot reach the server. Is the API running?', 0);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new ApiError(body?.error?.message || `Request failed (${res.status})`, res.status, body?.error?.details || []);
  }
  return body;
}

export async function listApplications({ status, search, sort, page, limit } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  if (page) params.set('page', page);
  if (limit) params.set('limit', limit);
  const qs = params.toString();
  const body = await request(`/applications${qs ? `?${qs}` : ''}`);
  return { items: body.data, meta: body.meta };
}

export const getStats = async () => (await request('/applications/stats')).data;

export const createApplication = async (data) =>
  (await request('/applications', { method: 'POST', body: JSON.stringify(data) })).data;

export const updateApplication = async (id, data) =>
  (await request(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(data) })).data;

export const deleteApplication = async (id) =>
  (await request(`/applications/${id}`, { method: 'DELETE' })).data;

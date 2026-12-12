// Full API workflows against a real (in-memory) MongoDB.
const request = require('supertest');
const createApp = require('../../src/app');
const db = require('../helpers/db');
const { Application } = require('../../src/models/Application');

const app = createApp();
const api = '/api/applications';

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const create = (body) => request(app).post(api).send(body);

describe('Create', () => {
  test('creates an application and stores it in MongoDB', async () => {
    const res = await create({ company: 'Frigga', role: 'SDE Intern', status: 'OA', jobUrl: 'https://frigga.cloud/jobs' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Frigga', role: 'SDE Intern', status: 'OA' });

    const inDb = await Application.findById(res.body.data._id);
    expect(inDb.company).toBe('Frigga');
  });

  test('ignores fields the client is not allowed to set', async () => {
    const res = await create({ company: 'A', role: 'B', createdAt: '2000-01-01' });
    expect(new Date(res.body.data.createdAt).getFullYear()).not.toBe(2000);
  });

  test('rejects a duplicate company + role, case-insensitive -> 409', async () => {
    await create({ company: 'Frigga', role: 'SDE Intern' });
    const res = await create({ company: 'frigga', role: 'sde intern ' });
    expect(res.status).toBe(409);
    expect(await Application.countDocuments()).toBe(1);
  });

  test('follow-up before applied date -> 400 from schema validation', async () => {
    const res = await create({ company: 'A', role: 'B', appliedDate: '2026-12-10', followUpDate: '2026-12-01' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('followUpDate');
  });
});

describe('Read', () => {
  beforeEach(async () => {
    await Application.insertMany([
      { company: 'Alpha', role: 'ML Intern', status: 'Applied', location: 'Jaipur', appliedDate: '2026-12-01' },
      { company: 'Beta', role: 'Backend Intern', status: 'Interview', location: 'Remote', appliedDate: '2026-12-05' },
      { company: 'Gamma (C++)', role: 'Systems Dev', status: 'Rejected', location: 'Pune', appliedDate: '2026-11-20' },
    ]);
  });

  test('lists newest first with pagination meta', async () => {
    const res = await request(app).get(api);
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Beta', 'Alpha', 'Gamma (C++)']);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });
  });

  test('filters by status', async () => {
    const res = await request(app).get(`${api}?status=Interview`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].company).toBe('Beta');
  });

  test('searches company, role and location case-insensitively', async () => {
    expect((await request(app).get(`${api}?search=remote`)).body.data[0].company).toBe('Beta');
    expect((await request(app).get(`${api}?search=ml`)).body.data[0].company).toBe('Alpha');
  });

  test('search treats regex characters literally', async () => {
    const res = await request(app).get(`${api}?search=${encodeURIComponent('(C++)')}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((a) => a.company)).toEqual(['Gamma (C++)']);
  });

  test('paginates', async () => {
    const res = await request(app).get(`${api}?limit=2&page=2`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.totalPages).toBe(2);
  });

  test('gets one by id, 404 for a missing id', async () => {
    const one = await Application.findOne({ company: 'Alpha' });
    expect((await request(app).get(`${api}/${one._id}`)).body.data.role).toBe('ML Intern');
    expect((await request(app).get(`${api}/507f1f77bcf86cd799439011`)).status).toBe(404);
  });

  test('stats counts every status and computes response rate', async () => {
    const res = await request(app).get(`${api}/stats`);
    expect(res.body.data.total).toBe(3);
    expect(res.body.data.byStatus).toMatchObject({ Applied: 1, Interview: 1, Rejected: 1, Offer: 0, Wishlist: 0, OA: 0 });
    // 1 of 3 submitted applications progressed (Interview) -> 33%
    expect(res.body.data.responseRate).toBe(33);
  });

  test('stats counts due follow-ups only for open applications', async () => {
    const past = new Date(Date.now() - 86400000);
    await Application.updateOne({ company: 'Alpha' }, { followUpDate: past });
    await Application.updateOne({ company: 'Gamma (C++)' }, { followUpDate: past }); // Rejected -> ignored
    const res = await request(app).get(`${api}/stats`);
    expect(res.body.data.followUpsDue).toBe(1);
  });
});

describe('Update', () => {
  test('updates status and persists it', async () => {
    const { body } = await create({ company: 'A', role: 'B' });
    const res = await request(app).patch(`${api}/${body.data._id}`).send({ status: 'Interview' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Interview');
    expect((await Application.findById(body.data._id)).status).toBe('Interview');
  });

  test('can clear the follow-up date with null', async () => {
    const { body } = await create({ company: 'A', role: 'B', followUpDate: '2099-01-01' });
    const res = await request(app).patch(`${api}/${body.data._id}`).send({ followUpDate: null });
    expect(res.body.data.followUpDate).toBeNull();
  });

  test('renaming into an existing company + role -> 409', async () => {
    await create({ company: 'A', role: 'B' });
    const { body } = await create({ company: 'C', role: 'B' });
    const res = await request(app).patch(`${api}/${body.data._id}`).send({ company: 'a' });
    expect(res.status).toBe(409);
  });

  test('update that breaks the date rule -> 400 and nothing saved', async () => {
    const { body } = await create({ company: 'A', role: 'B', appliedDate: '2026-12-10' });
    const res = await request(app).patch(`${api}/${body.data._id}`).send({ followUpDate: '2026-12-01' });
    expect(res.status).toBe(400);
    expect((await Application.findById(body.data._id)).followUpDate).toBeNull();
  });

  test('404 when updating a missing application', async () => {
    const res = await request(app).patch(`${api}/507f1f77bcf86cd799439011`).send({ status: 'Offer' });
    expect(res.status).toBe(404);
  });
});

describe('Delete', () => {
  test('deletes and returns the id, then 404 on repeat', async () => {
    const { body } = await create({ company: 'A', role: 'B' });
    const id = body.data._id;
    const res = await request(app).delete(`${api}/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(id);
    expect(await Application.countDocuments()).toBe(0);
    expect((await request(app).delete(`${api}/${id}`)).status).toBe(404);
  });
});

describe('Health', () => {
  test('reports db connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.db).toBe('connected');
  });
});

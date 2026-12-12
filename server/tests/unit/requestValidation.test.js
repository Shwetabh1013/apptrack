// These requests are rejected by validation or routing before any
// database call, so they run without MongoDB.
const request = require('supertest');
const createApp = require('../../src/app');
const { escapeRegex } = require('../../src/controllers/applicationController');

const app = createApp();

describe('Request validation (no database)', () => {
  test('POST without company/role -> 400 with field details', async () => {
    const res = await request(app).post('/api/applications').send({ status: 'Applied' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role']));
  });

  test('POST with invalid status, URL and date -> 400', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ company: 'A', role: 'B', status: 'Ghosted', jobUrl: 'not a url', appliedDate: 'yesterday' });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['status', 'jobUrl', 'appliedDate']));
  });

  test('GET with malformed id -> 400', async () => {
    const res = await request(app).get('/api/applications/abc');
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Invalid application id');
  });

  test('PATCH with empty body -> 400', async () => {
    const res = await request(app).patch('/api/applications/507f1f77bcf86cd799439011').send({});
    expect(res.status).toBe(400);
  });

  test('GET list with bad query params -> 400', async () => {
    const res = await request(app).get('/api/applications?status=Ghosted&limit=1000');
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['status', 'limit']));
  });

  test('malformed JSON body -> 400', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Request body is not valid JSON');
  });

  test('unknown route -> 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('health reports db disconnected -> 503', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.data.db).toBe('disconnected');
  });
});

describe('escapeRegex', () => {
  test('escapes regex special characters', () => {
    expect(escapeRegex('C++ (dev).')).toBe('C\\+\\+ \\(dev\\)\\.');
    expect(new RegExp(escapeRegex('a.b')).test('axb')).toBe(false);
  });
});

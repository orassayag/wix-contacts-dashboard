import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, failingService } from './helpers.js';
import { createWixShapedError } from '../src/wixErrorShape.js';
import { LISTEN_HOST } from '../src/server.js';

const MADE_UP_KEY = 'IST.made-up-api-key-0123456789abcdef';

describe('local-only access', () => {
  it('refuses a request sent under another host name', async () => {
    const response = await request(createTestApp()).get('/api/contacts').set('Host', 'evil.example');
    expect(response.status).toBe(403);
  });

  it('refuses a request from another website', async () => {
    const response = await request(createTestApp())
      .delete('/api/contacts/anything')
      .set('Host', 'localhost:3000')
      .set('Origin', 'http://evil.example');
    expect(response.status).toBe(403);
  });

  it('refuses a body that is not JSON', async () => {
    const response = await request(createTestApp())
      .post('/api/contacts')
      .set('Content-Type', 'text/plain')
      .send('{"firstName":"Sneaky"}');
    expect(response.status).toBe(415);
  });

  it('answers a localhost request', async () => {
    const response = await request(createTestApp()).get('/api/health').set('Host', 'localhost:3000');
    expect(response.status).toBe(200);
  });

  it('answers a same-origin request from the dashboard page', async () => {
    const response = await request(createTestApp())
      .get('/api/contacts')
      .set('Host', '127.0.0.1:3000')
      .set('Origin', 'http://127.0.0.1:3000');
    expect(response.status).toBe(200);
  });

  it('listens on the loopback address only', () => {
    expect(LISTEN_HOST).toBe('127.0.0.1');
  });
});

describe('API key never leaks', () => {
  it('keeps the key out of every response, even when the Wix error text contains it', async () => {
    const leakyError = createWixShapedError(500, 'INTERNAL', `upstream failed for key ${MADE_UP_KEY}`);
    Object.assign(leakyError, { requestConfig: { headers: { Authorization: MADE_UP_KEY } } });
    const app = createTestApp(failingService(leakyError));
    const json = { 'Content-Type': 'application/json' };
    const responses = await Promise.all([
      request(app).get('/api/contacts'),
      request(app).get('/api/contacts/some-id'),
      request(app).post('/api/contacts').set(json).send({ firstName: 'A' }),
      request(app).patch('/api/contacts/some-id').set(json).send({ revision: '1', firstName: 'A' }),
      request(app).delete('/api/contacts/some-id'),
    ]);
    for (const response of responses) {
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.text).not.toContain(MADE_UP_KEY);
    }
  });
});

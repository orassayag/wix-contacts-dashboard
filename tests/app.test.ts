import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../src/errors.js';
import { buildUpdatePayload } from '../src/wix.js';
import { createNoResponseError, createWixShapedError } from '../src/wixErrorShape.js';
import { IDENTITY_MESSAGE } from '../public/validate.js';
import { createSpyService, createTestApp, failingService, MemoryContacts } from './helpers.js';

const json = { 'Content-Type': 'application/json' };

async function addContact(app: ReturnType<typeof createTestApp>, fields: Record<string, string>) {
  const response = await request(app).post('/api/contacts').set(json).send(fields);
  expect(response.status).toBe(201);
  return response.body as { id: string; revision: string; firstName: string; lastName: string };
}

describe('contacts routes', () => {
  it('reports the mode on the health endpoint', async () => {
    const response = await request(createTestApp()).get('/api/health');
    expect(response.body).toEqual({ ok: true, mode: 'demo' });
  });

  it('creates, reads, edits twice in a row and deletes a contact', async () => {
    const app = createTestApp(new MemoryContacts());
    const created = await addContact(app, { firstName: 'Ruth', lastName: 'Amir', email: 'ruth@example.com' });

    const firstEdit = await request(app)
      .patch(`/api/contacts/${created.id}`)
      .set(json)
      .send({ revision: created.revision, firstName: 'Ruth', lastName: 'Amiri' });
    expect(firstEdit.status).toBe(200);

    const secondEdit = await request(app)
      .patch(`/api/contacts/${created.id}`)
      .set(json)
      .send({ revision: firstEdit.body.revision, firstName: 'Ruth', lastName: 'Amirov' });
    expect(secondEdit.status).toBe(200);
    expect(secondEdit.body).toMatchObject({ firstName: 'Ruth', lastName: 'Amirov', email: 'ruth@example.com' });

    const read = await request(app).get(`/api/contacts/${created.id}`);
    expect(read.body.lastName).toBe('Amirov');

    expect((await request(app).delete(`/api/contacts/${created.id}`)).status).toBe(204);
    expect((await request(app).get(`/api/contacts/${created.id}`)).body.message).toBe(MESSAGES.notFound);
  });

  it('passes the revision and only the changed fields to the service', async () => {
    const { spy, calls } = createSpyService(new MemoryContacts([{ firstName: 'Avi', lastName: 'Golan', phone: '050-111-2222' }]));
    const app = createTestApp(spy);
    const [contact] = (await request(app).get('/api/contacts')).body.items;
    await request(app)
      .patch(`/api/contacts/${contact.id}`)
      .set(json)
      .send({ revision: contact.revision, firstName: 'Avi', lastName: 'Golani' });
    const update = calls.find((call) => call.method === 'update');
    expect(update?.args).toEqual([contact.id, contact.revision, { firstName: 'Avi', lastName: 'Golani' }]);
  });

  it('builds a Wix update with both names, a removal for an emptied field, and no extra lists', () => {
    const surnameOnly = buildUpdatePayload('7', { firstName: 'Avi', lastName: 'Golani' });
    expect(surnameOnly).toEqual({ revision: '7', name: { first: 'Avi', last: 'Golani' } });
    expect(surnameOnly).not.toHaveProperty('additionalEmails');
    expect(surnameOnly).not.toHaveProperty('additionalPhones');
    expect(surnameOnly).not.toHaveProperty('email');

    const clearedPhone = buildUpdatePayload('7', { phone: '' });
    expect(clearedPhone).toEqual({ revision: '7', phone: null });
  });

  it('refuses a bad email or phone without calling the service', async () => {
    const { spy, calls } = createSpyService();
    const app = createTestApp(spy);
    const badEmail = await request(app).post('/api/contacts').set(json).send({ firstName: 'X', email: 'not-an-email' });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.fieldErrors).toHaveProperty('email');
    const badPhone = await request(app).post('/api/contacts').set(json).send({ firstName: 'X', phone: '12' });
    expect(badPhone.body.fieldErrors).toHaveProperty('phone');
    expect(calls.filter((call) => call.method === 'create')).toHaveLength(0);
  });

  it('does not re-check an untouched invalid phone when only the name changes', async () => {
    const store = new MemoryContacts([{ firstName: 'Old', lastName: 'Phone', phone: '12' }]);
    const app = createTestApp(store);
    const [contact] = (await request(app).get('/api/contacts')).body.items;
    const response = await request(app)
      .patch(`/api/contacts/${contact.id}`)
      .set(json)
      .send({ revision: contact.revision, firstName: 'New', lastName: 'Phone' });
    expect(response.status).toBe(200);
  });

  it('refuses a contact with no name, email or phone', async () => {
    const response = await request(createTestApp()).post('/api/contacts').set(json).send({ firstName: '', email: '' });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe(IDENTITY_MESSAGE);
  });

  it('refuses an edit with no revision', async () => {
    const app = createTestApp();
    const [contact] = (await request(app).get('/api/contacts')).body.items;
    const response = await request(app).patch(`/api/contacts/${contact.id}`).set(json).send({ lastName: 'X' });
    expect(response.status).toBe(400);
  });
});

describe('Wix refusals', () => {
  it('asks for a reload when the revision is out of date', async () => {
    const app = createTestApp(new MemoryContacts([{ firstName: 'Stale', email: 'stale@example.com' }]));
    const [contact] = (await request(app).get('/api/contacts')).body.items;
    await request(app).patch(`/api/contacts/${contact.id}`).set(json).send({ revision: contact.revision, lastName: 'One' });
    const stale = await request(app)
      .patch(`/api/contacts/${contact.id}`)
      .set(json)
      .send({ revision: contact.revision, lastName: 'Two' });
    expect(stale.status).toBe(409);
    expect(stale.body).toEqual({ message: MESSAGES.staleRevision, action: 'reload' });
  });

  it('names a duplicate email and a duplicate phone', async () => {
    const app = createTestApp(new MemoryContacts([{ firstName: 'A', email: 'a@example.com', phone: '050-000-0001' }]));
    const email = await request(app).post('/api/contacts').set(json).send({ firstName: 'B', email: 'a@example.com' });
    expect(email.body.message).toBe(MESSAGES.duplicateEmail);
    const phone = await request(app).post('/api/contacts').set(json).send({ firstName: 'C', phone: '0500000001' });
    expect(phone.body.message).toBe(MESSAGES.duplicatePhone);
  });

  it('points member email changes and member deletes to Members', async () => {
    const app = createTestApp(new MemoryContacts([], [{ firstName: 'Member', email: 'member@example.com' }]));
    const [member] = (await request(app).get('/api/contacts')).body.items;
    expect(member.isMember).toBe(true);
    const emailChange = await request(app)
      .patch(`/api/contacts/${member.id}`)
      .set(json)
      .send({ revision: member.revision, email: 'other@example.com' });
    expect(emailChange.body.message).toBe(MESSAGES.memberEmail);
    expect((await request(app).delete(`/api/contacts/${member.id}`)).body.message).toBe(MESSAGES.memberDelete);
  });

  it.each([
    [createWixShapedError(401, 'UNAUTHENTICATED'), 502, MESSAGES.credentials],
    [createWixShapedError(403, 'PERMISSION_DENIED'), 502, MESSAGES.credentials],
    [createWixShapedError(404, 'NOT_FOUND'), 404, MESSAGES.notFound],
    [createWixShapedError(500, 'SOMETHING_ODD'), 502, 'Wix refused the request (SOMETHING_ODD)'],
    [createWixShapedError(500, 'not a code <b>'), 502, 'Wix refused the request'],
    [createNoResponseError(), 502, MESSAGES.unreachable],
    [new TypeError('a bug, not Wix'), 500, MESSAGES.unexpected],
  ])('maps %o to its plain message', async (error, status, message) => {
    const response = await request(createTestApp(failingService(error))).get('/api/contacts');
    expect(response.status).toBe(status);
    expect(response.body.message).toBe(message);
  });

  it('says "Couldn\'t reach Wix" only when no answer came back', async () => {
    const answered = await request(createTestApp(failingService(createWixShapedError(503, 'UNAVAILABLE')))).get('/api/contacts');
    expect(answered.body.message).not.toBe(MESSAGES.unreachable);
  });
});

import { createApp } from '../src/app.js';
import { createDemoContacts, MemoryContacts } from '../src/memoryContacts.js';
import type { ContactsService } from '../src/types.js';

export function createTestApp(service: ContactsService = createDemoContacts(), pageSize = 10) {
  return createApp(service, { mode: 'demo', pageSize });
}

export function createSpyService(service: ContactsService = createDemoContacts()) {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const spy: ContactsService = {
    list: (...args) => (calls.push({ method: 'list', args }), service.list(...args)),
    get: (...args) => (calls.push({ method: 'get', args }), service.get(...args)),
    create: (...args) => (calls.push({ method: 'create', args }), service.create(...args)),
    update: (...args) => (calls.push({ method: 'update', args }), service.update(...args)),
    remove: (...args) => (calls.push({ method: 'remove', args }), service.remove(...args)),
  };
  return { spy, calls };
}

export function failingService(error: unknown): ContactsService {
  const fail = async (): Promise<never> => {
    throw error;
  };
  return { list: fail, get: fail, create: fail, update: fail, remove: fail };
}

export { MemoryContacts };

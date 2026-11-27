import { randomUUID } from 'node:crypto';
import type { ContactFields, ContactPage, ContactsService, ContactView, ListOptions } from './types.js';
import { createWixShapedError } from './wixErrorShape.js';

type StoredContact = ContactView;

type CursorPayload = { offset: number; search: string };

export const SAMPLE_CONTACTS: ContactFields[] = [
  { firstName: 'Dana', lastName: 'Cohen', email: 'dana.cohen@example.com', phone: '054-123-4567' },
  { firstName: 'Coral', lastName: 'Levi', email: 'coral.levi@example.com', phone: '+972 52 765 4321' },
  { firstName: 'Noam', lastName: 'Mizrahi', email: 'noam@example.com', phone: '' },
  { firstName: 'Maya', lastName: 'Peretz', email: '', phone: '+44 (20) 7946 0958' },
  { firstName: 'Itai', lastName: 'Friedman', email: 'itai.friedman@example.com', phone: '03-555-0101' },
];

export const SAMPLE_MEMBER: ContactFields = {
  firstName: 'Yael',
  lastName: 'Ben-David',
  email: 'yael.member@example.com',
  phone: '',
};

function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

function decodeCursor(cursor: string): CursorPayload {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as Partial<CursorPayload>;
    if (typeof parsed.offset !== 'number' || typeof parsed.search !== 'string') {
      throw new Error('cursor fields missing');
    }
    return { offset: parsed.offset, search: parsed.search };
  } catch (error) {
    throw createWixShapedError(400, 'INVALID_CURSOR', `Cursor could not be read: ${String(error)}`);
  }
}

function matchesSearch(contact: StoredContact, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  const needleDigits = needle.replace(/[^0-9]/g, '');
  const isPhoneSearch = needleDigits.length > 0 && /^[0-9\s\-.()+]+$/.test(needle);
  return (
    contact.firstName.toLowerCase().startsWith(needle) ||
    contact.lastName.toLowerCase().startsWith(needle) ||
    contact.email.toLowerCase().startsWith(needle) ||
    (isPhoneSearch && contact.phone.replace(/[^0-9]/g, '').startsWith(needleDigits))
  );
}

export class MemoryContacts implements ContactsService {
  private readonly contacts: StoredContact[] = [];

  constructor(seed: ContactFields[] = [], members: ContactFields[] = []) {
    for (const fields of [...members].reverse()) {
      this.insert(fields, true);
    }
    for (const fields of [...seed].reverse()) {
      this.insert(fields, false);
    }
  }

  async list({ search = '', cursor, limit }: ListOptions): Promise<ContactPage> {
    const { offset, search: activeSearch } = cursor ? decodeCursor(cursor) : { offset: 0, search };
    const matching = this.contacts.filter((contact) => matchesSearch(contact, activeSearch));
    const items = matching.slice(offset, offset + limit).map((contact) => ({ ...contact }));
    const nextOffset = offset + limit;
    return {
      items,
      nextCursor: nextOffset < matching.length ? encodeCursor({ offset: nextOffset, search: activeSearch }) : null,
      prevCursor: offset > 0 ? encodeCursor({ offset: Math.max(0, offset - limit), search: activeSearch }) : null,
      total: cursor ? undefined : matching.length,
    };
  }

  async get(id: string): Promise<ContactView> {
    return { ...this.find(id) };
  }

  async create(fields: ContactFields): Promise<ContactView> {
    const normalized = {
      firstName: fields.firstName ?? '',
      lastName: fields.lastName ?? '',
      email: (fields.email ?? '').trim().toLowerCase(),
      phone: fields.phone ?? '',
    };
    this.assertIdentity(normalized);
    const matchType = this.findDuplicate(normalized);
    if (matchType) {
      throw createWixShapedError(409, 'DUPLICATE_CONTACT_EXISTS', 'Duplicate contact', { matchType });
    }
    return { ...this.insert(normalized, false) };
  }

  async update(id: string, revision: string, changes: ContactFields): Promise<ContactView> {
    const contact = this.find(id);
    if (contact.revision !== revision) {
      throw createWixShapedError(409, 'INVALID_REVISION', `Revision ${revision} is stale; current is ${contact.revision}`);
    }
    const email = changes.email === undefined ? contact.email : changes.email.trim().toLowerCase();
    if (contact.isMember && email !== contact.email) {
      throw createWixShapedError(428, 'CANNOT_UPDATE_MEMBER_EMAIL');
    }
    const next = {
      firstName: changes.firstName ?? contact.firstName,
      lastName: changes.lastName ?? contact.lastName,
      email,
      phone: changes.phone ?? contact.phone,
    };
    this.assertIdentity(next);
    const matchType = this.findDuplicate(next, id);
    if (matchType) {
      throw createWixShapedError(400, matchType === 'EMAIL' ? 'DUPLICATE_EMAIL' : 'DUPLICATE_PHONE');
    }
    Object.assign(contact, next, { revision: String(Number(contact.revision) + 1) });
    return { ...contact };
  }

  async remove(id: string): Promise<void> {
    const contact = this.find(id);
    if (contact.isMember) {
      throw createWixShapedError(403, 'UNAUTHORIZED_DELETE_MEMBER');
    }
    this.contacts.splice(this.contacts.indexOf(contact), 1);
  }

  private insert(fields: ContactFields, isMember: boolean): StoredContact {
    const contact: StoredContact = {
      id: randomUUID(),
      revision: '1',
      firstName: fields.firstName ?? '',
      lastName: fields.lastName ?? '',
      email: fields.email ?? '',
      phone: fields.phone ?? '',
      isMember,
    };
    this.contacts.unshift(contact);
    return contact;
  }

  private find(id: string): StoredContact {
    const contact = this.contacts.find((candidate) => candidate.id === id);
    if (!contact) {
      throw createWixShapedError(404, 'NOT_FOUND', `Contact ${id} not found`);
    }
    return contact;
  }

  private assertIdentity(fields: Required<ContactFields>): void {
    if (!fields.firstName && !fields.lastName && !fields.email && !fields.phone) {
      throw createWixShapedError(400, 'INSUFFICIENT_CONTACT_DATA');
    }
  }

  private findDuplicate(fields: Required<ContactFields>, ownId?: string): 'EMAIL' | 'PHONE' | undefined {
    const others = this.contacts.filter((contact) => contact.id !== ownId);
    if (fields.email && others.some((contact) => contact.email === fields.email)) {
      return 'EMAIL';
    }
    const phoneDigits = fields.phone.replace(/[^0-9]/g, '');
    if (phoneDigits && others.some((contact) => contact.phone.replace(/[^0-9]/g, '') === phoneDigits)) {
      return 'PHONE';
    }
    return undefined;
  }
}

export function createDemoContacts(): MemoryContacts {
  return new MemoryContacts(SAMPLE_CONTACTS, [SAMPLE_MEMBER]);
}

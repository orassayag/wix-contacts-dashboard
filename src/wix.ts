import { ApiKeyStrategy, createClient } from '@wix/sdk';
import { contactsV5 } from '@wix/crm';
import type { WixConfig } from './config.js';
import type { ContactFields, ContactPage, ContactsService, ContactView, ListOptions } from './types.js';

type WixContact = contactsV5.Contact;
type WixContactUpdate = contactsV5.UpdateContact & { revision: string };

export function createWixClient({ apiKey, siteId }: WixConfig) {
  return createClient({
    auth: ApiKeyStrategy({ apiKey, siteId }),
    modules: { contactsV5 },
  });
}

export type WixClient = ReturnType<typeof createWixClient>;

export function toContactView(contact: WixContact): ContactView {
  return {
    id: contact._id ?? '',
    revision: contact.revision ?? '',
    firstName: contact.name?.first ?? '',
    lastName: contact.name?.last ?? '',
    email: contact.email?.email ?? '',
    phone: contact.phone?.phone ?? '',
    isMember: Boolean(contact.memberInfo?.memberId),
  };
}

export function buildCreatePayload(fields: ContactFields): WixContact {
  const payload: WixContact = {};
  if (fields.firstName || fields.lastName) {
    payload.name = { first: fields.firstName || undefined, last: fields.lastName || undefined };
  }
  if (fields.email) {
    payload.email = { email: fields.email };
  }
  if (fields.phone) {
    payload.phone = { phone: fields.phone };
  }
  return payload;
}

/**
 * V5 PATCH replaces each top-level object it receives, so both names travel together, and the
 * additional email/phone lists are never sent so they stay as they are on the contact.
 */
export function buildUpdatePayload(revision: string, changes: ContactFields): WixContactUpdate {
  const payload: Record<string, unknown> = { revision };
  if (changes.firstName !== undefined || changes.lastName !== undefined) {
    payload.name = { first: changes.firstName ?? null, last: changes.lastName ?? null };
  }
  if (changes.email !== undefined) {
    payload.email = changes.email ? { email: changes.email } : null;
  }
  if (changes.phone !== undefined) {
    payload.phone = changes.phone ? { phone: changes.phone } : null;
  }
  return payload as unknown as WixContactUpdate;
}

export function createWixContactsService(client: WixClient): ContactsService {
  const contacts = client.contactsV5;
  return {
    async list({ search, cursor, limit }: ListOptions): Promise<ContactPage> {
      const expression = search?.trim();
      const searchFields = ['name.full', 'email.email', 'phone.phone'] as const;
      const request = cursor
        ? { cursorPaging: { cursor, limit } }
        : {
            cursorPaging: { limit },
            ...(expression ? { search: { expression, fields: [...searchFields] } } : {}),
          };
      const response = await contacts.searchContacts(request);
      return {
        items: (response.contacts ?? []).map(toContactView),
        nextCursor: response.pagingMetadata?.cursors?.next ?? null,
        prevCursor: response.pagingMetadata?.cursors?.prev ?? null,
        total: response.pagingMetadata?.total ?? undefined,
      };
    },
    async get(id: string): Promise<ContactView> {
      return toContactView(await contacts.getContact(id));
    },
    async create(fields: ContactFields): Promise<ContactView> {
      return toContactView(await contacts.createContact(buildCreatePayload(fields)));
    },
    async update(id: string, revision: string, changes: ContactFields): Promise<ContactView> {
      return toContactView(await contacts.updateContact(id, buildUpdatePayload(revision, changes)));
    },
    async remove(id: string): Promise<void> {
      await contacts.deleteContact(id);
    },
  };
}

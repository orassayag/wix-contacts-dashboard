export type ContactView = {
  id: string;
  revision: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  isMember: boolean;
};

export type ContactFields = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
};

export type ContactPage = {
  items: ContactView[];
  nextCursor: string | null;
  prevCursor: string | null;
  total?: number;
};

export type ListOptions = {
  search?: string;
  cursor?: string;
  limit: number;
};

export interface ContactsService {
  list(options: ListOptions): Promise<ContactPage>;
  get(id: string): Promise<ContactView>;
  create(fields: ContactFields): Promise<ContactView>;
  update(id: string, revision: string, changes: ContactFields): Promise<ContactView>;
  remove(id: string): Promise<void>;
}

export type AppMode = 'demo' | 'live';

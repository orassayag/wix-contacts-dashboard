import express, { type NextFunction, type Request, type Response } from 'express';
import { fileURLToPath } from 'node:url';
import { IDENTITY_MESSAGE, hasIdentity, validateContactFields } from '../public/validate.js';
import { MESSAGES, toUserFacingError } from './errors.js';
import type { AppMode, ContactFields, ContactsService } from './types.js';

export type AppOptions = { mode: AppMode; pageSize?: number };

const PUBLIC_DIRECTORY = fileURLToPath(new URL('../public', import.meta.url));
const ALLOWED_HOSTNAMES = new Set(['localhost', '127.0.0.1']);
const FIELD_NAMES = ['firstName', 'lastName', 'email', 'phone'] as const;
const DEFAULT_PAGE_SIZE = 10;
const MAX_SEARCH_LENGTH = 100;

class BadRequestError extends Error {
  constructor(
    message: string,
    readonly context: { errorCode: string; fieldErrors?: Record<string, string> },
  ) {
    super(message);
  }
}

function hostnameOf(hostHeader: string | undefined): string {
  if (!hostHeader) {
    return '';
  }
  return hostHeader.replace(/:\d+$/, '').toLowerCase();
}

function guardLocalOnly(request: Request, response: Response, next: NextFunction): void {
  if (!ALLOWED_HOSTNAMES.has(hostnameOf(request.headers.host))) {
    response.status(403).json({ message: 'This dashboard only answers on localhost' });
    return;
  }
  const origin = request.headers.origin;
  if (origin && origin !== `http://${request.headers.host}`) {
    response.status(403).json({ message: 'Requests from other websites are refused' });
    return;
  }
  if ((request.method === 'POST' || request.method === 'PATCH') && !request.is('application/json')) {
    response.status(415).json({ message: 'Send the request body as JSON' });
    return;
  }
  next();
}

function readFields(body: unknown): ContactFields {
  if (typeof body !== 'object' || body === null) {
    throw new BadRequestError('Send the contact as a JSON object', { errorCode: 'BODY_NOT_OBJECT' });
  }
  const source = body as Record<string, unknown>;
  const fields: ContactFields = {};
  for (const name of FIELD_NAMES) {
    const value = source[name];
    if (value === undefined) {
      continue;
    }
    if (typeof value !== 'string') {
      throw new BadRequestError(`${name} must be text`, { errorCode: 'FIELD_NOT_TEXT' });
    }
    fields[name] = value.trim();
  }
  const fieldErrors = validateContactFields(fields);
  if (Object.keys(fieldErrors).length > 0) {
    throw new BadRequestError('Fix the highlighted fields', { errorCode: 'INVALID_FIELDS', fieldErrors });
  }
  return fields;
}

function readRevision(body: unknown): string {
  const revision = (body as Record<string, unknown> | null)?.revision;
  if (typeof revision !== 'string' || !revision) {
    throw new BadRequestError('The edit is missing the contact revision — reload the contact', {
      errorCode: 'MISSING_REVISION',
    });
  }
  return revision;
}

function readQueryText(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value.slice(0, 16_000) : undefined;
}

export function createApp(contacts: ContactsService, { mode, pageSize = DEFAULT_PAGE_SIZE }: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  app.use(guardLocalOnly);
  app.use(express.json({ limit: '20kb' }));
  app.use(express.static(PUBLIC_DIRECTORY));

  app.get('/api/health', (_request, response) => {
    response.json({ ok: true, mode });
  });

  app.get('/api/contacts', async (request, response) => {
    const search = readQueryText(request.query.search)?.slice(0, MAX_SEARCH_LENGTH);
    const cursor = readQueryText(request.query.cursor);
    const page = await contacts.list({ search, cursor, limit: pageSize });
    response.json({ items: page.items, nextCursor: page.nextCursor, prevCursor: page.prevCursor });
  });

  app.get('/api/contacts/:id', async (request, response) => {
    response.json(await contacts.get(request.params.id));
  });

  app.post('/api/contacts', async (request, response) => {
    const fields = readFields(request.body);
    if (!hasIdentity(fields)) {
      throw new BadRequestError(IDENTITY_MESSAGE, { errorCode: 'NO_IDENTITY' });
    }
    response.status(201).json(await contacts.create(fields));
  });

  app.patch('/api/contacts/:id', async (request, response) => {
    const revision = readRevision(request.body);
    const changes = readFields(request.body);
    response.json(await contacts.update(request.params.id, revision, changes));
  });

  app.delete('/api/contacts/:id', async (request, response) => {
    await contacts.remove(request.params.id);
    response.status(204).end();
  });

  app.use('/api', (_request, response) => {
    response.status(404).json({ message: 'No such dashboard endpoint' });
  });

  app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    void next;
    if (error instanceof BadRequestError) {
      response.status(400).json({ message: error.message, fieldErrors: error.context.fieldErrors });
      return;
    }
    if (error instanceof SyntaxError && 'body' in error) {
      response.status(400).json({ message: 'The request body is not valid JSON' });
      return;
    }
    const userFacing = toUserFacingError(error);
    if (userFacing.message === MESSAGES.unexpected) {
      console.error('Unexpected server error', { name: error instanceof Error ? error.name : typeof error });
    }
    response.status(userFacing.status).json({ message: userFacing.message, action: userFacing.action });
  });

  return app;
}

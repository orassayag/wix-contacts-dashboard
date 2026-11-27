import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers.js';

type Page = { items: Array<{ id: string; lastName: string; phone: string }>; nextCursor: string | null; prevCursor: string | null };

async function fetchPage(app: ReturnType<typeof createTestApp>, query: Record<string, string>): Promise<Page> {
  return (await request(app).get('/api/contacts').query(query)).body as Page;
}

describe('paging and search', () => {
  it('walks forward across every page and back to the first', async () => {
    const app = createTestApp(undefined, 2);
    const first = await fetchPage(app, {});
    expect(first.prevCursor).toBeNull();
    const seenIds = [...first.items.map((item) => item.id)];
    const visited: Page[] = [first];
    let current = first;
    while (current.nextCursor) {
      current = await fetchPage(app, { cursor: current.nextCursor });
      visited.push(current);
      seenIds.push(...current.items.map((item) => item.id));
    }
    expect(visited.length).toBeGreaterThan(2);
    expect(new Set(seenIds).size).toBe(6);

    while (current.prevCursor) {
      current = await fetchPage(app, { cursor: current.prevCursor });
    }
    expect(current.items.map((item) => item.id)).toEqual(first.items.map((item) => item.id));
  });

  it('finds a contact by surname, first name, email or phone', async () => {
    const app = createTestApp();
    expect((await fetchPage(app, { search: 'cohen' })).items.map((item) => item.lastName)).toEqual(['Cohen']);
    expect((await fetchPage(app, { search: 'Itai' })).items.map((item) => item.lastName)).toEqual(['Friedman']);
    expect((await fetchPage(app, { search: 'noam@' })).items.map((item) => item.lastName)).toEqual(['Mizrahi']);
    expect((await fetchPage(app, { search: '054-123' })).items.map((item) => item.lastName)).toEqual(['Cohen']);
  });

  it('keeps the search when paging with a cursor', async () => {
    const app = createTestApp(undefined, 1);
    const first = await fetchPage(app, { search: 'co' });
    expect(first.items).toHaveLength(1);
    const second = await fetchPage(app, { cursor: first.nextCursor ?? '' });
    expect([...first.items, ...second.items].map((item) => item.lastName).sort()).toEqual(['Cohen', 'Levi']);
    expect(second.nextCursor).toBeNull();
  });
});

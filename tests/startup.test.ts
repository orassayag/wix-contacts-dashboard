import { describe, expect, it } from 'vitest';
import { checkConnection, type StartupOutput } from '../src/startup.js';
import type { ContactsService } from '../src/types.js';
import { createNoResponseError, createWixShapedError } from '../src/wixErrorShape.js';
import { failingService, MemoryContacts } from './helpers.js';

class StopStartup extends Error {}

function recordingOutput() {
  const lines: Array<{ level: 'info' | 'warn' | 'fail'; message: string }> = [];
  const output: StartupOutput = {
    info: (message) => lines.push({ level: 'info', message }),
    warn: (message) => lines.push({ level: 'warn', message }),
    fail: (message) => {
      lines.push({ level: 'fail', message });
      throw new StopStartup(message);
    },
  };
  return { output, lines };
}

describe('start-up connection check', () => {
  it('prints Connected with the contact count', async () => {
    const { output, lines } = recordingOutput();
    const service = new MemoryContacts([{ firstName: 'A' }, { firstName: 'B' }]);
    await expect(checkConnection(service, output)).resolves.toBe('connected');
    expect(lines).toEqual([{ level: 'info', message: 'Connected — 2 contacts' }]);
  });

  it('prints Connected without a count when Wix sends none', async () => {
    const { output, lines } = recordingOutput();
    const service: ContactsService = {
      ...failingService(new Error('not used')),
      list: async () => ({ items: [], nextCursor: null, prevCursor: null }),
    };
    await checkConnection(service, output);
    expect(lines[0]?.message).toBe('Connected');
  });

  it('stops and names the key when Wix refuses it', async () => {
    const { output, lines } = recordingOutput();
    await expect(checkConnection(failingService(createWixShapedError(403, 'Forbidden')), output)).rejects.toThrow(StopStartup);
    expect(lines[0]?.level).toBe('fail');
    expect(lines[0]?.message).toContain('WIX_API_KEY');
    expect(lines[0]?.message).not.toContain('WIX_SITE_ID');
  });

  it('names the site ID when Wix answers 404 for the site', async () => {
    const { output, lines } = recordingOutput();
    await expect(checkConnection(failingService(createWixShapedError(404, 'Not Found')), output)).rejects.toThrow(StopStartup);
    expect(lines[0]?.message).toContain('WIX_SITE_ID');
    expect(lines[0]?.message).not.toContain('WIX_API_KEY');
  });

  it('warns and carries on when Wix does not answer', async () => {
    const { output, lines } = recordingOutput();
    await expect(checkConnection(failingService(createNoResponseError()), output)).resolves.toBe('unreachable');
    expect(lines[0]?.level).toBe('warn');
  });
});

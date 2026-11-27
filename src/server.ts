import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { ConfigError, isDemoMode, loadWixConfig, readPlaceholders } from './config.js';
import { createDemoContacts } from './memoryContacts.js';
import { checkConnection, type StartupOutput } from './startup.js';
import type { ContactsService } from './types.js';
import { createWixClient, createWixContactsService } from './wix.js';

export const LISTEN_HOST = '127.0.0.1';
const DEFAULT_PORT = 3000;

const terminal: StartupOutput = {
  info: (message) => console.log(message),
  warn: (message) => console.warn(message),
  fail: (message) => {
    console.error(message);
    process.exit(1);
  },
};

async function createContactsService(): Promise<ContactsService> {
  if (isDemoMode(process.env)) {
    console.log('Demo mode — sample contacts in memory, no Wix site or key needed');
    return createDemoContacts();
  }
  try {
    const placeholders = readPlaceholders(fileURLToPath(new URL('../.env.example', import.meta.url)));
    const service = createWixContactsService(createWixClient(loadWixConfig(process.env, placeholders)));
    await checkConnection(service, terminal);
    return service;
  } catch (error) {
    if (error instanceof ConfigError) {
      return terminal.fail(error.message);
    }
    throw error;
  }
}

async function main(): Promise<void> {
  const contacts = await createContactsService();
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const app = createApp(contacts, { mode: isDemoMode(process.env) ? 'demo' : 'live' });
  app.listen(port, LISTEN_HOST, () => {
    console.log(`Dashboard ready at http://localhost:${port} (only this computer can open it)`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}

import { createApp } from '../../src/app.js';
import { createDemoContacts } from '../../src/memoryContacts.js';

const port = Number(process.env.E2E_PORT) || 3100;
createApp(createDemoContacts(), { mode: 'demo', pageSize: 2 }).listen(port, '127.0.0.1');

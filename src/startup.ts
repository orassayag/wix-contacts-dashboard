import type { ContactsService } from './types.js';
import { isNoResponseError, readWixError } from './wixErrorShape.js';

export type StartupOutput = {
  info(message: string): void;
  warn(message: string): void;
  fail(message: string): never;
};

export type ConnectionResult = 'connected' | 'unreachable';

function describeRefusal(status: number | undefined): string {
  if (status === 404) {
    return 'Wix does not know this site (404). Check WIX_SITE_ID in .env — copy the ID that follows /dashboard/ in your site dashboard URL.';
  }
  if (status === 401 || status === 403) {
    return `Wix refused the API key (${status}). Check WIX_API_KEY in .env — the key needs the Contacts & Members permission and access to this site.`;
  }
  return `Wix refused the connection (${status ?? 'no status'}). Check WIX_API_KEY and WIX_SITE_ID in .env.`;
}

export async function checkConnection(service: ContactsService, output: StartupOutput): Promise<ConnectionResult> {
  try {
    const page = await service.list({ limit: 1 });
    if (typeof page.total === 'number') {
      output.info(`Connected — ${page.total} ${page.total === 1 ? 'contact' : 'contacts'}`);
    } else {
      output.info('Connected');
    }
    return 'connected';
  } catch (error) {
    if (isNoResponseError(error)) {
      output.warn("Couldn't reach Wix to check the settings — starting anyway; the page will show errors until Wix answers.");
      return 'unreachable';
    }
    return output.fail(describeRefusal(readWixError(error).status));
  }
}

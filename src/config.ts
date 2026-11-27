import { readFileSync } from 'node:fs';

export type WixConfig = { apiKey: string; siteId: string };

export class ConfigError extends Error {
  constructor(
    message: string,
    readonly context: { errorCode: 'MISSING_SETTING' | 'PLACEHOLDER_SETTING' | 'MALFORMED_SETTING'; setting: string },
  ) {
    super(message);
    this.name = 'ConfigError';
  }
}

const SITE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readPlaceholders(exampleFilePath: string): Record<string, string> {
  const placeholders: Record<string, string> = {};
  for (const line of readFileSync(exampleFilePath, 'utf8').split('\n')) {
    const match = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (match?.[1] && match[2] !== undefined) {
      placeholders[match[1]] = match[2];
    }
  }
  return placeholders;
}

function requireSetting(environment: NodeJS.ProcessEnv, name: string, placeholders: Record<string, string>): string {
  const value = environment[name]?.trim();
  if (!value) {
    throw new ConfigError(`${name} is missing — add it to .env (copy .env.example to start).`, {
      errorCode: 'MISSING_SETTING',
      setting: name,
    });
  }
  if (value === placeholders[name]) {
    throw new ConfigError(`${name} is still the sample value from .env.example — replace it with your own.`, {
      errorCode: 'PLACEHOLDER_SETTING',
      setting: name,
    });
  }
  return value;
}

export function loadWixConfig(environment: NodeJS.ProcessEnv, placeholders: Record<string, string>): WixConfig {
  const apiKey = requireSetting(environment, 'WIX_API_KEY', placeholders);
  const siteId = requireSetting(environment, 'WIX_SITE_ID', placeholders);
  if (!SITE_ID_PATTERN.test(siteId)) {
    throw new ConfigError(
      'WIX_SITE_ID does not look like a site ID — it is the GUID after /dashboard/ in your site dashboard URL.',
      { errorCode: 'MALFORMED_SETTING', setting: 'WIX_SITE_ID' },
    );
  }
  return { apiKey, siteId };
}

export function isDemoMode(environment: NodeJS.ProcessEnv): boolean {
  return environment.DEMO === '1';
}

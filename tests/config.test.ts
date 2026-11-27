import { describe, expect, it } from 'vitest';
import { ConfigError, isDemoMode, loadWixConfig } from '../src/config.js';

const PLACEHOLDERS = { WIX_API_KEY: 'paste-your-api-key-here', WIX_SITE_ID: 'paste-your-site-id-here' };
const VALID_SITE_ID = '3f1c2b9e-1111-4a2b-9c3d-123456789abc';

function settingNamedBy(environment: NodeJS.ProcessEnv): string {
  try {
    loadWixConfig(environment, PLACEHOLDERS);
  } catch (error) {
    if (error instanceof ConfigError) {
      return error.context.setting;
    }
    throw error;
  }
  return 'none';
}

describe('settings', () => {
  it('names a missing key', () => {
    expect(settingNamedBy({ WIX_SITE_ID: VALID_SITE_ID })).toBe('WIX_API_KEY');
  });

  it('names a missing site ID', () => {
    expect(settingNamedBy({ WIX_API_KEY: 'real-key' })).toBe('WIX_SITE_ID');
  });

  it('names a value still copied from .env.example', () => {
    expect(settingNamedBy({ WIX_API_KEY: PLACEHOLDERS.WIX_API_KEY, WIX_SITE_ID: VALID_SITE_ID })).toBe('WIX_API_KEY');
    expect(settingNamedBy({ WIX_API_KEY: 'real-key', WIX_SITE_ID: PLACEHOLDERS.WIX_SITE_ID })).toBe('WIX_SITE_ID');
  });

  it('names a site ID that is not a GUID', () => {
    expect(settingNamedBy({ WIX_API_KEY: 'real-key', WIX_SITE_ID: 'my-site' })).toBe('WIX_SITE_ID');
  });

  it('accepts real-looking values', () => {
    expect(loadWixConfig({ WIX_API_KEY: 'real-key', WIX_SITE_ID: VALID_SITE_ID }, PLACEHOLDERS)).toEqual({
      apiKey: 'real-key',
      siteId: VALID_SITE_ID,
    });
  });

  it('runs demo mode with no settings at all', () => {
    expect(isDemoMode({ DEMO: '1' })).toBe(true);
    expect(isDemoMode({})).toBe(false);
  });
});

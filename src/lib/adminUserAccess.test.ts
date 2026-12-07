import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadEnv } from 'vite';

// Run against the live backend with an admin session created by lovable auth-session --self.
// Opt in explicitly so regular offline tests never require credentials or network access.
const liveTests = process.env.RUN_ADMIN_DIRECTORY_TESTS === '1';

describe.skipIf(!liveTests)('admin user directory access', () => {
  const env = loadEnv('development', process.cwd(), 'VITE_');

  async function readRows(table: 'profiles' | 'user_roles', token?: string) {
    const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/${table}?select=id`, {
      headers: {
        apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!response.ok) return { status: response.status, rows: [] };
    return { status: response.status, rows: await response.json() as { id: string }[] };
  }

  it('lets the signed-in admin read all six registered profiles', async () => {
    const session = JSON.parse(readFileSync('/root/.cache/lovable-auth/session.json', 'utf8'));
    const result = await readRows('profiles', session.access_token);
    expect(result.status).toBe(200);
    expect(result.rows).toHaveLength(6);
  });

  it.each(['profiles', 'user_roles'] as const)('does not expose %s to anonymous visitors', async (table) => {
    const result = await readRows(table);
    expect([200, 401, 403]).toContain(result.status);
    expect(result.rows).toHaveLength(0);
  });
});
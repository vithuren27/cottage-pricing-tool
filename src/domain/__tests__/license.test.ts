import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { verifyLicense } from '../license';

const run = (args: string[], env: Record<string, string> = {}) =>
  execFileSync('node', ['scripts/license.mjs', ...args], { env: { ...process.env, ...env } }).toString().trim();

describe('license keys', () => {
  const pair = Object.fromEntries(run(['keygen']).split('\n').map((l) => l.split('=') as [string, string]));
  const pub = pair.VITE_LICENSE_PUBLIC_KEY;
  const key = run(['issue', 'ON,QC', 'order-1'], { LICENSE_PRIVATE_KEY: pair.LICENSE_PRIVATE_KEY });

  it('accepts a key signed by the matching private key', async () => {
    const payload = await verifyLicense(key, pub);
    expect(payload?.p).toEqual(['ON', 'QC']);
    expect(payload?.ref).toBe('order-1');
  });

  it('rejects a key whose payload was edited', async () => {
    const [, sig] = key.split('.');
    const forged = Buffer.from(JSON.stringify({ p: ['ON', 'AB', 'QC', 'BC'], ref: 'x', iat: '2026-01-01' })).toString('base64url');
    expect(await verifyLicense(`${forged}.${sig}`, pub)).toBeNull();
  });

  it('rejects a key checked against another public key, and junk input', async () => {
    const other = Object.fromEntries(run(['keygen']).split('\n').map((l) => l.split('=') as [string, string]));
    expect(await verifyLicense(key, other.VITE_LICENSE_PUBLIC_KEY)).toBeNull();
    expect(await verifyLicense('not-a-key', pub)).toBeNull();
    expect(await verifyLicense(key, '')).toBeNull();
  });
});

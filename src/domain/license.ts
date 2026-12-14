import type { ProvinceCode } from './types';

/**
 * Offline license keys. A key is `<payload>.<signature>`, both base64url. The payload is
 * JSON naming the provinces it unlocks; the signature is Ed25519 over the payload bytes,
 * made with a private key that only the seller holds (see scripts/license.mjs). The app
 * ships the public key only, so it can check a key but never mint one.
 */

export interface LicensePayload {
  /** Provinces this key unlocks. */
  p: ProvinceCode[];
  /** Order or customer reference, for support. */
  ref: string;
  /** Issue date, ISO. */
  iat: string;
}

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const VALID: ProvinceCode[] = ['ON', 'AB', 'QC', 'BC'];

export async function verifyLicense(key: string, publicKeyB64url: string): Promise<LicensePayload | null> {
  try {
    const [payloadPart, sigPart, extra] = key.trim().split('.');
    if (!payloadPart || !sigPart || extra !== undefined || !publicKeyB64url) return null;
    const payloadBytes = b64urlToBytes(payloadPart);
    const pub = await crypto.subtle.importKey('raw', b64urlToBytes(publicKeyB64url), { name: 'Ed25519' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'Ed25519' }, pub, b64urlToBytes(sigPart), payloadBytes);
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as LicensePayload;
    if (!Array.isArray(payload.p) || !payload.p.every((c) => VALID.includes(c))) return null;
    return payload;
  } catch {
    return null;
  }
}

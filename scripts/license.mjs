#!/usr/bin/env node
// Seller-side license tool. Keep the private key OUT of the repository.
//
//   node scripts/license.mjs keygen
//       Prints a new key pair. Put the public key in .env as VITE_LICENSE_PUBLIC_KEY
//       and store the private key somewhere safe (a password manager).
//
//   LICENSE_PRIVATE_KEY=<pkcs8 base64url> node scripts/license.mjs issue ON order-1234
//       Prints a license key that unlocks Ontario. Several provinces: ON,QC
import { webcrypto as crypto } from 'node:crypto';

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const [cmd, provinces, ref] = process.argv.slice(2);

if (cmd === 'keygen') {
  const kp = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  console.log('VITE_LICENSE_PUBLIC_KEY=' + b64url(await crypto.subtle.exportKey('raw', kp.publicKey)));
  console.log('LICENSE_PRIVATE_KEY=' + b64url(await crypto.subtle.exportKey('pkcs8', kp.privateKey)));
} else if (cmd === 'issue') {
  const priv = process.env.LICENSE_PRIVATE_KEY;
  const list = (provinces ?? '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  if (!priv || !list.length || list.some((c) => !['ON', 'AB', 'QC', 'BC'].includes(c))) {
    console.error('Usage: LICENSE_PRIVATE_KEY=... node scripts/license.mjs issue ON[,QC] <order-ref>');
    process.exit(1);
  }
  const key = await crypto.subtle.importKey('pkcs8', Buffer.from(priv, 'base64url'), { name: 'Ed25519' }, false, ['sign']);
  const payload = Buffer.from(JSON.stringify({ p: list, ref: ref ?? '', iat: new Date().toISOString().slice(0, 10) }));
  const sig = await crypto.subtle.sign({ name: 'Ed25519' }, key, payload);
  console.log(`${b64url(payload)}.${b64url(sig)}`);
} else {
  console.error('Commands: keygen | issue <provinces> <order-ref>');
  process.exit(1);
}

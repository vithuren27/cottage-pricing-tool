import { useState } from 'react';
import { verifyLicense } from '../domain/license';
import { FREE_PRODUCT_LIMIT, PRO_FEATURES, PROVINCE_PRICE_CAD } from '../domain/plan';
import { PROVINCES } from '../domain/rules/library';
import type { ProvinceCode } from '../domain/types';
import { Section } from './common';

const PUBLIC_KEY = import.meta.env.VITE_LICENSE_PUBLIC_KEY ?? '';
const CHECKOUT_URL = import.meta.env.VITE_CHECKOUT_URL ?? '';

export function UpgradePage({ unlocked, onUnlock }: { unlocked: ProvinceCode[]; onUnlock: (p: ProvinceCode[], key: string) => void }) {
  const [key, setKey] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const activate = async () => {
    const payload = await verifyLicense(key, PUBLIC_KEY);
    if (!payload) {
      setMsg({ ok: false, text: "That key didn't work. Check you copied all of it, or contact support with your order number." });
      return;
    }
    onUnlock(payload.p, key.trim());
    setMsg({ ok: true, text: `Unlocked: ${payload.p.map((c) => PROVINCES[c].name).join(', ')}. Thank you!` });
    setKey('');
  };

  return (
    <div>
      <h1>Pricing</h1>
      <div className="plans">
        <Section title="Free">
          <p className="price">$0</p>
          <ul>
            <li>Up to {FREE_PRODUCT_LIMIT} products</li>
            <li>Full recipe costing and suggested price</li>
            <li>Lower-risk and sales channel checks</li>
            <li>Bilingual labels (with a small footer)</li>
          </ul>
        </Section>
        <Section title="Province unlock">
          <p className="price">${PROVINCE_PRICE_CAD} <small>CAD, once</small></p>
          <p className="muted">No subscription. Pay once per province.</p>
          <ul>{PRO_FEATURES.map((f) => <li key={f}>{f}</li>)}</ul>
          <div className="province-buy">
            {Object.values(PROVINCES).map((p) => (
              <div key={p.code} className="province-row">
                <span>{p.name}</span>
                {unlocked.includes(p.code) ? (
                  <span className="badge badge-allowed">Unlocked</span>
                ) : p.status === 'coming_soon' ? (
                  <span className="badge badge-unknown">Coming soon</span>
                ) : CHECKOUT_URL ? (
                  <a className="button primary" href={`${CHECKOUT_URL}${CHECKOUT_URL.includes('?') ? '&' : '?'}client_reference_id=${p.code}`} target="_blank" rel="noreferrer">Buy</a>
                ) : (
                  <span className="muted small">Checkout not configured</span>
                )}
              </div>
            ))}
          </div>
        </Section>
      </div>
      <Section title="Have a license key?">
        <p className="muted small">You'll get it by email after checkout.</p>
        <div className="inline">
          <input className="grow" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste your key" aria-label="License key" />
          <button className="primary" onClick={activate} disabled={!key.trim()}>Activate</button>
        </div>
        {msg && <p className={msg.ok ? 'ok' : 'warn'}>{msg.text}</p>}
      </Section>
    </div>
  );
}

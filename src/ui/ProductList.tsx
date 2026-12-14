import { costProduct } from '../domain/costing';
import { productsToCsv } from '../domain/csv';
import { canAddProduct, FREE_PRODUCT_LIMIT, isPro, type Entitlements } from '../domain/plan';
import { assessRisk } from '../domain/risk';
import { checkChannels } from '../domain/rules/engine';
import { PROVINCES } from '../domain/rules/library';
import type { Product, ProvinceCode } from '../domain/types';
import { CHANNEL_LABELS } from '../domain/types';
import { volumeStatus } from '../domain/volume';
import { money, RuleLink, Section } from './common';
import { Disclaimer } from './Disclaimer';

interface Props {
  products: Product[];
  province: ProvinceCode;
  entitlements: Entitlements;
  onAdd: () => void;
  onAddSample: () => void;
}

export function ProductList({ products, province, entitlements, onAdd, onAddSample }: Props) {
  const pro = isPro(entitlements);
  const canAdd = canAddProduct(entitlements, products.length);
  const volume = volumeStatus(products, province);

  const exportCsv = () => {
    const blob = new Blob([productsToCsv(products)], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'cottage-pricing-products.csv' });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="toolbar">
        <h1>Your products</h1>
        <div className="toolbar-actions">
          {pro ? <button onClick={exportCsv} disabled={!products.length}>Export CSV</button> : <a className="button ghost" href="#/upgrade">Export CSV <span className="pro-tag">Pro</span></a>}
          {canAdd ? <button className="primary" onClick={onAdd}>+ New product</button> : <a className="button primary" href="#/upgrade">Unlock unlimited products</a>}
        </div>
      </div>
      {!pro && <p className="muted">Free plan: {products.length} of {FREE_PRODUCT_LIMIT} products used.</p>}

      {products.length === 0 ? (
        <div className="empty card">
          <h2>Price your first product</h2>
          <p>Add a recipe's ingredients, packaging and time. You'll get a cost per unit, a suggested price and where you're allowed to sell it in {PROVINCES[province].name}.</p>
          <div className="toolbar-actions">
            <button className="primary" onClick={onAdd}>Start from scratch</button>
            <button onClick={onAddSample}>Try an example: chocolate chip cookies</button>
          </div>
        </div>
      ) : (
        <div className="product-cards">
          {products.map((p) => {
            const c = costProduct(p);
            const r = assessRisk(p);
            const ch = checkChannels(p, province);
            return (
              <a key={p.id} className="card product-card" href={`#/p/${p.id}`}>
                <div className="product-card-head">
                  <h3>{p.name}</h3>
                  <span className={`badge ${r.lowerRisk ? 'badge-allowed' : 'badge-blocked'}`}>{r.lowerRisk ? 'Lower-risk' : 'Not lower-risk'}</span>
                </div>
                <div className="product-card-nums">
                  <div><small>Cost</small><strong>{money(c.costPerUnit)}</strong></div>
                  <div><small>Price</small><strong>{money(c.suggestedPrice)}</strong></div>
                  <div><small>Profit / month</small><strong>{money(c.profitPerUnit * p.unitsPerMonth)}</strong></div>
                </div>
                <div className="pills">
                  {ch.map((x) => <span key={x.channel} className={`pill pill-${x.outcome}`} title={x.outcome}>{CHANNEL_LABELS[x.channel]}</span>)}
                </div>
              </a>
            );
          })}
        </div>
      )}

      {volume.capKg !== null && (
        <Section title="Monthly volume">
          <p>
            {volume.totalKg.toFixed(1)} kg of {volume.capKg} kg per month (<RuleLink rule={volume.cap!} />)
          </p>
          <div className={`meter meter-${volume.level}`}><div style={{ width: `${Math.min(100, (volume.used ?? 0) * 100)}%` }} /></div>
          {volume.level === 'over' && <p className="warn">Over the monthly cap. Cut production or move some products to a licensed kitchen.</p>}
          {volume.level === 'near' && <p className="warn">Within 20% of the monthly cap.</p>}
        </Section>
      )}
      {products.length > 0 && <Disclaimer province={province} />}
    </div>
  );
}

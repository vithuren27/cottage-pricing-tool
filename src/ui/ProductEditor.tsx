import { useMemo } from 'react';
import { costProduct, ingredientCost, marginAtPrice, simulatePrices } from '../domain/costing';
import { ALLERGEN_KEYS, ALLERGENS, buildLabel, suggestAllergens } from '../domain/labels';
import { FREE_PRODUCT_LIMIT, isPro, type Entitlements } from '../domain/plan';
import { assessRisk, RISK_QUESTIONS } from '../domain/risk';
import { checkChannels } from '../domain/rules/engine';
import { PROVINCES, ruleById } from '../domain/rules/library';
import type { Allergen, Business, Ingredient, PackagingItem, Product, ProductCategory, ProvinceCode, Unit } from '../domain/types';
import { CHANNEL_LABELS } from '../domain/types';
import { compatible, UNITS } from '../domain/units';
import { kgPerMonth } from '../domain/volume';
import { uid } from '../store';
import { money, NumberInput, OutcomeBadge, pct, RuleLink, RuleStatus, Section } from './common';
import { Disclaimer } from './Disclaimer';

interface Props {
  product: Product;
  province: ProvinceCode;
  business: Business;
  entitlements: Entitlements;
  onChange: (p: Product) => void;
  onDelete: () => void;
  onBack: () => void;
}

const CATEGORIES: Record<ProductCategory, string> = {
  baked: 'Baked goods',
  jam_preserve: 'Jam, jelly or preserve',
  candy_confection: 'Candy or confection',
  other: 'Other',
};

export function ProductEditor({ product: p, province, business, entitlements, onChange, onDelete, onBack }: Props) {
  const set = <K extends keyof Product>(k: K, v: Product[K]) => onChange({ ...p, [k]: v, updatedAt: new Date().toISOString() });
  const cost = useMemo(() => costProduct(p), [p]);
  const risk = useMemo(() => assessRisk(p), [p]);
  const channels = useMemo(() => checkChannels(p, province), [p, province]);
  const label = useMemo(() => buildLabel(p, business, province), [p, business, province]);
  const pro = isPro(entitlements);

  const setIng = (id: string, patch: Partial<Ingredient>) =>
    set('ingredients', p.ingredients.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const setPack = (id: string, patch: Partial<PackagingItem>) =>
    set('packaging', p.packaging.map((k) => (k.id === id ? { ...k, ...patch } : k)));

  return (
    <div className="editor">
      <div className="toolbar">
        <button className="link" onClick={onBack}>← All products</button>
        <button className="danger" onClick={() => confirm(`Delete "${p.name}"?`) && onDelete()}>Delete</button>
      </div>

      <div className="editor-grid">
        <div className="col-main">
          <Section title="Product">
            <div className="form-grid">
              <label>Name<input value={p.name} onChange={(e) => set('name', e.target.value)} /></label>
              <label>Name in French<input value={p.nameFr ?? ''} placeholder="Nom en français" onChange={(e) => set('nameFr', e.target.value)} /></label>
              <label>Category
                <select value={p.category} onChange={(e) => set('category', e.target.value as ProductCategory)}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label>Net quantity per unit
                <span className="inline">
                  <NumberInput value={p.netQuantity} onChange={(n) => set('netQuantity', n)} label="Net quantity" />
                  <select value={p.netQuantityUnit} onChange={(e) => set('netQuantityUnit', e.target.value as 'g' | 'ml')}>
                    <option value="g">g</option><option value="ml">mL</option>
                  </select>
                </span>
              </label>
              <label>Units per batch<NumberInput value={p.batchYield} min={1} onChange={(n) => set('batchYield', n)} /></label>
              <label>Units sold per month<NumberInput value={p.unitsPerMonth} onChange={(n) => set('unitsPerMonth', n)} /></label>
            </div>
          </Section>

          <Section title="Ingredients (per batch)">
            <table className="grid">
              <thead><tr><th>Ingredient</th><th>Paid</th><th>For</th><th>Batch uses</th><th>Cost</th><th></th></tr></thead>
              <tbody>
                {p.ingredients.map((i) => {
                  const bad = !compatible(i.usedUnit, i.purchaseUnit);
                  const c = bad ? null : ingredientCost(i);
                  return (
                    <tr key={i.id}>
                      <td>
                        <input value={i.name} placeholder="e.g. All-purpose flour" onChange={(e) => setIng(i.id, { name: e.target.value })}
                          onBlur={(e) => { if (!i.allergens.length) setIng(i.id, { allergens: suggestAllergens(e.target.value) }); }} />
                        <input className="sub" value={i.nameFr ?? ''} placeholder="French name" onChange={(e) => setIng(i.id, { nameFr: e.target.value })} />
                        <AllergenPicker value={i.allergens} onChange={(a) => setIng(i.id, { allergens: a })} />
                      </td>
                      <td><NumberInput className="money" value={i.purchasePrice} onChange={(n) => setIng(i.id, { purchasePrice: n })} label="Price paid" /></td>
                      <td><QtyUnit qty={i.purchaseQty} unit={i.purchaseUnit} onChange={(q, u) => setIng(i.id, { purchaseQty: q, purchaseUnit: u })} /></td>
                      <td><QtyUnit qty={i.usedQty} unit={i.usedUnit} onChange={(q, u) => setIng(i.id, { usedQty: q, usedUnit: u })} invalid={bad} /></td>
                      <td className="num">{c === null ? <span className="warn" title="Units don't match">—</span> : money(c)}</td>
                      <td><button className="icon" aria-label="Remove ingredient" onClick={() => set('ingredients', p.ingredients.filter((x) => x.id !== i.id))}>×</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {cost.unitErrors.map((e) => <p key={e} className="warn">Units don't match, left out of the cost: {e}</p>)}
            <button onClick={() => set('ingredients', [...p.ingredients, { id: uid(), name: '', purchasePrice: 0, purchaseQty: 1, purchaseUnit: 'kg', usedQty: 0, usedUnit: 'g', allergens: [] }])}>+ Add ingredient</button>
          </Section>

          <Section title="Packaging (per unit)">
            <table className="grid">
              <thead><tr><th>Item</th><th>Cost each</th><th>Per unit</th><th>Cost</th><th></th></tr></thead>
              <tbody>
                {p.packaging.map((k) => (
                  <tr key={k.id}>
                    <td><input value={k.name} placeholder="Jar, lid, box, label…" onChange={(e) => setPack(k.id, { name: e.target.value })} /></td>
                    <td><NumberInput className="money" value={k.costEach} onChange={(n) => setPack(k.id, { costEach: n })} /></td>
                    <td><NumberInput value={k.perUnit} onChange={(n) => setPack(k.id, { perUnit: n })} /></td>
                    <td className="num">{money(k.costEach * k.perUnit)}</td>
                    <td><button className="icon" aria-label="Remove packaging" onClick={() => set('packaging', p.packaging.filter((x) => x.id !== k.id))}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={() => set('packaging', [...p.packaging, { id: uid(), name: '', costEach: 0, perUnit: 1 }])}>+ Add packaging</button>
          </Section>

          <Section title="Labour and overhead (per batch)">
            <div className="form-grid">
              <label>Minutes of work<NumberInput value={p.labourMinutesPerBatch} onChange={(n) => set('labourMinutesPerBatch', n)} /></label>
              <label>Your hourly rate ($)<NumberInput value={p.hourlyRate} onChange={(n) => set('hourlyRate', n)} /></label>
              <label>Overhead ($): power, gas, equipment wear<NumberInput value={p.overheadPerBatch} onChange={(n) => set('overheadPerBatch', n)} /></label>
            </div>
          </Section>

          <Section title="Lower-risk check">
            <ul className="checks">
              {RISK_QUESTIONS.filter((q) => q.key !== 'isAcidifiedOrHighSugar' || p.category === 'jam_preserve').map((q) => (
                <li key={q.key}>
                  <label className="check">
                    <input type="checkbox" checked={p.risk[q.key]} onChange={(e) => set('risk', { ...p.risk, [q.key]: e.target.checked })} />
                    {q.label}
                  </label>
                </li>
              ))}
            </ul>
            <div className={`risk-verdict ${risk.lowerRisk ? 'ok' : 'bad'}`}>
              <strong>{risk.lowerRisk ? 'Lower-risk' : 'Not lower-risk'}</strong>
              {risk.blockedFromHome && <span> · Blocked from home sales: needs temperature control.</span>}
              {risk.reasons.length > 0 && <ul>{risk.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
            </div>
          </Section>
        </div>

        <div className="col-side">
          <Section title="Price">
            <dl className="totals">
              <dt>Ingredients per batch</dt><dd>{money(cost.ingredientsPerBatch)}</dd>
              <dt>Labour per batch</dt><dd>{money(cost.labourPerBatch)}</dd>
              <dt>Overhead per batch</dt><dd>{money(cost.overheadPerBatch)}</dd>
              <dt>Packaging per unit</dt><dd>{money(cost.packagingPerUnit)}</dd>
              <dt className="strong">Cost per unit</dt><dd className="strong">{money(cost.costPerUnit)}</dd>
            </dl>
            <label className="margin">Target margin: <strong>{pct(p.targetMargin)}</strong>
              <input type="range" min={0} max={0.8} step={0.05} value={p.targetMargin} onChange={(e) => set('targetMargin', Number(e.target.value))} />
            </label>
            <div className="price-hero">
              <span>Suggested price</span>
              <strong>{money(cost.suggestedPrice)}</strong>
              <small>{money(cost.profitPerUnit)} profit per unit · {pct(marginAtPrice(cost.costPerUnit, cost.suggestedPrice))} margin</small>
            </div>
            <p className="muted">Monthly profit at {p.unitsPerMonth} units: <strong>{money(cost.profitPerUnit * p.unitsPerMonth)}</strong>, after paying yourself {money(p.hourlyRate)}/h.</p>
          </Section>

          <Section title="Price simulation" aside={!pro && <span className="pro-tag">Pro</span>}>
            {pro ? (
              <table className="grid compact">
                <thead><tr><th>Price</th><th>Margin</th><th>Profit / month</th></tr></thead>
                <tbody>
                  {simulatePrices(p).map((s) => (
                    <tr key={s.price} className={s.price === cost.suggestedPrice ? 'hl' : ''}>
                      <td>{money(s.price)}</td><td>{pct(s.margin)}</td><td className={s.monthlyProfit < 0 ? 'warn' : ''}>{money(s.monthlyProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">See your monthly profit at different prices. <a href="#/upgrade">Unlock {PROVINCES[province].name}</a>.</p>
            )}
          </Section>

          <Section title={`Where you can sell in ${PROVINCES[province].name}`}>
            <ul className="channels">
              {channels.map((c) => (
                <li key={c.channel}>
                  <div className="channel-head"><span>{CHANNEL_LABELS[c.channel]}</span><OutcomeBadge outcome={c.outcome} /></div>
                  {c.rules.length > 0 && (
                    <ul className="rule-refs">
                      {c.rules.map((r) => (
                        <li key={r.id}><RuleLink rule={r} /> {r.title} <RuleStatus rule={r} /></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <p className="muted">Volume: about {kgPerMonth(p).toFixed(1)} kg per month.</p>
            <Disclaimer province={province} />
          </Section>

          <Section title="Label">
            <div className={`label-preview ${pro ? '' : 'free'}`} id="label-print">
              {label.panels.map((panel) => (
                <div key={panel.lang} lang={panel.lang} className="label-panel">
                  <div className="label-name">{panel.productName}</div>
                  <div><strong>{panel.ingredientsHeading}{panel.lang === 'fr' ? ' : ' : ': '}</strong>{panel.ingredients || '—'}</div>
                  {panel.contains && <div className="label-contains">{panel.contains}</div>}
                </div>
              ))}
              <div className="label-net">{label.panels[0].netQuantity}</div>
              <div className="label-biz">{label.businessName || 'Business name'}<br />{label.businessAddress || 'Business address'}</div>
              {!pro && <div className="label-footer">Made with Cottage Pricing (free)</div>}
            </div>
            {label.warnings.length > 0 && <ul className="warn-list">{label.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            <button onClick={() => window.print()}>Print label</button>
            <p className="muted small">
              Based on {label.ruleIds.map((id) => ruleById(id)!).map((r, i) => <span key={r.id}>{i > 0 && ', '}<RuleLink rule={r} /></span>)}.
              {!pro && ` Free labels carry a small footer. Free plan: up to ${FREE_PRODUCT_LIMIT} products.`}
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}

function QtyUnit({ qty, unit, onChange, invalid }: { qty: number; unit: Unit; onChange: (q: number, u: Unit) => void; invalid?: boolean }) {
  return (
    <span className={`inline ${invalid ? 'invalid' : ''}`}>
      <NumberInput className="qty" value={qty} onChange={(q) => onChange(q, unit)} label="Quantity" />
      <select value={unit} onChange={(e) => onChange(qty, e.target.value as Unit)} aria-label="Unit">
        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
      </select>
    </span>
  );
}

function AllergenPicker({ value, onChange }: { value: Allergen[]; onChange: (a: Allergen[]) => void }) {
  return (
    <details className="allergens">
      <summary>{value.length ? `Allergens: ${value.map((a) => ALLERGENS[a].en).join(', ')}` : 'Allergens: none'}</summary>
      <div className="allergen-grid">
        {ALLERGEN_KEYS.map((a) => (
          <label key={a} className="check">
            <input type="checkbox" checked={value.includes(a)} onChange={(e) => onChange(e.target.checked ? [...value, a] : value.filter((x) => x !== a))} />
            {ALLERGENS[a].en}
          </label>
        ))}
      </div>
    </details>
  );
}

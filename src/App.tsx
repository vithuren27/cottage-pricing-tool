import { useEffect, useState } from 'react';
import { canAddProduct } from './domain/plan';
import { PROVINCES } from './domain/rules/library';
import type { ProvinceCode } from './domain/types';
import { newProduct, sampleProduct, useAppState } from './store';
import { ProductEditor } from './ui/ProductEditor';
import { ProductList } from './ui/ProductList';
import { RulesPage } from './ui/RulesPage';
import { SettingsPage } from './ui/SettingsPage';
import { UpgradePage } from './ui/UpgradePage';

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return hash.replace(/^#/, '') || '/';
}

// Provinces still being built can be previewed with ?preview in the URL.
const PREVIEW = new URLSearchParams(location.search).has('preview');

export default function App() {
  const [state, update] = useAppState();
  const route = useHash();
  const [, section, id] = route.split('/');

  const add = (sample: boolean) => {
    if (!canAddProduct(state.entitlements, state.products.length)) { location.hash = '/upgrade'; return; }
    const p = sample ? sampleProduct() : newProduct();
    update((s) => ({ ...s, products: [...s.products, p] }));
    location.hash = `/p/${p.id}`;
  };

  const product = section === 'p' ? state.products.find((p) => p.id === id) : undefined;

  let page;
  if (product) {
    page = (
      <ProductEditor
        product={product}
        province={state.province}
        business={state.business}
        entitlements={state.entitlements}
        onChange={(np) => update((s) => ({ ...s, products: s.products.map((x) => (x.id === np.id ? np : x)) }))}
        onDelete={() => { update((s) => ({ ...s, products: s.products.filter((x) => x.id !== product.id) })); location.hash = '/'; }}
        onBack={() => (location.hash = '/')}
      />
    );
  } else if (section === 'rules') {
    page = <RulesPage focus={id} province={state.province} />;
  } else if (section === 'settings') {
    page = <SettingsPage business={state.business} onChange={(b) => update((s) => ({ ...s, business: b }))} />;
  } else if (section === 'upgrade') {
    page = (
      <UpgradePage
        unlocked={state.entitlements.unlocked}
        onUnlock={(codes, key) =>
          update((s) => ({
            ...s,
            entitlements: { unlocked: [...new Set([...s.entitlements.unlocked, ...codes])] },
            licenseKeys: [...new Set([...s.licenseKeys, key])],
          }))
        }
      />
    );
  } else {
    page = <ProductList products={state.products} province={state.province} entitlements={state.entitlements} onAdd={() => add(false)} onAddSample={() => add(true)} />;
  }

  const nav = (href: string, label: string, active: boolean) => <a href={href} className={active ? 'active' : ''}>{label}</a>;

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">Cottage Pricing</a>
        <nav>
          {nav('#/', 'Products', !section || section === 'p')}
          {nav('#/rules', 'Rules', section === 'rules')}
          {nav('#/settings', 'Settings', section === 'settings')}
          {nav('#/upgrade', 'Pricing', section === 'upgrade')}
        </nav>
        <label className="province">
          <span className="sr-only">Province</span>
          <select value={state.province} onChange={(e) => update((s) => ({ ...s, province: e.target.value as ProvinceCode }))}>
            {Object.values(PROVINCES).map((p) => (
              <option key={p.code} value={p.code} disabled={p.status !== 'live' && !PREVIEW}>
                {p.name}{p.status !== 'live' ? ' (coming soon)' : ''}
              </option>
            ))}
          </select>
        </label>
      </header>
      {PROVINCES[state.province].status !== 'live' && (
        <div className="banner">Preview: {PROVINCES[state.province].name} rules are drafts and not yet verified.</div>
      )}
      <main>{page}</main>
    </div>
  );
}

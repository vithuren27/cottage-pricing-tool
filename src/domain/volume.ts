import { rulesFor } from './rules/library';
import type { Rule } from './rules/types';
import type { Product, ProvinceCode } from './types';

export function kgPerMonth(p: Pick<Product, 'netQuantity' | 'unitsPerMonth'>): number {
  // ml are counted as grams: close enough for jams, syrups and sauces (density ≈ 1).
  return (p.netQuantity * p.unitsPerMonth) / 1000;
}

export interface VolumeStatus {
  totalKg: number;
  perProduct: { id: string; name: string; kg: number }[];
  cap: Rule | null;
  capKg: number | null;
  /** Share of the cap used, 0–1+. null when the province has no cap. */
  used: number | null;
  level: 'none' | 'ok' | 'near' | 'over';
}

export function volumeStatus(products: Product[], province: ProvinceCode): VolumeStatus {
  const perProduct = products.map((p) => ({ id: p.id, name: p.name, kg: kgPerMonth(p) }));
  const totalKg = perProduct.reduce((s, p) => s + p.kg, 0);
  const cap = rulesFor(province).find((r) => r.kind === 'volume' && r.capKgPerMonth) ?? null;
  const capKg = cap?.capKgPerMonth ?? null;
  if (capKg === null) return { totalKg, perProduct, cap, capKg, used: null, level: 'none' };
  const used = totalKg / capKg;
  const level = used > 1 ? 'over' : used >= 0.8 ? 'near' : 'ok';
  return { totalKg, perProduct, cap, capKg, used, level };
}

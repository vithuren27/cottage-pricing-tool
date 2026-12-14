import { costProduct } from './costing';
import { assessRisk } from './risk';
import type { Product } from './types';
import { kgPerMonth } from './volume';

function cell(v: string | number): string {
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : v;
  // Quote anything with a delimiter, and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) && typeof v === 'string' ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function productsToCsv(products: Product[]): string {
  const head = ['Product', 'Units per batch', 'Cost per unit', 'Target margin', 'Suggested price', 'Profit per unit', 'Units per month', 'Kg per month', 'Lower-risk'];
  const rows = products.map((p) => {
    const c = costProduct(p);
    return [p.name, p.batchYield, c.costPerUnit, `${Math.round(p.targetMargin * 100)}%`, c.suggestedPrice, c.profitPerUnit, p.unitsPerMonth, kgPerMonth(p), assessRisk(p).lowerRisk ? 'Yes' : 'No'];
  });
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\n') + '\n';
}

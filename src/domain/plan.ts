import type { ProvinceCode } from './types';

/** Free tier: this many products, with costing, risk check and channel check. */
export const FREE_PRODUCT_LIMIT = 3;

/** One-time price per province, in CAD. */
export const PROVINCE_PRICE_CAD = 19;

export interface Entitlements {
  unlocked: ProvinceCode[];
}

export const isPro = (e: Entitlements) => e.unlocked.length > 0;

export function canAddProduct(e: Entitlements, productCount: number): boolean {
  return isPro(e) || productCount < FREE_PRODUCT_LIMIT;
}

/** Features a province unlock adds: unlimited products, CSV export, price simulations, clean labels. */
export const PRO_FEATURES = [
  'Unlimited products',
  'CSV export of every product, cost and price',
  'Price simulations: profit per month at different prices',
  'Labels without the free-tier footer',
  'Every rule update for that province, for life',
];

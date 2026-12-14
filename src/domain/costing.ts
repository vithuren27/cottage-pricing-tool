import type { Ingredient, Product } from './types';
import { compatible, convert } from './units';

export interface CostBreakdown {
  ingredientsPerBatch: number;
  packagingPerUnit: number;
  labourPerBatch: number;
  overheadPerBatch: number;
  costPerUnit: number;
  /** Price that hits the target margin, before rounding. */
  exactPrice: number;
  /** exactPrice rounded up to the nearest $0.25. */
  suggestedPrice: number;
  profitPerUnit: number;
  /** Ingredients whose units can't be converted; they are left out of the cost. */
  unitErrors: string[];
}

export function ingredientCost(ing: Ingredient): number {
  if (ing.purchaseQty <= 0 || !compatible(ing.usedUnit, ing.purchaseUnit)) return 0;
  const used = convert(ing.usedQty, ing.usedUnit, ing.purchaseUnit);
  return (ing.purchasePrice / ing.purchaseQty) * used;
}

export function roundUpTo(value: number, step: number): number {
  // Small epsilon so 4.25 stays 4.25 instead of floating up to 4.50.
  return Math.ceil(value / step - 1e-9) * step;
}

export function priceForMargin(cost: number, margin: number): number {
  const m = Math.min(Math.max(margin, 0), 0.95);
  return cost / (1 - m);
}

export function marginAtPrice(cost: number, price: number): number {
  return price > 0 ? (price - cost) / price : 0;
}

export function costProduct(p: Product): CostBreakdown {
  const unitErrors = p.ingredients
    .filter((i) => !compatible(i.usedUnit, i.purchaseUnit))
    .map((i) => `${i.name || 'Unnamed ingredient'}: bought in ${i.purchaseUnit}, used in ${i.usedUnit}`);

  const ingredientsPerBatch = p.ingredients.reduce((s, i) => s + ingredientCost(i), 0);
  const packagingPerUnit = p.packaging.reduce((s, k) => s + k.costEach * k.perUnit, 0);
  const labourPerBatch = (p.labourMinutesPerBatch / 60) * p.hourlyRate;
  const overheadPerBatch = p.overheadPerBatch;

  const yieldUnits = Math.max(p.batchYield, 1);
  const costPerUnit =
    (ingredientsPerBatch + labourPerBatch + overheadPerBatch) / yieldUnits + packagingPerUnit;

  const exactPrice = priceForMargin(costPerUnit, p.targetMargin);
  const suggestedPrice = roundUpTo(exactPrice, 0.25);

  return {
    ingredientsPerBatch,
    packagingPerUnit,
    labourPerBatch,
    overheadPerBatch,
    costPerUnit,
    exactPrice,
    suggestedPrice,
    profitPerUnit: suggestedPrice - costPerUnit,
    unitErrors,
  };
}

export interface PricePoint {
  price: number;
  margin: number;
  monthlyProfit: number;
}

/** Price simulation: profit per month at a range of prices around the suggestion. */
export function simulatePrices(p: Product, steps = [-1, -0.5, 0, 0.5, 1, 2]): PricePoint[] {
  const c = costProduct(p);
  return steps
    .map((d) => roundUpTo(Math.max(c.suggestedPrice + d, 0.25), 0.25))
    .filter((price, i, arr) => arr.indexOf(price) === i)
    .map((price) => ({
      price,
      margin: marginAtPrice(c.costPerUnit, price),
      monthlyProfit: (price - c.costPerUnit) * p.unitsPerMonth,
    }));
}

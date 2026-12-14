import type { Product, RiskProfile } from './types';

export interface RiskResult {
  lowerRisk: boolean;
  /** True when the product needs temperature control: never sold from a home kitchen here. */
  blockedFromHome: boolean;
  reasons: string[];
}

export const RISK_QUESTIONS: { key: keyof RiskProfile; label: string; makesHigherRisk: boolean }[] = [
  { key: 'needsRefrigeration', label: 'Needs refrigeration or other temperature control to stay safe', makesHigherRisk: true },
  { key: 'hasCreamCustardOrCheeseFilling', label: 'Has a cream, custard, whipped-cream or cream-cheese filling or topping', makesHigherRisk: true },
  { key: 'containsMeatFishOrPoultry', label: 'Contains meat, fish or poultry', makesHigherRisk: true },
  { key: 'isLowAcidCanned', label: 'Is a low-acid food sealed in a jar or can (e.g. canned vegetables, garlic in oil)', makesHigherRisk: true },
  { key: 'isAcidifiedOrHighSugar', label: 'Jam or preserve: follows a tested high-sugar or high-acid recipe', makesHigherRisk: false },
];

export function assessRisk(p: Pick<Product, 'risk' | 'category'>): RiskResult {
  const r = p.risk;
  const reasons: string[] = [];
  if (r.needsRefrigeration) reasons.push('Needs refrigeration or temperature control.');
  if (r.hasCreamCustardOrCheeseFilling) reasons.push('Cream, custard or cheese fillings support bacterial growth and need refrigeration.');
  if (r.containsMeatFishOrPoultry) reasons.push('Meat, fish and poultry are higher-risk foods.');
  if (r.isLowAcidCanned) reasons.push('Low-acid canned foods carry a botulism risk.');
  if (p.category === 'jam_preserve' && !r.isAcidifiedOrHighSugar) {
    reasons.push('Jams and preserves count as lower-risk only when made with a tested high-sugar or high-acid recipe.');
  }

  // Anything that must be kept cold is temperature-controlled by definition.
  const blockedFromHome = r.needsRefrigeration || r.hasCreamCustardOrCheeseFilling || r.containsMeatFishOrPoultry;

  return { lowerRisk: reasons.length === 0, blockedFromHome, reasons };
}

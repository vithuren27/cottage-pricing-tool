import { PROVINCES } from './rules/library';
import type { Allergen, Business, Ingredient, Product, ProvinceCode } from './types';
import { compatible, convert } from './units';

export const ALLERGENS: Record<Allergen, { en: string; fr: string; keywords: string[] }> = {
  peanuts: { en: 'peanuts', fr: 'arachides', keywords: ['peanut'] },
  tree_nuts: {
    en: 'tree nuts',
    fr: 'noix',
    keywords: ['almond', 'walnut', 'pecan', 'hazelnut', 'cashew', 'pistachio', 'macadamia', 'brazil nut', 'pine nut', 'praline', 'marzipan'],
  },
  sesame: { en: 'sesame', fr: 'sésame', keywords: ['sesame', 'tahini'] },
  milk: { en: 'milk', fr: 'lait', keywords: ['milk', 'butter', 'cream', 'cheese', 'yogurt', 'yoghurt', 'whey', 'buttermilk', 'ghee', 'casein'] },
  eggs: { en: 'eggs', fr: 'œufs', keywords: ['egg', 'meringue', 'mayonnaise'] },
  fish: { en: 'fish', fr: 'poisson', keywords: ['fish', 'anchov', 'salmon', 'tuna'] },
  crustaceans: { en: 'crustaceans', fr: 'crustacés', keywords: ['shrimp', 'crab', 'lobster', 'prawn'] },
  shellfish: { en: 'molluscs', fr: 'mollusques', keywords: ['clam', 'mussel', 'oyster', 'scallop', 'squid'] },
  soy: { en: 'soy', fr: 'soja', keywords: ['soy', 'soya', 'tofu', 'lecithin'] },
  wheat: { en: 'wheat', fr: 'blé', keywords: ['wheat', 'flour', 'semolina', 'spelt', 'durum', 'triticale'] },
  // Wheat is declared on its own; this covers the other gluten sources.
  gluten: { en: 'gluten (barley, oats or rye)', fr: 'gluten (orge, avoine ou seigle)', keywords: ['barley', 'rye', 'oat', 'malt'] },
  mustard: { en: 'mustard', fr: 'moutarde', keywords: ['mustard'] },
  sulphites: { en: 'sulphites', fr: 'sulfites', keywords: ['sulphite', 'sulfite', 'metabisulphite', 'dried apricot', 'wine'] },
};

export const ALLERGEN_KEYS = Object.keys(ALLERGENS) as Allergen[];

/** Suggest allergens from an ingredient name. A suggestion, not a guarantee. */
export function suggestAllergens(name: string): Allergen[] {
  const n = name.toLowerCase();
  // "Gluten-free flour" and "almond flour" shouldn't be flagged as wheat.
  const glutenFree = n.includes('gluten-free') || n.includes('gluten free');
  const nutFlour = /(almond|coconut|rice|corn|chickpea|buckwheat|tapioca|potato)\s+flour/.test(n);
  return ALLERGEN_KEYS.filter((a) => {
    if (a === 'wheat' && (glutenFree || nutFlour)) return false;
    if (a === 'gluten' && glutenFree) return false;
    // "Peanut butter" and "cocoa butter" aren't dairy.
    if (a === 'milk' && /(peanut|cocoa|almond|nut|apple|shea)\s+butter/.test(n)) return false;
    return ALLERGENS[a].keywords.some((k) => n.includes(k));
  });
}

/** Rough weight of one batch's use of an ingredient, for ordering the ingredient list. */
function gramsUsed(i: Ingredient): number {
  if (compatible(i.usedUnit, 'g')) return convert(i.usedQty, i.usedUnit, 'g');
  if (compatible(i.usedUnit, 'ml')) return convert(i.usedQty, i.usedUnit, 'ml');
  return i.usedQty * 50; // "each": assume ~50 g (one large egg).
}

export interface LabelPanel {
  lang: 'en' | 'fr';
  productName: string;
  ingredientsHeading: string;
  ingredients: string;
  contains: string | null;
  netQuantity: string;
}

export interface Label {
  panels: LabelPanel[];
  businessName: string;
  businessAddress: string;
  warnings: string[];
  ruleIds: string[];
}

export function buildLabel(product: Product, business: Business, province: ProvinceCode): Label {
  const warnings: string[] = [];
  const sorted = [...product.ingredients].sort((a, b) => gramsUsed(b) - gramsUsed(a));
  const allergens = ALLERGEN_KEYS.filter((a) => sorted.some((i) => i.allergens.includes(a)));

  if (!product.nameFr) warnings.push('Add a French product name.');
  const missingFr = sorted.filter((i) => !i.nameFr).map((i) => i.name);
  if (missingFr.length) warnings.push(`Add French names for: ${missingFr.join(', ')}.`);
  if (!business.name || !business.address) warnings.push('Add your business name and address in Settings.');
  if (!product.netQuantity) warnings.push('Add the net quantity of one unit.');
  if (sorted.some((i) => i.usedUnit === 'each')) {
    warnings.push('Ingredients counted by "each" are estimated at 50 g for ordering. Check the order: heaviest ingredient first.');
  }

  const qty = `${formatQty(product.netQuantity)} ${product.netQuantityUnit === 'ml' ? 'mL' : 'g'}`;
  const en: LabelPanel = {
    lang: 'en',
    productName: product.name,
    ingredientsHeading: 'Ingredients',
    ingredients: sorted.map((i) => i.name).join(', '),
    contains: allergens.length ? `Contains: ${allergens.map((a) => ALLERGENS[a].en).join(', ')}.` : null,
    netQuantity: qty,
  };
  const fr: LabelPanel = {
    lang: 'fr',
    productName: product.nameFr || product.name,
    ingredientsHeading: 'Ingrédients',
    ingredients: sorted.map((i) => i.nameFr || i.name).join(', '),
    contains: allergens.length ? `Contient : ${allergens.map((a) => ALLERGENS[a].fr).join(', ')}.` : null,
    netQuantity: qty,
  };

  const frenchFirst = PROVINCES[province].frenchFirst;
  const ruleIds = ['CA-LABEL-CORE', 'CA-LABEL-ALLERGENS', ...(frenchFirst ? ['QC-LABEL-FRENCH'] : [])];

  return {
    panels: frenchFirst ? [fr, en] : [en, fr],
    businessName: business.name,
    businessAddress: business.address,
    warnings,
    ruleIds,
  };
}

function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

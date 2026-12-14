import type { Product } from '../types';

export function jam(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Strawberry Jam',
    nameFr: 'Confiture de fraises',
    category: 'jam_preserve',
    ingredients: [
      { id: 'i1', name: 'Strawberries', nameFr: 'Fraises', purchasePrice: 12, purchaseQty: 2, purchaseUnit: 'kg', usedQty: 1000, usedUnit: 'g', allergens: [] },
      { id: 'i2', name: 'Sugar', nameFr: 'Sucre', purchasePrice: 4, purchaseQty: 2, purchaseUnit: 'kg', usedQty: 800, usedUnit: 'g', allergens: [] },
      { id: 'i3', name: 'Lemon juice', nameFr: 'Jus de citron', purchasePrice: 3, purchaseQty: 500, purchaseUnit: 'ml', usedQty: 50, usedUnit: 'ml', allergens: [] },
    ],
    packaging: [
      { id: 'k1', name: 'Jar and lid', costEach: 1.2, perUnit: 1 },
      { id: 'k2', name: 'Label', costEach: 0.1, perUnit: 1 },
    ],
    batchYield: 8,
    labourMinutesPerBatch: 90,
    hourlyRate: 20,
    overheadPerBatch: 4,
    targetMargin: 0.4,
    netQuantity: 250,
    netQuantityUnit: 'ml',
    unitsPerMonth: 40,
    risk: {
      needsRefrigeration: false,
      hasCreamCustardOrCheeseFilling: false,
      containsMeatFishOrPoultry: false,
      isLowAcidCanned: false,
      isAcidifiedOrHighSugar: true,
    },
    updatedAt: '2026-12-14T00:00:00Z',
    ...overrides,
  };
}

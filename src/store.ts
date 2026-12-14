import { useCallback, useEffect, useState } from 'react';
import type { Entitlements } from './domain/plan';
import type { Business, Product, ProvinceCode } from './domain/types';

export interface AppState {
  version: 1;
  province: ProvinceCode;
  business: Business;
  products: Product[];
  entitlements: Entitlements;
  licenseKeys: string[];
}

const KEY = 'cottage-pricing:v1';

export const initialState: AppState = {
  version: 1,
  province: 'ON',
  business: { name: '', address: '' },
  products: [],
  entitlements: { unlocked: [] },
  licenseKeys: [],
};

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as AppState;
    return parsed.version === 1 ? { ...initialState, ...parsed } : initialState;
  } catch {
    return initialState;
  }
}

/** All data lives in this browser. Nothing is sent to a server. */
export function useAppState() {
  const [state, setState] = useState<AppState>(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  const update = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);
  return [state, update] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function newProduct(): Product {
  return {
    id: uid(),
    name: 'New product',
    category: 'baked',
    ingredients: [],
    packaging: [],
    batchYield: 12,
    labourMinutesPerBatch: 60,
    hourlyRate: 20,
    overheadPerBatch: 2,
    targetMargin: 0.4,
    netQuantity: 100,
    netQuantityUnit: 'g',
    unitsPerMonth: 20,
    risk: {
      needsRefrigeration: false,
      hasCreamCustardOrCheeseFilling: false,
      containsMeatFishOrPoultry: false,
      isLowAcidCanned: false,
      isAcidifiedOrHighSugar: false,
    },
    updatedAt: new Date().toISOString(),
  };
}

/** A filled-in example so a new user sees the whole flow at once. */
export function sampleProduct(): Product {
  const p = newProduct();
  return {
    ...p,
    name: 'Chocolate chip cookies (dozen)',
    nameFr: 'Biscuits aux brisures de chocolat (douzaine)',
    category: 'baked',
    batchYield: 4,
    labourMinutesPerBatch: 75,
    netQuantity: 480,
    unitsPerMonth: 30,
    ingredients: [
      { id: uid(), name: 'All-purpose flour', nameFr: 'Farine tout usage', purchasePrice: 6.99, purchaseQty: 2.5, purchaseUnit: 'kg', usedQty: 560, usedUnit: 'g', allergens: ['wheat'] },
      { id: uid(), name: 'Semi-sweet chocolate chips', nameFr: 'Brisures de chocolat mi-sucré', purchasePrice: 5.49, purchaseQty: 300, purchaseUnit: 'g', usedQty: 450, usedUnit: 'g', allergens: ['soy', 'milk'] },
      { id: uid(), name: 'Butter', nameFr: 'Beurre', purchasePrice: 6.49, purchaseQty: 454, purchaseUnit: 'g', usedQty: 454, usedUnit: 'g', allergens: ['milk'] },
      { id: uid(), name: 'Brown sugar', nameFr: 'Cassonade', purchasePrice: 3.99, purchaseQty: 1, purchaseUnit: 'kg', usedQty: 400, usedUnit: 'g', allergens: [] },
      { id: uid(), name: 'Eggs', nameFr: 'Œufs', purchasePrice: 4.49, purchaseQty: 12, purchaseUnit: 'each', usedQty: 4, usedUnit: 'each', allergens: ['eggs'] },
    ],
    packaging: [
      { id: uid(), name: 'Kraft box', costEach: 0.85, perUnit: 1 },
      { id: uid(), name: 'Printed label', costEach: 0.12, perUnit: 1 },
    ],
  };
}

export type ProvinceCode = 'ON' | 'AB' | 'QC' | 'BC';

export type Unit = 'g' | 'kg' | 'lb' | 'oz' | 'ml' | 'L' | 'each';

export type Allergen =
  | 'peanuts'
  | 'tree_nuts'
  | 'sesame'
  | 'milk'
  | 'eggs'
  | 'fish'
  | 'crustaceans'
  | 'shellfish'
  | 'soy'
  | 'wheat'
  | 'gluten'
  | 'mustard'
  | 'sulphites';

export interface Ingredient {
  id: string;
  name: string;
  nameFr?: string;
  /** What you paid for a package of this ingredient. */
  purchasePrice: number;
  purchaseQty: number;
  purchaseUnit: Unit;
  /** How much of it one batch uses. */
  usedQty: number;
  usedUnit: Unit;
  allergens: Allergen[];
}

export interface PackagingItem {
  id: string;
  name: string;
  /** Cost of one piece (jar, lid, box, label, bag). */
  costEach: number;
  /** Pieces used for each sellable unit. */
  perUnit: number;
}

/** Answers that decide whether a product is lower-risk. */
export interface RiskProfile {
  needsRefrigeration: boolean;
  hasCreamCustardOrCheeseFilling: boolean;
  containsMeatFishOrPoultry: boolean;
  isLowAcidCanned: boolean;
  /** Jams/preserves: tested pH at or below 4.6, or a tested high-sugar recipe. */
  isAcidifiedOrHighSugar: boolean;
}

export type ProductCategory = 'baked' | 'jam_preserve' | 'candy_confection' | 'other';

export interface Product {
  id: string;
  name: string;
  nameFr?: string;
  category: ProductCategory;
  ingredients: Ingredient[];
  packaging: PackagingItem[];
  /** Sellable units one batch makes. */
  batchYield: number;
  labourMinutesPerBatch: number;
  hourlyRate: number;
  /** Rent, utilities, gas, equipment wear: a flat amount per batch. */
  overheadPerBatch: number;
  /** Target margin on price, 0–0.95 (0.4 = 40% of the price is profit). */
  targetMargin: number;
  /** Net quantity of one unit, in grams (or ml for liquids). */
  netQuantity: number;
  netQuantityUnit: 'g' | 'ml';
  unitsPerMonth: number;
  risk: RiskProfile;
  updatedAt: string;
}

export interface Business {
  name: string;
  address: string;
}

export type Channel = 'home' | 'online' | 'market' | 'event';

export const CHANNELS: Channel[] = ['home', 'online', 'market', 'event'];

export const CHANNEL_LABELS: Record<Channel, string> = {
  home: 'From home',
  online: 'Online',
  market: "Farmers' market",
  event: 'Special event',
};

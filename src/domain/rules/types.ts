import type { Channel, ProvinceCode } from '../types';

/** Which products a rule applies to. */
export type RuleCondition = 'any' | 'lowerRisk' | 'higherRisk' | 'tempControlled';

export type Outcome = 'allowed' | 'conditional' | 'blocked' | 'unknown';

export interface RuleSource {
  name: string;
  /** null when the exact page hasn't been confirmed yet. */
  url: string | null;
}

export interface Rule {
  id: string;
  /** 'CA' marks a federal rule that applies in every province. */
  jurisdiction: ProvinceCode | 'CA';
  kind: 'channel' | 'label' | 'volume';
  title: string;
  /** Plain-language summary shown to the user. */
  summary: string;
  condition: RuleCondition;
  channels: Channel[];
  outcome: Exclude<Outcome, 'unknown'>;
  /** Monthly production cap in kg, for volume rules. */
  capKgPerMonth?: number;
  source: RuleSource;
  /** ISO date someone last read the source and confirmed the summary. null = never confirmed. */
  lastChecked: string | null;
}

export interface ProvinceInfo {
  code: ProvinceCode;
  name: string;
  nameFr: string;
  /** Live for users, or still being built (see the build order in the README). */
  status: 'live' | 'coming_soon';
  /** Labels print with French first. */
  frenchFirst: boolean;
  healthContact: string;
  note?: string;
}

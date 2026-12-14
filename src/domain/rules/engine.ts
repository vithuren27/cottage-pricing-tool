import { assessRisk } from '../risk';
import type { Channel, Product, ProvinceCode } from '../types';
import { CHANNELS } from '../types';
import { rulesFor } from './library';
import type { Outcome, Rule } from './types';

export interface ChannelResult {
  channel: Channel;
  outcome: Outcome;
  rules: Rule[];
}

const SEVERITY: Record<Outcome, number> = { allowed: 0, conditional: 1, unknown: 2, blocked: 3 };

function matches(rule: Rule, lowerRisk: boolean, tempControlled: boolean): boolean {
  switch (rule.condition) {
    case 'any':
      return true;
    case 'lowerRisk':
      return lowerRisk;
    case 'higherRisk':
      // Temperature-controlled foods get their own, more specific rule.
      return !lowerRisk && !tempControlled;
    case 'tempControlled':
      return tempControlled;
  }
}

/**
 * Check one product in one province, channel by channel. The outcome for a channel is
 * the most severe of the rules that apply; a channel with no rule at all is "unknown",
 * never "allowed".
 */
export function checkChannels(product: Product, province: ProvinceCode): ChannelResult[] {
  const risk = assessRisk(product);
  const rules = rulesFor(province).filter((r) => r.kind === 'channel' || r.kind === 'volume');

  return CHANNELS.map((channel) => {
    const applying = rules.filter(
      (r) => r.channels.includes(channel) && matches(r, risk.lowerRisk, risk.blockedFromHome),
    );
    // Federal rules alone don't make a channel allowed: a provincial rule has to cover it.
    const provincial = applying.filter((r) => r.jurisdiction !== 'CA');
    let outcome: Outcome = provincial.length === 0 ? 'unknown' : 'allowed';
    for (const r of applying) {
      if (SEVERITY[r.outcome] > SEVERITY[outcome]) outcome = r.outcome;
    }
    // Sorted so the rule that decided the outcome comes first.
    applying.sort((a, b) => SEVERITY[b.outcome] - SEVERITY[a.outcome]);
    return { channel, outcome, rules: applying };
  });
}

export const OUTCOME_LABELS: Record<Outcome, string> = {
  allowed: 'Allowed',
  conditional: 'Allowed, with conditions',
  blocked: 'Not allowed',
  unknown: 'No rule found: ask your health unit',
};

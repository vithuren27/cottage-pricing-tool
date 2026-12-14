import type { ProvinceCode } from '../types';
import type { ProvinceInfo, Rule } from './types';

/**
 * The rules library. Every rule carries its jurisdiction, its source and the date
 * someone last confirmed it against that source. A rule with lastChecked = null has
 * NOT been confirmed: the app shows it as "needs verification" until someone reads
 * the source and records the date.
 */

const ON_REG = {
  name: 'Ontario Regulation 493/17: Food Premises (Health Protection and Promotion Act)',
  url: 'https://www.ontario.ca/laws/regulation/170493',
};
const SFCR = {
  name: 'Safe Food for Canadians Regulations (SOR/2018-108)',
  url: 'https://laws-lois.justice.gc.ca/eng/regulations/SOR-2018-108/',
};
const FDR = {
  name: 'Food and Drug Regulations (C.R.C., c. 870)',
  url: 'https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._870/',
};
const QC_MAPAQ = {
  name: 'Québec.ca: food permits (MAPAQ), help page',
  url: 'https://www.quebec.ca/entreprises-et-travailleurs-autonomes/industrie-bioalimentaire/permis-alimentaires/aide',
};
const QC_CHARTER = {
  name: 'Charter of the French Language (CQLR c C-11)',
  url: 'https://www.legisquebec.gouv.qc.ca/en/document/cs/C-11',
};

export const PROVINCES: Record<ProvinceCode, ProvinceInfo> = {
  ON: {
    code: 'ON',
    name: 'Ontario',
    nameFr: 'Ontario',
    status: 'live',
    frenchFirst: false,
    healthContact: 'your local public health unit',
  },
  AB: {
    code: 'AB',
    name: 'Alberta',
    nameFr: 'Alberta',
    status: 'coming_soon',
    frenchFirst: false,
    healthContact: 'Alberta Health Services environmental public health',
  },
  QC: {
    code: 'QC',
    name: 'Quebec',
    nameFr: 'Québec',
    status: 'coming_soon',
    frenchFirst: true,
    healthContact: 'the MAPAQ (ministère de l’Agriculture, des Pêcheries et de l’Alimentation)',
  },
  BC: {
    code: 'BC',
    name: 'British Columbia',
    nameFr: 'Colombie-Britannique',
    status: 'coming_soon',
    frenchFirst: false,
    healthContact: 'your regional health authority',
    note: 'Sources conflict in BC. Every result needs confirmation from your health authority.',
  },
};

export const RULES: Rule[] = [
  // ---------- Federal (all provinces) ----------
  {
    id: 'CA-INTERPROVINCIAL',
    jurisdiction: 'CA',
    kind: 'channel',
    title: 'Shipping to another province needs a federal licence',
    summary:
      'Food sent across a provincial border generally needs a Safe Food for Canadians licence from the CFIA. Keep online orders to pickup or delivery within your own province unless you hold one.',
    condition: 'any',
    channels: ['online'],
    outcome: 'conditional',
    source: SFCR,
    lastChecked: null,
  },
  {
    id: 'CA-LABEL-ALLERGENS',
    jurisdiction: 'CA',
    kind: 'label',
    title: 'Declare priority allergens',
    summary:
      'Prepackaged food must declare priority allergens, gluten sources and added sulphites, in the ingredient list or a "Contains" statement.',
    condition: 'any',
    channels: [],
    outcome: 'conditional',
    source: FDR,
    lastChecked: null,
  },
  {
    id: 'CA-LABEL-CORE',
    jurisdiction: 'CA',
    kind: 'label',
    title: 'Core label information in English and French',
    summary:
      'Prepackaged food labels show the common name, net quantity, ingredient list, and the name and address of the business responsible, in both official languages. Some exemptions exist for foods sold by the maker at markets and events; confirm before relying on one.',
    condition: 'any',
    channels: [],
    outcome: 'conditional',
    source: FDR,
    lastChecked: null,
  },

  // ---------- Ontario ----------
  {
    id: 'ON-TEMP-CONTROL',
    jurisdiction: 'ON',
    kind: 'channel',
    title: 'No temperature-controlled foods from a home kitchen',
    summary:
      'Foods that need refrigeration or other temperature control are not lower-risk. They must be made in a kitchen that meets all of the Food Premises Regulation, not a home kitchen.',
    condition: 'tempControlled',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'blocked',
    source: ON_REG,
    lastChecked: null,
  },
  {
    id: 'ON-HIGHER-RISK',
    jurisdiction: 'ON',
    kind: 'channel',
    title: 'Higher-risk foods need a full food premises',
    summary:
      'The home-kitchen exemptions cover lower-risk foods only. Anything else needs a kitchen that meets the full regulation, such as a commercial or commissary kitchen.',
    condition: 'higherRisk',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'blocked',
    source: ON_REG,
    lastChecked: null,
  },
  {
    id: 'ON-LOWER-RISK-HOME',
    jurisdiction: 'ON',
    kind: 'channel',
    title: 'Lower-risk foods can be sold from a home kitchen',
    summary:
      'A home-based business that makes only lower-risk foods (such as most baked goods, jams and preserves, and candy) is exempt from several Food Premises Regulation requirements. Tell your local public health unit before you start; it may inspect.',
    condition: 'lowerRisk',
    channels: ['home'],
    outcome: 'conditional',
    source: ON_REG,
    lastChecked: null,
  },
  {
    id: 'ON-LOWER-RISK-ONLINE',
    jurisdiction: 'ON',
    kind: 'channel',
    title: 'Online orders follow the home-kitchen rules',
    summary:
      'Taking orders online does not change the food rules: the product still has to be lower-risk and made under the home-kitchen exemption. Use pickup or delivery within Ontario.',
    condition: 'lowerRisk',
    channels: ['online'],
    outcome: 'conditional',
    source: ON_REG,
    lastChecked: null,
  },
  {
    id: 'ON-FARMERS-MARKET',
    jurisdiction: 'ON',
    kind: 'channel',
    title: "Farmers' markets accept lower-risk foods",
    summary:
      "Vendors selling lower-risk foods at a farmers' market are exempt from most Food Premises Regulation requirements. The market and the public health unit may still ask for your details.",
    condition: 'lowerRisk',
    channels: ['market'],
    outcome: 'conditional',
    source: ON_REG,
    lastChecked: null,
  },
  {
    id: 'ON-SPECIAL-EVENT',
    jurisdiction: 'ON',
    kind: 'channel',
    title: 'Special events: check with the organizer',
    summary:
      'Lower-risk foods can generally be sold at special events such as fairs and festivals. Organizers usually notify the public health unit and may need your vendor details in advance.',
    condition: 'lowerRisk',
    channels: ['event'],
    outcome: 'conditional',
    source: ON_REG,
    lastChecked: null,
  },

  // ---------- Quebec (coming soon) ----------
  {
    id: 'QC-VOLUME-CAP',
    jurisdiction: 'QC',
    kind: 'volume',
    title: 'Home kitchens are limited to 100 kg of food a month',
    summary: 'Home-kitchen production is capped at 100 kg of food per month.',
    condition: 'any',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'conditional',
    capKgPerMonth: 100,
    source: QC_MAPAQ,
    lastChecked: null,
  },
  {
    id: 'QC-DIRECT-SALE',
    jurisdiction: 'QC',
    kind: 'channel',
    title: 'Sell directly to consumers only',
    summary:
      'Home-kitchen food has to be sold directly to the consumer. Selling through shops, cafés or other resellers is not covered.',
    condition: 'lowerRisk',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'conditional',
    source: QC_MAPAQ,
    lastChecked: null,
  },
  {
    id: 'QC-TEMP-CONTROL',
    jurisdiction: 'QC',
    kind: 'channel',
    title: 'No temperature-controlled foods from a home kitchen',
    summary: 'Foods that need refrigeration or temperature control are blocked from home-kitchen sales in this app.',
    condition: 'tempControlled',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'blocked',
    source: QC_MAPAQ,
    lastChecked: null,
  },
  {
    id: 'QC-LABEL-FRENCH',
    jurisdiction: 'QC',
    kind: 'label',
    title: 'French comes first on Quebec labels',
    summary:
      'Product labels in Quebec must be in French. Another language may appear, but not more prominently than the French.',
    condition: 'any',
    channels: [],
    outcome: 'conditional',
    source: QC_CHARTER,
    lastChecked: null,
  },

  // ---------- Alberta (coming soon) ----------
  {
    id: 'AB-LOWER-RISK',
    jurisdiction: 'AB',
    kind: 'channel',
    title: 'Lower-risk home-prepared foods (draft)',
    summary:
      'Alberta’s rules are reported to be the most permissive of the four provinces for lower-risk home-prepared foods. Draft: not yet confirmed against the Food Regulation.',
    condition: 'lowerRisk',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'conditional',
    source: { name: 'Alberta Food Regulation (Public Health Act)', url: null },
    lastChecked: null,
  },
  {
    id: 'AB-TEMP-CONTROL',
    jurisdiction: 'AB',
    kind: 'channel',
    title: 'No temperature-controlled foods from a home kitchen',
    summary: 'Foods that need refrigeration or temperature control are blocked from home-kitchen sales in this app.',
    condition: 'tempControlled',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'blocked',
    source: { name: 'Alberta Food Regulation (Public Health Act)', url: null },
    lastChecked: null,
  },

  // ---------- British Columbia (coming soon) ----------
  {
    id: 'BC-HEALTH-AUTHORITY',
    jurisdiction: 'BC',
    kind: 'channel',
    title: 'Confirm with your health authority (draft)',
    summary:
      'BC sources conflict. Treat every lower-risk channel as unconfirmed until your regional health authority approves it.',
    condition: 'lowerRisk',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'conditional',
    source: { name: 'BC Food Premises Regulation and regional health authority guidance', url: null },
    lastChecked: null,
  },
  {
    id: 'BC-TEMP-CONTROL',
    jurisdiction: 'BC',
    kind: 'channel',
    title: 'No temperature-controlled foods from a home kitchen',
    summary: 'Foods that need refrigeration or temperature control are blocked from home-kitchen sales in this app.',
    condition: 'tempControlled',
    channels: ['home', 'online', 'market', 'event'],
    outcome: 'blocked',
    source: { name: 'BC Food Premises Regulation', url: null },
    lastChecked: null,
  },
];

export function rulesFor(province: ProvinceCode): Rule[] {
  return RULES.filter((r) => r.jurisdiction === province || r.jurisdiction === 'CA');
}

export function ruleById(id: string): Rule | undefined {
  return RULES.find((r) => r.id === id);
}

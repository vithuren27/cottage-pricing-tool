import { describe, expect, it } from 'vitest';
import { costProduct, ingredientCost, roundUpTo, simulatePrices } from '../costing';
import { productsToCsv } from '../csv';
import { buildLabel, suggestAllergens } from '../labels';
import { assessRisk } from '../risk';
import { checkChannels } from '../rules/engine';
import { PROVINCES, RULES } from '../rules/library';
import { convert } from '../units';
import { kgPerMonth, volumeStatus } from '../volume';
import { jam } from './fixtures';

describe('units', () => {
  it('converts within a dimension', () => {
    expect(convert(1, 'kg', 'g')).toBe(1000);
    expect(convert(1, 'lb', 'g')).toBeCloseTo(453.59, 2);
  });
  it('refuses to convert mass to volume', () => {
    expect(() => convert(1, 'kg', 'ml')).toThrow();
  });
});

describe('costing', () => {
  it('costs an ingredient by the share of the package used', () => {
    expect(ingredientCost(jam().ingredients[0])).toBeCloseTo(6); // 1 kg of a $12 / 2 kg pack
  });

  it('rolls ingredients, labour, overhead and packaging into cost per unit', () => {
    const c = costProduct(jam());
    // ingredients 6 + 1.6 + 0.3 = 7.9; labour 30; overhead 4 → 41.9 / 8 = 5.2375; + 1.30 packaging
    expect(c.ingredientsPerBatch).toBeCloseTo(7.9);
    expect(c.labourPerBatch).toBe(30);
    expect(c.costPerUnit).toBeCloseTo(6.5375);
    expect(c.exactPrice).toBeCloseTo(6.5375 / 0.6);
    expect(c.suggestedPrice).toBe(11);
    expect(c.unitErrors).toEqual([]);
  });

  it('flags ingredients whose units do not match and leaves them out', () => {
    const p = jam();
    p.ingredients[0] = { ...p.ingredients[0], usedUnit: 'ml' };
    const c = costProduct(p);
    expect(c.unitErrors).toHaveLength(1);
    expect(c.ingredientsPerBatch).toBeCloseTo(1.9);
  });

  it('rounds up to the nearest quarter without overshooting exact values', () => {
    expect(roundUpTo(4.25, 0.25)).toBe(4.25);
    expect(roundUpTo(4.26, 0.25)).toBe(4.5);
  });

  it('simulates profit at several prices', () => {
    const pts = simulatePrices(jam());
    expect(pts.find((p) => p.price === 11)?.monthlyProfit).toBeCloseTo((11 - 6.5375) * 40);
  });
});

describe('risk', () => {
  it('treats a tested jam as lower-risk', () => {
    expect(assessRisk(jam()).lowerRisk).toBe(true);
  });
  it('blocks anything that needs refrigeration from home sales', () => {
    const r = assessRisk(jam({ category: 'baked', risk: { ...jam().risk, needsRefrigeration: true } }));
    expect(r.lowerRisk).toBe(false);
    expect(r.blockedFromHome).toBe(true);
  });
  it('treats an untested jam as higher-risk but not temperature-controlled', () => {
    const r = assessRisk(jam({ risk: { ...jam().risk, isAcidifiedOrHighSugar: false } }));
    expect(r.lowerRisk).toBe(false);
    expect(r.blockedFromHome).toBe(false);
  });
});

describe('channel check', () => {
  it('allows a lower-risk product in every Ontario channel, with conditions', () => {
    const res = checkChannels(jam(), 'ON');
    expect(res.map((r) => r.outcome)).toEqual(['conditional', 'conditional', 'conditional', 'conditional']);
    expect(res.find((r) => r.channel === 'online')!.rules.map((r) => r.id)).toContain('CA-INTERPROVINCIAL');
  });
  it('blocks a cream-filled product in every Ontario channel', () => {
    const p = jam({ category: 'baked', risk: { ...jam().risk, hasCreamCustardOrCheeseFilling: true } });
    const res = checkChannels(p, 'ON');
    expect(res.every((r) => r.outcome === 'blocked')).toBe(true);
    expect(res[0].rules[0].id).toBe('ON-TEMP-CONTROL');
  });
  it('blocks higher-risk, shelf-stable products under the higher-risk rule', () => {
    const p = jam({ risk: { ...jam().risk, isLowAcidCanned: true } });
    expect(checkChannels(p, 'ON')[0].rules[0].id).toBe('ON-HIGHER-RISK');
  });
});

describe('rules library', () => {
  it('stores every rule with a jurisdiction, a source name and a last-checked field', () => {
    for (const r of RULES) {
      expect(r.jurisdiction).toBeTruthy();
      expect(r.source.name).toBeTruthy();
      expect(r).toHaveProperty('lastChecked');
    }
  });
  it('has unique rule ids', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  });
  it('only has Ontario live', () => {
    expect(Object.values(PROVINCES).filter((p) => p.status === 'live').map((p) => p.code)).toEqual(['ON']);
  });
});

describe('volume', () => {
  it('converts units per month to kg', () => {
    expect(kgPerMonth(jam())).toBe(10);
  });
  it('tracks Quebec against its 100 kg cap', () => {
    expect(volumeStatus([jam()], 'QC')).toMatchObject({ capKg: 100, used: 0.1, level: 'ok' });
    expect(volumeStatus([jam({ unitsPerMonth: 360 })], 'QC').level).toBe('near');
    expect(volumeStatus([jam({ unitsPerMonth: 500 })], 'QC').level).toBe('over');
  });
  it('has no cap in Ontario', () => {
    expect(volumeStatus([jam()], 'ON')).toMatchObject({ capKg: null, level: 'none' });
  });
});

describe('labels', () => {
  const biz = { name: 'Maple Lane Kitchen', address: '12 Main St, Guelph ON N1H 1A1' };

  it('suggests allergens from ingredient names, with common exceptions', () => {
    expect(suggestAllergens('All-purpose flour')).toEqual(['wheat']);
    expect(suggestAllergens('Rolled oats')).toEqual(['gluten']);
    expect(suggestAllergens('Almond flour')).toEqual(['tree_nuts']);
    expect(suggestAllergens('Peanut butter')).toEqual(['peanuts']);
    expect(suggestAllergens('Unsalted butter')).toEqual(['milk']);
  });

  it('puts English first in Ontario and French first in Quebec', () => {
    expect(buildLabel(jam(), biz, 'ON').panels.map((p) => p.lang)).toEqual(['en', 'fr']);
    const qc = buildLabel(jam(), biz, 'QC');
    expect(qc.panels.map((p) => p.lang)).toEqual(['fr', 'en']);
    expect(qc.ruleIds).toContain('QC-LABEL-FRENCH');
  });

  it('lists ingredients heaviest first and builds bilingual allergen statements', () => {
    const p = jam();
    p.ingredients.push({ id: 'i4', name: 'Butter', nameFr: 'Beurre', purchasePrice: 6, purchaseQty: 454, purchaseUnit: 'g', usedQty: 10, usedUnit: 'g', allergens: ['milk'] });
    const [en, fr] = buildLabel(p, biz, 'ON').panels;
    expect(en.ingredients).toBe('Strawberries, Sugar, Lemon juice, Butter');
    expect(en.contains).toBe('Contains: milk.');
    expect(fr.contains).toBe('Contient : lait.');
    expect(en.netQuantity).toBe('250 mL');
  });

  it('warns about missing French names and business details', () => {
    const w = buildLabel(jam({ nameFr: undefined }), { name: '', address: '' }, 'ON').warnings;
    expect(w.join(' ')).toMatch(/French product name/);
    expect(w.join(' ')).toMatch(/business name/);
  });
});

describe('csv', () => {
  it('exports one row per product and neutralises formulas', () => {
    const csv = productsToCsv([jam({ name: '=HYPERLINK("x")' })]);
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1].startsWith(`"'=HYPERLINK(""x"")"`)).toBe(true);
  });
});

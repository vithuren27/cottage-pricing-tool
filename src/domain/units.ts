import type { Unit } from './types';

type Dimension = 'mass' | 'volume' | 'count';

const TABLE: Record<Unit, { dim: Dimension; toBase: number }> = {
  g: { dim: 'mass', toBase: 1 },
  kg: { dim: 'mass', toBase: 1000 },
  lb: { dim: 'mass', toBase: 453.59237 },
  oz: { dim: 'mass', toBase: 28.349523125 },
  ml: { dim: 'volume', toBase: 1 },
  L: { dim: 'volume', toBase: 1000 },
  each: { dim: 'count', toBase: 1 },
};

export const UNITS = Object.keys(TABLE) as Unit[];

export function compatible(a: Unit, b: Unit): boolean {
  return TABLE[a].dim === TABLE[b].dim;
}

/** Convert a quantity between units of the same dimension. Throws on mismatch. */
export function convert(qty: number, from: Unit, to: Unit): number {
  if (!compatible(from, to)) {
    throw new Error(`Cannot convert ${from} to ${to}`);
  }
  return (qty * TABLE[from].toBase) / TABLE[to].toBase;
}

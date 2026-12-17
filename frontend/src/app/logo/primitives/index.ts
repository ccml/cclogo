import { CONTROL_PRIMITIVES } from './control';
import { LIST_PRIMITIVES } from './lists';
import { MATH_PRIMITIVES } from './math';
import { TURTLE_PRIMITIVES } from './turtle';
import type { Primitive } from './types';

export const ALL_PRIMITIVES: readonly Primitive[] = [
  ...TURTLE_PRIMITIVES,
  ...CONTROL_PRIMITIVES,
  ...MATH_PRIMITIVES,
  ...LIST_PRIMITIVES,
];

/** Table des primitives par nom (majuscules), alias compris. */
export const PRIMITIVES: ReadonlyMap<string, Primitive> = (() => {
  const map = new Map<string, Primitive>();
  for (const p of ALL_PRIMITIVES) {
    for (const n of p.names) {
      if (map.has(n)) throw new Error(`Primitive déclarée deux fois : ${n}`);
      map.set(n, p);
    }
  }
  return map;
})();

export function isPrimitive(name: string): boolean {
  return PRIMITIVES.has(name.toUpperCase());
}

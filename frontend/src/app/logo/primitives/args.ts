import { LogoError } from '../errors';
import { formatValue, isList, numberOf, type LogoList, type Value } from '../values';
import { PALETTE, rgbToHex } from '../../turtle/drawing';
import type { Vec3 } from '../../turtle/vector3';
import type { CallInfo } from './types';

/** Vérification des entrées des primitives, avec des messages clairs. */

function show(value: Value): string {
  return formatValue(value);
}

export function num(value: Value, call: CallInfo): number {
  const n = numberOf(value);
  if (n === undefined)
    throw new LogoError(`${call.name} attend un nombre, pas ${show(value)}`, call.pos);
  return n;
}

export function int(value: Value, call: CallInfo): number {
  const n = num(value, call);
  if (!Number.isInteger(n))
    throw new LogoError(`${call.name} attend un nombre entier, pas ${show(value)}`, call.pos);
  return n;
}

export function list(value: Value, call: CallInfo): LogoList {
  if (!isList(value))
    throw new LogoError(
      `${call.name} attend une liste entre crochets, pas ${show(value)}`,
      call.pos,
    );
  return value;
}

/** Nom de variable : `"x` ou un mot. */
export function name(value: Value, call: CallInfo): string {
  if (isList(value) || typeof value === 'boolean') {
    throw new LogoError(
      `${call.name} attend un nom de variable comme "x, pas ${show(value)}`,
      call.pos,
    );
  }
  const text = String(value);
  return text.startsWith('"') ? text.slice(1) : text;
}

export function bool(value: Value, call: CallInfo): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const upper = value.replace(/^"/, '').toUpperCase();
    if (upper === 'TRUE') return true;
    if (upper === 'FALSE') return false;
  }
  throw new LogoError(`${call.name} attend true ou false, pas ${show(value)}`, call.pos);
}

/** Couleur : index de palette (0 à 15) ou liste [rouge vert bleu] de 0 à 255. */
export function color(value: Value, call: CallInfo): number {
  const n = numberOf(value);
  if (n !== undefined) {
    const index = ((Math.round(n) % PALETTE.length) + PALETTE.length) % PALETTE.length;
    return PALETTE[index];
  }
  if (isList(value) && value.length === 3) {
    const rgb = value.map((v) => numberOf(v));
    if (rgb.every((c) => c !== undefined)) return rgbToHex(rgb[0]!, rgb[1]!, rgb[2]!);
  }
  throw new LogoError(
    `${call.name} attend un numéro de couleur (0 à 15) ou une liste [rouge vert bleu], pas ${show(value)}`,
    call.pos,
  );
}

/** Point [x y] ou [x y z] ; sans z, on garde celui donné par défaut. */
export function point(value: Value, call: CallInfo, defaultZ: number): Vec3 {
  if (isList(value) && (value.length === 2 || value.length === 3)) {
    const coords = value.map((v) => numberOf(v));
    if (coords.every((c) => c !== undefined)) {
      return [coords[0]!, coords[1]!, coords.length === 3 ? coords[2]! : defaultZ];
    }
  }
  throw new LogoError(
    `${call.name} attend une liste de nombres comme [10 20 30], pas ${show(value)}. ` +
      `Avec des variables, écrivez par exemple (LIST :x :y :z)`,
    call.pos,
  );
}

/** Liste de trois angles [cap tangage roulis]. */
export function triple(value: Value, call: CallInfo): [number, number, number] {
  if (isList(value) && value.length === 3) {
    const n = value.map((v) => numberOf(v));
    if (n.every((c) => c !== undefined)) return [n[0]!, n[1]!, n[2]!];
  }
  throw new LogoError(
    `${call.name} attend une liste de trois nombres [cap tangage roulis]`,
    call.pos,
  );
}

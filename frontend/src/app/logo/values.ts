import type { SourcePos } from './errors';
import type { Token } from './lexer';
import { clean } from '../turtle/vector3';

/** Valeur Logo : nombre, mot, booléen ou liste. */
export type Value = number | string | boolean | LogoList;
export type LogoList = readonly Value[];

/**
 * Jetons d'origine des listes littérales : exécuter `[FD 10]` réutilise les jetons du source,
 * et une erreur dans la liste pointe donc la bonne ligne.
 */
const listSources = new WeakMap<LogoList, readonly Token[]>();

/** Valeur d'une liste littérale du source. */
export function listFromTokens(tokens: readonly Token[]): LogoList {
  const list = tokens.map(tokenToValue);
  listSources.set(list, tokens);
  return list;
}

function tokenToValue(token: Token): Value {
  switch (token.kind) {
    case 'number':
      return token.value;
    case 'word':
      return token.text;
    case 'quoted':
      return `"${token.text}`;
    case 'variable':
      return `:${token.name}`;
    case 'list':
      return listFromTokens(token.items);
  }
}

/** Jetons à exécuter pour une liste (ceux du source si elle en vient). */
export function tokensOfList(list: LogoList, pos: SourcePos): readonly Token[] {
  const known = listSources.get(list);
  if (known) return known;
  const tokens = list.map((v) => valueToToken(v, pos));
  listSources.set(list, tokens);
  return tokens;
}

function valueToToken(value: Value, pos: SourcePos): Token {
  if (typeof value === 'number') return { kind: 'number', value, pos };
  if (typeof value === 'boolean') return { kind: 'word', text: String(value), pos };
  if (typeof value !== 'string') return { kind: 'list', items: tokensOfList(value, pos), pos };
  if (value.startsWith('"')) return { kind: 'quoted', text: value.slice(1), pos };
  if (value.startsWith(':') && value.length > 1)
    return { kind: 'variable', name: value.slice(1), pos };
  const n = numberOf(value);
  if (n !== undefined) return { kind: 'number', value: n, pos };
  return { kind: 'word', text: value, pos };
}

/** Nombre représenté par une valeur, si c'en est un (les mots « 12 » comptent). */
export function numberOf(value: Value): number | undefined {
  if (typeof value === 'number') return value;
  if (
    typeof value === 'string' &&
    value.trim() !== '' &&
    /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(value)
  ) {
    return Number(value);
  }
  return undefined;
}

export function isList(value: Value): value is LogoList {
  return Array.isArray(value);
}

/** Texte d'une valeur. `PRINT` affiche une liste sans ses crochets extérieurs. */
export function formatValue(value: Value, outerBrackets = true): string {
  if (typeof value === 'number') return formatNumber(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'string') return value;
  const inner = value.map((v) => formatValue(v, true)).join(' ');
  return outerBrackets ? `[${inner}]` : inner;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  return String(clean(n));
}

/** Égalité Logo : nombres par valeur, mots sans tenir compte de la casse, listes élément par élément. */
export function logoEquals(a: Value, b: Value): boolean {
  const na = numberOf(a);
  const nb = numberOf(b);
  if (na !== undefined && nb !== undefined) return na === nb;
  if (isList(a) || isList(b)) {
    if (!isList(a) || !isList(b) || a.length !== b.length) return false;
    return a.every((v, i) => logoEquals(v, b[i]));
  }
  return formatValue(a).toUpperCase() === formatValue(b).toUpperCase();
}

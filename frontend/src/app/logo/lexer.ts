import { LogoError, type SourcePos } from './errors';

/**
 * Jetons Logo. Les crochets sont déjà imbriqués : une liste `[ … ]` devient un jeton `list`
 * qui contient ses propres jetons, avec leurs positions dans le source.
 */
export type Token =
  | { readonly kind: 'number'; readonly value: number; readonly pos: SourcePos }
  /** Nom de procédure, opérateur infixe ou parenthèse. */
  | { readonly kind: 'word'; readonly text: string; readonly pos: SourcePos }
  /** Mot littéral `"abc` (sans le guillemet). */
  | { readonly kind: 'quoted'; readonly text: string; readonly pos: SourcePos }
  /** Variable `:abc` (sans les deux-points). */
  | { readonly kind: 'variable'; readonly name: string; readonly pos: SourcePos }
  | { readonly kind: 'list'; readonly items: readonly Token[]; readonly pos: SourcePos };

const DELIMITERS = new Set([' ', '\t', '\r', '\n', '[', ']', '(', ')', ';']);
const OPERATORS = new Set(['+', '-', '*', '/', '=', '<', '>']);

function isDigit(ch: string | undefined): boolean {
  return ch !== undefined && ch >= '0' && ch <= '9';
}

/** Découpe un source Logo en jetons. */
export function tokenize(source: string, origin = 'program'): Token[] {
  let i = 0;
  let line = 1;
  let col = 1;

  const root: Token[] = [];
  /** Listes ouvertes : jetons du niveau parent et position du « [ ». */
  const stack: { items: Token[]; pos: SourcePos }[] = [];
  let current = root;

  const here = (): SourcePos => ({ line, col, origin });
  const advance = (): string => {
    const ch = source[i++];
    if (ch === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };
  /** Lit jusqu'au prochain délimiteur (les opérateurs coupent aussi les noms). */
  const readName = (stopAtOperators: boolean): string => {
    let text = '';
    while (i < source.length) {
      const ch = source[i];
      if (DELIMITERS.has(ch) || (stopAtOperators && OPERATORS.has(ch))) break;
      text += advance();
    }
    return text;
  };

  while (i < source.length) {
    const ch = source[i];
    const pos = here();

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      advance();
      continue;
    }
    if (ch === ';') {
      while (i < source.length && source[i] !== '\n') advance();
      continue;
    }
    if (ch === '[') {
      advance();
      const items: Token[] = [];
      stack.push({ items: current, pos });
      current = items;
      continue;
    }
    if (ch === ']') {
      advance();
      const parent = stack.pop();
      if (!parent) throw new LogoError('Crochet fermant « ] » sans crochet ouvrant', pos);
      parent.items.push({ kind: 'list', items: current, pos: parent.pos });
      current = parent.items;
      continue;
    }
    if (ch === '(' || ch === ')') {
      advance();
      current.push({ kind: 'word', text: ch, pos });
      continue;
    }

    const prev = i > 0 ? source[i - 1] : ' ';
    const next = source[i + 1];
    const startsNumber =
      isDigit(ch) ||
      (ch === '.' && isDigit(next)) ||
      (ch === '-' &&
        (isDigit(next) || (next === '.' && isDigit(source[i + 2]))) &&
        (DELIMITERS.has(prev) || prev === undefined));

    if (startsNumber) {
      let text = advance();
      while (i < source.length && /[0-9.]/.test(source[i])) text += advance();
      if (
        (source[i] === 'e' || source[i] === 'E') &&
        (isDigit(source[i + 1]) ||
          ((source[i + 1] === '-' || source[i + 1] === '+') && isDigit(source[i + 2])))
      ) {
        text += advance() + advance();
        while (isDigit(source[i])) text += advance();
      }
      const value = Number(text);
      if (Number.isNaN(value)) throw new LogoError(`Nombre mal écrit : ${text}`, pos);
      // Un nombre collé à des lettres (« 3a ») n'est pas un nombre.
      if (i < source.length && !DELIMITERS.has(source[i]) && !OPERATORS.has(source[i])) {
        throw new LogoError(`Nombre mal écrit : ${text}${readName(true)}`, pos);
      }
      current.push({ kind: 'number', value, pos });
      continue;
    }

    if (OPERATORS.has(ch)) {
      advance();
      let op = ch;
      if (
        (ch === '<' && (source[i] === '=' || source[i] === '>')) ||
        (ch === '>' && source[i] === '=')
      ) {
        op += advance();
      }
      current.push({ kind: 'word', text: op, pos });
      continue;
    }

    if (ch === '"') {
      advance();
      current.push({ kind: 'quoted', text: readName(false), pos });
      continue;
    }

    if (ch === ':') {
      advance();
      const name = readName(true);
      if (!name) throw new LogoError('Il manque le nom de la variable après « : »', pos);
      current.push({ kind: 'variable', name, pos });
      continue;
    }

    current.push({ kind: 'word', text: readName(true), pos });
  }

  if (stack.length > 0) {
    throw new LogoError('Il manque un crochet fermant « ] »', stack[stack.length - 1].pos);
  }
  return root;
}

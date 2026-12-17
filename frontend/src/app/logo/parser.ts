import { LogoError, type SourcePos } from './errors';
import type { Token } from './lexer';

/** Procédure définie par `TO nom :param … END`. */
export interface ProcedureDef {
  /** Nom tel qu'écrit. */
  readonly name: string;
  readonly params: readonly string[];
  readonly body: readonly Token[];
  readonly pos: SourcePos;
}

export interface ParsedProgram {
  readonly procedures: readonly ProcedureDef[];
  /** Instructions hors procédures, dans l'ordre. */
  readonly main: readonly Token[];
}

export function isWord(token: Token | undefined, text: string): boolean {
  return token?.kind === 'word' && token.text.toUpperCase() === text;
}

/**
 * Sépare les définitions de procédures du reste du programme. Les procédures sont connues
 * avant l'exécution : on peut appeler une procédure définie plus bas dans le source.
 */
export function parseProgram(
  tokens: readonly Token[],
  isPrimitive: (name: string) => boolean,
): ParsedProgram {
  const procedures: ProcedureDef[] = [];
  const main: Token[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (isWord(token, 'END')) throw new LogoError('END sans TO correspondant', token.pos);
    if (!isWord(token, 'TO')) {
      main.push(token);
      continue;
    }

    const nameToken = tokens[++i];
    if (nameToken?.kind !== 'word' || /^[()+\-*/=<>]/.test(nameToken.text)) {
      throw new LogoError('Il manque le nom de la procédure après TO', token.pos);
    }
    const name = nameToken.text;
    const upper = name.toUpperCase();
    if (isPrimitive(upper) || upper === 'TO' || upper === 'END') {
      throw new LogoError(
        `${name} est déjà une primitive : choisissez un autre nom`,
        nameToken.pos,
      );
    }
    if (procedures.some((p) => p.name.toUpperCase() === upper)) {
      throw new LogoError(`La procédure ${name} est définie deux fois`, nameToken.pos);
    }

    const params: string[] = [];
    while (tokens[i + 1]?.kind === 'variable') {
      const param = tokens[++i] as Extract<Token, { kind: 'variable' }>;
      params.push(param.name);
    }

    const body: Token[] = [];
    let closed = false;
    while (++i < tokens.length) {
      const t = tokens[i];
      if (isWord(t, 'END')) {
        closed = true;
        break;
      }
      if (isWord(t, 'TO')) {
        throw new LogoError(`Il manque END à la fin de la procédure ${name}`, token.pos);
      }
      body.push(t);
    }
    if (!closed) throw new LogoError(`Il manque END à la fin de la procédure ${name}`, token.pos);

    procedures.push({ name, params, body, pos: token.pos });
  }

  return { procedures, main };
}

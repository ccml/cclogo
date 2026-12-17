import { LogoError, type SourcePos } from './errors';
import { tokenize, type Token } from './lexer';
import { isWord, parseProgram, type ProcedureDef } from './parser';
import { PRIMITIVES, isPrimitive } from './primitives';
import { num } from './primitives/args';
import {
  OutputSignal,
  StopSignal,
  type ExecutionContext,
  type Primitive,
  type Run,
  type Step,
} from './primitives/types';
import {
  formatValue,
  listFromTokens,
  logoEquals,
  tokensOfList,
  type LogoList,
  type Value,
} from './values';
import type { DrawOp } from '../turtle/drawing';
import { Turtle } from '../turtle/turtle-state';

export type { Step } from './primitives/types';

/** Ce que l'interpréteur attend de son environnement. */
export interface InterpreterHost {
  print(text: string): void;
  draw(op: DrawOp): void;
}

/** Profondeur maximale d'appels de procédures imbriqués. */
export const MAX_DEPTH = 1000;

/** Opérateurs infixes et leur priorité. */
const INFIX = new Map<string, number>([
  ['=', 1],
  ['<', 1],
  ['>', 1],
  ['<=', 1],
  ['>=', 1],
  ['<>', 1],
  ['+', 2],
  ['-', 2],
  ['*', 3],
  ['/', 3],
]);

class Frame {
  readonly vars = new Map<string, Value | undefined>();
  constructor(readonly parent: Frame | null) {}
}

class Cursor {
  private index = 0;
  constructor(private readonly tokens: readonly Token[]) {}
  peek(): Token | undefined {
    return this.tokens[this.index];
  }
  next(): Token | undefined {
    return this.tokens[this.index++];
  }
  atEnd(): boolean {
    return this.index >= this.tokens.length;
  }
  /** Position du dernier jeton lu, pour les erreurs « il manque … ». */
  lastPos(fallback: SourcePos): SourcePos {
    return this.tokens[Math.min(this.index, this.tokens.length) - 1]?.pos ?? fallback;
  }
}

function isRun(value: unknown): value is Run<Value | undefined> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as { next?: unknown }).next === 'function'
  );
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`;
}

/**
 * Interpréteur Logo pas à pas : chaque exécution est un générateur qui rend la main
 * à chaque instruction (`tick`) et à chaque mouvement de la tortue (`draw`). Le pilote
 * décide du rythme ; arrêter revient à ne plus appeler `next()`.
 *
 * Portée dynamique, comme en Logo : une procédure voit les variables de celle qui l'appelle.
 */
export class Interpreter implements ExecutionContext {
  readonly turtle = new Turtle();
  readonly repcounts: number[] = [];
  random: () => number = Math.random;

  private readonly procedures = new Map<string, ProcedureDef>();
  private readonly globals = new Frame(null);
  private frame: Frame = this.globals;
  private depth = 0;
  private turtleTouched = false;

  constructor(private readonly host: InterpreterHost) {}

  /** Oublie procédures et variables, remet la tortue et l'écran à zéro. */
  reset(): void {
    this.procedures.clear();
    this.globals.vars.clear();
    this.frame = this.globals;
    this.depth = 0;
    this.repcounts.length = 0;
    this.turtle.reset();
    this.host.draw({ kind: 'clear' });
    this.host.draw({ kind: 'background', color: this.turtle.background });
  }

  /** Noms des procédures définies par l'utilisateur. */
  procedureNames(): string[] {
    return [...this.procedures.values()].map((p) => p.name);
  }

  /**
   * Exécute un source : enregistre d'abord toutes ses procédures (on peut appeler une procédure
   * définie plus bas), puis les instructions hors procédures.
   */
  *run(source: string, origin = 'program'): Run<void> {
    try {
      const parsed = parseProgram(tokenize(source, origin), isPrimitive);
      for (const p of parsed.procedures) this.procedures.set(p.name.toUpperCase(), p);
      yield* this.runTokens(parsed.main, false);
    } catch (e) {
      if (e instanceof StopSignal) return;
      if (e instanceof OutputSignal) {
        throw new LogoError("OUTPUT ne s'utilise que dans une procédure", e.pos);
      }
      if (e instanceof RangeError) {
        throw new LogoError("Trop d'appels imbriqués : une procédure s'appelle-t-elle sans fin ?");
      }
      throw e;
    } finally {
      this.frame = this.globals;
      this.depth = 0;
      this.repcounts.length = 0;
    }
  }

  // ---- ExecutionContext ----------------------------------------------------------------

  draw(op: DrawOp): void {
    this.host.draw(op);
  }

  touchTurtle(): void {
    this.turtleTouched = true;
  }

  print(text: string): void {
    this.host.print(text);
  }

  runList(list: LogoList, pos: SourcePos, allowValue: boolean): Run<Value | undefined> {
    return this.runTokens(tokensOfList(list, pos), allowValue);
  }

  *evalListItems(list: LogoList, pos: SourcePos): Run<Value[]> {
    const cursor = new Cursor(tokensOfList(list, pos));
    const values: Value[] = [];
    while (!cursor.atEnd()) {
      const start = cursor.peek()!;
      values.push(this.requireValue(yield* this.evalExpr(cursor, 0), start, 'cette liste'));
    }
    return values;
  }

  getVar(name: string, pos: SourcePos): Value {
    const key = name.toUpperCase();
    for (let f: Frame | null = this.frame; f; f = f.parent) {
      if (f.vars.has(key)) {
        const value = f.vars.get(key);
        if (value === undefined)
          throw new LogoError(`La variable :${name} n'a pas encore de valeur`, pos);
        return value;
      }
    }
    throw new LogoError(`La variable :${name} n'existe pas`, pos);
  }

  setVar(name: string, value: Value): void {
    const key = name.toUpperCase();
    for (let f: Frame | null = this.frame; f; f = f.parent) {
      if (f.vars.has(key)) {
        f.vars.set(key, value);
        return;
      }
    }
    this.globals.vars.set(key, value);
  }

  setLocal(name: string, value: Value | undefined): void {
    this.frame.vars.set(name.toUpperCase(), value);
  }

  // ---- Évaluation ------------------------------------------------------------------------

  /** Exécute une suite d'instructions. */
  private *runTokens(tokens: readonly Token[], allowValue: boolean): Run<Value | undefined> {
    const cursor = new Cursor(tokens);
    while (!cursor.atEnd()) {
      yield 'tick';
      const start = cursor.peek()!;
      const value = yield* this.evalExpr(cursor, 0);
      if (value !== undefined) {
        if (allowValue && cursor.atEnd()) return value;
        throw new LogoError(
          `Je ne sais pas quoi faire de ${formatValue(value)} : il manque une commande devant`,
          start.pos,
        );
      }
    }
    return undefined;
  }

  /** Expression avec opérateurs infixes (montée de priorité). */
  private *evalExpr(cursor: Cursor, minPrecedence: number): Run<Value | undefined> {
    const first = cursor.peek();
    let left = yield* this.evalUnary(cursor);
    for (;;) {
      const op = cursor.peek();
      if (op?.kind !== 'word') break;
      const precedence = INFIX.get(op.text);
      if (precedence === undefined || precedence < minPrecedence) break;
      cursor.next();
      const leftValue = this.requireValue(left, first!, `« ${op.text} »`);
      const rightStart = cursor.peek();
      if (!rightStart) throw new LogoError(`Il manque une valeur après « ${op.text} »`, op.pos);
      const right = this.requireValue(
        yield* this.evalExpr(cursor, precedence + 1),
        rightStart,
        `« ${op.text} »`,
      );
      left = this.infix(op.text, leftValue, right, op.pos);
    }
    return left;
  }

  private infix(op: string, a: Value, b: Value, pos: SourcePos): Value {
    const call = { name: op, pos };
    switch (op) {
      case '=':
        return logoEquals(a, b);
      case '<>':
        return !logoEquals(a, b);
      case '<':
        return num(a, call) < num(b, call);
      case '>':
        return num(a, call) > num(b, call);
      case '<=':
        return num(a, call) <= num(b, call);
      case '>=':
        return num(a, call) >= num(b, call);
      case '+':
        return num(a, call) + num(b, call);
      case '-':
        return num(a, call) - num(b, call);
      case '*':
        return num(a, call) * num(b, call);
      default: {
        const d = num(b, call);
        if (d === 0) throw new LogoError('Division par zéro', pos);
        return num(a, call) / d;
      }
    }
  }

  private *evalUnary(cursor: Cursor): Run<Value | undefined> {
    const token = cursor.peek();
    if (token?.kind === 'word' && token.text === '-') {
      cursor.next();
      const operand = cursor.peek();
      if (!operand) throw new LogoError('Il manque une valeur après « - »', token.pos);
      const value = this.requireValue(yield* this.evalUnary(cursor), operand, '« - »');
      return -num(value, { name: '-', pos: token.pos });
    }
    return yield* this.evalPrimary(cursor);
  }

  private *evalPrimary(cursor: Cursor): Run<Value | undefined> {
    const token = cursor.next();
    if (!token) throw new LogoError('Il manque une valeur');
    switch (token.kind) {
      case 'number':
        return token.value;
      case 'quoted':
        return token.text;
      case 'variable':
        return this.getVar(token.name, token.pos);
      case 'list':
        return listFromTokens(token.items);
      case 'word':
        break;
    }

    if (token.text === '(') return yield* this.evalParenthesized(cursor, token);
    if (token.text === ')') throw new LogoError('Parenthèse fermante « ) » en trop', token.pos);
    if (INFIX.has(token.text))
      throw new LogoError(`Il manque une valeur avant « ${token.text} »`, token.pos);
    return yield* this.evalCall(cursor, token);
  }

  /** `( expression )` ou appel avec un nombre libre d'entrées : `(SUM 1 2 3)`. */
  private *evalParenthesized(cursor: Cursor, open: Token): Run<Value | undefined> {
    const head = cursor.peek();
    if (head?.kind === 'word' && this.isCallable(head.text)) {
      cursor.next();
      const args: Value[] = [];
      while (!isWord(cursor.peek(), ')')) {
        const start = cursor.peek();
        if (!start) throw new LogoError('Il manque une parenthèse fermante « ) »', open.pos);
        args.push(this.requireValue(yield* this.evalExpr(cursor, 0), start, head.text));
      }
      cursor.next();
      this.checkArity(head, args.length);
      return yield* this.invoke(head, args);
    }

    const value = yield* this.evalExpr(cursor, 0);
    if (!isWord(cursor.next(), ')'))
      throw new LogoError('Il manque une parenthèse fermante « ) »', open.pos);
    return value;
  }

  private *evalCall(
    cursor: Cursor,
    token: Extract<Token, { kind: 'word' }>,
  ): Run<Value | undefined> {
    const upper = token.text.toUpperCase();
    if (upper === 'TO') {
      throw new LogoError("TO doit être en dehors des crochets, au début d'une ligne", token.pos);
    }
    if (upper === 'END') throw new LogoError('END sans TO correspondant', token.pos);

    const arity = this.arityOf(token);
    const args: Value[] = [];
    for (let i = 0; i < arity; i++) {
      const start = cursor.peek();
      if (!start || isWord(start, ')')) {
        throw new LogoError(
          `${token.text} a besoin de ${plural(arity, 'entrée')}, il en manque`,
          token.pos,
        );
      }
      args.push(this.requireValue(yield* this.evalExpr(cursor, 0), start, token.text));
    }
    return yield* this.invoke(token, args);
  }

  private isCallable(name: string): boolean {
    const upper = name.toUpperCase();
    return PRIMITIVES.has(upper) || this.procedures.has(upper);
  }

  private arityOf(token: Extract<Token, { kind: 'word' }>): number {
    const upper = token.text.toUpperCase();
    const proc = this.procedures.get(upper);
    if (proc) return proc.params.length;
    const prim = PRIMITIVES.get(upper);
    if (prim) return prim.arity;
    throw new LogoError(`Je ne connais pas ${token.text}`, token.pos);
  }

  private checkArity(token: Extract<Token, { kind: 'word' }>, count: number): void {
    const prim: Primitive | undefined = PRIMITIVES.get(token.text.toUpperCase());
    if (prim?.variadic && count >= prim.variadic.minArity) return;
    const expected = this.arityOf(token);
    if (count !== expected) {
      throw new LogoError(
        `${token.text} a besoin de ${plural(expected, 'entrée')}, pas ${count}`,
        token.pos,
      );
    }
  }

  private *invoke(token: Extract<Token, { kind: 'word' }>, args: Value[]): Run<Value | undefined> {
    const upper = token.text.toUpperCase();
    const proc = this.procedures.get(upper);
    if (proc) return yield* this.callProcedure(proc, args, token.pos);

    const prim = PRIMITIVES.get(upper)!;
    const result = prim.run(this, args, { name: token.text, pos: token.pos });
    const value = isRun(result) ? yield* result : result;
    if (this.turtleTouched) {
      this.turtleTouched = false;
      yield 'draw' satisfies Step;
    }
    return value ?? undefined;
  }

  private *callProcedure(
    proc: ProcedureDef,
    args: Value[],
    pos: SourcePos,
  ): Run<Value | undefined> {
    if (this.depth >= MAX_DEPTH) {
      throw new LogoError(
        `Plus de ${MAX_DEPTH} appels imbriqués : la procédure ${proc.name} s'arrête-t-elle un jour ?`,
        pos,
      );
    }
    const frame = new Frame(this.frame);
    proc.params.forEach((param, i) => frame.vars.set(param.toUpperCase(), args[i]));

    const saved = this.frame;
    this.frame = frame;
    this.depth++;
    try {
      yield* this.runTokens(proc.body, false);
      return undefined;
    } catch (e) {
      if (e instanceof StopSignal) return undefined;
      if (e instanceof OutputSignal) return e.value;
      throw e;
    } finally {
      this.frame = saved;
      this.depth--;
    }
  }

  /** Une entrée doit avoir une valeur : `PRINT FD 10` n'a pas de sens. */
  private requireValue(value: Value | undefined, start: Token, consumer: string): Value {
    if (value !== undefined) return value;
    const what = start.kind === 'word' ? start.text : 'cette expression';
    throw new LogoError(`${what} ne renvoie pas de valeur à donner à ${consumer}`, start.pos);
  }
}

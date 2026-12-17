import { LogoError } from '../errors';
import { logoEquals, numberOf, isList, type Value } from '../values';
import { DEG, clean } from '../../turtle/vector3';
import { bool, int, num } from './args';
import type { Primitive } from './types';

function unary(names: string[], f: (x: number) => number): Primitive {
  return { names, arity: 1, run: (_ctx, [x], call) => f(num(x, call)) };
}

function predicate(names: string[], arity: number, f: (...args: Value[]) => boolean): Primitive {
  return { names, arity, run: (_ctx, args) => f(...args) };
}

export const MATH_PRIMITIVES: Primitive[] = [
  {
    names: ['SUM'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args, call) => args.reduce<number>((acc, v) => acc + num(v, call), 0),
  },
  {
    names: ['DIFFERENCE'],
    arity: 2,
    run: (_ctx, [a, b], call) => num(a, call) - num(b, call),
  },
  {
    names: ['PRODUCT'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args, call) => args.reduce<number>((acc, v) => acc * num(v, call), 1),
  },
  {
    names: ['QUOTIENT'],
    arity: 2,
    run: (_ctx, [a, b], call) => {
      const d = num(b, call);
      if (d === 0) throw new LogoError('Division par zéro', call.pos);
      return num(a, call) / d;
    },
  },
  {
    names: ['REMAINDER'],
    arity: 2,
    run: (_ctx, [a, b], call) => {
      const d = num(b, call);
      if (d === 0) throw new LogoError('Division par zéro', call.pos);
      return num(a, call) % d;
    },
  },
  {
    names: ['MODULO'],
    arity: 2,
    run: (_ctx, [a, b], call) => {
      const d = num(b, call);
      if (d === 0) throw new LogoError('Division par zéro', call.pos);
      const r = num(a, call) % d;
      return r !== 0 && Math.sign(r) !== Math.sign(d) ? r + d : r;
    },
  },
  {
    names: ['POWER'],
    arity: 2,
    run: (_ctx, [a, b], call) => num(a, call) ** num(b, call),
  },
  unary(['MINUS'], (x) => -x),
  unary(['ABS'], Math.abs),
  unary(['INT'], Math.trunc),
  unary(['ROUND'], Math.round),
  unary(['EXP'], Math.exp),
  {
    names: ['SQRT'],
    arity: 1,
    run: (_ctx, [x], call) => {
      const n = num(x, call);
      if (n < 0)
        throw new LogoError(
          `SQRT ne peut pas calculer la racine d'un nombre négatif (${n})`,
          call.pos,
        );
      return Math.sqrt(n);
    },
  },
  {
    names: ['LN'],
    arity: 1,
    run: (_ctx, [x], call) => {
      const n = num(x, call);
      if (n <= 0)
        throw new LogoError(`LN attend un nombre strictement positif, pas ${n}`, call.pos);
      return Math.log(n);
    },
  },
  unary(['SIN'], (x) => clean(Math.sin(x * DEG))),
  unary(['COS'], (x) => clean(Math.cos(x * DEG))),
  unary(['TAN'], (x) => clean(Math.tan(x * DEG))),
  {
    names: ['ARCTAN'],
    arity: 1,
    variadic: { minArity: 1 },
    run: (_ctx, args, call) => {
      if (args.length === 1) return Math.atan(num(args[0], call)) / DEG;
      if (args.length === 2) return Math.atan2(num(args[1], call), num(args[0], call)) / DEG;
      throw new LogoError('ARCTAN attend une ou deux entrées', call.pos);
    },
  },
  { names: ['PI'], arity: 0, run: () => Math.PI },
  {
    names: ['RANDOM'],
    arity: 1,
    variadic: { minArity: 1 },
    run: (ctx, args, call) => {
      if (args.length === 1) {
        const n = int(args[0], call);
        if (n <= 0)
          throw new LogoError(`RANDOM attend un nombre entier positif, pas ${n}`, call.pos);
        return Math.floor(ctx.random() * n);
      }
      if (args.length === 2) {
        const lo = int(args[0], call);
        const hi = int(args[1], call);
        if (hi < lo) throw new LogoError('RANDOM : le minimum dépasse le maximum', call.pos);
        return lo + Math.floor(ctx.random() * (hi - lo + 1));
      }
      throw new LogoError('RANDOM attend une ou deux entrées', call.pos);
    },
  },

  {
    names: ['AND'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args, call) => args.every((v) => bool(v, call)),
  },
  {
    names: ['OR'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args, call) => args.some((v) => bool(v, call)),
  },
  { names: ['NOT'], arity: 1, run: (_ctx, [v], call) => !bool(v, call) },
  { names: ['TRUE'], arity: 0, run: () => true },
  { names: ['FALSE'], arity: 0, run: () => false },
  predicate(['EQUALP', 'EQUAL?'], 2, (a, b) => logoEquals(a, b)),
  predicate(['NOTEQUALP', 'NOTEQUAL?'], 2, (a, b) => !logoEquals(a, b)),
  {
    names: ['LESSP', 'LESS?'],
    arity: 2,
    run: (_ctx, [a, b], call) => num(a, call) < num(b, call),
  },
  {
    names: ['GREATERP', 'GREATER?'],
    arity: 2,
    run: (_ctx, [a, b], call) => num(a, call) > num(b, call),
  },
  predicate(['NUMBERP', 'NUMBER?'], 1, (v) => numberOf(v) !== undefined),
  predicate(['WORDP', 'WORD?'], 1, (v) => !isList(v)),
  predicate(['LISTP', 'LIST?'], 1, (v) => isList(v)),
];

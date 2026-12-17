import { LogoError } from '../errors';
import { formatValue, isList, type Value } from '../values';
import { bool, int, list, name, num } from './args';
import { OutputSignal, StopSignal, type Primitive } from './types';

export const CONTROL_PRIMITIVES: Primitive[] = [
  {
    names: ['REPEAT'],
    arity: 2,
    *run(ctx, [count, body], call) {
      const n = int(count, call);
      const instructions = list(body, call);
      ctx.repcounts.push(0);
      try {
        for (let i = 1; i <= n; i++) {
          ctx.repcounts[ctx.repcounts.length - 1] = i;
          yield* ctx.runList(instructions, call.pos, false);
        }
      } finally {
        ctx.repcounts.pop();
      }
      return undefined;
    },
  },
  {
    names: ['FOREVER'],
    arity: 1,
    *run(ctx, [body], call) {
      const instructions = list(body, call);
      ctx.repcounts.push(0);
      try {
        for (let i = 1; ; i++) {
          ctx.repcounts[ctx.repcounts.length - 1] = i;
          yield* ctx.runList(instructions, call.pos, false);
        }
      } finally {
        ctx.repcounts.pop();
      }
    },
  },
  {
    names: ['REPCOUNT'],
    arity: 0,
    run: (ctx, _args, call) => {
      const top = ctx.repcounts[ctx.repcounts.length - 1];
      if (top === undefined)
        throw new LogoError("REPCOUNT ne s'utilise que dans REPEAT ou FOREVER", call.pos);
      return top;
    },
  },
  {
    names: ['FOR'],
    arity: 2,
    *run(ctx, [control, body], call) {
      const spec = list(control, call);
      const instructions = list(body, call);
      if (spec.length < 3 || isList(spec[0])) {
        throw new LogoError(
          'FOR attend une liste [variable début fin] ou [variable début fin pas]',
          call.pos,
        );
      }
      const variable = name(spec[0], call);
      const values = yield* ctx.evalListItems(spec.slice(1), call.pos);
      if (values.length !== 2 && values.length !== 3) {
        throw new LogoError(
          'FOR attend une liste [variable début fin] ou [variable début fin pas]',
          call.pos,
        );
      }
      const start = num(values[0], call);
      const end = num(values[1], call);
      const step = values.length === 3 ? num(values[2], call) : start <= end ? 1 : -1;
      if (step === 0) throw new LogoError('FOR : le pas ne peut pas être 0', call.pos);
      for (let i = start; step > 0 ? i <= end + 1e-9 : i >= end - 1e-9; i += step) {
        ctx.setLocal(variable, i);
        yield* ctx.runList(instructions, call.pos, false);
      }
      return undefined;
    },
  },
  {
    names: ['IF'],
    arity: 2,
    *run(ctx, [condition, body], call) {
      if (!bool(condition, call)) return undefined;
      return yield* ctx.runList(list(body, call), call.pos, true);
    },
  },
  {
    names: ['IFELSE'],
    arity: 3,
    *run(ctx, [condition, yes, no], call) {
      const branch = bool(condition, call) ? yes : no;
      return yield* ctx.runList(list(branch, call), call.pos, true);
    },
  },
  {
    names: ['RUN'],
    arity: 1,
    *run(ctx, [body], call) {
      return yield* ctx.runList(list(body, call), call.pos, true);
    },
  },
  {
    names: ['STOP'],
    arity: 0,
    run: (_ctx, _args, call) => {
      throw new StopSignal(call.pos);
    },
  },
  {
    names: ['OUTPUT', 'OP'],
    arity: 1,
    run: (_ctx, [value], call) => {
      throw new OutputSignal(value, call.pos);
    },
  },
  {
    names: ['MAKE'],
    arity: 2,
    run: (ctx, [variable, value], call) => ctx.setVar(name(variable, call), value),
  },
  {
    names: ['LOCAL'],
    arity: 1,
    run: (ctx, [variables], call) => {
      const names = isList(variables) ? variables : [variables];
      for (const v of names) ctx.setLocal(name(v, call), undefined);
    },
  },
  {
    // Raccourci de LOCAL "x suivi de MAKE "x valeur.
    names: ['LOCALMAKE'],
    arity: 2,
    run: (ctx, [variable, value], call) => ctx.setLocal(name(variable, call), value),
  },
  {
    names: ['THING'],
    arity: 1,
    run: (ctx, [variable], call) => ctx.getVar(name(variable, call), call.pos),
  },
  {
    names: ['WAIT'],
    arity: 1,
    *run(_ctx, [ticks], call) {
      const n = num(ticks, call);
      if (n > 0) yield { wait: (n * 1000) / 60 };
      return undefined;
    },
  },
  {
    names: ['PRINT', 'PR'],
    arity: 1,
    variadic: { minArity: 0 },
    run: (ctx, args) => ctx.print(args.map((v: Value) => formatValue(v, false)).join(' ')),
  },
  {
    names: ['SHOW'],
    arity: 1,
    variadic: { minArity: 0 },
    run: (ctx, args) => ctx.print(args.map((v: Value) => formatValue(v, true)).join(' ')),
  },
  {
    names: ['TYPE'],
    arity: 1,
    variadic: { minArity: 0 },
    run: (ctx, args) => ctx.print(args.map((v: Value) => formatValue(v, false)).join('')),
  },
];

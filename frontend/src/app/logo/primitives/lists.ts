import { LogoError } from '../errors';
import { formatValue, isList, logoEquals, type LogoList, type Value } from '../values';
import { int } from './args';
import type { CallInfo, Primitive } from './types';

/** Mot ou liste non vide, vu comme une suite d'éléments. */
function items(value: Value, call: CallInfo): { list: LogoList | null; text: string } {
  if (isList(value)) {
    if (value.length === 0)
      throw new LogoError(`${call.name} ne fonctionne pas sur une liste vide`, call.pos);
    return { list: value, text: '' };
  }
  const text = formatValue(value);
  if (text.length === 0)
    throw new LogoError(`${call.name} ne fonctionne pas sur un mot vide`, call.pos);
  return { list: null, text };
}

export const LIST_PRIMITIVES: Primitive[] = [
  {
    names: ['FIRST'],
    arity: 1,
    run: (_ctx, [v], call) => {
      const { list, text } = items(v, call);
      return list ? list[0] : text[0];
    },
  },
  {
    names: ['LAST'],
    arity: 1,
    run: (_ctx, [v], call) => {
      const { list, text } = items(v, call);
      return list ? list[list.length - 1] : text[text.length - 1];
    },
  },
  {
    names: ['BUTFIRST', 'BF'],
    arity: 1,
    run: (_ctx, [v], call) => {
      const { list, text } = items(v, call);
      return list ? list.slice(1) : text.slice(1);
    },
  },
  {
    names: ['BUTLAST', 'BL'],
    arity: 1,
    run: (_ctx, [v], call) => {
      const { list, text } = items(v, call);
      return list ? list.slice(0, -1) : text.slice(0, -1);
    },
  },
  {
    names: ['ITEM'],
    arity: 2,
    run: (_ctx, [index, v], call) => {
      const i = int(index, call);
      const { list, text } = items(v, call);
      const size = list ? list.length : text.length;
      if (i < 1 || i > size) {
        throw new LogoError(
          `ITEM : il n'y a pas d'élément numéro ${i} (il y en a ${size})`,
          call.pos,
        );
      }
      return list ? list[i - 1] : text[i - 1];
    },
  },
  {
    names: ['PICK'],
    arity: 1,
    run: (ctx, [v], call) => {
      const { list, text } = items(v, call);
      const size = list ? list.length : text.length;
      const i = Math.floor(ctx.random() * size);
      return list ? list[i] : text[i];
    },
  },
  {
    names: ['COUNT'],
    arity: 1,
    run: (_ctx, [v]) => (isList(v) ? v.length : formatValue(v).length),
  },
  {
    names: ['EMPTYP', 'EMPTY?'],
    arity: 1,
    run: (_ctx, [v]) => (isList(v) ? v.length === 0 : formatValue(v).length === 0),
  },
  {
    names: ['MEMBERP', 'MEMBER?'],
    arity: 2,
    run: (_ctx, [x, v]) =>
      isList(v)
        ? v.some((item) => logoEquals(item, x))
        : formatValue(v).toUpperCase().includes(formatValue(x).toUpperCase()),
  },
  {
    names: ['LIST'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args) => [...args],
  },
  {
    names: ['SENTENCE', 'SE'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args) => args.flatMap((v) => (isList(v) ? [...v] : [v])),
  },
  {
    names: ['FPUT'],
    arity: 2,
    run: (_ctx, [x, v], call) => {
      if (!isList(v))
        throw new LogoError(
          `FPUT attend une liste en seconde entrée, pas ${formatValue(v)}`,
          call.pos,
        );
      return [x, ...v];
    },
  },
  {
    names: ['LPUT'],
    arity: 2,
    run: (_ctx, [x, v], call) => {
      if (!isList(v))
        throw new LogoError(
          `LPUT attend une liste en seconde entrée, pas ${formatValue(v)}`,
          call.pos,
        );
      return [...v, x];
    },
  },
  {
    names: ['WORD'],
    arity: 2,
    variadic: { minArity: 0 },
    run: (_ctx, args, call) =>
      args
        .map((v) => {
          if (isList(v))
            throw new LogoError(`WORD attend des mots, pas ${formatValue(v)}`, call.pos);
          return formatValue(v);
        })
        .join(''),
  },
];

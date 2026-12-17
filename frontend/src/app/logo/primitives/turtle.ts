import type { Segment } from '../../turtle/turtle-state';
import { clean, length, sub } from '../../turtle/vector3';
import { hexToRgb } from '../../turtle/drawing';
import { color, num, point, triple } from './args';
import type { ExecutionContext, Primitive } from './types';

/** Trace le segment si le crayon est baissé, et marque un pas d'animation. */
function trace(ctx: ExecutionContext, segment: Segment): void {
  const t = ctx.turtle;
  if (t.penDown) {
    ctx.draw({
      kind: 'line',
      from: segment.from,
      to: segment.to,
      color: t.penErase ? t.background : t.penColor,
      width: t.penSize,
    });
  }
  ctx.touchTurtle();
}

/** Rotation simple : une entrée (angle), appliquée avec le signe donné. */
function rotation(
  names: string[],
  apply: (ctx: ExecutionContext, angle: number) => void,
): Primitive {
  return {
    names,
    arity: 1,
    run(ctx, [angle], call) {
      apply(ctx, num(angle, call));
      ctx.touchTurtle();
    },
  };
}

function setAngle(names: string[], index: 0 | 1 | 2): Primitive {
  return {
    names,
    arity: 1,
    run(ctx, [angle], call) {
      const o = ctx.turtle.orientation();
      o[index] = num(angle, call);
      ctx.turtle.setOrientation(o[0], o[1], o[2]);
      ctx.touchTurtle();
    },
  };
}

function setCoord(names: string[], index: 0 | 1 | 2): Primitive {
  return {
    names,
    arity: 1,
    run(ctx, [value], call) {
      const p = [...ctx.turtle.position] as [number, number, number];
      p[index] = num(value, call);
      trace(ctx, ctx.turtle.moveTo(p));
    },
  };
}

export const TURTLE_PRIMITIVES: Primitive[] = [
  {
    names: ['FORWARD', 'FD'],
    arity: 1,
    run: (ctx, [d], call) => trace(ctx, ctx.turtle.forward(num(d, call))),
  },
  {
    names: ['BACK', 'BK'],
    arity: 1,
    run: (ctx, [d], call) => trace(ctx, ctx.turtle.forward(-num(d, call))),
  },
  rotation(['RIGHT', 'RT'], (ctx, a) => ctx.turtle.right(a)),
  rotation(['LEFT', 'LT'], (ctx, a) => ctx.turtle.right(-a)),
  rotation(['UPPITCH', 'UP'], (ctx, a) => ctx.turtle.uppitch(a)),
  rotation(['DOWNPITCH', 'DOWN'], (ctx, a) => ctx.turtle.uppitch(-a)),
  rotation(['RIGHTROLL', 'RR'], (ctx, a) => ctx.turtle.rightroll(a)),
  rotation(['LEFTROLL', 'LR'], (ctx, a) => ctx.turtle.rightroll(-a)),

  {
    names: ['PENUP', 'PU'],
    arity: 0,
    run: (ctx) => void (ctx.turtle.penDown = false),
  },
  {
    names: ['PENDOWN', 'PD'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.penDown = true;
      ctx.turtle.penErase = false;
    },
  },
  {
    names: ['PENERASE', 'PE'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.penDown = true;
      ctx.turtle.penErase = true;
    },
  },
  {
    names: ['PENPAINT', 'PPT'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.penDown = true;
      ctx.turtle.penErase = false;
    },
  },
  {
    names: ['SETPENCOLOR', 'SETPC'],
    arity: 1,
    run: (ctx, [c], call) => {
      ctx.turtle.penColor = color(c, call);
      ctx.touchTurtle();
    },
  },
  {
    names: ['SETPENSIZE'],
    arity: 1,
    run: (ctx, [size], call) => {
      const n = num(size, call);
      ctx.turtle.penSize = Math.max(0.5, Math.min(50, n));
    },
  },
  {
    names: ['SETBACKGROUND', 'SETBG'],
    arity: 1,
    run: (ctx, [c], call) => {
      ctx.turtle.background = color(c, call);
      ctx.draw({ kind: 'background', color: ctx.turtle.background });
    },
  },
  {
    names: ['PENCOLOR', 'PC'],
    arity: 0,
    run: (ctx) => hexToRgb(ctx.turtle.penColor),
  },
  { names: ['PENSIZE'], arity: 0, run: (ctx) => ctx.turtle.penSize },
  { names: ['PENDOWNP', 'PENDOWN?'], arity: 0, run: (ctx) => ctx.turtle.penDown },

  {
    names: ['CLEARSCREEN', 'CS'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.home();
      ctx.draw({ kind: 'clear' });
      ctx.touchTurtle();
    },
  },
  {
    names: ['CLEAN'],
    arity: 0,
    run: (ctx) => ctx.draw({ kind: 'clear' }),
  },
  {
    names: ['HOME'],
    arity: 0,
    run: (ctx) => {
      const from = ctx.turtle.position;
      ctx.turtle.home();
      trace(ctx, { from, to: ctx.turtle.position });
    },
  },
  {
    names: ['HIDETURTLE', 'HT'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.visible = false;
      ctx.touchTurtle();
    },
  },
  {
    names: ['SHOWTURTLE', 'ST'],
    arity: 0,
    run: (ctx) => {
      ctx.turtle.visible = true;
      ctx.touchTurtle();
    },
  },
  { names: ['SHOWNP', 'SHOWN?'], arity: 0, run: (ctx) => ctx.turtle.visible },

  {
    names: ['SETPOS'],
    arity: 1,
    run: (ctx, [p], call) => trace(ctx, ctx.turtle.moveTo(point(p, call, ctx.turtle.position[2]))),
  },
  {
    names: ['SETXYZ'],
    arity: 3,
    run: (ctx, [x, y, z], call) =>
      trace(ctx, ctx.turtle.moveTo([num(x, call), num(y, call), num(z, call)])),
  },
  setCoord(['SETX'], 0),
  setCoord(['SETY'], 1),
  setCoord(['SETZ'], 2),
  setAngle(['SETHEADING', 'SETH'], 0),
  setAngle(['SETPITCH'], 1),
  setAngle(['SETROLL'], 2),
  {
    names: ['SETORIENTATION'],
    arity: 1,
    run: (ctx, [o], call) => {
      const [h, p, r] = triple(o, call);
      ctx.turtle.setOrientation(h, p, r);
      ctx.touchTurtle();
    },
  },

  { names: ['POS'], arity: 0, run: (ctx) => [...ctx.turtle.cleanPosition()] },
  { names: ['XCOR'], arity: 0, run: (ctx) => ctx.turtle.cleanPosition()[0] },
  { names: ['YCOR'], arity: 0, run: (ctx) => ctx.turtle.cleanPosition()[1] },
  { names: ['ZCOR'], arity: 0, run: (ctx) => ctx.turtle.cleanPosition()[2] },
  { names: ['HEADING'], arity: 0, run: (ctx) => ctx.turtle.orientation()[0] },
  { names: ['PITCH'], arity: 0, run: (ctx) => ctx.turtle.orientation()[1] },
  { names: ['ROLL'], arity: 0, run: (ctx) => ctx.turtle.orientation()[2] },
  { names: ['ORIENTATION'], arity: 0, run: (ctx) => ctx.turtle.orientation() },
  {
    names: ['TOWARDS'],
    arity: 1,
    run: (ctx, [p], call) => ctx.turtle.towards(point(p, call, ctx.turtle.position[2])),
  },
  {
    names: ['DISTANCE'],
    arity: 1,
    run: (ctx, [p], call) =>
      clean(length(sub(point(p, call, ctx.turtle.position[2]), ctx.turtle.position))),
  },
];

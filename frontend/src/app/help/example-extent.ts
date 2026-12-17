import { Interpreter } from '../logo/interpreter';
import type { Vec3 } from '../turtle/vector3';

export interface ExampleExtent {
  /** Extrémités des traits ; vide si l'exemple ne dessine rien. */
  readonly points: readonly Vec3[];
  /** Le dessin sort du plan XY : de face, on ne le verrait pas en entier. */
  readonly inSpace: boolean;
}

/** Les exemples de l'aide sont courts ; simple garde-fou. */
const MAX_STEPS = 200_000;

/** Exécute l'exemple à blanc pour savoir quoi montrer et comment le cadrer avant de l'animer. */
export function exampleExtent(source: string): ExampleExtent {
  const points: Vec3[] = [];
  const interpreter = new Interpreter({
    print: () => undefined,
    draw: (op) => {
      if (op.kind === 'line') points.push(op.from, op.to);
    },
  });
  interpreter.reset();
  const run = interpreter.run(source, 'program');
  for (let i = 0; i < MAX_STEPS && !run.next().done; i++);
  return { points, inSpace: points.some(([, , z]) => Math.abs(z) > 1e-6) };
}

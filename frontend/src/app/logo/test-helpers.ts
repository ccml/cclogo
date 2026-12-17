import { Interpreter } from './interpreter';
import type { DrawOp } from '../turtle/drawing';

export interface RunResult {
  readonly interpreter: Interpreter;
  readonly output: string[];
  readonly ops: DrawOp[];
  readonly lines: Extract<DrawOp, { kind: 'line' }>[];
}

/** Exécute un source jusqu'au bout, sans animation (pour les tests). */
export function runLogo(source: string, maxSteps = 5_000_000): RunResult {
  const output: string[] = [];
  const ops: DrawOp[] = [];
  const interpreter = new Interpreter({ print: (t) => output.push(t), draw: (op) => ops.push(op) });
  interpreter.random = () => 0.5;
  const run = interpreter.run(source);
  for (let i = 0; !run.next().done; i++) {
    if (i > maxSteps) throw new Error('Programme trop long pour un test');
  }
  const lines = ops.filter((op): op is Extract<DrawOp, { kind: 'line' }> => op.kind === 'line');
  return { interpreter, output, ops, lines };
}

/** Exécute et renvoie le texte affiché. */
export function printed(source: string): string {
  return runLogo(source).output.join('\n');
}

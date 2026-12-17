import { Injectable, signal } from '@angular/core';
import { LogoError } from '../logo/errors';
import { Interpreter, type Step } from '../logo/interpreter';
import type { DrawOp, TurtlePose } from '../turtle/drawing';

export type RunStatus = 'idle' | 'running' | 'paused';

export interface ConsoleLine {
  readonly kind: 'input' | 'output' | 'error' | 'info';
  readonly text: string;
}

export interface RunError {
  readonly message: string;
  readonly line?: number;
  readonly col?: number;
  readonly origin?: string;
}

/** Ce qui affiche le dessin (la vue 3D). */
export interface DrawingSink {
  apply(ops: readonly DrawOp[], pose: TurtlePose): void;
}

/** Vitesses proposées, en pas de tortue par seconde (la dernière : instantané). */
export const SPEEDS: readonly { readonly label: string; readonly rate: number }[] = [
  { label: 'Très lente', rate: 3 },
  { label: 'Lente', rate: 15 },
  { label: 'Moyenne', rate: 60 },
  { label: 'Rapide', rate: 300 },
  { label: 'Très rapide', rate: 3000 },
  { label: 'Instantanée', rate: Infinity },
];

const SPEED_KEY = 'cclogo.speed';
const MAX_CONSOLE_LINES = 500;
/** Temps de calcul maximal par image, pour ne jamais geler l'interface. */
const FRAME_BUDGET_MS = 12;

/**
 * Exécute les programmes Logo au rythme choisi, sur le fil principal mais par tranches :
 * le générateur de l'interpréteur rend la main à chaque instruction, on s'arrête à chaque
 * image (requestAnimationFrame). Pause et arrêt sont donc immédiats, même dans une boucle infinie.
 */
@Injectable({ providedIn: 'root' })
export class LogoRuntimeService {
  readonly status = signal<RunStatus>('idle');
  readonly speed = signal(this.loadSpeed());
  readonly output = signal<readonly ConsoleLine[]>([]);
  readonly error = signal<RunError | null>(null);
  readonly procedures = signal<readonly string[]>([]);

  private readonly interpreter = new Interpreter({
    print: (text) => this.log('output', text),
    draw: (op) => this.record(op),
  });

  private sink: DrawingSink | null = null;
  /** Opérations depuis le dernier effacement, pour redessiner une vue qui s'attache. */
  private history: DrawOp[] = [];
  private background: DrawOp | null = null;
  private pending: DrawOp[] = [];

  private current: Generator<Step, void, void> | null = null;
  private allowance = 0;
  private lastTime = 0;
  private waitUntil = 0;
  private frameId = 0;

  constructor() {
    this.interpreter.reset();
  }

  attach(sink: DrawingSink): void {
    this.sink = sink;
    const replay = this.background ? [this.background, ...this.history] : [...this.history];
    sink.apply(replay, this.interpreter.turtle.pose());
    this.pending = [];
  }

  detach(sink: DrawingSink): void {
    if (this.sink === sink) this.sink = null;
  }

  setSpeed(level: number): void {
    const clamped = Math.max(1, Math.min(SPEEDS.length, Math.round(level)));
    this.speed.set(clamped);
    localStorage.setItem(SPEED_KEY, String(clamped));
  }

  /** Exécute le programme de l'éditeur : repart d'un écran et d'un interpréteur vierges. */
  runProgram(source: string): void {
    this.cancel();
    this.error.set(null);
    this.interpreter.reset();
    this.start(this.interpreter.run(source, 'program'));
  }

  /** Exécute une ligne de la console, sans rien effacer. */
  runCommand(line: string): void {
    if (this.status() !== 'idle' || !line.trim()) return;
    this.log('input', line);
    this.error.set(null);
    this.start(this.interpreter.run(line, 'console'));
  }

  pause(): void {
    if (this.status() === 'running') this.status.set('paused');
  }

  resume(): void {
    if (this.status() !== 'paused') return;
    this.status.set('running');
    this.lastTime = performance.now();
    this.schedule();
  }

  stop(): void {
    if (!this.current) return;
    this.cancel();
    this.log('info', 'Programme arrêté.');
  }

  clearOutput(): void {
    this.output.set([]);
  }

  /** Efface le dessin sans toucher aux procédures (bouton « Effacer »). */
  clearScreen(): void {
    if (this.status() !== 'idle') return;
    this.start(this.interpreter.run('CS', 'console'));
  }

  // ---------------------------------------------------------------------------------------

  private start(run: Generator<Step, void, void>): void {
    this.current = run;
    this.allowance = 1;
    this.waitUntil = 0;
    this.lastTime = performance.now();
    this.status.set('running');
    this.schedule();
  }

  private schedule(): void {
    if (!this.frameId) this.frameId = requestAnimationFrame((now) => this.frame(now));
  }

  private frame(now: number): void {
    this.frameId = 0;
    const run = this.current;
    if (!run || this.status() !== 'running') return;
    if (now < this.waitUntil) {
      this.lastTime = now;
      this.schedule();
      return;
    }

    const rate = SPEEDS[this.speed() - 1].rate;
    const dt = Math.min(100, Math.max(0, now - this.lastTime));
    this.lastTime = now;
    this.allowance =
      rate === Infinity
        ? Infinity
        : Math.min(this.allowance + (rate * dt) / 1000, Math.max(1, rate / 20));

    if (this.allowance >= 1) {
      const deadline = performance.now() + FRAME_BUDGET_MS;
      try {
        for (let i = 1; ; i++) {
          const result = run.next();
          if (result.done) {
            this.finish();
            break;
          }
          const step = result.value;
          if (step === 'draw') {
            this.allowance -= 1;
            if (this.allowance < 1) break;
          } else if (typeof step === 'object') {
            this.waitUntil = performance.now() + step.wait;
            break;
          }
          if ((i & 63) === 0 && performance.now() > deadline) break;
        }
      } catch (e) {
        this.fail(e);
      }
    }

    this.flush();
    if (this.current && this.status() === 'running') this.schedule();
  }

  private finish(): void {
    this.current = null;
    this.status.set('idle');
    this.procedures.set(this.interpreter.procedureNames());
  }

  private fail(e: unknown): void {
    this.current = null;
    this.status.set('idle');
    this.procedures.set(this.interpreter.procedureNames());
    if (e instanceof LogoError) {
      // La ligne n'a de sens que pour le programme de l'éditeur, pas pour une ligne de console.
      this.log('error', e.pos?.origin === 'program' ? e.describe() : e.message);
      this.error.set({
        message: e.message,
        line: e.pos?.line,
        col: e.pos?.col,
        origin: e.pos?.origin,
      });
    } else {
      console.error(e);
      const message = `Erreur interne : ${e instanceof Error ? e.message : String(e)}`;
      this.log('error', message);
      this.error.set({ message });
    }
  }

  /** Abandonne l'exécution en cours (les blocs `finally` de l'interpréteur s'exécutent). */
  private cancel(): void {
    const run = this.current;
    this.current = null;
    if (this.frameId) cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.status.set('idle');
    try {
      run?.return();
    } catch {
      // Rien à faire : on abandonne.
    }
    this.flush();
  }

  private record(op: DrawOp): void {
    if (op.kind === 'clear') this.history = [];
    if (op.kind === 'background') this.background = op;
    else this.history.push(op);
    this.pending.push(op);
  }

  private flush(): void {
    if (!this.sink) {
      this.pending = [];
      return;
    }
    this.sink.apply(this.pending, this.interpreter.turtle.pose());
    this.pending = [];
  }

  private log(kind: ConsoleLine['kind'], text: string): void {
    this.output.update((lines) => {
      const next = [...lines, { kind, text }];
      return next.length > MAX_CONSOLE_LINES ? next.slice(-MAX_CONSOLE_LINES) : next;
    });
  }

  private loadSpeed(): number {
    const stored = Number(localStorage.getItem(SPEED_KEY));
    return stored >= 1 && stored <= SPEEDS.length ? stored : 4;
  }
}

import type { SourcePos } from '../errors';
import type { LogoList, Value } from '../values';
import type { DrawOp } from '../../turtle/drawing';
import type { Turtle } from '../../turtle/turtle-state';

/**
 * Pas d'exécution rendu au pilote : `tick` à chaque instruction (pour pouvoir interrompre),
 * `draw` quand la tortue a changé (sert à régler la vitesse), `{ wait }` pour WAIT.
 */
export type Step = 'tick' | 'draw' | { readonly wait: number };

export type Run<T> = Generator<Step, T, void>;

export type PrimitiveResult = Value | undefined | void | Run<Value | undefined>;

export interface CallInfo {
  /** Nom tel qu'écrit par l'utilisateur (pour les messages). */
  readonly name: string;
  readonly pos: SourcePos;
}

/** Ce que l'interpréteur offre aux primitives. */
export interface ExecutionContext {
  readonly turtle: Turtle;
  /** Pile des compteurs de REPEAT / FOREVER (REPCOUNT lit le dernier). */
  readonly repcounts: number[];
  draw(op: DrawOp): void;
  /** Signale que la tortue a bougé ou tourné : l'exécution marque un pas d'animation. */
  touchTurtle(): void;
  print(text: string): void;
  random(): number;
  /** Exécute une liste d'instructions ; avec `allowValue`, renvoie la valeur de la dernière. */
  runList(list: LogoList, pos: SourcePos, allowValue: boolean): Run<Value | undefined>;
  /** Évalue chaque expression d'une liste (`[i 1 :n]` de FOR). */
  evalListItems(list: LogoList, pos: SourcePos): Run<Value[]>;
  getVar(name: string, pos: SourcePos): Value;
  /** MAKE : modifie la variable visible, sinon crée une variable globale. */
  setVar(name: string, value: Value): void;
  /** LOCAL : crée la variable dans la procédure en cours. */
  setLocal(name: string, value: Value | undefined): void;
}

export interface Primitive {
  /** Noms en majuscules, le premier est le nom complet. */
  readonly names: readonly string[];
  /** Nombre d'entrées sans parenthèses. */
  readonly arity: number;
  /** Accepte un nombre quelconque d'entrées (au moins `minArity`) entre parenthèses : `(SUM 1 2 3)`. */
  readonly variadic?: { readonly minArity: number };
  run(ctx: ExecutionContext, args: Value[], call: CallInfo): PrimitiveResult;
}

/** STOP : sort de la procédure en cours. */
export class StopSignal {
  constructor(readonly pos: SourcePos) {}
}

/** OUTPUT : sort de la procédure en cours en renvoyant une valeur. */
export class OutputSignal {
  constructor(
    readonly value: Value,
    readonly pos: SourcePos,
  ) {}
}

import type { Vec3 } from './vector3';

/** Opérations produites par l'interpréteur et consommées par la vue 3D. */
export type DrawOp =
  | {
      readonly kind: 'line';
      readonly from: Vec3;
      readonly to: Vec3;
      readonly color: number;
      readonly width: number;
    }
  | { readonly kind: 'clear' }
  | { readonly kind: 'background'; readonly color: number };

/** Pose de la tortue, pour l'afficher. */
export interface TurtlePose {
  readonly position: Vec3;
  readonly heading: Vec3;
  readonly left: Vec3;
  readonly up: Vec3;
  readonly visible: boolean;
  readonly penColor: number;
}

/** Palette Logo classique (index 0 à 15). */
export const PALETTE: readonly number[] = [
  0x000000, // 0 noir
  0x0000ff, // 1 bleu
  0x00ff00, // 2 vert
  0x00ffff, // 3 cyan
  0xff0000, // 4 rouge
  0xff00ff, // 5 magenta
  0xffff00, // 6 jaune
  0xffffff, // 7 blanc
  0x9b6036, // 8 brun
  0xc5884b, // 9 beige
  0x64a240, // 10 vert forêt
  0x78bbbb, // 11 aqua
  0xff958c, // 12 saumon
  0x9071d0, // 13 violet
  0xffa300, // 14 orange
  0xb7b7b7, // 15 gris
];

export const DEFAULT_BACKGROUND = 0x0d1220;
export const DEFAULT_PEN_COLOR = 0xffffff;
export const DEFAULT_PEN_SIZE = 2;

export function rgbToHex(r: number, g: number, b: number): number {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (c(r) << 16) | (c(g) << 8) | c(b);
}

export function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
}

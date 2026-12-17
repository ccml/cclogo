/** Petite algèbre 3D, sans dépendance à Three.js : utilisée par la tortue et l'interpréteur. */
export type Vec3 = readonly [number, number, number];

export const ORIGIN: Vec3 = [0, 0, 0];

export function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(a: Vec3, k: number): Vec3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function length(a: Vec3): number {
  return Math.sqrt(dot(a, a));
}

export function normalize(a: Vec3): Vec3 {
  const len = length(a);
  return len === 0 ? a : scale(a, 1 / len);
}

/** a·cos θ + b·sin θ : rotation de a vers b dans le plan (a, b), b orthogonal à a. */
export function rotateToward(a: Vec3, b: Vec3, cos: number, sin: number): Vec3 {
  return [a[0] * cos + b[0] * sin, a[1] * cos + b[1] * sin, a[2] * cos + b[2] * sin];
}

export const DEG = Math.PI / 180;

/** Cosinus et sinus d'un angle en degrés, exacts pour les multiples de 90°. */
export function cosSinDeg(angle: number): [number, number] {
  const a = ((angle % 360) + 360) % 360;
  if (a === 0) return [1, 0];
  if (a === 90) return [0, 1];
  if (a === 180) return [-1, 0];
  if (a === 270) return [0, -1];
  return [Math.cos(a * DEG), Math.sin(a * DEG)];
}

/**
 * Nettoie le bruit numérique pour l'affichage : 1e-14 devient 0, 99,99999999999 devient 100.
 * N'est jamais appliqué à l'état interne, seulement aux valeurs rendues à l'utilisateur.
 */
export function clean(value: number): number {
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) < 1e-9) return rounded === 0 ? 0 : rounded;
  return Number(value.toPrecision(12));
}

/** Ramène un angle dans [0, 360). */
export function normalizeAngle(angle: number): number {
  const a = clean(((angle % 360) + 360) % 360);
  return a === 360 ? 0 : a;
}

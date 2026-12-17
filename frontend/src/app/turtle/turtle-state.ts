import {
  DEFAULT_BACKGROUND,
  DEFAULT_PEN_COLOR,
  DEFAULT_PEN_SIZE,
  type TurtlePose,
} from './drawing';
import {
  DEG,
  ORIGIN,
  add,
  clean,
  cosSinDeg,
  cross,
  dot,
  normalize,
  normalizeAngle,
  rotateToward,
  scale,
  sub,
  type Vec3,
} from './vector3';

/** Repère initial : nez vers +y, aile gauche vers -x, dos vers +z (le plan XY vu de face). */
const INITIAL_HEADING: Vec3 = [0, 1, 0];
const INITIAL_LEFT: Vec3 = [-1, 0, 0];
const INITIAL_UP: Vec3 = [0, 0, 1];

export interface Segment {
  readonly from: Vec3;
  readonly to: Vec3;
}

/**
 * État de la tortue 3D. L'orientation est un repère orthonormé direct (nez, aile gauche, dos),
 * avec nez × aile gauche = dos. Les rotations se font dans le repère propre de la tortue,
 * comme pour un avion ; jamais d'angles d'Euler stockés (blocage de cardan).
 */
export class Turtle {
  position: Vec3 = ORIGIN;
  heading: Vec3 = INITIAL_HEADING;
  left: Vec3 = INITIAL_LEFT;
  up: Vec3 = INITIAL_UP;

  penDown = true;
  penErase = false;
  penColor = DEFAULT_PEN_COLOR;
  penSize = DEFAULT_PEN_SIZE;
  background = DEFAULT_BACKGROUND;
  visible = true;

  /** Remet tout à l'état initial (couleurs comprises). */
  reset(): void {
    this.home();
    this.penDown = true;
    this.penErase = false;
    this.penColor = DEFAULT_PEN_COLOR;
    this.penSize = DEFAULT_PEN_SIZE;
    this.background = DEFAULT_BACKGROUND;
    this.visible = true;
  }

  /** Position et orientation initiales, sans toucher au crayon. */
  home(): void {
    this.position = ORIGIN;
    this.resetOrientation();
  }

  private resetOrientation(): void {
    this.heading = INITIAL_HEADING;
    this.left = INITIAL_LEFT;
    this.up = INITIAL_UP;
  }

  /** Avance (ou recule si distance < 0) ; renvoie le segment parcouru. */
  forward(distance: number): Segment {
    const from = this.position;
    this.position = add(from, scale(this.heading, distance));
    return { from, to: this.position };
  }

  /** Va à une position ; renvoie le segment parcouru. */
  moveTo(target: Vec3): Segment {
    const from = this.position;
    this.position = target;
    return { from, to: target };
  }

  /** Lacet : tourne à droite (angle > 0) autour de l'axe du dos. */
  right(angle: number): void {
    const [c, s] = cosSinDeg(angle);
    const h = this.heading;
    const l = this.left;
    this.heading = rotateToward(h, scale(l, -1), c, s);
    this.left = rotateToward(l, h, c, s);
    this.orthonormalize();
  }

  /** Tangage : le nez monte vers le dos (angle > 0). */
  uppitch(angle: number): void {
    const [c, s] = cosSinDeg(angle);
    const h = this.heading;
    const u = this.up;
    this.heading = rotateToward(h, u, c, s);
    this.up = rotateToward(u, scale(h, -1), c, s);
    this.orthonormalize();
  }

  /** Roulis : roule vers la droite (angle > 0), le dos penche vers l'aile droite. */
  rightroll(angle: number): void {
    const [c, s] = cosSinDeg(angle);
    const l = this.left;
    const u = this.up;
    this.up = rotateToward(u, scale(l, -1), c, s);
    this.left = rotateToward(l, u, c, s);
    this.orthonormalize();
  }

  /** Ré-orthonormalise le repère pour éviter la dérive numérique. */
  private orthonormalize(): void {
    const h = normalize(this.heading);
    const u = normalize(sub(this.up, scale(h, dot(this.up, h))));
    this.heading = h;
    this.up = u;
    this.left = cross(u, h);
  }

  /**
   * Orientation sous forme [cap, tangage, roulis], en degrés dans [0, 360).
   * Convention : partir du repère initial, tourner à droite du cap, cabrer du tangage,
   * rouler à droite du roulis. Dans le plan XY, le cap est celui du Logo 2D.
   */
  orientation(): [number, number, number] {
    const h = this.heading;
    const pitch = Math.asin(Math.max(-1, Math.min(1, h[2]))) / DEG;
    const horizontal = Math.hypot(h[0], h[1]);
    const heading = horizontal > 1e-9 ? Math.atan2(h[0], h[1]) / DEG : 0;

    const ref = new Turtle();
    ref.right(heading);
    ref.uppitch(pitch);
    const roll = Math.atan2(-dot(this.up, ref.left), dot(this.up, ref.up)) / DEG;

    return [normalizeAngle(heading), normalizeAngle(pitch), normalizeAngle(roll)];
  }

  setOrientation(heading: number, pitch: number, roll: number): void {
    this.resetOrientation();
    this.right(heading);
    this.uppitch(pitch);
    this.rightroll(roll);
  }

  /** Cap (au sens 2D, projection sur le plan XY) pour viser un point. */
  towards(target: Vec3): number {
    const d = sub(target, this.position);
    if (Math.abs(d[0]) < 1e-12 && Math.abs(d[1]) < 1e-12) return 0;
    return normalizeAngle(Math.atan2(d[0], d[1]) / DEG);
  }

  /** Position nettoyée du bruit numérique, pour l'affichage. */
  cleanPosition(): Vec3 {
    return [clean(this.position[0]), clean(this.position[1]), clean(this.position[2])];
  }

  pose(): TurtlePose {
    return {
      position: this.position,
      heading: this.heading,
      left: this.left,
      up: this.up,
      visible: this.visible,
      penColor: this.penColor,
    };
  }
}

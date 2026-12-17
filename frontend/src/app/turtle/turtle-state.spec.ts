import { Turtle } from './turtle-state';
import { clean, cross, dot, length, type Vec3 } from './vector3';

function cleaned(v: Vec3): number[] {
  return v.map(clean);
}

function expectOrthonormal(t: Turtle): void {
  expect(length(t.heading)).toBeCloseTo(1, 12);
  expect(length(t.left)).toBeCloseTo(1, 12);
  expect(length(t.up)).toBeCloseTo(1, 12);
  expect(dot(t.heading, t.left)).toBeCloseTo(0, 12);
  expect(dot(t.heading, t.up)).toBeCloseTo(0, 12);
  // Repère direct : nez × aile gauche = dos.
  cross(t.heading, t.left).forEach((c, i) => expect(c).toBeCloseTo(t.up[i], 12));
}

describe('Turtle', () => {
  it('démarre au centre, nez vers +y, dos vers +z', () => {
    const t = new Turtle();
    expect(t.position).toEqual([0, 0, 0]);
    expect(t.heading).toEqual([0, 1, 0]);
    expect(t.up).toEqual([0, 0, 1]);
    expect(t.orientation()).toEqual([0, 0, 0]);
  });

  it('tourne à droite dans le sens horaire vu de face', () => {
    const t = new Turtle();
    t.right(90);
    expect(cleaned(t.heading)).toEqual([1, 0, 0]);
    expect(t.orientation()).toEqual([90, 0, 0]);
  });

  it('cabre vers le dos, pique vers le ventre', () => {
    const t = new Turtle();
    t.uppitch(90);
    expect(cleaned(t.heading)).toEqual([0, 0, 1]);
    expect(cleaned(t.up)).toEqual([0, -1, 0]);
    t.uppitch(-180);
    expect(cleaned(t.heading)).toEqual([0, 0, -1]);
  });

  it('roule à droite : le dos penche vers la droite', () => {
    const t = new Turtle();
    t.rightroll(90);
    expect(cleaned(t.up)).toEqual([1, 0, 0]);
    expect(cleaned(t.heading)).toEqual([0, 1, 0]);
  });

  it.each(['right', 'uppitch', 'rightroll'] as const)(
    '%s puis son inverse revient à l’état initial',
    (rotate) => {
      const t = new Turtle();
      t[rotate](37);
      t[rotate](-37);
      expect(cleaned(t.heading)).toEqual([0, 1, 0]);
      expect(cleaned(t.left)).toEqual([-1, 0, 0]);
      expect(cleaned(t.up)).toEqual([0, 0, 1]);
    },
  );

  it('reste orthonormée après des milliers de rotations', () => {
    const t = new Turtle();
    for (let i = 0; i < 10_000; i++) {
      t.right(7.3);
      t.uppitch(3.1);
      t.rightroll(11.7);
    }
    expectOrthonormal(t);
  });

  it('les rotations composées suivent le repère propre de la tortue', () => {
    // Rouler de 90° puis tourner à droite : la tortue tourne vers le bas (-z).
    const t = new Turtle();
    t.rightroll(90);
    t.right(90);
    expect(cleaned(t.heading)).toEqual([0, 0, -1]);
  });

  it('relit l’orientation qu’on lui donne', () => {
    const cases: [number, number, number][] = [
      [30, 20, 10],
      [200, 300, 45],
      [0, 90, 0],
      [123, 45, 270],
    ];
    for (const [h, p, r] of cases) {
      const t = new Turtle();
      t.setOrientation(h, p, r);
      const [h2, p2, r2] = t.orientation();
      const back = new Turtle();
      back.setOrientation(h2, p2, r2);
      // Même repère, même si la décomposition en angles peut différer.
      t.heading.forEach((c, i) => expect(back.heading[i]).toBeCloseTo(c, 9));
      t.up.forEach((c, i) => expect(back.up[i]).toBeCloseTo(c, 9));
    }
  });

  it('donne cap, tangage et roulis simples dans les cas simples', () => {
    const t = new Turtle();
    t.right(45);
    t.uppitch(30);
    t.rightroll(60);
    expect(t.orientation()).toEqual([45, 30, 60]);
  });

  it('vise un point avec towards', () => {
    const t = new Turtle();
    expect(t.towards([10, 10, 0])).toBe(45);
    expect(t.towards([-10, 0, 0])).toBe(270);
  });
});

import { Box3, Color, Group, Vector2, Vector3 } from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type { DrawOp } from '../turtle/drawing';

/** Segments par morceau : seul le dernier morceau est reconstruit quand le dessin grandit. */
const CHUNK_SIZE = 4096;

class Chunk {
  readonly positions: number[] = [];
  readonly colors: number[] = [];
  readonly mesh: LineSegments2;
  dirty = false;

  constructor(
    readonly width: number,
    material: LineMaterial,
  ) {
    this.mesh = new LineSegments2(new LineSegmentsGeometry(), material);
    this.mesh.frustumCulled = false;
  }

  get count(): number {
    return this.positions.length / 6;
  }

  /**
   * Reconstruit la géométrie du morceau. Une nouvelle géométrie à chaque fois : Three.js
   * mémorise le nombre d'instances d'une géométrie instanciée à son premier rendu, et
   * ignorerait les segments ajoutés ensuite.
   */
  flush(): void {
    if (!this.dirty) return;
    const geometry = new LineSegmentsGeometry();
    geometry.setPositions(this.positions);
    geometry.setColors(this.colors);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
    this.dirty = false;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/**
 * Le dessin de la tortue : des segments épais (LineSegments2), groupés par épaisseur et par
 * morceaux de taille bornée, pour qu'un dessin de centaines de milliers de segments reste fluide.
 */
export class DrawingMesh {
  readonly group = new Group();
  readonly bounds = new Box3();

  private chunks: Chunk[] = [];
  private current: Chunk | null = null;
  private readonly materials = new Map<number, LineMaterial>();
  private readonly resolution = new Vector2(1, 1);
  private readonly color = new Color();

  /** Applique des segments ; renvoie vrai si le dessin a changé. */
  apply(ops: readonly DrawOp[]): boolean {
    let changed = false;
    for (const op of ops) {
      if (op.kind === 'clear') {
        this.clear();
        changed = true;
      } else if (op.kind === 'line') {
        this.addLine(op);
        changed = true;
      }
    }
    for (const chunk of this.chunks) chunk.flush();
    return changed;
  }

  private addLine(op: Extract<DrawOp, { kind: 'line' }>): void {
    let chunk = this.current;
    if (!chunk || chunk.width !== op.width || chunk.count >= CHUNK_SIZE) {
      chunk = new Chunk(op.width, this.materialFor(op.width));
      this.chunks.push(chunk);
      this.group.add(chunk.mesh);
      this.current = chunk;
    }
    chunk.positions.push(op.from[0], op.from[1], op.from[2], op.to[0], op.to[1], op.to[2]);
    // Couleur sRGB du programme convertie dans l'espace de travail linéaire de Three.js.
    this.color.setHex(op.color);
    const { r, g, b } = this.color;
    chunk.colors.push(r, g, b, r, g, b);
    chunk.dirty = true;
    this.bounds.expandByPoint(new Vector3(op.from[0], op.from[1], op.from[2]));
    this.bounds.expandByPoint(new Vector3(op.to[0], op.to[1], op.to[2]));
  }

  private materialFor(width: number): LineMaterial {
    let material = this.materials.get(width);
    if (!material) {
      material = new LineMaterial({ linewidth: width, vertexColors: true, worldUnits: false });
      material.resolution.copy(this.resolution);
      this.materials.set(width, material);
    }
    return material;
  }

  setResolution(width: number, height: number): void {
    this.resolution.set(width, height);
    for (const m of this.materials.values()) m.resolution.set(width, height);
  }

  get segmentCount(): number {
    return this.chunks.reduce((n, c) => n + c.count, 0);
  }

  clear(): void {
    for (const chunk of this.chunks) {
      this.group.remove(chunk.mesh);
      chunk.dispose();
    }
    this.chunks = [];
    this.current = null;
    this.bounds.makeEmpty();
  }

  dispose(): void {
    this.clear();
    for (const m of this.materials.values()) m.dispose();
    this.materials.clear();
  }
}

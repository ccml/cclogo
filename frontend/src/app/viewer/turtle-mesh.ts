import {
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import type { TurtlePose } from '../turtle/drawing';

/**
 * Modèle de la tortue : une pointe à quatre faces (le nez) et un aileron sur le dos,
 * pour lire d'un coup d'œil le cap, le tangage et le roulis.
 * Repère local : +y = nez, +z = dos, +x = aile droite.
 */
export class TurtleMesh {
  readonly object = new Group();
  private readonly materials: MeshStandardMaterial[] = [];
  private readonly geometries: BufferGeometry[] = [];

  constructor() {
    const bodyMaterial = new MeshStandardMaterial({
      color: 0x3ddc84,
      flatShading: true,
      roughness: 0.5,
    });
    const finMaterial = new MeshStandardMaterial({
      color: 0xffd166,
      side: DoubleSide,
      roughness: 0.6,
    });
    this.materials.push(bodyMaterial, finMaterial);

    const body = new ConeGeometry(7, 22, 4);
    body.rotateY(Math.PI / 4);
    body.scale(1, 1, 0.45);
    body.translate(0, 4, 0);

    const fin = new BufferGeometry();
    fin.setAttribute('position', new Float32BufferAttribute([0, -6, 0, 0, 8, 0, 0, -6, 9], 3));
    fin.computeVertexNormals();
    this.geometries.push(body, fin);

    this.object.add(new Mesh(body, bodyMaterial), new Mesh(fin, finMaterial));
    this.object.matrixAutoUpdate = false;
  }

  private pose: TurtlePose | null = null;
  private scale = 1;

  update(pose: TurtlePose): void {
    this.pose = pose;
    this.refresh();
  }

  /** Taille de la tortue, pour qu'elle reste visible quelle que soit la distance de la caméra. */
  setScale(scale: number): void {
    this.scale = scale;
    this.refresh();
  }

  private refresh(): void {
    const pose = this.pose;
    if (!pose) return;
    this.object.visible = pose.visible;
    const k = this.scale;
    const right = new Vector3(-pose.left[0], -pose.left[1], -pose.left[2]).multiplyScalar(k);
    const heading = new Vector3(...pose.heading).multiplyScalar(k);
    const up = new Vector3(...pose.up).multiplyScalar(k);
    const m = new Matrix4().makeBasis(right, heading, up);
    m.setPosition(pose.position[0], pose.position[1], pose.position[2]);
    this.object.matrix.copy(m);
    this.object.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}

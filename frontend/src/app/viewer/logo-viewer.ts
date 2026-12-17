import {
  AxesHelper,
  Box3,
  Color,
  DirectionalLight,
  GridHelper,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DEFAULT_BACKGROUND, type DrawOp, type TurtlePose } from '../turtle/drawing';
import type { Vec3 } from '../turtle/vector3';
import { DrawingMesh } from './drawing-mesh';
import { TurtleMesh } from './turtle-mesh';

export type ViewName = 'front' | 'top' | 'side' | 'iso';

/** Direction de la caméra (depuis la cible) pour chaque vue prédéfinie. */
const VIEW_DIRECTIONS: Record<ViewName, Vector3> = {
  front: new Vector3(0, 0, 1),
  top: new Vector3(0, 1, 0.0001),
  side: new Vector3(1, 0, 0),
  iso: new Vector3(1, 0.8, 1.2),
};

/** Taille de la scène quand rien n'est encore dessiné. */
const DEFAULT_RADIUS = 220;

/**
 * Scène Three.js de la tortue : rendu à la demande (seulement quand quelque chose change),
 * caméra en orbite, axes, grille du plan XY.
 */
export class LogoViewer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(45, 1, 1, 100_000);
  private readonly controls: OrbitControls;
  private readonly drawing = new DrawingMesh();
  private readonly turtle = new TurtleMesh();
  private readonly axes = new AxesHelper(DEFAULT_RADIUS);
  private readonly grid = new GridHelper(800, 16, 0x3a4766, 0x232c44);
  private readonly resizeObserver: ResizeObserver;
  private renderPending = false;
  private width = 0;
  private height = 0;

  constructor(
    private readonly container: HTMLElement,
    options: { readonly zoom?: boolean } = {},
  ) {
    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    this.scene.background = new Color(DEFAULT_BACKGROUND);
    this.scene.add(new HemisphereLight(0xffffff, 0x334466, 2));
    const sun = new DirectionalLight(0xffffff, 1.5);
    sun.position.set(1, 2, 3);
    this.scene.add(sun);

    // La grille est dans le plan XY, celui où dessinent les programmes 2D.
    this.grid.rotation.x = Math.PI / 2;
    this.grid.position.z = -0.5;
    this.scene.add(this.grid, this.axes, this.drawing.group, this.turtle.object);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableZoom = options.zoom ?? true;
    this.controls.addEventListener('change', () => {
      this.updateTurtleScale();
      this.requestRender();
    });
    this.camera.position.set(0, 0, 600);
    this.setView('front');

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  apply(ops: readonly DrawOp[], pose: TurtlePose): void {
    for (const op of ops) {
      if (op.kind === 'background') this.scene.background = new Color(op.color);
    }
    this.drawing.apply(ops);
    this.turtle.update(pose);
    this.requestRender();
  }

  setAxesVisible(visible: boolean): void {
    this.axes.visible = visible;
    this.requestRender();
  }

  setGridVisible(visible: boolean): void {
    this.grid.visible = visible;
    this.requestRender();
  }

  get segmentCount(): number {
    return this.drawing.segmentCount;
  }

  /** Place la caméra selon une vue prédéfinie, en gardant le dessin cadré. */
  setView(view: ViewName): void {
    this.frame(VIEW_DIRECTIONS[view].clone().normalize());
  }

  /** Ajuste la caméra au dessin, dans la direction actuelle. */
  fit(): void {
    this.frame(this.camera.position.clone().sub(this.controls.target).normalize());
  }

  /** Cadre des points connus d'avance, avant que le dessin ne soit tracé. */
  frameOn(points: readonly Vec3[], view: ViewName): void {
    const bounds = new Box3().setFromPoints(points.map((p) => new Vector3(...p)));
    this.frame(VIEW_DIRECTIONS[view].clone().normalize(), bounds);
  }

  private frame(direction: Vector3, bounds: Box3 = this.drawing.bounds): void {
    const sphere = new Sphere(new Vector3(), DEFAULT_RADIUS);
    if (!bounds.isEmpty()) {
      bounds.getBoundingSphere(sphere);
      sphere.radius = Math.max(sphere.radius, 40);
    }
    const fov = (this.camera.fov * Math.PI) / 180;
    const fitHeight = sphere.radius / Math.sin(fov / 2);
    const fitWidth = fitHeight / Math.min(1, this.camera.aspect);
    const distance = Math.max(fitHeight, fitWidth) * 1.05;

    this.controls.target.copy(sphere.center);
    this.camera.position.copy(sphere.center).addScaledVector(direction, distance);
    this.camera.near = Math.max(0.1, distance / 1000);
    this.camera.far = distance * 100;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.updateTurtleScale();
    this.requestRender();
  }

  /** Image PNG de la vue actuelle. */
  snapshot(): string {
    this.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  private updateTurtleScale(): void {
    const distance = this.camera.position.distanceTo(this.controls.target);
    this.turtle.setScale(Math.max(0.3, distance / 600));
  }

  private resize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0 || (width === this.width && height === this.height)) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.drawing.setResolution(width, height);
    this.render();
  }

  requestRender(): void {
    if (this.renderPending) return;
    this.renderPending = true;
    requestAnimationFrame(() => {
      this.renderPending = false;
      this.render();
    });
  }

  private render(): void {
    if (this.width === 0 || this.height === 0) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.drawing.dispose();
    this.turtle.dispose();
    this.axes.dispose();
    this.grid.dispose();
    this.renderer.dispose();
    // Rend le contexte WebGL tout de suite : le navigateur en limite le nombre.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

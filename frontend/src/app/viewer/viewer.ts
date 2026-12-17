import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import { LogoRuntimeService } from '../runtime/logo-runtime.service';
import { LogoViewer, type ViewName } from './logo-viewer';

const PREFS_KEY = 'cclogo.viewer';

interface ViewerPrefs {
  axes: boolean;
  grid: boolean;
}

/** Vue 3D du dessin, avec les commandes de caméra. */
@Component({
  selector: 'app-viewer',
  templateUrl: './viewer.html',
  styleUrl: './viewer.scss',
})
export class ViewerComponent implements OnDestroy {
  private readonly runtime = inject(LogoRuntimeService);
  private readonly canvasHost = viewChild.required<ElementRef<HTMLElement>>('canvasHost');
  private viewer: LogoViewer | null = null;

  protected readonly axes = signal(true);
  protected readonly grid = signal(true);
  protected readonly webglError = signal(false);

  protected readonly views: readonly { id: ViewName; label: string; title: string }[] = [
    { id: 'front', label: 'Face', title: 'Vue de face (plan XY)' },
    { id: 'top', label: 'Dessus', title: 'Vue de dessus' },
    { id: 'side', label: 'Côté', title: 'Vue de côté' },
    { id: 'iso', label: '3D', title: 'Vue en perspective' },
  ];

  constructor() {
    const prefs = this.loadPrefs();
    this.axes.set(prefs.axes);
    this.grid.set(prefs.grid);

    afterNextRender(() => {
      try {
        this.viewer = new LogoViewer(this.canvasHost().nativeElement);
      } catch (e) {
        console.error(e);
        this.webglError.set(true);
        return;
      }
      this.viewer.setAxesVisible(this.axes());
      this.viewer.setGridVisible(this.grid());
      this.runtime.attach(this.viewer);
    });

    effect(() => {
      const prefs: ViewerPrefs = { axes: this.axes(), grid: this.grid() };
      this.viewer?.setAxesVisible(prefs.axes);
      this.viewer?.setGridVisible(prefs.grid);
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    });
  }

  protected setView(view: ViewName): void {
    this.viewer?.setView(view);
  }

  protected fit(): void {
    this.viewer?.fit();
  }

  protected exportPng(): void {
    if (!this.viewer) return;
    const link = document.createElement('a');
    link.href = this.viewer.snapshot();
    link.download = 'dessin-logo.png';
    link.click();
  }

  private loadPrefs(): ViewerPrefs {
    try {
      const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<ViewerPrefs>;
      return { axes: parsed.axes !== false, grid: parsed.grid !== false };
    } catch {
      return { axes: true, grid: true };
    }
  }

  ngOnDestroy(): void {
    if (this.viewer) {
      this.runtime.detach(this.viewer);
      this.viewer.dispose();
    }
  }
}

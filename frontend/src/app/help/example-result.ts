import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import { LogoRuntimeService } from '../runtime/logo-runtime.service';
import { LogoViewer } from '../viewer/logo-viewer';
import { exampleExtent } from './example-extent';

/**
 * Exécute un exemple de l'aide et montre son résultat sur place : dessin, texte, ou les deux.
 * Son interpréteur est à lui : ni le programme ouvert ni son dessin ne sont touchés.
 */
@Component({
  selector: 'app-example-result',
  template: `
    <h5>Résultat</h5>
    @if (draws() && !webglError()) {
      <div #canvasHost class="canvas" role="img" aria-label="Dessin de l’exemple"></div>
    }
    @if (webglError()) {
      <p>Votre navigateur ne permet pas l'affichage 3D (WebGL indisponible).</p>
    }
    @if (runtime.output().length > 0) {
      <div class="text" role="status">
        @for (line of runtime.output(); track $index) {
          <div [class]="line.kind">{{ line.text }}</div>
        }
      </div>
    }
  `,
  styleUrl: './example-result.scss',
  providers: [LogoRuntimeService],
})
export class ExampleResultComponent implements OnDestroy {
  readonly source = input.required<string>();

  protected readonly runtime = inject(LogoRuntimeService);
  protected readonly webglError = signal(false);
  private readonly extent = computed(() => exampleExtent(this.source()));
  protected readonly draws = computed(() => this.extent().points.length > 0);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly canvasHost = viewChild<ElementRef<HTMLElement>>('canvasHost');
  private viewer: LogoViewer | null = null;
  private started = false;

  constructor() {
    afterNextRender(() => {
      const host = this.canvasHost()?.nativeElement;
      if (host) this.createViewer(host);
      this.started = true;
      this.runtime.runProgram(this.source());
      this.element.scrollIntoView({ block: 'nearest' });
    });

    effect(() => {
      const idle = this.runtime.status() === 'idle';
      // Le texte s'ajoute sous le dessin : on le garde visible.
      if (idle && this.started) this.element.scrollIntoView({ block: 'nearest' });
    });
  }

  private createViewer(host: HTMLElement): void {
    try {
      // Sans zoom : la molette continue de faire défiler l'aide.
      this.viewer = new LogoViewer(host, { zoom: false });
    } catch (e) {
      console.error(e);
      this.webglError.set(true);
      return;
    }
    const { points, inSpace } = this.extent();
    this.viewer.frameOn(points, inSpace ? 'iso' : 'front');
    this.runtime.attach(this.viewer);
  }

  ngOnDestroy(): void {
    this.runtime.stop();
    if (this.viewer) {
      this.runtime.detach(this.viewer);
      this.viewer.dispose();
    }
  }
}

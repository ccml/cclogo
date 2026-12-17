import {
  Component,
  ElementRef,
  afterNextRender,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild,
  type OnDestroy,
} from '@angular/core';
import { indentUnit } from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { EditorState, Prec, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { oneDarkTheme } from '@codemirror/theme-one-dark';
import { basicSetup } from 'codemirror';
import type { RunError } from '../runtime/logo-runtime.service';
import { logoHighlight, logoLanguage } from './logo-language';

/** Éditeur de programmes Logo (CodeMirror 6). */
@Component({
  selector: 'app-editor',
  template: '<div class="editor" #host></div>',
  styles: `
    :host {
      display: block;
      min-height: 0;
    }
    .editor {
      height: 100%;
    }
    .editor ::ng-deep .cm-editor {
      height: 100%;
      font-size: 15px;
    }
    .editor ::ng-deep .cm-scroller {
      font-family: var(--mono);
      line-height: 1.55;
    }
  `,
})
export class EditorComponent implements OnDestroy {
  /** Source à afficher quand `docKey` change (programme ouvert). */
  readonly source = input.required<string>();
  /** Identifiant du document : le changer remplace le contenu et l'historique d'annulation. */
  readonly docKey = input<string | null>(null);
  readonly error = input<RunError | null>(null);

  readonly sourceChange = output<string>();
  readonly runRequested = output<void>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly view = signal<EditorView | null>(null);

  constructor() {
    afterNextRender(() => {
      this.view.set(
        new EditorView({
          parent: this.host().nativeElement,
          state: this.createState(untracked(this.source)),
        }),
      );
    });

    effect(() => {
      const view = this.view();
      this.docKey();
      if (!view) return;
      const source = untracked(this.source);
      if (view.state.doc.toString() !== source) view.setState(this.createState(source));
    });

    effect(() => {
      const view = this.view();
      const error = this.error();
      if (!view) return;
      view.dispatch(setDiagnostics(view.state, error ? this.diagnosticsFor(view, error) : []));
    });
  }

  focus(): void {
    this.view()?.focus();
  }

  private createState(doc: string): EditorState {
    const extensions: Extension[] = [
      basicSetup,
      indentUnit.of('  '),
      logoLanguage,
      logoHighlight,
      oneDarkTheme,
      lintGutter(),
      // Priorité maximale : sinon Mod-Enter insère une ligne (raccourci par défaut de CodeMirror).
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            preventDefault: true,
            run: () => {
              this.runRequested.emit();
              return true;
            },
          },
        ]),
      ),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) this.sourceChange.emit(update.state.doc.toString());
      }),
      EditorView.contentAttributes.of({ 'aria-label': 'Programme Logo', spellcheck: 'false' }),
    ];
    return EditorState.create({ doc, extensions });
  }

  private diagnosticsFor(view: EditorView, error: RunError): Diagnostic[] {
    if (error.origin !== 'program' || !error.line) return [];
    const doc = view.state.doc;
    if (error.line > doc.lines) return [];
    const line = doc.line(error.line);
    const from = Math.min(line.to, line.from + Math.max(0, (error.col ?? 1) - 1));
    const rest = doc.sliceString(from, line.to);
    const word = /^[^\s[\]()]+/.exec(rest)?.[0].length ?? 0;
    return [{ from, to: Math.max(from + word, from), severity: 'error', message: error.message }];
  }

  ngOnDestroy(): void {
    this.view()?.destroy();
  }
}

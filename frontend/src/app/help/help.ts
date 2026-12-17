import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, computed, effect, model, signal, viewChild } from '@angular/core';
import { HELP, aliasesOf, searchHelp } from './help-topics';
import { ExampleResultComponent } from './example-result';
import { MANUAL, searchManual } from './manual';

type HelpTab = 'manual' | 'language';

/** Fenêtre d'aide : manuel du site et langage Logo, avec recherche et exemples exécutables. */
@Component({
  selector: 'app-help',
  imports: [NgTemplateOutlet, ExampleResultComponent],
  templateUrl: './help.html',
  styleUrl: './help.scss',
})
export class HelpComponent {
  readonly open = model(false);

  protected readonly tab = signal<HelpTab>('manual');
  protected readonly query = signal('');
  /** L'exemple en cours d'essai (un seul à la fois) ; `id` change à chaque essai. */
  protected readonly tried = signal<readonly { readonly id: number; readonly source: string }[]>(
    [],
  );
  /** Chaque onglet garde le chapitre où l'on était. */
  private readonly positions = signal<Readonly<Record<HelpTab, number>>>({
    manual: 0,
    language: 0,
  });

  protected readonly searching = computed(() => this.query().trim() !== '');
  protected readonly foundChapters = computed(() =>
    this.searching() ? searchManual(this.query()) : [],
  );
  private readonly foundCategories = computed(() =>
    this.searching() ? searchHelp(HELP, this.query()) : [],
  );

  protected readonly tabs = computed(() => {
    const words = this.foundCategories().reduce((n, c) => n + c.topics.length, 0);
    return [
      { id: 'manual' as const, label: 'Manuel', found: this.foundChapters().length },
      { id: 'language' as const, label: 'Le langage Logo', found: words },
    ];
  });
  /** L'autre onglet, quand lui seul a des résultats. */
  protected readonly elsewhere = computed(() => {
    const current = this.tabs().find((t) => t.id === this.tab())!;
    const other = this.tabs().find((t) => t.id !== this.tab())!;
    return current.found === 0 && other.found > 0 ? other : null;
  });
  protected readonly nothingFound = computed(
    () => this.searching() && this.tabs().find((t) => t.id === this.tab())!.found === 0,
  );

  protected readonly contents = computed(() =>
    this.tab() === 'manual'
      ? MANUAL.map((c) => ({ title: c.title, count: null }))
      : HELP.map((c) => ({ title: c.title, count: c.topics.length })),
  );
  protected readonly position = computed(() => this.positions()[this.tab()]);
  protected readonly chapter = computed(() => MANUAL[this.positions().manual]);
  protected readonly categories = computed(() =>
    this.searching() ? this.foundCategories() : [HELP[this.positions().language]],
  );
  protected readonly title = computed(() =>
    this.searching()
      ? `Résultats pour « ${this.query().trim()} »`
      : this.contents()[this.position()].title,
  );
  protected readonly aliasesOf = aliasesOf;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        dialog.close();
        this.tried.set([]);
      } else if (!dialog.open) {
        dialog.showModal();
        // Pas sur un écran tactile : le clavier virtuel cacherait l'aide.
        if (matchMedia('(pointer: fine)').matches) this.search().nativeElement.focus();
      }
    });
  }

  protected setTab(tab: HelpTab): void {
    this.tab.set(tab);
    this.showFromTop();
  }

  protected setQuery(query: string): void {
    this.query.set(query);
    this.showFromTop();
  }

  protected goTo(index: number): void {
    this.query.set('');
    this.positions.update((p) => ({ ...p, [this.tab()]: index }));
    this.showFromTop();
  }

  protected goToChapter(title: string): void {
    this.goTo(MANUAL.findIndex((c) => c.title === title));
  }

  protected tryExample(source: string): void {
    this.tried.update(([previous]) => [{ id: (previous?.id ?? 0) + 1, source }]);
  }

  /** Après un changement de page : le résultat affiché n'a plus lieu d'être. */
  private showFromTop(): void {
    this.tried.set([]);
    this.content().nativeElement.scrollTop = 0;
  }
}

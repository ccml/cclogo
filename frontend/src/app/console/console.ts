import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { LogoRuntimeService } from '../runtime/logo-runtime.service';

const HISTORY_KEY = 'cclogo.history';
const MAX_HISTORY = 100;

/** Ligne de commande : exécute une instruction tout de suite, avec historique (flèches). */
@Component({
  selector: 'app-console',
  templateUrl: './console.html',
  styleUrl: './console.scss',
})
export class ConsoleComponent {
  protected readonly runtime = inject(LogoRuntimeService);

  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');
  private history: string[] = this.loadHistory();
  private historyIndex = this.history.length;

  constructor() {
    // Garde la dernière ligne visible.
    effect(() => {
      this.runtime.output();
      const el = this.log().nativeElement;
      queueMicrotask(() => (el.scrollTop = el.scrollHeight));
    });
  }

  protected submit(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const line = input.value.trim();
    if (!line || this.runtime.status() !== 'idle') return;
    if (this.history[this.history.length - 1] !== line) {
      this.history = [...this.history, line].slice(-MAX_HISTORY);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history));
    }
    this.historyIndex = this.history.length;
    input.value = '';
    this.runtime.runCommand(line);
  }

  protected browse(event: Event, input: HTMLInputElement, direction: -1 | 1): void {
    if (this.history.length === 0) return;
    event.preventDefault();
    this.historyIndex = Math.max(0, Math.min(this.history.length, this.historyIndex + direction));
    input.value = this.history[this.historyIndex] ?? '';
  }

  private loadHistory(): string[] {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
}

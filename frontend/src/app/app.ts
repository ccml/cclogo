import { Component, computed, inject, signal } from '@angular/core';
import { SwUpdate, type VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ConsoleComponent } from './console/console';
import { EditorComponent } from './editor/editor';
import { HelpComponent } from './help/help';
import { EXAMPLES } from './programs/examples';
import {
  canOverwriteFiles,
  overwriteFile,
  pickFileToOpen,
  pickFileToSave,
  type LogoFileHandle,
} from './programs/logo-file';
import { ProgramsService } from './programs/programs.service';
import { LogoRuntimeService, SPEEDS } from './runtime/logo-runtime.service';
import { ViewerComponent } from './viewer/viewer';

type MobileTab = 'program' | 'view';

@Component({
  selector: 'app-root',
  imports: [EditorComponent, ConsoleComponent, HelpComponent, ViewerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(document:keydown.control.s)': 'onSaveShortcut($event)',
    '(document:keydown.meta.s)': 'onSaveShortcut($event)',
  },
})
export class App {
  protected readonly programs = inject(ProgramsService);
  protected readonly runtime = inject(LogoRuntimeService);
  private readonly swUpdate = inject(SwUpdate);

  protected readonly examples = EXAMPLES;
  protected readonly speeds = SPEEDS;
  protected readonly tab = signal<MobileTab>('program');
  protected readonly helpOpen = signal(false);
  protected readonly updateReady = signal(false);
  protected readonly running = computed(() => this.runtime.status() !== 'idle');

  /** Message bref, qui disparaît tout seul. */
  protected readonly notice = signal<string | null>(null);
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly overwriteHint = computed(() => {
    const file = this.programs.current()?.file;
    if (file)
      return `Enregistrer le programme dans « ${file.name} », à la place de son contenu (Ctrl+S)`;
    return canOverwriteFiles()
      ? "Importez ou exportez d'abord ce programme pour le relier à un fichier"
      : 'Ce navigateur ne permet pas de réécrire un fichier : utilisez « Exporter »';
  });

  constructor() {
    if (this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(
          filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'),
          takeUntilDestroyed(),
        )
        .subscribe(() => this.updateReady.set(true));
    }
  }

  protected run(): void {
    const program = this.programs.current();
    if (!program) return;
    this.runtime.runProgram(program.source);
    this.tab.set('view');
  }

  private showEditor(): void {
    this.tab.set('program');
  }

  protected togglePause(): void {
    if (this.runtime.status() === 'paused') this.runtime.resume();
    else this.runtime.pause();
  }

  protected onSourceChange(source: string): void {
    this.programs.updateSource(source);
    if (this.runtime.error()?.origin === 'program') this.runtime.error.set(null);
  }

  protected select(id: string): void {
    this.programs.select(id);
    this.showEditor();
  }

  protected async newProgram(): Promise<void> {
    const name = prompt('Nom du nouveau programme :', 'Nouveau programme');
    if (name?.trim()) await this.programs.create(name.trim(), '');
    this.showEditor();
  }

  protected async rename(): Promise<void> {
    const current = this.programs.current();
    if (!current) return;
    const name = prompt('Nouveau nom :', current.name);
    if (name) await this.programs.rename(current.id, name);
  }

  protected async remove(): Promise<void> {
    const current = this.programs.current();
    if (!current) return;
    if (confirm(`Supprimer définitivement le programme « ${current.name} » ?`)) {
      await this.programs.remove(current.id);
    }
  }

  protected async openExample(index: string, select: HTMLSelectElement): Promise<void> {
    select.value = '';
    const example = EXAMPLES[Number(index)];
    if (!example) return;
    await this.programs.create(example.name, example.source);
    this.showEditor();
  }

  protected async import(input: HTMLInputElement): Promise<void> {
    if (!canOverwriteFiles()) {
      input.click();
      return;
    }
    const handle = await pickFileToOpen();
    if (handle) await this.createFromFile(await handle.getFile(), handle);
  }

  protected async importFromInput(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.createFromFile(file);
  }

  private async createFromFile(file: File, handle?: LogoFileHandle): Promise<void> {
    const name = file.name.replace(/\.(logo|lgo|txt)$/i, '');
    await this.programs.create(name, await file.text(), handle);
    this.showEditor();
  }

  /** Réécrit le fichier d'où vient le programme ouvert, sans sélecteur de fichier. */
  protected async overwrite(): Promise<void> {
    const current = this.programs.current();
    if (current?.file) await this.writeTo(current.file, current.source);
  }

  /** Ctrl+S (Cmd+S sur Mac) : écrase le fichier, ou explique pourquoi c'est impossible. */
  protected onSaveShortcut(event: Event): void {
    // Toujours : sinon le navigateur propose d'enregistrer la page web.
    event.preventDefault();
    if ((event as KeyboardEvent).repeat) return;
    if (this.programs.current()?.file) void this.overwrite();
    else this.showNotice(`${this.overwriteHint()}.`);
  }

  protected async export(): Promise<void> {
    const current = this.programs.current();
    if (!current) return;
    const fileName = `${current.name}.logo`;
    if (!canOverwriteFiles()) {
      this.download(fileName, current.source);
      return;
    }
    const handle = await pickFileToSave(fileName);
    if (handle && (await this.writeTo(handle, current.source))) {
      await this.programs.linkFile(current.id, handle);
    }
  }

  private async writeTo(handle: LogoFileHandle, source: string): Promise<boolean> {
    try {
      const written = await overwriteFile(handle, source);
      this.showNotice(
        written
          ? `« ${handle.name} » enregistré.`
          : `« ${handle.name} » n'a pas été modifié : accès refusé.`,
      );
      return written;
    } catch {
      this.showNotice(
        `Impossible d'écrire dans « ${handle.name} ». S'il a été déplacé ou supprimé, utilisez « Exporter ».`,
      );
      return false;
    }
  }

  private showNotice(message: string): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.notice.set(message);
    this.noticeTimer = setTimeout(() => this.notice.set(null), 4000);
  }

  private download(fileName: string, source: string): void {
    const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  protected reload(): void {
    void this.programs.flush().then(() => document.location.reload());
  }
}

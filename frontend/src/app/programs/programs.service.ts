import { Injectable, computed, signal } from '@angular/core';
import { WELCOME_SOURCE } from './examples';
import type { LogoFileHandle } from './logo-file';
import { ProgramStore, type Program } from './program-store';

const LAST_PROGRAM_KEY = 'cclogo.lastProgram';
const AUTOSAVE_DELAY_MS = 600;

function newId(): string {
  return crypto.randomUUID();
}

/**
 * Programmes de l'utilisateur : liste, programme ouvert, sauvegarde automatique
 * (le brouillon survit à la fermeture de l'onglet).
 */
@Injectable({ providedIn: 'root' })
export class ProgramsService {
  readonly programs = signal<readonly Program[]>([]);
  readonly currentId = signal<string | null>(null);
  readonly current = computed(() => this.programs().find((p) => p.id === this.currentId()) ?? null);
  readonly ready = signal(false);

  private readonly store = new ProgramStore();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty: Program | null = null;

  constructor() {
    void this.load();
    // Ne jamais perdre la dernière frappe.
    window.addEventListener('pagehide', () => void this.flush());
  }

  private async load(): Promise<void> {
    let programs = await this.store.list();
    if (programs.length === 0) {
      const welcome: Program = {
        id: newId(),
        name: 'Mon premier programme',
        source: WELCOME_SOURCE,
        updatedAt: Date.now(),
      };
      await this.store.put(welcome);
      programs = [welcome];
    }
    this.programs.set(programs);
    const last = localStorage.getItem(LAST_PROGRAM_KEY);
    this.select(programs.some((p) => p.id === last) ? last! : programs[0].id);
    this.ready.set(true);
  }

  select(id: string): void {
    void this.flush();
    this.currentId.set(id);
    localStorage.setItem(LAST_PROGRAM_KEY, id);
  }

  /** Mise à jour du source pendant la frappe ; enregistré après une courte pause. */
  updateSource(source: string): void {
    const current = this.current();
    if (!current || current.source === source) return;
    const updated: Program = { ...current, source, updatedAt: Date.now() };
    this.replace(updated);
    this.dirty = updated;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => void this.flush(), AUTOSAVE_DELAY_MS);
  }

  async create(name: string, source = '', file?: LogoFileHandle): Promise<Program> {
    await this.flush();
    const program: Program = {
      id: newId(),
      name: this.uniqueName(name),
      source,
      updatedAt: Date.now(),
      ...(file && { file }),
    };
    await this.store.put(program);
    this.programs.update((list) =>
      [...list, program].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    );
    this.select(program.id);
    return program;
  }

  async rename(id: string, name: string): Promise<void> {
    const program = this.programs().find((p) => p.id === id);
    const trimmed = name.trim();
    if (!program || !trimmed || trimmed === program.name) return;
    const updated = { ...program, name: this.uniqueName(trimmed, id), updatedAt: Date.now() };
    this.replace(updated);
    await this.store.put(updated);
  }

  /** Relie le programme à un fichier du disque, que « Écraser » réécrira. */
  async linkFile(id: string, file: LogoFileHandle): Promise<void> {
    const program = this.programs().find((p) => p.id === id);
    if (!program) return;
    const updated: Program = { ...program, file };
    this.replace(updated);
    // Une frappe en attente ne doit pas réenregistrer la version sans fichier.
    if (this.dirty?.id === id) this.dirty = updated;
    await this.store.put(updated);
  }

  async remove(id: string): Promise<void> {
    if (this.dirty?.id === id) this.dirty = null;
    await this.store.delete(id);
    const remaining = this.programs().filter((p) => p.id !== id);
    this.programs.set(remaining);
    if (this.currentId() === id) {
      if (remaining.length > 0) this.select(remaining[0].id);
      else await this.create('Nouveau programme');
    }
  }

  private replace(program: Program): void {
    this.programs.update((list) =>
      list
        .map((p) => (p.id === program.id ? program : p))
        .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    );
  }

  private uniqueName(name: string, exceptId?: string): string {
    const taken = new Set(
      this.programs()
        .filter((p) => p.id !== exceptId)
        .map((p) => p.name.toLowerCase()),
    );
    if (!taken.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) {
      const candidate = `${name} (${i})`;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  }

  async flush(): Promise<void> {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    const dirty = this.dirty;
    this.dirty = null;
    if (dirty) await this.store.put(dirty);
  }
}

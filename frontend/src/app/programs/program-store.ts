import type { LogoFileHandle } from './logo-file';

/** Programme enregistré dans le navigateur. */
export interface Program {
  readonly id: string;
  readonly name: string;
  readonly source: string;
  readonly updatedAt: number;
  /** Fichier du disque importé ou exporté, que « Écraser » réécrit. */
  readonly file?: LogoFileHandle;
}

const DB_NAME = 'cclogo';
const DB_VERSION = 1;
const STORE = 'programs';

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Stockage des programmes dans IndexedDB : rien ne quitte l'appareil. */
export class ProgramStore {
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  }

  private async store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    const db = await this.open();
    return db.transaction(STORE, mode).objectStore(STORE);
  }

  async list(): Promise<Program[]> {
    const programs = await request(
      (await this.store('readonly')).getAll() as IDBRequest<Program[]>,
    );
    return programs.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  async put(program: Program): Promise<void> {
    await request((await this.store('readwrite')).put(program));
  }

  async delete(id: string): Promise<void> {
    await request((await this.store('readwrite')).delete(id));
  }
}

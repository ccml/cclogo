/**
 * Accès aux fichiers `.logo` du disque (File System Access API : Chrome et Edge
 * sur ordinateur). Garder le descripteur du fichier permet de le réécrire sans
 * rouvrir de sélecteur.
 */
export interface LogoFileHandle extends FileSystemFileHandle {
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>;
}

interface PickerOptions {
  readonly types: readonly {
    readonly description: string;
    readonly accept: Readonly<Record<string, readonly string[]>>;
  }[];
  readonly suggestedName?: string;
}

interface FilePickers {
  showOpenFilePicker?(options: PickerOptions): Promise<LogoFileHandle[]>;
  showSaveFilePicker?(options: PickerOptions): Promise<LogoFileHandle>;
}

const TYPES: PickerOptions['types'] = [
  { description: 'Programme Logo', accept: { 'text/plain': ['.logo', '.lgo', '.txt'] } },
];

function pickers(): FilePickers {
  return window as unknown as FilePickers;
}

export function canOverwriteFiles(): boolean {
  const { showOpenFilePicker, showSaveFilePicker } = pickers();
  return !!showOpenFilePicker && !!showSaveFilePicker;
}

/** `null` si l'utilisateur ferme le sélecteur sans choisir. */
async function unlessCancelled<T>(picked: Promise<T>): Promise<T | null> {
  try {
    return await picked;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw error;
  }
}

export async function pickFileToOpen(): Promise<LogoFileHandle | null> {
  const handles = await unlessCancelled(pickers().showOpenFilePicker!({ types: TYPES }));
  return handles?.[0] ?? null;
}

export function pickFileToSave(suggestedName: string): Promise<LogoFileHandle | null> {
  return unlessCancelled(pickers().showSaveFilePicker!({ types: TYPES, suggestedName }));
}

/** Remplace le contenu du fichier ; `false` si l'utilisateur refuse l'accès en écriture. */
export async function overwriteFile(handle: LogoFileHandle, source: string): Promise<boolean> {
  if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return false;
  const writable = await handle.createWritable();
  await writable.write(source);
  await writable.close();
  return true;
}

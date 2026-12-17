import { describe, expect, it } from 'vitest';
import { overwriteFile, type LogoFileHandle } from './logo-file';

function fakeHandle(permission: PermissionState) {
  const file = { content: 'ancien', pending: '' };
  const handle = {
    requestPermission: async () => permission,
    createWritable: async () => ({
      write: async (text: string) => void (file.pending = text),
      close: async () => void (file.content = file.pending),
    }),
  } as unknown as LogoFileHandle;
  return { file, handle };
}

describe('overwriteFile', () => {
  it('remplace le contenu du fichier', async () => {
    const { file, handle } = fakeHandle('granted');
    expect(await overwriteFile(handle, 'FD 100')).toBe(true);
    expect(file.content).toBe('FD 100');
  });

  it("ne touche pas au fichier si l'accès est refusé", async () => {
    const { file, handle } = fakeHandle('denied');
    expect(await overwriteFile(handle, 'FD 100')).toBe(false);
    expect(file.content).toBe('ancien');
  });
});

import { runLogo } from '../logo/test-helpers';
import { MANUAL, searchManual } from './manual';

const EXAMPLES = MANUAL.flatMap((c) => c.blocks).filter((b) => b.kind === 'example');
const titles = (query: string) => searchManual(query).map((c) => c.title);

describe('Manuel', () => {
  it.each(EXAMPLES)('l’exemple dessine sans erreur : $example', ({ example }) => {
    const { output, lines } = runLogo(example);
    expect(output).toEqual([]);
    expect(lines.length).toBeGreaterThan(0);
  });

  it('cherche dans le titre et le texte des chapitres, sans accents', () => {
    expect(titles('pause')).toEqual(['Exécuter et arrêter']);
    expect(titles('ecraser grise')).toEqual(['Fichiers .logo']);
    expect(titles('zzz')).toEqual([]);
  });
});

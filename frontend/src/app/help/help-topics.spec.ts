import { ALL_PRIMITIVES, PRIMITIVES } from '../logo/primitives';
import { runLogo } from '../logo/test-helpers';
import { HELP, aliasesOf, searchHelp } from './help-topics';

const TOPICS = HELP.flatMap((c) => c.topics);
const names = (query: string) =>
  searchHelp(HELP, query).flatMap((c) => c.topics.map((t) => t.name));

describe('Aide — couverture du langage', () => {
  it('décrit chaque primitive sous son nom complet, une seule fois', () => {
    const documented = TOPICS.map((t) => t.name).filter((n) => PRIMITIVES.has(n));
    expect(documented.sort()).toEqual(ALL_PRIMITIVES.map((p) => p.names[0]).sort());
  });

  it('décrit aussi la syntaxe et les opérateurs, sans mot inventé', () => {
    const others = TOPICS.map((t) => t.name).filter((n) => !PRIMITIVES.has(n));
    expect(others).toEqual([
      ';',
      '"',
      ':',
      '[ ]',
      '( )',
      'TO',
      'END',
      '+ - * /',
      '= <>',
      '< > <= >=',
    ]);
  });

  it('donne les abréviations de la table des primitives', () => {
    expect(aliasesOf(TOPICS.find((t) => t.name === 'FORWARD')!)).toEqual(['FD']);
    expect(aliasesOf(TOPICS.find((t) => t.name === 'TO')!)).toEqual([]);
  });
});

describe('Aide — exemples', () => {
  it.each(TOPICS)('$name : l’exemple utilise le mot et donne le résultat annoncé', (topic) => {
    const source = topic.example.toUpperCase();
    const words = source.split(/[\s[\]()]+/);
    if (PRIMITIVES.has(topic.name)) {
      expect([topic.name, ...aliasesOf(topic)].some((n) => words.includes(n))).toBe(true);
    } else {
      expect(topic.name.split(' ').some((sign) => source.includes(sign))).toBe(true);
    }

    const { output, ops } = runLogo(topic.example);
    if (topic.name === 'RANDOM') expect(output).toHaveLength(1);
    else expect(output.join('\n')).toBe(topic.output ?? '');
    // Un exemple montre toujours quelque chose : un texte ou un dessin.
    expect(output.length + ops.filter((op) => op.kind === 'line').length).toBeGreaterThan(0);
  });
});

describe('Aide — recherche', () => {
  it('rend tout sans recherche', () => {
    expect(searchHelp(HELP, '  ')).toBe(HELP);
  });

  it('trouve une primitive par son abréviation exacte', () => {
    expect(names('fd')).toEqual(['FORWARD']);
    expect(names('Up')).toEqual(['UPPITCH']);
  });

  it('cherche dans les descriptions, sans tenir compte des accents', () => {
    expect(names('repeter')).toContain('REPEAT');
    expect(names('couleur fond')).toContain('SETBACKGROUND');
  });

  it('ne trouve rien pour un mot inconnu', () => {
    expect(names('xyzzy')).toEqual([]);
  });
});

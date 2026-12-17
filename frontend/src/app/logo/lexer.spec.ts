import { LogoError } from './errors';
import { tokenize } from './lexer';

describe('tokenize', () => {
  it('reconnaît nombres, mots, variables, mots littéraux et listes', () => {
    const tokens = tokenize('FD 10 MAKE "x :y [RT 90]');
    expect(tokens.map((t) => t.kind)).toEqual([
      'word',
      'number',
      'word',
      'quoted',
      'variable',
      'list',
    ]);
    const list = tokens[5];
    expect(list.kind === 'list' && list.items.length).toBe(2);
  });

  it('ignore les commentaires', () => {
    expect(tokenize('FD 10 ; avance\nRT 90').length).toBe(4);
  });

  it('donne les positions ligne et colonne', () => {
    const tokens = tokenize('FD 10\n  RT 90');
    expect(tokens[2].pos).toEqual({ line: 2, col: 3, origin: 'program' });
  });

  it('distingue nombre négatif et soustraction', () => {
    expect(tokenize('[-50 20]')[0]).toMatchObject({ kind: 'list' });
    const list = tokenize('[-50 20]')[0];
    expect(list.kind === 'list' && list.items[0]).toMatchObject({ kind: 'number', value: -50 });
    expect(tokenize(':a-1').map((t) => t.kind)).toEqual(['variable', 'word', 'number']);
    expect(tokenize(':a - 1').map((t) => t.kind)).toEqual(['variable', 'word', 'number']);
  });

  it('lit les opérateurs à deux caractères', () => {
    const texts = tokenize('1 <= 2 <> 3 >= 4').map((t) => (t.kind === 'word' ? t.text : null));
    expect(texts.filter((t) => t)).toEqual(['<=', '<>', '>=']);
  });

  it('signale un crochet manquant avec sa position', () => {
    expect(() => tokenize('REPEAT 4 [FD 10')).toThrowError(LogoError);
    try {
      tokenize('\nREPEAT 4 [FD 10');
    } catch (e) {
      expect((e as LogoError).pos?.line).toBe(2);
    }
  });

  it('signale un crochet fermant en trop', () => {
    expect(() => tokenize('FD 10]')).toThrowError(/sans crochet ouvrant/);
  });
});

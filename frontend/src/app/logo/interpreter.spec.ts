import { LogoError } from './errors';
import { printed, runLogo } from './test-helpers';
import { EXAMPLES, WELCOME_SOURCE } from '../programs/examples';

function errorOf(source: string): LogoError {
  try {
    runLogo(source);
  } catch (e) {
    if (e instanceof LogoError) return e;
    throw e;
  }
  throw new Error('Une erreur était attendue');
}

describe('Interpreter — expressions', () => {
  it('respecte la priorité des opérateurs', () => {
    expect(printed('PRINT 1 + 2 * 3')).toBe('7');
    expect(printed('PRINT (1 + 2) * 3')).toBe('9');
    expect(printed('PRINT 10 - 2 - 3')).toBe('5');
    expect(printed('PRINT 2 * 3 = 6')).toBe('true');
    expect(printed('PRINT - 3 + 5')).toBe('2');
  });

  it('accepte les formes à entrées multiples entre parenthèses', () => {
    expect(printed('PRINT (SUM 1 2 3 4)')).toBe('10');
    expect(printed('(PRINT "a "b 3)')).toBe('a b 3');
    expect(printed('SHOW (LIST 1 [2 3] "x)')).toBe('[1 [2 3] x]');
  });

  it('manipule mots et listes', () => {
    expect(printed('PRINT FIRST [a b c]')).toBe('a');
    expect(printed('SHOW BUTFIRST [a b c]')).toBe('[b c]');
    expect(printed('PRINT COUNT "logo')).toBe('4');
    expect(printed('PRINT ITEM 2 [x y z]')).toBe('y');
    expect(printed('SHOW SENTENCE [a] "b')).toBe('[a b]');
    expect(printed('PRINT WORD "ab "cd')).toBe('abcd');
  });

  it('connaît la constante PI', () => {
    expect(printed('PRINT PI')).toBe('3.14159265359');
    expect(printed('PRINT ROUND 2 * PI * 100')).toBe('628');
  });

  it('nettoie le bruit des nombres affichés', () => {
    expect(printed('PRINT 0.1 + 0.2')).toBe('0.3');
    expect(printed('PRINT SIN 30')).toBe('0.5');
  });
});

describe('Interpreter — contrôle et procédures', () => {
  it('répète avec REPCOUNT', () => {
    expect(printed('REPEAT 3 [PRINT REPCOUNT]')).toBe('1\n2\n3');
  });

  it('boucle avec FOR', () => {
    expect(printed('FOR [i 1 5 2] [PRINT :i]')).toBe('1\n3\n5');
    expect(printed('MAKE "n 3 FOR [i :n 1] [PRINT :i]')).toBe('3\n2\n1');
  });

  it('choisit une branche avec IF et IFELSE', () => {
    expect(printed('IF 1 < 2 [PRINT "oui]')).toBe('oui');
    expect(printed('IFELSE 1 > 2 [PRINT "oui] [PRINT "non]')).toBe('non');
    expect(printed('PRINT IFELSE "true [1] [2]')).toBe('1');
  });

  it('définit et appelle des procédures, même définies plus bas', () => {
    const source = `
      PRINT double 21
      TO double :x
        OUTPUT :x * 2
      END`;
    expect(printed(source)).toBe('42');
  });

  it('gère la récursion avec STOP et OUTPUT', () => {
    const source = `
      TO fact :n
        IF :n = 0 [OUTPUT 1]
        OUTPUT :n * fact :n - 1
      END
      PRINT fact 10`;
    expect(printed(source)).toBe('3628800');
  });

  it('utilise la portée dynamique et LOCAL', () => {
    const source = `
      TO outer :a
        inner
      END
      TO inner
        PRINT :a
        LOCAL "tmp
        MAKE "tmp 5
        MAKE "glob 7
      END
      outer 3
      PRINT :glob`;
    expect(printed(source)).toBe('3\n7');
  });

  it('MAKE crée une variable globale, même dans une procédure', () => {
    expect(printed('TO p\nMAKE "x 5\nEND\np PRINT :x')).toBe('5');
  });

  it('LOCALMAKE crée une variable locale, oubliée à la fin de la procédure', () => {
    expect(errorOf('TO p\nLOCALMAKE "x 5\nEND\np PRINT :x').message).toMatch(/:x n'existe pas/);
  });

  it('LOCALMAKE masque la globale de même nom sans la modifier', () => {
    const source = `
      MAKE "x 1
      TO p
        LOCALMAKE "x 5
        PRINT :x
      END
      p
      PRINT :x`;
    expect(printed(source)).toBe('5\n1');
  });

  it('MAKE modifie la variable locale ou le paramètre visible, pas la globale', () => {
    const source = `
      MAKE "x 1
      MAKE "y 1
      TO p :y
        LOCALMAKE "x 5
        MAKE "x 6
        MAKE "y 7
        (PRINT :x :y)
      END
      p 2
      (PRINT :x :y)`;
    expect(printed(source)).toBe('6 7\n1 1');
  });

  it('est insensible à la casse', () => {
    expect(printed('to Hello\n print "salut\nend\nhello')).toBe('salut');
  });
});

describe('Interpreter — erreurs en français, avec la ligne', () => {
  it('signale une procédure inconnue', () => {
    const e = errorOf('FD 10\nFORWAD 20');
    expect(e.message).toBe('Je ne connais pas FORWAD');
    expect(e.pos?.line).toBe(2);
    expect(e.describe()).toBe('Je ne connais pas FORWAD (ligne 2)');
  });

  it('signale une entrée manquante', () => {
    expect(errorOf('FD').message).toMatch(/FD a besoin de 1 entrée/);
  });

  it('signale une valeur inutilisée', () => {
    expect(errorOf('3').message).toMatch(/Je ne sais pas quoi faire de 3/);
  });

  it('signale une variable inexistante', () => {
    expect(errorOf('FD :taille').message).toMatch(/:taille n'existe pas/);
  });

  it('signale un mauvais type', () => {
    expect(errorOf('FD "abc').message).toBe('FD attend un nombre, pas abc');
  });

  it('pointe la ligne d’une erreur dans une liste', () => {
    expect(errorOf('REPEAT 2 [\n  FD 10\n  RTT 90\n]').pos?.line).toBe(3);
  });

  it('signale une récursion sans fin', () => {
    expect(errorOf('TO loop\nloop\nEND\nloop').message).toMatch(/appels imbriqués/);
  });

  it('refuse de redéfinir une primitive', () => {
    expect(errorOf('TO fd :x\nEND').message).toMatch(/déjà une primitive/);
  });

  it('signale un END manquant', () => {
    expect(errorOf('TO square\nFD 10').message).toMatch(/Il manque END/);
  });

  it('signale une division par zéro', () => {
    expect(errorOf('PRINT 1 / 0').message).toBe('Division par zéro');
  });
});

describe('Interpreter — dessin', () => {
  it('produit un segment par déplacement crayon baissé', () => {
    const { lines } = runLogo('REPEAT 4 [FD 100 RT 90]');
    expect(lines).toHaveLength(4);
    expect(lines[0].from).toEqual([0, 0, 0]);
    expect(lines[0].to).toEqual([0, 100, 0]);
  });

  it('ne dessine pas crayon levé', () => {
    expect(runLogo('PU FD 100 PD FD 50').lines).toHaveLength(1);
  });

  it('applique couleur et épaisseur', () => {
    const { lines } = runLogo('SETPC 4 SETPENSIZE 5 FD 10 SETPC [0 128 255] FD 10');
    expect(lines[0]).toMatchObject({ color: 0xff0000, width: 5 });
    expect(lines[1].color).toBe(0x0080ff);
  });

  it('un programme 2D reste dans le plan z = 0', () => {
    const { lines } = runLogo('REPEAT 36 [FD 10 RT 10] REPEAT 5 [FD 50 LT 144]');
    for (const l of lines) {
      expect(l.from[2]).toBe(0);
      expect(l.to[2]).toBe(0);
    }
  });

  it('rend la tortue à l’origine après un carré', () => {
    expect(printed('REPEAT 4 [FD 100 RT 90] SHOW POS')).toBe('[0 0 0]');
  });

  it('cabre vers +z depuis l’état initial', () => {
    expect(printed('UP 90 FD 10 SHOW POS')).toBe('[0 0 10]');
  });
});

describe('Exemples intégrés', () => {
  it.each([...EXAMPLES, { name: 'Bienvenue', description: '', source: WELCOME_SOURCE }])(
    '« $name » s’exécute sans erreur et dessine',
    ({ source }) => {
      const { lines } = runLogo(source);
      expect(lines.length).toBeGreaterThan(0);
    },
  );
});

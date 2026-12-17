import { PRIMITIVES } from '../logo/primitives';

/** Aide d'un mot du langage. Les exemples sont exécutés par les tests. */
export interface HelpTopic {
  /** Nom complet du mot (en majuscules), ou signe pour la syntaxe et les opérateurs. */
  readonly name: string;
  /** Forme générale : `FORWARD n`. */
  readonly usage: string;
  readonly summary: string;
  /** Programme complet, exécutable tel quel. */
  readonly example: string;
  /** Texte affiché dans la console par l'exemple (absent s'il n'affiche rien ou tire au hasard). */
  readonly output?: string;
}

export interface HelpCategory {
  readonly title: string;
  readonly intro?: string;
  readonly topics: readonly HelpTopic[];
}

/** Autres noms d'une primitive (abréviations), lus dans la table des primitives. */
export function aliasesOf(topic: HelpTopic): readonly string[] {
  return PRIMITIVES.get(topic.name)?.names.filter((n) => n !== topic.name) ?? [];
}

/** Minuscules sans accents, pour chercher « repeter » et trouver « Répéter ». */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Filtre l'aide : tous les mots cherchés doivent figurer dans le nom, les abréviations ou la
 * description. Un nom ou une abréviation exacts (« fd ») passent devant tout le reste.
 */
export function searchHelp(
  categories: readonly HelpCategory[],
  query: string,
): readonly HelpCategory[] {
  const text = normalize(query.trim());
  if (!text) return categories;

  const keep = (matches: (topic: HelpTopic) => boolean) =>
    categories
      .map((c) => ({ ...c, topics: c.topics.filter(matches) }))
      .filter((c) => c.topics.length > 0);

  const exact = keep((t) => [t.name, ...aliasesOf(t)].some((n) => normalize(n) === text));
  if (exact.length > 0) return exact;

  const terms = text.split(/\s+/);
  return keep((t) => {
    const haystack = normalize([t.name, ...aliasesOf(t), t.usage, t.summary].join(' '));
    return terms.every((term) => haystack.includes(term));
  });
}

export const HELP: readonly HelpCategory[] = [
  {
    title: 'Écrire un programme',
    intro:
      'Les instructions se suivent, séparées par des espaces ou des retours à la ligne. ' +
      'Majuscules et minuscules sont équivalentes : FD, fd et Fd sont le même mot.',
    topics: [
      {
        name: ';',
        usage: '; commentaire',
        summary: 'Commentaire : Logo ignore le reste de la ligne.',
        example: '; Un trait de 100 pas\nFD 100 ; on avance',
      },
      {
        name: '"',
        usage: '"mot',
        summary: 'Guillemet devant un mot : le mot lui-même, sans le chercher comme une commande.',
        example: 'PRINT "bonjour',
        output: 'bonjour',
      },
      {
        name: ':',
        usage: ':nom',
        summary: 'Deux-points devant un nom : la valeur de cette variable.',
        example: 'MAKE "taille 80\nFD :taille\nPRINT :taille',
        output: '80',
      },
      {
        name: '[ ]',
        usage: '[ … ]',
        summary:
          'Crochets : une liste de valeurs ou d’instructions. Son contenu n’est pas calculé : ' +
          'avec des variables, utilisez LIST.',
        example: 'SHOW [rouge vert bleu]\nREPEAT 3 [FD 80 RT 120]',
        output: '[rouge vert bleu]',
      },
      {
        name: '( )',
        usage: '( … )',
        summary:
          'Parenthèses : calculer d’abord une partie, ou donner un nombre libre d’entrées ' +
          'aux mots qui l’acceptent (SUM, PRINT, LIST…).',
        example: 'PRINT (1 + 2) * 3\nPRINT (SUM 1 2 3 4)',
        output: '9\n10',
      },
      {
        name: 'TO',
        usage: 'TO nom :entrée … END',
        summary:
          'Définir une procédure, c’est-à-dire un nouveau mot. Les entrées sont facultatives ; ' +
          'la définition se termine par END.',
        example: 'TO carre :cote\n  REPEAT 4 [FD :cote RT 90]\nEND\n\ncarre 50\ncarre 100',
      },
      {
        name: 'END',
        usage: 'END',
        summary: 'Terminer la définition d’une procédure commencée par TO.',
        example: 'TO saluer :nom\n  (PRINT "Bonjour :nom)\nEND\n\nsaluer "Ada',
        output: 'Bonjour Ada',
      },
    ],
  },
  {
    title: 'Se déplacer',
    intro:
      'La tortue part du centre [0 0 0], le nez vers le haut. x va vers la droite, y vers le haut ' +
      'et z vers vous. Les distances sont en pas.',
    topics: [
      {
        name: 'FORWARD',
        usage: 'FORWARD n',
        summary: 'Avancer de n pas, dans la direction du nez.',
        example: 'FD 100',
      },
      {
        name: 'BACK',
        usage: 'BACK n',
        summary: 'Reculer de n pas, sans se retourner.',
        example: 'FD 100 RT 90 BK 50',
      },
      {
        name: 'HOME',
        usage: 'HOME',
        summary:
          'Ramener la tortue au centre, dans son orientation de départ. Elle trace un trait si ' +
          'le crayon est baissé.',
        example: 'FD 80 RT 90 FD 80 HOME',
      },
      {
        name: 'SETPOS',
        usage: 'SETPOS [x y z]',
        summary:
          'Aller à une position, sans changer d’orientation. Sans z, la tortue garde sa hauteur z. ' +
          'Avec des variables : SETPOS (LIST :x :y :z).',
        example: 'SETPOS [80 40 0]\nSETPOS [80 40 100]\nSETPOS [0 0]',
      },
      {
        name: 'SETXYZ',
        usage: 'SETXYZ x y z',
        summary: 'Aller à une position donnée par trois nombres.',
        example: 'MAKE "n 60\nSETXYZ :n 0 0\nSETXYZ :n :n 0\nSETXYZ :n :n :n',
      },
      {
        name: 'SETX',
        usage: 'SETX n',
        summary: 'Changer seulement la coordonnée x (gauche – droite).',
        example: 'SETX 100',
      },
      {
        name: 'SETY',
        usage: 'SETY n',
        summary: 'Changer seulement la coordonnée y (bas – haut).',
        example: 'SETX 50 SETY 100',
      },
      {
        name: 'SETZ',
        usage: 'SETZ n',
        summary: 'Changer seulement la coordonnée z (fond – avant).',
        example: 'SETX 50 SETY 50 SETZ 100',
      },
    ],
  },
  {
    title: 'Tourner',
    intro:
      'Les angles sont en degrés. La tortue tourne par rapport à elle-même, comme un avion. Pour ' +
      'bien voir un dessin en relief, faites tourner la vue ou choisissez la vue « 3D ».',
    topics: [
      {
        name: 'RIGHT',
        usage: 'RIGHT n',
        summary: 'Tourner à droite de n degrés.',
        example: 'REPEAT 4 [FD 100 RT 90]',
      },
      {
        name: 'LEFT',
        usage: 'LEFT n',
        summary: 'Tourner à gauche de n degrés.',
        example: 'REPEAT 3 [FD 100 LT 120]',
      },
      {
        name: 'UPPITCH',
        usage: 'UPPITCH n',
        summary: 'Cabrer : lever le nez de n degrés. Au départ, le nez monte vers vous.',
        example: 'REPEAT 4 [FD 100 UP 90]',
      },
      {
        name: 'DOWNPITCH',
        usage: 'DOWNPITCH n',
        summary: 'Piquer : baisser le nez de n degrés. Au départ, le nez part vers le fond.',
        example: 'FD 50 DOWN 45 FD 50 DOWN 45 FD 50',
      },
      {
        name: 'LEFTROLL',
        usage: 'LEFTROLL n',
        summary:
          'Rouler à gauche de n degrés autour du nez. La direction ne change pas, mais les ' +
          'virages suivants se font dans un autre plan.',
        example: 'REPEAT 6 [\n  REPEAT 4 [FD 80 RT 90]\n  LR 60\n]',
      },
      {
        name: 'RIGHTROLL',
        usage: 'RIGHTROLL n',
        summary: 'Rouler à droite de n degrés autour du nez.',
        example: 'REPEAT 12 [\n  REPEAT 36 [FD 10 RT 10]\n  RR 30\n]',
      },
      {
        name: 'SETHEADING',
        usage: 'SETHEADING a',
        summary: 'Régler le cap : 0 vers le haut, 90 à droite, 180 en bas, 270 à gauche.',
        example: 'SETH 90 FD 100\nSETH 180 FD 50',
      },
      {
        name: 'SETPITCH',
        usage: 'SETPITCH a',
        summary: 'Régler le tangage : 0 à plat, 90 le nez vers vous.',
        example: 'SETPITCH 30 FD 100\nPRINT PITCH',
        output: '30',
      },
      {
        name: 'SETROLL',
        usage: 'SETROLL a',
        summary: 'Régler le roulis : 0 à plat, 90 couchée sur l’aile droite.',
        example: 'SETROLL 90\nREPEAT 4 [FD 80 RT 90]',
      },
      {
        name: 'SETORIENTATION',
        usage: 'SETORIENTATION [cap tangage roulis]',
        summary: 'Régler les trois angles d’un coup.',
        example: 'SETORIENTATION [90 45 0]\nFD 100',
      },
    ],
  },
  {
    title: 'Savoir où est la tortue',
    topics: [
      {
        name: 'POS',
        usage: 'POS',
        summary: 'La position, sous forme de liste [x y z].',
        example: 'FD 50 RT 90 FD 30\nSHOW POS',
        output: '[30 50 0]',
      },
      {
        name: 'XCOR',
        usage: 'XCOR',
        summary: 'La coordonnée x.',
        example: 'SETPOS [10 20 30]\nPRINT XCOR',
        output: '10',
      },
      {
        name: 'YCOR',
        usage: 'YCOR',
        summary: 'La coordonnée y.',
        example: 'SETPOS [10 20 30]\nPRINT YCOR',
        output: '20',
      },
      {
        name: 'ZCOR',
        usage: 'ZCOR',
        summary: 'La coordonnée z.',
        example: 'SETPOS [10 20 30]\nPRINT ZCOR',
        output: '30',
      },
      {
        name: 'HEADING',
        usage: 'HEADING',
        summary: 'Le cap, de 0 à 360 degrés.',
        example: 'RT 45 RT 45\nPRINT HEADING',
        output: '90',
      },
      {
        name: 'PITCH',
        usage: 'PITCH',
        summary: 'Le tangage, de 0 à 360 degrés.',
        example: 'UP 30\nPRINT PITCH',
        output: '30',
      },
      {
        name: 'ROLL',
        usage: 'ROLL',
        summary: 'Le roulis, de 0 à 360 degrés.',
        example: 'RR 60\nPRINT ROLL',
        output: '60',
      },
      {
        name: 'ORIENTATION',
        usage: 'ORIENTATION',
        summary: 'Les trois angles, sous forme de liste [cap tangage roulis].',
        example: 'RT 90 UP 45\nSHOW ORIENTATION',
        output: '[90 45 0]',
      },
      {
        name: 'TOWARDS',
        usage: 'TOWARDS [x y z]',
        summary: 'Le cap à prendre pour viser un point, vu de face (z n’est pas pris en compte).',
        example: 'PRINT TOWARDS [100 100]\nSETH TOWARDS [100 100]\nFD 100',
        output: '45',
      },
      {
        name: 'DISTANCE',
        usage: 'DISTANCE [x y z]',
        summary: 'La distance entre la tortue et un point.',
        example: 'PRINT DISTANCE [30 40 0]',
        output: '50',
      },
    ],
  },
  {
    title: 'Crayon et couleurs',
    intro:
      'Une couleur est un numéro de 0 à 15 ou une liste [rouge vert bleu] de nombres de 0 à 255. ' +
      '0 noir, 1 bleu, 2 vert, 3 cyan, 4 rouge, 5 magenta, 6 jaune, 7 blanc, 8 brun, 9 beige, ' +
      '10 vert forêt, 11 aqua, 12 saumon, 13 violet, 14 orange, 15 gris.',
    topics: [
      {
        name: 'PENUP',
        usage: 'PENUP',
        summary: 'Lever le crayon : la tortue se déplace sans dessiner.',
        example: 'FD 40 PU FD 20 PD FD 40',
      },
      {
        name: 'PENDOWN',
        usage: 'PENDOWN',
        summary: 'Baisser le crayon : la tortue dessine de nouveau.',
        example: 'REPEAT 6 [PD FD 10 PU FD 10]',
      },
      {
        name: 'PENERASE',
        usage: 'PENERASE',
        summary: 'Prendre la gomme : la tortue repasse les traits dans la couleur du fond.',
        example: 'FD 100\nSETPENSIZE 6\nPE BK 50',
      },
      {
        name: 'PENPAINT',
        usage: 'PENPAINT',
        summary: 'Reposer la gomme et reprendre le crayon, baissé.',
        example: 'FD 100\nPE BK 50\nPPT RT 90 FD 50',
      },
      {
        name: 'SETPENCOLOR',
        usage: 'SETPENCOLOR couleur',
        summary: 'Choisir la couleur du crayon.',
        example: 'SETPC 4 FD 50\nSETPC [255 128 0] FD 50',
      },
      {
        name: 'SETPENSIZE',
        usage: 'SETPENSIZE n',
        summary: 'Choisir l’épaisseur du trait, de 0.5 à 50 (2 au départ).',
        example: 'REPEAT 5 [\n  SETPENSIZE 2 * REPCOUNT\n  FD 40 RT 72\n]',
      },
      {
        name: 'SETBACKGROUND',
        usage: 'SETBACKGROUND couleur',
        summary: 'Choisir la couleur du fond.',
        example: 'SETBG [20 40 90]\nSETPC 6 FD 100',
      },
      {
        name: 'PENCOLOR',
        usage: 'PENCOLOR',
        summary: 'La couleur du crayon, sous forme de liste [rouge vert bleu].',
        example: 'SETPC 14\nSHOW PENCOLOR',
        output: '[255 163 0]',
      },
      {
        name: 'PENSIZE',
        usage: 'PENSIZE',
        summary: 'L’épaisseur du trait.',
        example: 'SETPENSIZE 5\nPRINT PENSIZE',
        output: '5',
      },
      {
        name: 'PENDOWNP',
        usage: 'PENDOWNP',
        summary: 'true si le crayon est baissé, false s’il est levé.',
        example: 'PU\nPRINT PENDOWNP',
        output: 'false',
      },
    ],
  },
  {
    title: 'Écran et tortue',
    topics: [
      {
        name: 'CLEARSCREEN',
        usage: 'CLEARSCREEN',
        summary: 'Effacer le dessin et ramener la tortue au centre.',
        example: 'FD 100 WAIT 60\nCS\nRT 90 FD 100',
      },
      {
        name: 'CLEAN',
        usage: 'CLEAN',
        summary: 'Effacer le dessin en laissant la tortue où elle est.',
        example: 'FD 100 WAIT 60\nCLEAN\nRT 90 FD 50',
      },
      {
        name: 'HIDETURTLE',
        usage: 'HIDETURTLE',
        summary: 'Cacher la tortue. Elle continue de dessiner.',
        example: 'HT\nREPEAT 5 [FD 100 RT 144]',
      },
      {
        name: 'SHOWTURTLE',
        usage: 'SHOWTURTLE',
        summary: 'Montrer la tortue.',
        example: 'HT FD 50 WAIT 60\nST FD 50',
      },
      {
        name: 'SHOWNP',
        usage: 'SHOWNP',
        summary: 'true si la tortue est visible, false si elle est cachée.',
        example: 'HT\nPRINT SHOWNP',
        output: 'false',
      },
    ],
  },
  {
    title: 'Répéter et décider',
    topics: [
      {
        name: 'REPEAT',
        usage: 'REPEAT n [ … ]',
        summary: 'Répéter n fois les instructions entre crochets.',
        example: 'REPEAT 6 [FD 60 RT 60]',
      },
      {
        name: 'REPCOUNT',
        usage: 'REPCOUNT',
        summary: 'Le numéro du tour en cours dans REPEAT ou FOREVER : 1, 2, 3…',
        example: 'REPEAT 30 [FD 4 * REPCOUNT RT 90]',
      },
      {
        name: 'FOR',
        usage: 'FOR [variable début fin pas] [ … ]',
        summary:
          'Répéter en faisant varier une variable. Le pas est facultatif : 1, ou -1 si la fin est ' +
          'plus petite que le début.',
        example: 'FOR [i 1 10 3] [PRINT :i]',
        output: '1\n4\n7\n10',
      },
      {
        name: 'FOREVER',
        usage: 'FOREVER [ … ]',
        summary: 'Répéter sans fin, jusqu’à STOP dans une procédure ou un clic sur « Arrêter ».',
        example:
          'TO spirale :n\n  FOREVER [\n    IF :n > 150 [STOP]\n    FD :n RT 91\n' +
          '    MAKE "n :n + 2\n  ]\nEND\n\nspirale 2',
      },
      {
        name: 'IF',
        usage: 'IF condition [ … ]',
        summary: 'Exécuter les instructions seulement si la condition est vraie.',
        example: 'MAKE "age 12\nIF :age > 10 [PRINT "grand]',
        output: 'grand',
      },
      {
        name: 'IFELSE',
        usage: 'IFELSE condition [ … ] [ … ]',
        summary: 'Exécuter la première liste si la condition est vraie, sinon la seconde.',
        example:
          'REPEAT 12 [\n  IFELSE (REMAINDER REPCOUNT 2) = 0 [SETPC 4] [SETPC 6]\n  FD 30 RT 30\n]',
      },
      {
        name: 'WAIT',
        usage: 'WAIT n',
        summary: 'Attendre n soixantièmes de seconde : WAIT 60 dure une seconde.',
        example: 'REPEAT 4 [FD 80 RT 90 WAIT 30]',
      },
      {
        name: 'RUN',
        usage: 'RUN [ … ]',
        summary: 'Exécuter une liste d’instructions, par exemple gardée dans une variable.',
        example: 'MAKE "motif [FD 60 RT 120]\nREPEAT 3 [RUN :motif]',
      },
    ],
  },
  {
    title: 'Procédures et variables',
    intro: 'Une procédure se définit avec TO … END (voir « Écrire un programme »).',
    topics: [
      {
        name: 'OUTPUT',
        usage: 'OUTPUT valeur',
        summary: 'Quitter la procédure en renvoyant une valeur à celui qui l’appelle.',
        example: 'TO double :x\n  OUTPUT :x * 2\nEND\n\nPRINT double 21',
        output: '42',
      },
      {
        name: 'STOP',
        usage: 'STOP',
        summary:
          'Quitter la procédure tout de suite. Indispensable pour qu’une procédure qui ' +
          's’appelle elle-même s’arrête.',
        example:
          'TO spirale :n\n  IF :n > 100 [STOP]\n  FD :n RT 90\n  spirale :n + 5\nEND\n\nspirale 5',
      },
      {
        name: 'MAKE',
        usage: 'MAKE "nom valeur',
        summary:
          'Donner une valeur à une variable. Si elle n’existe pas encore, elle est créée pour ' +
          'tout le programme.',
        example: 'MAKE "cote 70\nREPEAT 4 [FD :cote RT 90]\nMAKE "cote :cote + 10\nPRINT :cote',
        output: '80',
      },
      {
        name: 'LOCALMAKE',
        usage: 'LOCALMAKE "nom valeur',
        summary: 'Créer une variable propre à la procédure, oubliée quand celle-ci se termine.',
        example: 'MAKE "x 1\nTO essai\n  LOCALMAKE "x 5\n  PRINT :x\nEND\n\nessai\nPRINT :x',
        output: '5\n1',
      },
      {
        name: 'LOCAL',
        usage: 'LOCAL "nom',
        summary:
          'Réserver une variable propre à la procédure, à remplir ensuite avec MAKE. Accepte ' +
          'aussi une liste de noms.',
        example: 'TO aire :l :h\n  LOCAL "a\n  MAKE "a :l * :h\n  OUTPUT :a\nEND\n\nPRINT aire 6 7',
        output: '42',
      },
      {
        name: 'THING',
        usage: 'THING "nom',
        summary: 'La valeur d’une variable dont on donne le nom. THING "x équivaut à :x.',
        example: 'MAKE "x1 10\nMAKE "x2 20\nFOR [i 1 2] [PRINT THING WORD "x :i]',
        output: '10\n20',
      },
    ],
  },
  {
    title: 'Afficher dans la console',
    topics: [
      {
        name: 'PRINT',
        usage: 'PRINT valeur',
        summary:
          'Afficher une valeur ; une liste perd ses crochets extérieurs. Plusieurs valeurs : ' +
          '(PRINT …).',
        example: 'PRINT [Bonjour le monde]\n(PRINT "total 12)',
        output: 'Bonjour le monde\ntotal 12',
      },
      {
        name: 'SHOW',
        usage: 'SHOW valeur',
        summary: 'Afficher une valeur en gardant les crochets des listes.',
        example: 'SHOW [1 2 3]',
        output: '[1 2 3]',
      },
      {
        name: 'TYPE',
        usage: 'TYPE valeur',
        summary: 'Comme PRINT, mais entre parenthèses les valeurs sont collées sans espace.',
        example: '(TYPE "x= 12)',
        output: 'x=12',
      },
    ],
  },
  {
    title: 'Calculer',
    topics: [
      {
        name: '+ - * /',
        usage: 'a + b   a - b   a * b   a / b',
        summary:
          'Les quatre opérations. * et / passent avant + et - ; les parenthèses changent l’ordre.',
        example: 'PRINT 1 + 2 * 3\nPRINT 10 / 4',
        output: '7\n2.5',
      },
      {
        name: 'SUM',
        usage: 'SUM a b',
        summary: 'Additionner. Plusieurs nombres : (SUM a b c …).',
        example: 'PRINT SUM 2 3\nPRINT (SUM 1 2 3 4)',
        output: '5\n10',
      },
      {
        name: 'DIFFERENCE',
        usage: 'DIFFERENCE a b',
        summary: 'Soustraire b de a.',
        example: 'PRINT DIFFERENCE 10 4',
        output: '6',
      },
      {
        name: 'PRODUCT',
        usage: 'PRODUCT a b',
        summary: 'Multiplier. Plusieurs nombres : (PRODUCT a b c …).',
        example: 'PRINT PRODUCT 6 7',
        output: '42',
      },
      {
        name: 'QUOTIENT',
        usage: 'QUOTIENT a b',
        summary: 'Diviser a par b, avec les décimales.',
        example: 'PRINT QUOTIENT 7 2',
        output: '3.5',
      },
      {
        name: 'REMAINDER',
        usage: 'REMAINDER a b',
        summary: 'Le reste de la division de a par b, avec le signe de a.',
        example: 'PRINT REMAINDER 17 5\nPRINT REMAINDER -7 3',
        output: '2\n-1',
      },
      {
        name: 'MODULO',
        usage: 'MODULO a b',
        summary: 'Le reste de la division de a par b, avec le signe de b.',
        example: 'PRINT MODULO 17 5\nPRINT MODULO -7 3',
        output: '2\n2',
      },
      {
        name: 'POWER',
        usage: 'POWER a b',
        summary: 'a puissance b.',
        example: 'PRINT POWER 2 10',
        output: '1024',
      },
      {
        name: 'SQRT',
        usage: 'SQRT n',
        summary: 'La racine carrée.',
        example: 'PRINT SQRT 144',
        output: '12',
      },
      {
        name: 'MINUS',
        usage: 'MINUS n',
        summary: 'L’opposé d’un nombre.',
        example: 'PRINT MINUS 5',
        output: '-5',
      },
      {
        name: 'ABS',
        usage: 'ABS n',
        summary: 'La valeur absolue : le nombre sans son signe.',
        example: 'PRINT ABS -12',
        output: '12',
      },
      {
        name: 'INT',
        usage: 'INT n',
        summary: 'La partie entière : enlever les décimales.',
        example: 'PRINT INT 3.8',
        output: '3',
      },
      {
        name: 'ROUND',
        usage: 'ROUND n',
        summary: 'Arrondir à l’entier le plus proche.',
        example: 'PRINT ROUND 3.8',
        output: '4',
      },
      {
        name: 'RANDOM',
        usage: 'RANDOM n',
        summary: 'Un entier au hasard, de 0 à n - 1. (RANDOM a b) tire un entier de a à b compris.',
        example: 'REPEAT 60 [FD 20 RT RANDOM 360]\nPRINT (RANDOM 1 6)',
      },
      {
        name: 'SIN',
        usage: 'SIN angle',
        summary: 'Le sinus d’un angle en degrés.',
        example: 'PRINT SIN 30\nFOR [x 0 360 10] [SETPOS (LIST :x / 2 50 * SIN :x 0)]',
        output: '0.5',
      },
      {
        name: 'COS',
        usage: 'COS angle',
        summary: 'Le cosinus d’un angle en degrés.',
        example: 'PRINT COS 60',
        output: '0.5',
      },
      {
        name: 'TAN',
        usage: 'TAN angle',
        summary: 'La tangente d’un angle en degrés.',
        example: 'PRINT TAN 45',
        output: '1',
      },
      {
        name: 'ARCTAN',
        usage: 'ARCTAN n',
        summary:
          'L’angle, en degrés, dont la tangente est n. (ARCTAN x y) donne l’angle du point (x, y).',
        example: 'PRINT ARCTAN 1\nPRINT (ARCTAN 0 10)',
        output: '45\n90',
      },
      {
        name: 'PI',
        usage: 'PI',
        summary: 'Le nombre π.',
        example: 'PRINT PI\nREPEAT 36 [FD 2 * PI * 50 / 36 RT 10]',
        output: '3.14159265359',
      },
      {
        name: 'EXP',
        usage: 'EXP n',
        summary: 'L’exponentielle : e puissance n.',
        example: 'PRINT EXP 0',
        output: '1',
      },
      {
        name: 'LN',
        usage: 'LN n',
        summary: 'Le logarithme népérien d’un nombre strictement positif.',
        example: 'PRINT LN EXP 2',
        output: '2',
      },
    ],
  },
  {
    title: 'Comparer et raisonner',
    intro: 'Une comparaison donne true (vrai) ou false (faux), à utiliser avec IF et IFELSE.',
    topics: [
      {
        name: '= <>',
        usage: 'a = b   a <> b',
        summary: 'Égal, différent. Fonctionne avec les nombres, les mots et les listes.',
        example: 'PRINT 2 + 2 = 4\nPRINT "chat <> "chien',
        output: 'true\ntrue',
      },
      {
        name: '< > <= >=',
        usage: 'a < b   a > b   a <= b   a >= b',
        summary: 'Plus petit, plus grand, plus petit ou égal, plus grand ou égal.',
        example: 'PRINT 3 < 5\nPRINT 3 >= 5',
        output: 'true\nfalse',
      },
      {
        name: 'EQUALP',
        usage: 'EQUALP a b',
        summary: 'true si a et b sont égaux, comme a = b.',
        example: 'PRINT EQUALP [1 2] [1 2]',
        output: 'true',
      },
      {
        name: 'NOTEQUALP',
        usage: 'NOTEQUALP a b',
        summary: 'true si a et b sont différents, comme a <> b.',
        example: 'PRINT NOTEQUALP 3 4',
        output: 'true',
      },
      {
        name: 'LESSP',
        usage: 'LESSP a b',
        summary: 'true si a est plus petit que b, comme a < b.',
        example: 'PRINT LESSP 3 5',
        output: 'true',
      },
      {
        name: 'GREATERP',
        usage: 'GREATERP a b',
        summary: 'true si a est plus grand que b, comme a > b.',
        example: 'PRINT GREATERP 3 5',
        output: 'false',
      },
      {
        name: 'AND',
        usage: 'AND a b',
        summary: 'true si les deux conditions sont vraies. Plusieurs : (AND a b c …).',
        example: 'MAKE "n 7\nPRINT AND :n > 0 :n < 10',
        output: 'true',
      },
      {
        name: 'OR',
        usage: 'OR a b',
        summary: 'true si au moins une des conditions est vraie. Plusieurs : (OR a b c …).',
        example: 'MAKE "n 12\nPRINT OR :n < 0 :n > 10',
        output: 'true',
      },
      {
        name: 'NOT',
        usage: 'NOT a',
        summary: 'Le contraire : true devient false, et inversement.',
        example: 'PRINT NOT 1 = 2',
        output: 'true',
      },
      {
        name: 'TRUE',
        usage: 'TRUE',
        summary: 'La valeur « vrai ».',
        example: 'MAKE "couleur TRUE\nIF :couleur [SETPC 5]\nFD 100',
      },
      {
        name: 'FALSE',
        usage: 'FALSE',
        summary: 'La valeur « faux ».',
        example: 'MAKE "fini FALSE\nIF NOT :fini [PRINT "continuer]',
        output: 'continuer',
      },
      {
        name: 'NUMBERP',
        usage: 'NUMBERP valeur',
        summary: 'true si la valeur est un nombre.',
        example: 'PRINT NUMBERP 12\nPRINT NUMBERP "douze',
        output: 'true\nfalse',
      },
      {
        name: 'WORDP',
        usage: 'WORDP valeur',
        summary: 'true si la valeur est un mot ; les nombres comptent comme des mots.',
        example: 'PRINT WORDP "logo\nPRINT WORDP [logo]',
        output: 'true\nfalse',
      },
      {
        name: 'LISTP',
        usage: 'LISTP valeur',
        summary: 'true si la valeur est une liste.',
        example: 'PRINT LISTP [1 2 3]',
        output: 'true',
      },
    ],
  },
  {
    title: 'Mots et listes',
    topics: [
      {
        name: 'LIST',
        usage: 'LIST a b',
        summary: 'Fabriquer une liste avec des valeurs calculées. Plusieurs : (LIST a b c …).',
        example: 'MAKE "x 40\nSHOW (LIST :x :x * 2 0)\nSETPOS (LIST :x :x * 2 0)',
        output: '[40 80 0]',
      },
      {
        name: 'SENTENCE',
        usage: 'SENTENCE a b',
        summary:
          'Réunir des mots et des listes en une seule liste. Plusieurs : (SENTENCE a b c …).',
        example: 'SHOW SENTENCE [le petit] "chat',
        output: '[le petit chat]',
      },
      {
        name: 'WORD',
        usage: 'WORD a b',
        summary: 'Coller des mots pour en faire un seul. Plusieurs : (WORD a b c …).',
        example: 'PRINT WORD "tor "tue',
        output: 'tortue',
      },
      {
        name: 'FPUT',
        usage: 'FPUT valeur liste',
        summary: 'La liste avec une valeur ajoutée au début.',
        example: 'SHOW FPUT 1 [2 3]',
        output: '[1 2 3]',
      },
      {
        name: 'LPUT',
        usage: 'LPUT valeur liste',
        summary: 'La liste avec une valeur ajoutée à la fin.',
        example: 'SHOW LPUT 4 [2 3]',
        output: '[2 3 4]',
      },
      {
        name: 'FIRST',
        usage: 'FIRST valeur',
        summary: 'Le premier élément d’une liste, ou la première lettre d’un mot.',
        example: 'PRINT FIRST [rouge vert bleu]\nPRINT FIRST "logo',
        output: 'rouge\nl',
      },
      {
        name: 'LAST',
        usage: 'LAST valeur',
        summary: 'Le dernier élément d’une liste, ou la dernière lettre d’un mot.',
        example: 'PRINT LAST [rouge vert bleu]',
        output: 'bleu',
      },
      {
        name: 'BUTFIRST',
        usage: 'BUTFIRST valeur',
        summary: 'Tout sauf le premier élément (ou la première lettre).',
        example: 'SHOW BUTFIRST [rouge vert bleu]\nPRINT BF "logo',
        output: '[vert bleu]\nogo',
      },
      {
        name: 'BUTLAST',
        usage: 'BUTLAST valeur',
        summary: 'Tout sauf le dernier élément (ou la dernière lettre).',
        example: 'SHOW BUTLAST [rouge vert bleu]',
        output: '[rouge vert]',
      },
      {
        name: 'ITEM',
        usage: 'ITEM n valeur',
        summary: 'L’élément numéro n d’une liste ou d’un mot, en comptant à partir de 1.',
        example: 'PRINT ITEM 2 [rouge vert bleu]',
        output: 'vert',
      },
      {
        name: 'PICK',
        usage: 'PICK valeur',
        summary: 'Un élément tiré au hasard dans une liste ou un mot.',
        example: 'REPEAT 20 [SETPC PICK [4 6 14] FD 60 RT 100]',
      },
      {
        name: 'COUNT',
        usage: 'COUNT valeur',
        summary: 'Le nombre d’éléments d’une liste, ou de lettres d’un mot.',
        example: 'PRINT COUNT [rouge vert bleu]\nPRINT COUNT "logo',
        output: '3\n4',
      },
      {
        name: 'EMPTYP',
        usage: 'EMPTYP valeur',
        summary: 'true si la liste ou le mot est vide.',
        example:
          'TO lire :l\n  IF EMPTYP :l [STOP]\n  PRINT FIRST :l\n  lire BUTFIRST :l\nEND\n\n' +
          'lire [un deux trois]',
        output: 'un\ndeux\ntrois',
      },
      {
        name: 'MEMBERP',
        usage: 'MEMBERP valeur liste',
        summary: 'true si la valeur est dans la liste (ou si le mot contient ces lettres).',
        example: 'PRINT MEMBERP "vert [rouge vert bleu]\nPRINT MEMBERP "z "logo',
        output: 'true\nfalse',
      },
    ],
  },
];

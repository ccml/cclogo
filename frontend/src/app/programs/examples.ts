/** Programmes d'exemple intégrés. Tous sont exécutés par les tests. */
export interface Example {
  readonly name: string;
  readonly description: string;
  readonly source: string;
}

export const WELCOME_SOURCE = `; Bienvenue dans CCLogo !
; Cliquez sur « Exécuter » (ou Ctrl+Entrée) pour lancer ce programme.
; Faites tourner la vue avec la souris, zoomez avec la molette.

TO square :side
  REPEAT 4 [FD :side RT 90]
END

CS
REPEAT 18 [
  SETPC (LIST 100 + 8 * REPCOUNT 200 255 - 8 * REPCOUNT)
  square 120
  RR 20
]
`;

export const EXAMPLES: readonly Example[] = [
  {
    name: 'Carré',
    description: 'Le premier programme Logo : un carré.',
    source: `; Un carré de 100 pas de côté
CS
REPEAT 4 [FD 100 RT 90]
`,
  },
  {
    name: 'Étoile',
    description: 'Une étoile à cinq branches.',
    source: `; Une étoile : on tourne de 144° à chaque branche
CS
SETPC 6
REPEAT 5 [FD 200 RT 144]
`,
  },
  {
    name: 'Fleur de polygones',
    description: 'Des hexagones tournés autour d’un point.',
    source: `TO polygon :sides :side
  REPEAT :sides [FD :side RT 360 / :sides]
END

CS
REPEAT 12 [
  SETPC REPCOUNT
  polygon 6 60
  RT 30
]
`,
  },
  {
    name: 'Spirale',
    description: 'Une procédure récursive qui s’arrête toute seule.',
    source: `TO spiral :size
  IF :size > 300 [STOP]
  FD :size
  RT 91
  spiral :size + 3
END

CS
SETPC 3
spiral 3
`,
  },
  {
    name: 'Flocon de Koch',
    description: 'Une fractale : chaque segment est remplacé par quatre plus petits.',
    source: `TO koch :len :depth
  IF :depth = 0 [FD :len STOP]
  koch :len / 3 :depth - 1
  LT 60
  koch :len / 3 :depth - 1
  RT 120
  koch :len / 3 :depth - 1
  LT 60
  koch :len / 3 :depth - 1
END

CS
PU SETPOS [-150 87] PD
RT 90
SETPC 11
REPEAT 3 [koch 300 4 RT 120]
HT
`,
  },
  {
    name: 'Cube',
    description: 'Quatre carrés, en cabrant de 90° entre chacun : un cube en fil de fer.',
    source: `TO square :side
  REPEAT 4 [FD :side RT 90]
END

TO cube :side
  REPEAT 4 [square :side FD :side UP 90]
END

CS
SETPC [255 180 60]
SETPENSIZE 3
cube 150
`,
  },
  {
    name: 'Sphère de cercles',
    description: 'Des cercles qui tournent autour d’un même diamètre forment une sphère.',
    source: `TO circle :radius
  REPEAT 36 [FD 2 * PI * :radius / 36 RT 10]
END

CS
REPEAT 12 [
  SETPC (LIST 60 + 15 * REPCOUNT 120 255)
  circle 100
  UP 15
]
`,
  },
  {
    name: 'Ressort',
    description: 'Avancer, tourner et cabrer un peu à chaque pas : une hélice.',
    source: `; Le même petit mouvement répété dessine une hélice
CS
SETPENSIZE 3
REPEAT 720 [
  SETPC (LIST 255 REPCOUNT / 3 255 - REPCOUNT / 3)
  FD 6
  RT 10
  UP 2
]
`,
  },
  {
    name: 'Couronne d’étoiles',
    description: 'Une étoile répétée en roulant autour de son premier côté.',
    source: `CS
REPEAT 24 [
  SETPC REPCOUNT
  REPEAT 5 [FD 120 RT 144]
  RR 15
]
`,
  },
  {
    name: 'Arbre 3D',
    description: 'Un arbre récursif dont chaque branche se divise en trois.',
    source: `TO tree :size :depth
  IF :depth = 0 [STOP]
  IFELSE :depth < 3 [SETPC [90 200 100]] [SETPC [150 100 50]]
  SETPENSIZE :depth
  FD :size
  REPEAT 3 [
    UP 35
    tree :size * 0.7 :depth - 1
    DOWN 35
    RR 120
  ]
  PU BK :size PD
END

CS
PU BK 150 PD
tree 90 6
`,
  },
];

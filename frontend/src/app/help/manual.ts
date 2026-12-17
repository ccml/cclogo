import { normalize } from './help-topics';

export type ManualBlock =
  | { readonly kind: 'text' | 'note'; readonly text: string }
  | { readonly kind: 'list' | 'steps'; readonly items: readonly string[] }
  | { readonly kind: 'terms'; readonly rows: readonly (readonly [term: string, text: string])[] }
  /** Programme avec un bouton « Essayer » ; exécuté par les tests. */
  | { readonly kind: 'example'; readonly example: string };

export interface ManualChapter {
  readonly title: string;
  readonly blocks: readonly ManualBlock[];
}

/** Manuel d'utilisation du site : à tenir à jour quand l'interface change. */
export const MANUAL: readonly ManualChapter[] = [
  {
    title: 'Premiers pas',
    blocks: [
      {
        kind: 'steps',
        items: [
          'Cliquez sur « Nouveau » et donnez un nom à votre programme.',
          'Écrivez dans l’éditeur le programme ci-dessous.',
          'Cliquez sur « Exécuter » : la tortue avance de 100 pas (FD 100), tourne à droite d’un quart de tour (RT 90), et recommence 4 fois. C’est un carré !',
        ],
      },
      { kind: 'example', example: 'REPEAT 4 [FD 100 RT 90]' },
      {
        kind: 'text',
        text: 'Pour découvrir d’autres dessins, choisissez-en un dans la liste « Exemples… ». Il s’ouvre dans un nouveau programme, que vous pouvez modifier librement.',
      },
    ],
  },
  {
    title: 'L’écran',
    blocks: [
      {
        kind: 'terms',
        rows: [
          ['En haut', 'Vos programmes, et les boutons d’exécution'],
          ['L’éditeur', 'Le texte du programme'],
          ['La console', 'Sous l’éditeur : les messages, et une ligne pour donner un ordre'],
          ['La vue 3D', 'La tortue et son dessin'],
        ],
      },
      {
        kind: 'text',
        text: 'Sur un petit écran, les onglets « Programme » et « Vue 3D » permettent de passer de l’un à l’autre.',
      },
    ],
  },
  {
    title: 'Écrire un programme',
    blocks: [
      {
        kind: 'text',
        text: 'Les mots du langage sont en anglais, en majuscules ou en minuscules. Beaucoup ont une abréviation : FD pour FORWARD. L’onglet « Le langage Logo » les présente tous.',
      },
      { kind: 'text', text: 'Avec TO … END, vous apprenez un nouveau mot à la tortue :' },
      {
        kind: 'example',
        example: `TO square :side
  REPEAT 4 [FD :side RT 90]
END

square 50
square 100`,
      },
      {
        kind: 'text',
        text: 'La tortue sait aussi quitter la feuille : elle cabre, pique et roule, comme un avion.',
      },
      {
        kind: 'example',
        example: `REPEAT 12 [
  REPEAT 4 [FD 100 RT 90]
  RR 30
]`,
      },
    ],
  },
  {
    title: 'Exécuter et arrêter',
    blocks: [
      {
        kind: 'terms',
        rows: [
          ['Exécuter', 'Efface le dessin précédent et lance le programme depuis le début'],
          ['Pause', 'Fige la tortue ; « Reprendre » la fait repartir'],
          ['Arrêter', 'Met fin au programme, même s’il tourne sans fin'],
          ['Effacer', 'Vide le dessin et ramène la tortue au centre'],
          [
            'Vitesse',
            'De « Très lente », pour suivre chaque mouvement, à « Instantanée ». Se change même pendant le dessin',
          ],
        ],
      },
    ],
  },
  {
    title: 'Corriger une erreur',
    blocks: [
      {
        kind: 'text',
        text: 'Quand la tortue ne comprend pas, le programme s’arrête. La console explique le problème, et l’endroit est souligné dans l’éditeur. Corrigez, puis exécutez à nouveau.',
      },
      { kind: 'text', text: 'À vérifier en premier :' },
      {
        kind: 'list',
        items: [
          'l’orthographe du mot ;',
          'l’espace entre le mot et le nombre : FD 100, pas FD100 ;',
          'un crochet ] ou un END oublié.',
        ],
      },
    ],
  },
  {
    title: 'La console',
    blocks: [
      {
        kind: 'text',
        text: 'Tapez un ordre, par exemple FD 50, puis Entrée : la tortue obéit tout de suite, sans effacer le dessin.',
      },
      {
        kind: 'list',
        items: [
          'Après une exécution, vous pouvez appeler les mots définis par votre programme.',
          'Les flèches ↑ et ↓ rappellent les ordres précédents.',
          'PRINT affiche ses résultats ici.',
          '« Vider » efface les messages, pas le dessin.',
        ],
      },
    ],
  },
  {
    title: 'La vue 3D',
    blocks: [
      {
        kind: 'terms',
        rows: [
          ['Tourner', 'Glisser avec le bouton gauche, ou avec un doigt'],
          ['Zoomer', 'Molette, ou écarter et pincer deux doigts'],
          ['Déplacer', 'Glisser avec le bouton droit, ou avec deux doigts'],
          ['Points de vue', '« Face », « Dessus », « Côté » et « 3D »'],
          ['Recadrer', 'Montre le dessin en entier : pratique si vous êtes perdu'],
          ['Axes, Grille', 'Affichent les repères : x en rouge, y en vert, z en bleu'],
          ['PNG', 'Enregistre une image de la vue actuelle'],
        ],
      },
    ],
  },
  {
    title: 'Ranger ses programmes',
    blocks: [
      {
        kind: 'text',
        text: 'Tout est enregistré automatiquement pendant que vous écrivez. La liste en haut permet de passer d’un programme à l’autre. Le menu « … » permet de renommer ou de supprimer le programme ouvert.',
      },
      {
        kind: 'note',
        text: 'Vos programmes restent dans ce navigateur, sur cet appareil. Ils disparaissent si vous effacez les données du site : exportez ceux auxquels vous tenez.',
      },
    ],
  },
  {
    title: 'Fichiers .logo',
    blocks: [
      {
        kind: 'text',
        text: 'Un fichier sert à garder une copie, ou à donner un programme à quelqu’un. Dans le menu « … » :',
      },
      {
        kind: 'terms',
        rows: [
          ['Importer', 'Ouvre un fichier dans un nouveau programme'],
          ['Exporter', 'Enregistre le programme ouvert dans un fichier'],
          ['Écraser', 'Met à jour le fichier importé ou exporté ; son ancien contenu est remplacé'],
        ],
      },
      {
        kind: 'note',
        text: '« Écraser » fonctionne seulement dans Chrome et Edge, sur ordinateur. Il est grisé tant que le programme n’est lié à aucun fichier. Ailleurs, utilisez « Exporter ».',
      },
    ],
  },
  {
    title: 'Installer, hors ligne',
    blocks: [
      {
        kind: 'text',
        text: 'Une fois le site chargé, il fonctionne sans Internet. Pour l’installer comme une application :',
      },
      {
        kind: 'terms',
        rows: [
          ['Ordinateur', 'Chrome ou Edge : icône d’installation dans la barre d’adresse'],
          ['iPad, iPhone', 'Bouton Partager, puis « Sur l’écran d’accueil »'],
          ['Android', 'Menu du navigateur, puis « Installer l’application »'],
        ],
      },
      {
        kind: 'text',
        text: 'Quand une nouvelle version est prête, un bandeau propose de « Recharger ». Vos programmes sont conservés.',
      },
    ],
  },
  {
    title: 'Raccourcis clavier',
    blocks: [
      { kind: 'text', text: 'Sur Mac, utilisez Cmd à la place de Ctrl.' },
      {
        kind: 'terms',
        rows: [
          ['Ctrl + Entrée', 'Exécuter le programme, depuis l’éditeur'],
          ['Ctrl + S', 'Écraser le fichier .logo'],
          ['Ctrl + Z', 'Annuler la dernière modification, dans l’éditeur'],
          ['↑ ↓', 'Rappeler un ordre, dans la console'],
          ['Échap', 'Fermer l’aide'],
        ],
      },
    ],
  },
];

function textOf(block: ManualBlock): string {
  switch (block.kind) {
    case 'text':
    case 'note':
      return block.text;
    case 'list':
    case 'steps':
      return block.items.join(' ');
    case 'terms':
      return block.rows.flat().join(' ');
    case 'example':
      return block.example;
  }
}

/** Chapitres qui contiennent tous les mots cherchés, sans tenir compte des accents. */
export function searchManual(query: string): readonly ManualChapter[] {
  const terms = normalize(query.trim()).split(/\s+/);
  return MANUAL.filter((chapter) => {
    const haystack = normalize([chapter.title, ...chapter.blocks.map(textOf)].join(' '));
    return terms.every((term) => haystack.includes(term));
  });
}

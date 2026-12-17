# CCLogo

**Logo en 3D, dans le navigateur.** Écrivez un programme Logo et regardez la
tortue dessiner dans l'espace, sur trois axes. Elle tourne à gauche et à
droite, mais elle peut aussi cabrer, piquer et rouler comme un avion.

CCLogo est une application web progressive (PWA) installable. Une fois
chargée, elle fonctionne entièrement hors ligne. Il n'y a ni compte ni
serveur : vos programmes restent dans votre navigateur.

Elle s'adresse aux débutants (enfants, élèves) comme à ceux qui redécouvrent
Logo. L'interface est en français, les primitives sont en anglais, comme dans
UCBLogo.

## Fonctionnalités

- **Éditeur** avec coloration syntaxique, numéros de ligne et erreurs
  signalées en français, à la bonne ligne.
- **Console** pour exécuter une instruction tout de suite, avec historique.
- **Vue 3D** : caméra en orbite (souris et toucher), vues de face, de dessus,
  de côté et isométrique, bouton « Recadrer », axes et grille affichables.
- **Exécution contrôlée** : lancer, mettre en pause, arrêter, régler la
  vitesse du pas à pas à l'instantané. Une boucle infinie ne bloque jamais
  l'interface.
- **Programmes enregistrés** dans le navigateur, import et export de
  fichiers `.logo`.
- **Export PNG** de la vue courante.
- **Exemples intégrés** : carré, étoile, fleur, spirale, flocon de Koch, cube,
  sphère, ressort, couronne d'étoiles, arbre 3D…
- **Aide intégrée** : manuel d'utilisation et description de chaque mot du
  langage, avec des exemples à essayer.

## Un avant-goût

Un programme Logo 2D classique dessine comme d'habitude, dans le plan vu de
face :

```logo
REPEAT 36 [REPEAT 4 [FD 100 RT 90] RT 10]
```

Les primitives 3D font sortir la tortue du plan :

```logo
TO RESSORT :tours
  REPEAT :tours * 36 [FD 10 RT 10 UPPITCH 1]
END

RESSORT 5
```

| Mouvement | Primitives |
|---|---|
| Avancer, reculer | `FORWARD` (`FD`), `BACK` (`BK`) |
| Lacet | `RIGHT` (`RT`), `LEFT` (`LT`) |
| Tangage | `UPPITCH` (`UP`), `DOWNPITCH` (`DOWN`) |
| Roulis | `RIGHTROLL` (`RR`), `LEFTROLL` (`LR`) |

Le langage comprend aussi les procédures (`TO … END`), les variables, les
conditions, les boucles (`REPEAT`, `FOR`, `FOREVER`), les listes, les couleurs
et les positions 3D (`SETPOS [x y z]`, `TOWARDS`, `DISTANCE`…). La liste
complète est dans l'aide de l'application.

Le repère suit la règle de la main droite : x vers la droite, y vers le haut,
z vers l'observateur. Les rotations sont relatives à la tortue, jamais aux
axes du monde.

## Démarrer

Il faut [Node.js](https://nodejs.org/) et npm.

```bash
cd frontend
npm install
npm start
```

L'application est alors sur <http://localhost:4210>.

### Autres commandes

```bash
npm test                          # tests unitaires (Vitest)
npm run build                     # build de production, service worker inclus
npx ng serve --configuration lan  # accès en HTTPS depuis le réseau local (port 4443)
npx prettier --write .            # formatage
```

Le service worker, et donc le mode hors ligne, n'existe qu'en build de
production. Pour l'essayer, servez `frontend/dist/frontend/browser` avec un
serveur statique, par exemple :

```bash
python3 -m http.server 4211 --directory frontend/dist/frontend/browser
```

### Docker

L'image lance les tests et le build, puis sert l'application avec Nginx sur le
port 8080 :

```bash
cd frontend
docker build -t cclogo .
docker run --rm -p 8080:8080 cclogo
```

En production, servez-la derrière HTTPS : le service worker l'exige.

## Technologies

- [Angular](https://angular.dev/) 22 (composants standalone, signals)
- [Three.js](https://threejs.org/) pour le rendu 3D
- [CodeMirror](https://codemirror.net/) 6 pour l'éditeur, avec un mode Logo
  maison
- [Vitest](https://vitest.dev/) pour les tests
- IndexedDB pour stocker les programmes

L'interpréteur Logo (`frontend/src/app/logo/`) et la géométrie de la tortue
(`frontend/src/app/turtle/`) sont écrits en TypeScript pur, sans Angular ni
Three.js. Ils produisent des opérations de dessin que la vue 3D affiche.
L'interpréteur est un générateur : il rend la main à chaque instruction, ce
qui rend l'exécution interruptible.

## Structure

```
frontend/src/app/
  logo/       Interpréteur : lexer, parser, évaluation, primitives, erreurs
  turtle/     État 3D de la tortue et dessin produit
  runtime/    Exécution par tranches : vitesse, pause, arrêt
  editor/     Éditeur CodeMirror
  viewer/     Scène Three.js
  console/    Ligne de commande et sortie texte
  help/       Aide intégrée
  programs/   Stockage, import/export, exemples
```

# CLAUDE.md — CCLogo

Ce fichier guide Claude lorsqu'il travaille sur ce projet.

## Vision du projet

**CCLogo** : un environnement de programmation **Logo 3D** dans le navigateur,
avec un **éditeur** de programmes et une **visualisation 3D** de la tortue qui
dessine dans l'espace, sur **trois axes** (x, y, z). La tortue ne se
contente plus de tourner à gauche ou à droite : elle peut aussi cabrer,
piquer et rouler, comme un avion. L'application est une **PWA Angular**
installable, qui fonctionne **entièrement hors ligne** une fois chargée.

Public visé : débutants (enfants, élèves) comme curieux qui redécouvrent
Logo. L'interface est en **français**.

## Fonctionnalités principales

1. **Éditeur** : saisie du programme avec coloration syntaxique, numéros de
   ligne, mise en évidence des erreurs (ligne + message clair en français).
2. **Console / ligne de commande** : exécuter une instruction immédiatement,
   historique des commandes (flèches haut/bas).
3. **Visualisation 3D** : scène où la tortue dessine dans l'espace.
   - Caméra en orbite autour du dessin (rotation, zoom, déplacement), à la
     souris et au toucher.
   - Vues prédéfinies : face (plan XY), dessus, côté, perspective
     isométrique ; bouton « Recadrer » qui ajuste la caméra au dessin.
   - Repère affichable : axes colorés (x rouge, y vert, z bleu) et grille
     dans le plan XY (celui des dessins 2D), désactivables.
   - Tortue visible ou cachée, représentée par un modèle 3D dont
     l'orientation (cap, tangage, roulis) se lit d'un coup d'œil.
4. **Exécution contrôlée** : lancer, mettre en pause, arrêter, réglage de la
   vitesse (de « pas à pas » à « instantané »). Un programme infini ne doit
   jamais bloquer l'interface.
5. **Programmes enregistrés** : créer, renommer, supprimer, ouvrir des
   programmes, stockés localement dans le navigateur ; import / export de
   fichiers `.logo` (texte brut). « Écraser » (Ctrl+S) réécrit, sans sélecteur, le
   fichier importé ou exporté (File System Access API : Chrome et Edge sur
   ordinateur ; ailleurs, l'action est désactivée et l'export télécharge).
6. **Export du dessin** en PNG (capture de la vue courante).
7. **Exemples** intégrés (`programs/examples.ts`) : classiques 2D (carré,
   étoile, fleur de polygones, spirale, flocon de Koch) et 3D (cube en fil de
   fer, sphère de cercles, ressort, couronne d'étoiles, arbre récursif 3D).
8. **Aide intégrée** (`help/`) : fenêtre (`<dialog>`) à deux onglets, le
   **manuel d'utilisation** du site (`manual.ts`, à tenir à jour quand
   l'interface change) et **le langage Logo** (tous les mots, par catégorie).
   Recherche commune aux deux. « Essayer » exécute l'exemple avec son propre
   interpréteur et montre le résultat dessous (`example-result.ts`), sans
   toucher au programme ouvert ni à son dessin.

### Idées pour plus tard (non prioritaire)

- Export 3D (glTF, OBJ ou STL pour l'impression 3D, avec un tube autour de
  chaque segment).
- Surfaces : remplir un polygone fermé tracé par la tortue.
- Animation de la caméra (tour automatique du dessin).
- Mode VR (WebXR) pour se promener dans le dessin, comme `../world3d`.
- Plusieurs tortues.
- Courbe de Hilbert 3D en exemple.
- Partage d'un programme par lien (programme encodé dans l'URL).

## Le langage Logo

Dialecte inspiré d'UCBLogo, avec des **primitives en anglais** uniquement
(insensibles à la casse), primitives 3D reprises de FMSLogo. Seules les
primitives sont en anglais : l'interface et les messages d'erreur restent en
français.

| Primitive | Abrégé | Rôle |
|---|---|---|
| FORWARD n | FD | Avancer |
| BACK n | BK | Reculer |
| RIGHT n | RT | Tourner à droite (lacet) |
| LEFT n | LT | Tourner à gauche (lacet) |
| UPPITCH n | UP | Cabrer : le nez monte (tangage) |
| DOWNPITCH n | DOWN | Piquer : le nez descend (tangage) |
| LEFTROLL n | LR | Rouler à gauche (roulis) |
| RIGHTROLL n | RR | Rouler à droite (roulis) |
| PENUP | PU | Lever le crayon |
| PENDOWN | PD | Baisser le crayon |
| PENERASE | PE | Gomme |
| SETPENCOLOR c | SETPC | Couleur du crayon |
| SETPENSIZE n | | Épaisseur du trait |
| SETBACKGROUND c | SETBG | Couleur du fond |
| CLEARSCREEN | CS | Effacer et ramener la tortue |
| HOME | | Ramener la tortue à l'origine |
| HIDETURTLE | HT | Cacher la tortue |
| SHOWTURTLE | ST | Montrer la tortue |
| SETPOS [x y z] | | Aller à une position |
| SETX / SETY / SETZ n | | Changer une coordonnée |
| SETHEADING a | SETH | Régler le cap |
| SETPITCH a | | Régler le tangage |
| SETROLL a | | Régler le roulis |
| SETORIENTATION [cap tangage roulis] | | Régler l'orientation complète |
| POS, XCOR, YCOR, ZCOR | | Lire la position |
| HEADING, PITCH, ROLL, ORIENTATION | | Lire l'orientation |
| TOWARDS [x y z] | | Cap vers un point |
| DISTANCE [x y z] | | Distance à un point |
| REPEAT n [ … ] | | Répéter |
| IF cond [ … ] | | Condition |
| IFELSE cond [ … ] [ … ] | | Condition avec alternative |
| TO name :param … END | | Définir une procédure |
| MAKE "name value | | Affecter une variable (globale si elle n'existe pas) |
| LOCALMAKE "name value | | Créer une variable locale à la procédure |
| OUTPUT value | OP | Renvoyer une valeur |
| STOP | | Quitter la procédure |
| PRINT value | PR | Afficher dans la console |

Plus les opérations usuelles : arithmétique (`+ - * /`, `REMAINDER`,
`RANDOM`, `SQRT`, `SIN`, `COS`…), la constante `PI`, comparaisons, `AND`, `OR`, `NOT`, listes
(`FIRST`, `BUTFIRST`, `COUNT`…), `REPCOUNT`.

Également disponibles : `SETXYZ x y z`, `CLEAN`, `PENPAINT`, `PENCOLOR`,
`PENSIZE`, `FOR [i 1 10 2] [ … ]`, `FOREVER`, `RUN`, `LOCAL`, `THING`,
`WAIT` (en 60ᵉ de seconde), `SHOW`, `TYPE`, `PICK`, `TRUE`/`FALSE`. Les
formes à nombre libre d'entrées s'écrivent entre parenthèses :
`(SUM 1 2 3)`, `(LIST :x :y :z)`, `(PRINT "a "b)`. La liste à jour est dans
`logo/primitives/`.

Règles :
- Variables avec `:nom`, mots littéraux avec `"nom`, listes entre `[ ]`.
- Portée dynamique, comme UCBLogo : `MAKE` modifie la variable visible si
  elle existe déjà (locale, paramètre ou globale), sinon crée une
  **globale** ; `LOCALMAKE` (= `LOCAL` puis `MAKE`) crée une **locale**,
  visible aussi dans les procédures appelées.
- Procédures récursives supportées, avec une **profondeur maximale** et un
  message d'erreur clair en cas de dépassement.
- Couleurs : index de palette Logo classique (0–15) **ou** liste RGB
  `[r g b]`.

### Géométrie 3D de la tortue

- **Repère** : main droite. Origine au centre de la scène, x vers la droite,
  y vers le haut de l'écran, z vers l'observateur (vue de face). Angles en
  degrés.
- **État initial** (et après `HOME`) : position `[0 0 0]`, tortue dans le
  plan XY, nez vers +y, dos vers +z. Un programme Logo 2D classique (sans
  primitive 3D) dessine donc exactement comme en Logo 2D, dans le plan XY
  vu de face : la compatibilité avec les programmes 2D existants est une
  exigence.
- **Rotations relatives au repère propre de la tortue** (comme un avion),
  jamais aux axes du monde :
  - `RIGHT`/`LEFT` : lacet, autour de l'axe dos de la
    tortue ;
  - `UPPITCH`/`DOWNPITCH` : tangage, autour de l'axe des ailes (le nez monte vers
    le dos / descend vers le ventre) ;
  - `RIGHTROLL`/`LEFTROLL` : roulis, autour de l'axe du nez.
- **Orientation stockée** sous forme de **repère orthonormé** (vecteurs nez,
  aile gauche, dos) ou de quaternion — **jamais** sous forme de trois angles
  d'Euler, qui souffrent du blocage de cardan (*gimbal lock*). Le repère est
  ré-orthonormalisé régulièrement pour éviter la dérive numérique.
- `HEADING`, `PITCH`, `ROLL` et les `SET…` correspondants convertissent depuis
  et vers ce repère (convention documentée dans le code et testée). En
  restant dans le plan XY, `HEADING` se comporte comme en Logo 2D (0 = nord,
  sens horaire).
- Les positions renvoyées sont arrondies à l'affichage (pas dans le calcul) :
  `REPEAT 4 [FD 100 RT 90]` doit afficher la tortue revenue à `[0 0 0]`,
  pas à `[1.2e-14 …]`.
- Les messages d'erreur sont en français et pointent la position (ligne,
  colonne) dans le source : « Je ne connais pas FORWAD (ligne 3) ».

Toute nouvelle primitive est déclarée **une seule fois** dans une table de
primitives (nom(s), nombre d'arguments, implémentation) ; ajouter un alias ne
doit demander qu'une ligne. Elle est aussi décrite dans `help/help-topics.ts`
avec un exemple : les tests échouent si une primitive n'a pas d'aide, ou si le
résultat annoncé par un exemple est faux.

## Stack technique

Même stack front que **CatalogueMaison** (`../CatalogueMaison/frontend`) et
**Repas**, versions alignées :

- **Angular 22** : composants standalone, signals, TypeScript strict, SCSS.
- **Tests** : Vitest (via `ng test`), formatage Prettier.
- **PWA** : `@angular/service-worker` (`ngsw-config.json`) + manifeste web
  (`public/manifest.webmanifest`, icônes 192/512/maskable dans
  `public/icons/`).
- **Éditeur** : CodeMirror 6, avec un mode de langage Logo maison
  (coloration, erreurs). Embarqué dans le bundle : aucune ressource chargée
  depuis un CDN.
- **Rendu 3D** : Three.js (WebGL), comme `../world3d` et `../trisolaris` :
  `OrbitControls` pour la caméra, `LineSegments2` / `LineMaterial` (addons)
  pour des traits d'épaisseur réglable — les lignes WebGL natives font
  toujours 1 pixel.
- **Stockage local** : IndexedDB pour les programmes ; `localStorage`
  seulement pour de petites préférences (vitesse, axes/grille, dernier
  programme ouvert, historique de la console), clés préfixées `cclogo.`.

**Pas de backend, pas d'authentification, pas de Keycloak** : tout tourne
dans le navigateur. Aucune donnée ne quitte l'appareil.

## Architecture

```
/frontend                       Application Angular
  src/app/
    logo/                       Interpréteur Logo — TypeScript pur, SANS Angular
      lexer.ts                  Source → jetons (listes [ ] déjà imbriquées, positions ligne/colonne)
      parser.ts                 Extrait les procédures TO … END du reste du programme
      interpreter.ts            Évaluation par générateurs, pilotable pas à pas
      values.ts                 Valeurs Logo (nombre, mot, booléen, liste), affichage, égalité
      primitives/               Table des primitives (turtle, control, math, lists) et vérif. des entrées
      errors.ts                 Erreurs Logo localisées en français
    turtle/                     État de la tortue et commandes de dessin — sans Angular ni Three.js
      vector3.ts                Petite algèbre 3D (vecteurs, rotations autour d'un axe)
      turtle-state.ts           Position 3D, repère d'orientation, crayon, couleurs
      drawing.ts                Liste des segments 3D / opérations produites
    runtime/                    Exécution par tranches (rAF) : vitesse, pause, arrêt, console, erreurs
    editor/                     Composant éditeur (CodeMirror + mode Logo)
    viewer/                     Composant de visualisation 3D (Three.js)
      logo-viewer.ts            Scène, lumières, axes, grille, caméra, vues, recadrage, rendu à la demande
      drawing-mesh.ts           Segments → LineSegments2, par morceaux
      turtle-mesh.ts            Modèle 3D de la tortue
    console/                    Ligne de commande et sortie texte (PRINT)
    help/                       Aide intégrée : langage (help-topics.ts), manuel (manual.ts), fenêtre
    programs/                   Liste, stockage IndexedDB, sauvegarde auto, exemples
    app.*                       Mise en page, barre d'outils, onglets mobiles, avis de mise à jour
  public/                       Icônes, manifeste, favicon
  ngsw-config.json
```

Principes :
- **L'interpréteur et la tortue n'importent ni Angular, ni le DOM, ni
  Three.js** : leur géométrie repose sur `turtle/vector3.ts`. Ils sont testés
  unitairement avec Vitest et peuvent tourner dans un Web Worker.
- L'interpréteur ne dessine pas : il produit des **opérations de dessin**
  (segment 3D, changement de couleur ou d'épaisseur, effacement…) consommées
  par le composant `viewer`. Changer de point de vue, redimensionner ou
  exporter ne réexécute jamais le programme.
- Les segments sont ajoutés **par lots**, dans des morceaux de 4096 segments
  au plus (un par épaisseur de trait) ; seul le morceau en cours est
  reconstruit quand le dessin grandit. Jamais un objet Three.js par segment.
  Un morceau reçoit une **nouvelle** `LineSegmentsGeometry` à chaque mise à
  jour : Three.js fige le nombre d'instances d'une géométrie instanciée à
  son premier rendu.
- La scène n'est re-rendue que si quelque chose change (nouveaux segments,
  caméra qui bouge, redimensionnement), pas en boucle permanente : économie
  de batterie sur tablette.
- Les ressources Three.js (géométries, matériaux) sont libérées (`dispose`)
  à l'effacement de l'écran et à la destruction du composant.
- L'exécution est **interruptible** : l'interpréteur est un générateur qui
  rend la main à chaque instruction (`tick`) et à chaque action de la tortue
  (`draw`). `LogoRuntimeService` l'avance par tranches d'au plus 12 ms par
  image (`requestAnimationFrame`) : pause et arrêt sont immédiats, même dans
  `FOREVER`. Jamais de boucle synchrone qui gèle l'onglet.
- La vitesse règle le nombre de pas `draw` par seconde ; elle ne change que
  le rythme d'affichage, pas le résultat du dessin.
- « Exécuter » repart d'un interpréteur et d'un écran vierges ; la console
  garde l'état (procédures, variables, dessin) et peut appeler les
  procédures du programme.
- Profondeur maximale de 1000 appels imbriqués (`MAX_DEPTH`) ; un
  dépassement de la pile JavaScript est aussi converti en erreur Logo.
- Interface pensée pour **ordinateur et tablette** : éditeur et vue 3D côte
  à côte sur grand écran, empilés (onglets) sur petit écran.

## Hors ligne (PWA)

- Toute la coque applicative (JS, CSS, polices, icônes, exemples) est
  **préchargée** par le service worker (`installMode: prefetch`).
- Aucune dépendance à un CDN, à une police distante ou à une API externe.
- Une nouvelle version déployée est signalée à l'utilisateur
  (`SwUpdate.versionUpdates`) avec un bouton « Recharger » ; jamais de
  rechargement forcé qui ferait perdre un programme non enregistré.
- Les programmes en cours d'édition sont **sauvegardés automatiquement**
  (brouillon) pour survivre à une fermeture d'onglet.
- Le service worker n'est actif qu'en build de production : tester le mode
  hors ligne avec `npm run build` puis un serveur statique
  (`python3 -m http.server 4211 --directory frontend/dist/frontend/browser`,
  configuration `cclogo-prod` de `.claude/launch.json`) ; recharger une
  fois, couper le serveur, recharger.

## Commandes

```bash
cd frontend
npm install
npm start          # ng serve — http://localhost:4210 (sans service worker)
npx ng serve --configuration lan   # réseau local en HTTPS, port 4443
npm run build      # build de production, service worker inclus
npm test           # Vitest
npx prettier --write .
```

### Docker

Image `ccmlits/cclogo`, sur le modèle de `../ccsynth` : `frontend/Dockerfile`
lance les tests et le build, puis sert `dist/frontend/browser` avec Nginx non
privilégié sur le port 8080 (`frontend/nginx.conf`). Publiée comme les autres
images du serveur, pour `linux/amd64` et `linux/arm64`, après un `docker login` :

```bash
cd frontend
docker build -t cclogo .                    # essai local
docker run --rm -p 8080:8080 cclogo         # http://localhost:8080
docker buildx build --push --platform linux/amd64,linux/arm64 -t ccmlits/cclogo:0.1.0 .
```

Sur le serveur, le conteneur rejoint `apps-network` sans publier de port ;
nginx-proxy-manager relaie le sous-domaine vers `cclogo:8080` (scheme `http`),
avec *Force SSL* : le service worker exige HTTPS.

## Conventions

- Code, identifiants et primitives Logo en **anglais** ; textes affichés à
  l'utilisateur et messages d'erreur Logo en **français**.
- Composants standalone, pas de NgModules ; état via les signals.
- Pas de `any`.
- Toute règle du langage (parsing, évaluation, primitive, erreur) est
  couverte par un test Vitest. La géométrie 3D en particulier : chaque
  rotation, son inverse (`UPPITCH 30 DOWNPITCH 30` revient à l'état initial), la
  composition des rotations et la compatibilité 2D (un programme 2D donne
  des segments à z = 0). Les exemples intégrés sont exécutés dans les
  tests pour vérifier qu'ils ne produisent pas d'erreur.
- **Ne pas s'occuper de git** : ni commit, ni branche, ni push, et ne pas le
  proposer en fin de tâche. Le développeur gère git lui-même.

### Accès depuis un smartphone / une tablette

Comme les autres projets, l'application doit rester utilisable **depuis
l'IP du Mac sur le réseau local** (`ng serve --configuration lan`). Le service
worker exigeant un contexte sécurisé, tester l'installation PWA et le hors
ligne sur un autre appareil via HTTPS. Jamais d'adresse IP en dur dans le
dépôt.

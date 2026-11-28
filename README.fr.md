<div align="center">
  <img src="assets/banner.svg" alt="代码动画设计工作室" width="100%">
</div>

<h1 align="center">Studio de design d'animation par code</h1>

<p align="center" data-ecosystem-nav="1"><sub><b>Matrice de l'écosystème visuel</b> · <a href="https://github.com/YanKaFei/Costume-Director-Vault-Starter">Costume</a> · <a href="https://github.com/YanKaFei/art-aesthetic-vault-2.0">Art</a> · <a href="https://github.com/YanKaFei/ascii-cinema-engine">ASCII Cinema</a> · <a href="https://github.com/YanKaFei/ascii-h3-director">ASCII H3</a> · <a href="https://github.com/YanKaFei/2d-limited-mv-studio">2D MV</a> · <a href="https://github.com/YanKaFei/virtual-heroine-atlas">Virtual Heroine</a> · <a href="https://github.com/YanKaFei/code-animation-design-studio">Code Animation</a> · <a href="https://github.com/YanKaFei/kitten-punch-screenwriting">Kitten Punch</a></sub></p>

<p align="center">
  <a href="README.md">中文</a> ·
  <a href="README.en.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.ja.md">日本語</a> ·
  <b>Français</b>
</p>

<p align="center">
  <a href="https://github.com/YanKaFei/code-animation-design-studio/releases/tag/v3.0.0-alpha.7"><img src="https://img.shields.io/badge/version-3.0.0--alpha.7-22ee88?style=flat-square" alt="version"></a>
  <img src="https://img.shields.io/badge/license-MIT-4169eb?style=flat-square" alt="license">
  <img src="https://img.shields.io/badge/platform-macOS%20arm64-lightgrey?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/node-%E2%89%A522-339933?style=flat-square" alt="node">
  <img src="https://img.shields.io/badge/Remotion-4.0.532-0b84f3?style=flat-square" alt="remotion">
  <img src="https://img.shields.io/badge/status-internal%20alpha-orange?style=flat-square" alt="status">
</p>

<h3 align="center">Faire d'une idée une animation par code déterministe, contrôlable image par image et réversible.</h3>

<p align="center">
  Un atelier d'animation par code pensé pour les agents : un <b>plugin Codex</b>, également pilotable directement depuis <b>DeepSeek Harness</b>.<br>
  <code>MotionIR → Remotion → MP4</code>, des preuves de contrôle image par image, et un dernier verrou : « pas de livraison sans qu'un humain ait regardé ».
</p>

## Quatre films, pour commencer par le mouvement

<p align="center"><sub>Tous rendus par cette chaîne d'outils · 2 à 3 secondes chacun · en boucle automatique</sub></p>

<p align="center"><img src="assets/media/loops/01-assemble.webp" alt="逐字拼装" width="100%"></p>
<p align="center"><sub><b>01 · Assemblage lettre par lettre</b>　des caractères brouillés se résolvent un à un et composent le mot d'ouverture</sub></p>

<p align="center"><img src="assets/media/loops/02-type.webp" alt="字形挤压回弹" width="100%"></p>
<p align="center"><sub><b>02 · Rebond du glyphe</b>　le glyphe principal se comprime, dépasse sa cible, puis se stabilise</sub></p>

<p align="center"><img src="assets/media/loops/03-portal.webp" alt="符号场与传送门" width="100%"></p>
<p align="center"><sub><b>03 · Champ de symboles et portail</b>　un champ de caractères prend le dessus sur l'image, une étoile se déforme en flèche</sub></p>

<p align="center"><img src="assets/media/loops/04-land.webp" alt="词场成字" width="100%"></p>
<p align="center"><sub><b>04 · Le champ de mots devient nom</b>　des caractères denses se resserrent pour former le nom de marque, l'image se stabilise</sub></p>

<p align="center"><sub>Le film complet de 12 secondes → <a href="assets/media/demo.mp4">demo.mp4</a> · 1920×462 / 30 fps / 3 MB</sub></p>

---

## Ce n'est pas un énième « prompt to video »

Ici, ni modèle, ni upload, ni file d'attente, ni boîte noire. **Le film, c'est du code** — un `film.json`, une piste MotionIR, un projet Remotion lisible, diffable, rembobinable et re-rendable. L'agent écrit le film ; la CLI prouve qu'il a réellement été rendu, que chaque image est stable, et refuse de déclarer le travail terminé tant que personne ne l'a vraiment regardé.

| | |
|---|---|
| **48** commandes CLI | planification, validation, compilation, rendu, contrôle, liaison des preuves |
| **8** Agent Skills | point d'entrée principal + cadrage, typographie, musique, sous-titres, UI animée… |
| **4** capacités d'intégration officielles | champ d'information structuré, prise en charge du support, typographie matérielle, scène spatiale 2.5D |
| **5** bibliothèques de référence hors ligne | 1,674 fichiers figés par hachage, 49 transitions, 8 grammaires de séquence |

## Ce qui le distingue vraiment

- **Le déterminisme se construit, il ne se proclame pas.** Le code source du projet est scanné à la recherche de `Math.random`, `Date.now`, `performance.now`, `requestAnimationFrame` et d'animations CSS ; chaque image n'est que le résultat d'une fonction pure de `frame`. `review` re-rend des images échantillonnées après d'autres seek — sur ce projet, les 4 sondes répétées se sont révélées identiques octet pour octet.
- **Des preuves, pas des adjectifs.** `qa-evidence` lie par SHA-256 la vidéo, le plan, le code source et chaque image extraite ou court extrait. Modifiez un seul octet : l'ancien dossier de contrôle devient immédiatement caduc.
- **Ce qui est livré est un projet éditable, pas un export.** Vous récupérez `film.json`, `MotionIR.json`, les composants TSX et le fichier de verrouillage — et non une vidéo définitivement figée.
- **L'agent travaille, l'humain tranche.** Les Skills et la CLI sont conçus pour Codex / DeepSeek Harness ; les propositions créatives sont écrites par l'agent, la décision de livraison revient à l'humain.
- **Entièrement local.** Aucun serveur MCP, aucun compte distant, aucune télémétrie, aucune API de génération vidéo. Chrome et ffmpeg tournent sur votre propre machine.

## Ce qu'il contient

- **MotionIR v1** — trames globales, entités, événements, pistes de propriétés et éléments partagés, compilés dans le moteur de rendu Remotion existant, sans construire une seconde timeline.
- **StructuredInformationField** — le texte d'arrière-plan libère activement l'espace de lecture du titre ou des paroles (`MAKE_ROOM_FOR_ANCHOR`).
- **VisualCarrierTakeover** — passation de support en deux temps : un même support visuel survit au point de coupe.
- **TypographyMaterialField** — le texte macroscopique se décompose en un champ matériel persistant, puis se recompose.
- **SpatialStage (2.5D limité)** — une scène plane avec projection de profondeur, ancrage de zones et adhérence de surface, et non un moteur 3D généraliste.
- **Timeline musique / paroles (partiellement terminée)** — analyse librosa, trames canoniques, liaison `MusicEventRef → MotionIR` ; l'alignement automatique du chant **n'est pas encore validé**.
- **Bibliothèque d'effets de référence** — 5 packs MIT, 49 transitions Canvas, 8 grammaires de séquence, Lemo CRT, avec recherche hors ligne et export.

## Le flux de travail

<p align="center">
  <img src="assets/pipeline-v2.svg" alt="Creative pipeline: brief → plan → route → MotionIR → Remotion → review gate" width="100%">
</p>

1. **Brief** — `creative-start` enregistre l'empreinte du concept.
2. **Plan de construction** — l'agent décrit « ce qui change visiblement », et non une fiche de style.
3. **Routage** — `creative-route` associe un mécanisme aux capacités déjà intégrées ; si une pièce manque, il renvoie explicitement la capacité manquante.
4. **Compilation** — FAST compile le DirectorPlan ; CUSTOM / HYBRID génèrent un projet isolé, dont l'agent écrit les modules.
5. **Rendu** — MotionIR pilote Remotion, avec une évaluation déterministe image par image.
6. **Contrôle** — des images sont prélevées au début, au pic, après le pic et à la stabilisation de chaque événement, puis un seek répété est effectué ; l'humain regarde le film à vitesse réelle.
7. **Livraison** — `render --final` n'autorise la sortie que si le code source courant et un dossier de contrôle complet sont réunis ; les preuves restent liées à ces octets précis.

## Démarrage rapide

**Prérequis :** macOS arm64 · Node ≥ 22 · Google Chrome · `ffmpeg` et `ffprobe` dans le `PATH`.

```bash
# ffmpeg + ffprobe (le dépôt ne distribue volontairement pas le binaire GPL de 47 Mo)
brew install ffmpeg

git clone https://github.com/YanKaFei/code-animation-design-studio.git
cd code-animation-design-studio/plugin
npm ci --omit=dev --ignore-scripts
node scripts/framecode.mjs doctor

# générer une démo originale de 12 s sur les mécanismes
node scripts/framecode.mjs init --project ~/Films/hello --motion-demo
cd ~/Films/hello && npm ci && cd -

# contrôle technique → rendu de brouillon
node scripts/framecode.mjs review --project ~/Films/hello
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/draft.mp4
```

Ouvrez ensuite `~/Films/hello/review/` pour examiner les images, lisez le MP4 à vitesse réelle, rédigez honnêtement `review/visual-review.json`, et seulement après :

```bash
node scripts/framecode.mjs render --project ~/Films/hello --out ~/Films/hello/final.mp4 --final
```

> Variables d'environnement : `FRAMECODE_CHROME` désigne le navigateur, `KINETIC_FFMPEG` désigne un ffmpeg compilé maison.

## Utilisation dans Codex

Ce dépôt est lui-même une place de marché locale de plugins : [`plugin/`](plugin) est le plugin, [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json) en est le point d'entrée.

- Ouvrez ce dépôt dans Codex et activez **代码动画设计 · 统一版** (Design d'animation par code — version unifiée) ; ou pointez le répertoire de plugins local vers `plugin/`.
- Appelez `$code-animation-design-studio`.
- Le déroulé complet de création se trouve dans [`plugin/skills/code-animation-design-studio/SKILL.md`](plugin/skills/code-animation-design-studio/SKILL.md).

## Utilisation dans DeepSeek Harness

La CLI n'est liée à aucun hôte particulier — n'importe quel agent disposant d'un shell peut la piloter. DSH permet en plus de lier les Skills par simple lien symbolique :

```bash
git clone https://github.com/YanKaFei/code-animation-design-studio.git ~/code-animation-design-studio
for s in ~/code-animation-design-studio/plugin/skills/code-animation-design-studio*; do
  ln -sfn "$s" ~/.dsh/skills/"$(basename "$s")"
done
```

Ensuite, dites simplement `$code-animation-design-studio`, ou appelez la CLI directement :

```bash
node ~/code-animation-design-studio/plugin/scripts/framecode.mjs capabilities
```

> Analyse et mesures de ce projet — doctor, smoke test 4/4, 31 images fixes de contrôle, rendu MP4 de 360 images, décorticage des vidéos de référence — tout a été exécuté dans **DeepSeek Harness**. Voir [`docs/DSH.md`](docs/DSH.md).

## Capacités et état

| Capacité | Rôle | Moteur de rendu | État |
|---|---|---|---|
| `StructuredInformationField` | le champ d'information libère l'espace de lecture autour de l'ancre | SVG | `INTEGRATED / NOT_VALIDATED` |
| `VisualCarrierTakeover` | passation de support en deux temps à travers le point de coupe | SVG | `INTEGRATED / NOT_VALIDATED` |
| `TypographyMaterialField` | texte macroscopique ⇄ champ matériel persistant | SVG | `INTEGRATED / NOT_VALIDATED` |
| `SpatialStage` | scène plane 2.5D limitée avec projection de profondeur | ThreeCanvas | `INTEGRATED / NOT_VALIDATED` |
| `TypographyTransformation` | ancienne transformation de glyphes, migration partielle | SVG | `PARTIALLY_TRANSFERRED` |
| `ProceduralGlyphRadialField` | champ de glyphes expérimental | SVG | `EXPERIMENTAL` |

Lancez `node scripts/framecode.mjs capabilities` pour obtenir la vérité lisible par une machine. **« Intégré » signifie seulement que la capacité est branchée dans le chemin de rendu, pas qu'une œuvre réelle l'a validée.** Aucune des quatre capacités n'est aujourd'hui `VALIDATED` — la CLI, la documentation et ce tableau le disent tel quel.

## Un verrou de qualité, pas une impression

<img src="assets/media/terminal.png" alt="doctor、review、render 与最终闸门" width="100%">

- `preflight` refuse, avant le rendu du premier pixel, toute animation qui n'est pas basée sur la trame dans le code source du projet.
- `review` prélève des images au début, au pic, après le pic et à la stabilisation de chaque événement, puis refait un seek ; la moindre différence de pixel est une erreur bloquante.
- `render` écrit d'abord dans un répertoire temporaire du même volume, revérifie les hachages du film et du code source, puis publie par lien dur exclusif — votre version précédente n'est jamais écrasée.
- `render --final` exige un dossier de contrôle portant sur le **code source courant** et couvrant la lecture à vitesse réelle, l'écoute et tous les pics de score. Un feu vert technique n'a jamais valeur de validation esthétique.
- `qa-evidence` produit un paquet de preuves lié par hachage : vidéo, plan, code source, images fixes, courts extraits, applicabilité des détecteurs.

## Les limites, dites franchement

- **Alpha interne** (`3.0.0-alpha.7`). Ce n'est pas une 3.0 aboutie : les quatre capacités intégrées n'ont pas encore été validées par une véritable œuvre de réalisation.
- **Seul macOS arm64 est réellement validé** : ffmpeg, les chemins de Chrome et la chaîne de synthèse vocale `say` sont propres à macOS. Windows / Linux ne sont pas testés.
- **ffmpeg / ffprobe ne sont pas fournis** (raisons de licence GPL et de poids), il faut les installer soi-même ; `doctor` vous indique ce qui manque.
- **La CLI ne crée pas.** Le raisonnement créatif et le code du projet reviennent à l'agent ; la CLI se limite à valider, compiler et rendre.
- **La livraison finale exige un contrôle humain** — c'est une contrainte de processus, pas une « preuve cryptographique au niveau de l'hôte ».
- **Non inclus :** génération vidéo par IA, rendu dans le cloud, collaboration multi-utilisateur.

## Structure du dépôt

```
.
├── assets/                 bannière, vidéo de démo, extraits, cartes de terminal
├── docs/                   documentation du dépôt (intégration DSH, etc.)
├── plugin/                 le plugin Codex lui-même
│   ├── skills/             8 Agent Skills
│   ├── scripts/            48 commandes CLI et workflows
│   ├── runtime/            runtimes navigateur / audio / rendu
│   ├── templates/remotion/ modèles Remotion, MotionIR, moteurs de capacités
│   ├── schemas/            film, IR, timeline musicale, plan de construction
│   ├── docs/               architecture, protocole de contrôle, migration, bibliothèque de référence
│   ├── vendor/             5 packs de référence figés par hachage et leurs licences
│   └── examples/           exemples créatifs et de réalisation
└── .agents/plugins/        point d'entrée de la place de marché Codex locale
```

## Documentation

| Document | Contenu |
|---|---|
| [Flux de création unifié](plugin/docs/UNIFIED_INTERNAL_ALPHA_WORKFLOW.md) | Brief → plan de construction → routage → compilation → contrôle |
| [MotionIR v1](plugin/docs/architecture/MOTION_IR_V1.md) | trames globales, entités, événements, éléments partagés |
| [Écriture des modules de projet](plugin/docs/PROJECT_MODULE_AUTHORING.md) | écrire et approuver le code au niveau du projet |
| [Protocole de preuves de contrôle](plugin/docs/QA_EVIDENCE_PROTOCOL.md) | liaison par hachage et règles d'invalidation |
| [Bibliothèque d'effets de référence](plugin/docs/REFERENCE_LIBRARY.md) | 5 packs de référence, 49 transitions, 8 grammaires |
| [Compatibilité et migration des versions](plugin/docs/STUDIO_COMPATIBILITY.md) | reprendre un projet 2.1 |
| [Sources tierces](plugin/THIRD_PARTY.md) | versions, licences et périmètre d'intégration |

## Licence et remerciements

Le code propre à ce dépôt est publié sous **MIT License** — voir [LICENSE](LICENSE). Les contenus tiers embarqués conservent leurs licences respectives : Remotion, Three.js, threejs-previz, les polices Archivo / IBM Plex Mono / ZCOOL, ainsi que les 5 packs de référence MIT. Les binaires FFmpeg ne sont **pas distribués** ; si vous les ajoutez vous-même, les obligations GPL s'appliquent. Explications complètes dans [plugin/THIRD_PARTY.md](plugin/THIRD_PARTY.md).

<p align="center">
  <sub>Réalisé par <a href="https://github.com/YanKaFei">SaltCoffee</a> · 中文 · English · 한국어 · 日本語 · Français</sub><br>
  <sub>Si cela vous a épargné un rendu, une étoile aidera d'autres personnes du motion design à le trouver.</sub>
</p>

---

## Matrice de l'écosystème visuel

Huit dépôts, une seule chaîne de production, du scénario à l'écran. Chacun s'utilise seul ou se combine aux autres. Les cinq versions du README sont indépendantes ; l'édition chinoise fait référence.

| Module | En bref |
|---|---|
| [Costume](https://github.com/YanKaFei/Costume-Director-Vault-Starter) | Base de connaissances visuelles du costume : structure, matière, pièces et silhouettes |
| [Art](https://github.com/YanKaFei/art-aesthetic-vault-2.0) | Bibliothèque de styles : le langage visuel en preuves et en prompts |
| [ASCII Cinema](https://github.com/YanKaFei/ascii-cinema-engine) | Moteur de cinéma ASCII : trames de 240×120 caractères, rendu déterministe |
| [ASCII H3](https://github.com/YanKaFei/ascii-h3-director) | Réalisation ASCII / typographie cinétique : une phrase compilée en chaîne de métamorphoses |
| [2D MV](https://github.com/YanKaFei/2d-limited-mv-studio) | Studio de clips 2D : une image de personnage, une chanson, un film |
| [Virtual Heroine](https://github.com/YanKaFei/virtual-heroine-atlas) | Atlas des héroïnes virtuelles : 132 personnages, design et diffusion disséqués |
| [Code Animation](https://github.com/YanKaFei/code-animation-design-studio) | Studio d'animation par code : MotionIR → Remotion → MP4 |
| [Kitten Punch](https://github.com/YanKaFei/kitten-punch-screenwriting) | Écriture et diagnostic de scénario : 14 contrôles qualité fondés sur des preuves |

<p align="center"><sub>Matrice de l'écosystème visuel · Visual Ecosystem Matrix</sub></p>

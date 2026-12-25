# Vision Board

[Consulter le MCD et le MLD du site en Mermaid](docs/modeles-donnees.md)

Vision Board permet de créer un tableau d’inspiration pour une année donnée. On y rassemble des photos, des textes et des éléments décoratifs, puis on retrouve ses créations dans un tableau de bord. Un espace séparé, le **Studio Admin**, permet de gérer les comptes et de répondre aux demandes d’aide.

Ce projet sert aussi à apprendre Angular. Le [parcours de lecture du code](#comprendre-le-code-angular) propose un point de départ pour comprendre comment un clic dans une page déclenche une action et comment les données sont enregistrées.

## Publier sur GitHub Pages

1. Dans les [paramètres Pages du dépôt](https://github.com/agbehonouasara/visionboard/settings/pages), sélectionne **GitHub Actions** dans **Build and deployment → Source**.
2. Envoie les modifications sur la branche `main`, y compris [.github/workflows/pages.yml](.github/workflows/pages.yml) et [scripts/pages.mjs](scripts/pages.mjs).
3. Dans **Actions**, suis **Vision Board sur GitHub Pages**. Après validation de `build` puis `deploy`, ouvre [Vision Board](https://agbehonouasara.github.io/visionboard/). Pour relancer manuellement, utilise **Run workflow**.

La commande `npm run build:pages` génère `dist/pages/browser` avec le chemin du site. GitHub Actions publie uniquement ce dossier. Sans API, GitHub Pages utilise IndexedDB. Crée un compte de démonstration avec un prénom, une adresse fictive et un mot de passe de test (5 à 128 caractères). Aucun e-mail n’est envoyé. Les comptes, messages et tableaux sont propres au navigateur et au profil utilisés. Effacer les données du site les supprime. Exporte les tableaux importants en PNG ou PDF. Le Studio Admin de démonstration est ouvert à tous avec le code DEMO27. Utilise uniquement des données fictives.

### Activer les comptes sur Pages

En local avec `npm run start:local`, le serveur initialise `.visionboard-local/comptes.json` au premier démarrage. Chaque inscription y ajoute un compte avec une empreinte du mot de passe et son sel. Les tableaux enregistrés sont conservés dans un fichier `tableau-….json` par compte dans ce même dossier. Les données restent disponibles après un redémarrage.

Pour tester plusieurs comptes sans SMTP, lance `npm run start:local` et ouvre http://127.0.0.1:4200 dans des profils de navigateur distincts. Choisis **Créer un compte** avec une adresse différente pour chaque profil. Dans `.visionboard-local/codes.json`, lis le code associé à chaque adresse. Ce fichier est réservé aux tests sur ton ordinateur. Toute personne qui y accède peut voir les codes des autres. Ne publie jamais ce dossier ni ce serveur local.

Cette étape est facultative. Héberge [Express](serveur/DEPLOIEMENT.md) séparément avec `VISIONBOARD_ORIGIN=https://agbehonouasara.github.io` (sans `/visionboard/`). Sur GitHub, dans **Settings → Secrets and variables → Actions → Variables**, crée la variable de dépôt `VISIONBOARD_API` avec l’origine HTTPS publique du serveur, par exemple `https://api.exemple.fr`, sans chemin ni barre finale. Relance le workflow pour passer des comptes du navigateur aux comptes du serveur (sans migration automatique). L’adresse de l’API est publique. Garde les identifiants SMTP et les données privées sur le serveur.

## Héberger Vision Board pour plusieurs personnes

Chaque personne utilise son propre compte depuis son appareil. Express sert l’interface Angular et les routes `/api` sur un seul port. Le serveur identifie le propriétaire de chaque tableau grâce à la session. Les tableaux et les conversations restent séparés entre comptes. La bibliothèque de médias est partagée et l’administration conserve ses fonctions d’assistance.

Pour ton hébergement, consulte le [guide de déploiement Node.js et Express](serveur/DEPLOIEMENT.md). Il détaille la compilation, les variables à définir, le stockage persistant et les vérifications à faire avant d’ouvrir les inscriptions.

## Lancer le projet en local

Installe Node.js 24 avec npm. Ouvre un terminal dans le dossier qui contient `package.json`, puis exécute les commandes suivantes.

```sh
npm ci
npm start
```

Ouvre [Vision Board sur localhost](http://localhost:4200). Garde le terminal ouvert pendant que tu utilises l’application. Pour arrêter le projet, appuie sur **Ctrl+C**.

- `npm ci` installe les dépendances indiquées dans `package-lock.json`. À refaire après une modification des dépendances.
- `npm start` démarre l’API Node.js sur le port 3210 et Angular sur le port 4200. Angular transmet les requêtes `/api` au serveur grâce à [proxy.json](serveur/proxy.json).
- `npm test` exécute les tests de l’API et des sessions avec des données temporaires.
- `npm run build` compile l’interface dans `dist/visionboard/`. L’API reste nécessaire pour se connecter et enregistrer les tableaux.

## Créer son premier tableau

1. Sur la page d’accueil, clique sur **Commencer**. L’application prépare les autocollants et charge la page de connexion. Le pourcentage accompagne cette transition sans mesurer les octets téléchargés. Une fois à 100 %, l’accueil reste visible cinq secondes.
2. Clique sur **Créer un compte**. Saisis ton adresse, puis le code à trois chiffres reçu par mail sous 20 minutes. Une fois l’adresse vérifiée, choisis un mot de passe de 5 à 128 caractères puis connecte-toi. Le serveur doit être [configuré pour envoyer les mails](serveur/README.md#envoi-des-mails).
3. Dans **Mes Vision Boards**, clique sur **Nouveau tableau**. Renseigne l’année et choisis une disposition. L’année choisie s’affiche dans le décor des modèles.
4. Ajoute tes photos, ajuste leur disposition et donne un titre au tableau.
5. Clique sur **Enregistrer le tableau**. Retourne dans **Mes tableaux** pour retrouver la miniature et rouvrir le projet.

> **Confirmer** masque les commandes de l’élément sélectionné. **Enregistrer le tableau** sauvegarde toute la composition sur le serveur. Pense à enregistrer avant d’actualiser la page, de fermer l’onglet ou de te déconnecter.

### Quelques exemples de dispositions

| Disposition | Point de départ |
| --- | --- |
| Canevas libre | Une surface vide à composer soi-même |
| Mosaïque | Une grille de photos de différentes tailles |
| Cœur de rêve | Une mosaïque avec un cœur central qui porte l’année |
| Carnet souvenir | Un collage paysage sur papier rose, avec cinq photos inclinées et une fiche datée |

Dans **Carnet souvenir**, clique sur **Modifier le décor** pour écrire ta note de 120 caractères maximum. Déplace la fiche, règle sa taille et son angle, puis clique sur **Confirmer**. Ajoute des autocollants par-dessus et enregistre le tableau.

Les modèles restent modifiables. Tu peux déplacer le décor, changer sa taille et son orientation, ajouter des cases ou retirer les cases vides. Si tu retires une photo, tu peux conserver sa case pour y placer une autre image.

### Outils de l’éditeur

Utilise **Afficher les outils** ou **Masquer les outils** pour ouvrir ou replier le panneau de gauche. Sur mobile, il est fermé au départ. Les actions du tableau restent disponibles lorsque le panneau est replié.

Dans **Créer mon autocollant**, dessine au pinceau ou importe une image et gomme les parties à rendre transparentes. Le damier ne sera pas visible sur le tableau. Donne un nom au motif puis clique sur **Ajouter au tableau**. Enregistre le tableau pour conserver ce calque ou télécharge le PNG pour le réutiliser ailleurs. Le brouillon de l’atelier disparaît en quittant l’éditeur.

- **Photos** — pour chaque photo ajoutée ou remplacée, indique un objectif à atteindre d’ici au 31 décembre de l’année du tableau. Si tu importes plusieurs photos, remplis un champ par image avant de valider. Les autocollants et les décors restent libres.
- **Texte, stickers et formes** — ajoute une phrase, un symbole ou une forme pour personnaliser le tableau.
- **Stickers** — explore les 220 motifs répartis en 21 collections ou recherche un mot comme « léopard » ou « cassette ». Clique sur plusieurs motifs pour les ajouter séparément. Déplace, redimensionne et tourne chaque autocollant avant d’enregistrer le tableau.
- **Calques** — chaque élément est un calque que tu peux sélectionner, passer au premier plan ou supprimer. Cette liste est utile pour retrouver un élément caché derrière une photo.
- **Annuler et rétablir** — parcours les modifications pendant l’édition. Pour récupérer une version déjà enregistrée, passe par l’assistance.
- **Réassocier les photos** — pour un ancien tableau dont certaines images manquent, sélectionne les fichiers originaux puis enregistre à nouveau.

### Tableau de bord et profil

La validation des photos enregistre immédiatement les objectifs dans l’onglet **Mes objectifs**, dans la limite de 100 objectifs par compte. Pense à enregistrer le tableau pour conserver les photos. Retirer une photo laisse son objectif dans la liste. Tu peux le supprimer depuis cette liste.

Le tableau de bord affiche une miniature de chaque **composition complète**. Les photos personnelles restent associées au tableau. Seuls les médias ajoutés à la bibliothèque partagée par l’administration sont proposés à tous.

Tu peux reprendre un brouillon pendant la session, ouvrir le dernier tableau, rechercher une création par titre ou par année et actualiser la liste. Dans **Mes objectifs**, choisis une année, ajoute des objectifs et coche ceux que tu as réalisés. Les modifications sont enregistrées automatiquement. Dès le premier objectif, le bouton **Voir ma progression** apparaît et ouvre le bilan de l’année, le calendrier des réussites et le compte à rebours. Le décompte inclut la journée en cours et tient compte des années bissextiles. Les objectifs déjà cochés sans date comptent dans le bilan et restent absents du calendrier. Dans **Profil**, modifie tes informations et tes préférences. La progression apparaît sur le tableau de bord.

## Studio Admin

### Connexion au Studio par code

1. Si le fichier privé `activation-admin.txt` est absent, lance `npm run invitation` à la racine du projet.
2. Ouvre [Studio Admin](http://localhost:4200/#admin) ou clique sur **Studio Admin** depuis la connexion.
3. Copie le code depuis `%USERPROFILE%\.visionboard\activation-admin.txt` sous Windows et clique sur **Ouvrir le Studio**. Aucune adresse ni aucun mot de passe à saisir.

Le serveur ouvre le compte dédié `admin@visionboard.local` et le crée au premier accès. Le code est réutilisable pendant 24 h. Le serveur accepte 5 à 7 caractères ASCII (lettres, chiffres, tiret et tiret bas) et génère 7 caractères à chaque renouvellement. Si le serveur était arrêté à l’expiration, il renouvelle le fichier au démarrage.

Garde le fichier privé. Toute personne qui connaît le code peut accéder au Studio. Pour le changer immédiatement, lance `npm run invitation -- --renouveler`. Le changement concerne les nouvelles connexions. Les sessions ouvertes restent actives jusqu’à la déconnexion, leur expiration ou un redémarrage du serveur.

### Gérer la plateforme

| Rubrique | Actions disponibles |
| --- | --- |
| Dashboard | Consulter les compteurs d’utilisateurs, de tableaux, de demandes et de signalements |
| Utilisateurs | Rechercher un compte, modifier son nom, le suspendre, le réactiver et retrouver ses tableaux |
| Messagerie | Lire les demandes, répondre et suivre leur traitement |
| Bibliothèque et modération | Gérer les médias partagés, les modèles proposés et les signalements |
| Paramètres | Modifier le titre par défaut, gérer les accès et consulter les statistiques |

La suspension ferme les sessions du compte concerné. Masquer un modèle le retire des choix proposés à la création. Les tableaux déjà créés avec ce modèle restent modifiables.

### Exemple de récupération d’un tableau

1. L’utilisateur ouvre **Aide et questions** et indique le titre du tableau, son année et la version recherchée. Chaque utilisateur voit uniquement ses propres conversations.
2. L’administrateur ouvre **Messagerie**, puis **Compte et tableaux**. Il peut aussi rechercher le compte dans **Utilisateurs**.
3. Dans **Récupération**, il choisit la version disponible et clique sur **Restaurer une copie**. Le tableau actuel reste intact.
4. L’utilisateur clique sur **Actualiser** dans **Mes tableaux** pour voir la copie.

La messagerie ouverte vérifie les réponses toutes les 15 secondes. Le serveur conserve jusqu’à cinq versions enregistrées par tableau. Les changements jamais enregistrés et les versions absentes de l’historique ne peuvent pas être récupérés.

## Comprendre le code Angular

**Angular 21** est le framework qui organise l’interface. **TypeScript** sert à écrire la logique, **HTML** décrit le contenu et **CSS** définit l’apparence. **Angular CDK** fournit le glisser-déposer. Le serveur utilise **Node.js** et stocke les données dans des fichiers JSON.

Pour commencer, ouvre [user.html](src/user/user.html) et cherche le bouton de création.

```html
<button (click)="nouveau()">＋ Nouveau tableau</button>
```

Angular écoute le clic grâce à `(click)`. Il appelle ensuite la méthode `nouveau()` définie dans [user.ts](src/user/user.ts). Observe les variables que cette méthode modifie, puis cherche-les dans le HTML pour comprendre comment le formulaire apparaît.

| Syntaxe | Rôle dans le projet |
| --- | --- |
| `{{ photo.angle }}` | Afficher la rotation actuelle |
| `[disabled]="enCours()"` | Désactiver un bouton pendant une requête |
| `@if` et `@for` | Afficher une section selon une condition ou répéter un élément pour chaque tableau |
| `signal()` | Conserver une valeur qui met l’affichage à jour, comme le pourcentage de chargement |
| `@Input()` et `@Output()` | Recevoir une valeur du composant parent ou lui signaler un événement, comme une connexion réussie |
| `@defer` | Charger le composant de connexion au moment où il devient nécessaire |

### Où trouver chaque fonctionnalité ?

| Fichier ou dossier | Utilité |
| --- | --- |
| [src/main.ts](src/main.ts) et [src/app.ts](src/app.ts) | Démarrage, vérification de la session et choix de l’espace selon le rôle |
| [src/accueil/](src/accueil/) | Titre décoratif, autocollants, progression et attente à 100 % |
| [src/connexion/](src/connexion/) | Formulaires en miroir, pluie d’autocollants et accès admin |
| [src/user/](src/user/) | Tableau de bord, profil, objectifs et éditeur |
| [modele.ts](src/user/modele.ts) et [miniature.ts](src/user/miniature.ts) | Calcul des dispositions et génération des aperçus |
| [collections.ts](src/user/collections.ts) et [autocollants.ts](src/user/autocollants.ts) | Contours des motifs et découpe des 21 planches avec Canvas. Seul le motif choisi est intégré au tableau au format PNG. |
| [src/admin/](src/admin/) et [src/messagerie/](src/messagerie/) | Administration et conversations d’assistance |
| [src/api.ts](src/api.ts) | Envoi des requêtes Angular au serveur et gestion de la clé de session |
| [serveur/api.mjs](serveur/api.mjs) | Comptes, connexion, autorisations et sauvegardes |
| [serveur/sessions.mjs](serveur/sessions.mjs) et [serveur/studio.mjs](serveur/studio.mjs) | Sessions, assistance, administration et historique |
| [angular.json](angular.json) et [package.json](package.json) | Configuration Angular, dépendances et commandes npm |

**Exercice pour débuter** — dans [modele.ts](src/user/modele.ts), repère la couleur de fond du « Canevas libre ». Change sa valeur, ouvre **Nouveau tableau** et observe le résultat sur l’aperçu. Rétablis ensuite la couleur d’origine.

## Sessions et stockage local

Après la connexion, le serveur garde la session en mémoire. L’onglet conserve uniquement sa clé dans `sessionStorage`, sans cookie. Après **F5**, Angular présente cette clé au serveur pour rouvrir le bon espace.

L’onglet contacte le serveur toutes les dix minutes. La session expire après une heure sans contact ou au redémarrage du serveur. Fermer l’onglet efface normalement la clé, mais le navigateur peut la restaurer avec les onglets. Utilise **Se déconnecter** pour fermer la session immédiatement.

Sous Windows, colle `%USERPROFILE%\.visionboard` dans la barre d’adresse de l’Explorateur de fichiers pour retrouver les données locales.

| Fichier | Contenu |
| --- | --- |
| `comptes.json` | Comptes, rôles, sels et empreintes des mots de passe calculées avec scrypt |
| `tableau-….json` | Tableaux d’un compte, photos, positions, rotations et miniatures |
| `tableau-….json.versions.json` | Historique des versions sauvegardées |
| `messages.json` | Conversations avec l’assistance |
| `medias.json` | Médias de la bibliothèque partagée |
| `activation-admin.txt` | Code de connexion au Studio renouvelé toutes les 24 h |

Les photos sont encodées en base64, sans chiffrement. La requête de sauvegarde est limitée à **32 Mio**, soit un peu moins de 24 Mio de photos par tableau après prise en compte de l’encodage et des autres données. Si l’enregistrement dépasse la limite, réduis la taille des images avant de les importer.

Garde ce dossier privé et hors de Git. Les versions archivées contiennent aussi les images et occupent de l’espace. Pour protéger les tableaux en cas de panne du disque, conserve une copie indépendante du dossier.

## Dépannage

- **La page s’affiche mais la connexion échoue** — vérifie que tu as lancé `npm start` depuis la racine. Lancer uniquement Angular laisse l’API à l’arrêt.
- **Une modification du serveur semble ignorée** — enregistre les tableaux ouverts, arrête le processus avec **Ctrl+C**, puis relance `npm start`. Il faudra te reconnecter.
- **Des dossiers supprimés réapparaissent** — npm installe les bibliothèques dans `node_modules/`, Angular utilise `.angular/cache/` pour accélérer la compilation et `npm run build` produit `dist/`. Ces dossiers sont générés automatiquement.

Le serveur gère plusieurs sessions dans un seul processus. Les fichiers JSON et les sessions en mémoire imposent de conserver une seule instance. Consulte la [documentation du serveur](serveur/README.md) pour les détails techniques.

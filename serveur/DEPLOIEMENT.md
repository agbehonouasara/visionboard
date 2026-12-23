# Déployer Vision Board avec Node.js et Express

## API pour GitHub Pages sur alwaysdata Free

Pour un usage personnel, choisis Node.js 24 et un seul processus. Sur le poste de développement, lance `npm ci` puis `npm run build:hebergement`. Transfère `dist/visionboard.tar.gz` par SFTP dans un répertoire privé dédié, par exemple `~/visionboard`, et extrais-le avec `tar -xzf visionboard.tar.gz` depuis ce répertoire. Les dépendances du serveur sont incluses. Ne copie aucun fichier de `.visionboard-local`.

Dans **Web → Sites**, configure un site Node.js sur le sous-domaine fourni par alwaysdata. Utilise le répertoire de travail `/home/COMPTE/visionboard` et la commande `node serveur/production.mjs`. Remplace COMPTE par le nom du compte. Laisse la plateforme fournir IP et PORT.

| Variable | Valeur |
| --- | --- |
| NODE_ENV | production |
| VISIONBOARD_ORIGIN | https://agbehonouasara.github.io |
| VISIONBOARD_DATA | /home/COMPTE/visionboard-prive |
| SMTP_HOST | smtp-COMPTE.alwaysdata.net pour une boîte alwaysdata |
| SMTP_PORT | 465 |
| SMTP_USER et SMTP_FROM | Adresse de la boîte d’envoi |
| SMTP_PASS | Mot de passe de la boîte à renseigner uniquement chez l’hébergeur |

Vérifie que `https://COMPTE.alwaysdata.net/healthz` renvoie `{"ok":true}`. Teste la réception du code d’inscription depuis une compilation Pages pointant vers l’API avant de basculer le site public. Définis la variable de dépôt GitHub `VISIONBOARD_API` sur `https://COMPTE.alwaysdata.net` sans barre finale et relance le workflow Pages. L’interface de connexion s’utilise sur GitHub Pages, seule origine autorisée dans cette configuration.

Surveille le stockage des photos et de leurs versions. La mémoire de l’offre gratuite peut être insuffisante pour de grands tableaux ou de nombreux utilisateurs simultanés. Consulte aussi les précautions concernant le Studio en section 2.

Le navigateur envoie ses requêtes à la même adresse que celle du site. L’hébergeur reçoit le trafic HTTPS et le transmet au port interne de Node.js. Le serveur [production.mjs](production.mjs) sert le contenu de `dist/visionboard/browser` et utilise [api.mjs](api.mjs) pour les comptes et les tableaux.

## 1. Configurer le service

Choisis un service Node.js 24 avec un volume persistant accessible en écriture. Monte ce volume en dehors du projet. Configure une seule instance et un seul processus Node.js. Évite les redéploiements qui font écrire deux instances sur le même volume en parallèle.

| Paramètre | Valeur d’exemple |
| --- | --- |
| Dossier de travail | Racine du dépôt, avec `package.json` |
| Commande de compilation | `npm ci --include=dev && npm run build` |
| Commande de démarrage | `npm run start:prod` |
| Vérification de disponibilité | `GET /healthz` |
| `NODE_ENV` | `production` |
| `VISIONBOARD_ORIGIN` | `https://vision.exemple.fr` |
| `VISIONBOARD_DATA` | `/data/visionboard` |
| `PORT` | Fourni par l’hébergeur, sinon `3000` |

Remplace le domaine par celui de ton site sans barre finale. Remplace le chemin par celui du volume réellement monté. Le serveur vérifie l’accès au dossier mais ne peut pas savoir si le disque survivra à un redéploiement. Un dossier vide donne une nouvelle installation. Les comptes locaux ne sont pas transférés automatiquement.

Active HTTPS sur tout le domaine et réserve le port interne au proxy de l’hébergeur. Configure une limite de requête compatible avec les tableaux de 32 Mio. Le serveur Angular lancé par `npm start` reste réservé au développement sur ton ordinateur.

Configure également les [cinq variables SMTP](README.md#envoi-des-mails) dans les secrets de l’hébergeur. La commande de production utilise les variables d’environnement de la plateforme. Teste la réception sur une boîte que tu contrôles avant d’ouvrir les inscriptions.

## 2. Vérifier le site avant de le partager

1. Exécute `npm test` avec les dépendances installées. Le [test multi-utilisateur](multi.test.mjs) utilise des données temporaires.
2. Ouvre le domaine sur deux appareils, inscris deux comptes différents et enregistre deux tableaux de même titre avec des photos différentes.
3. Vérifie que chaque personne voit seulement son tableau et ses conversations d’assistance. Déconnecte un compte et vérifie que l’autre reste connecté.
4. Redémarre le service et reconnecte les deux comptes. Les sessions expirent au redémarrage. Vérifie que les tableaux et les photos sont toujours présents.
5. Pour le Studio, lance `npm run invitation` dans le terminal privé de l’hébergeur avec le même `VISIONBOARD_DATA`. Le code se trouve dans `activation-admin.txt` sur le volume. Ne publie jamais ce dossier. Le code court donne à lui seul accès au Studio. Avant une ouverture publique, restreins l’accès à `/api/activation` côté hébergeur, par exemple avec une authentification supplémentaire.

## 3. Limites de cette première version

- Les calculs de mots de passe utilisent deux places simultanées et une file de 16 demandes. Au-delà, le serveur répond 503. Cette limite ne correspond pas au nombre de personnes qui peuvent rester connectées.
- Chaque compte a son fichier de tableaux. Les lectures, l’archivage et les écritures JSON sont synchrones. De gros tableaux peuvent ralentir les autres requêtes. Les essais à quatre comptes ne mesurent pas la capacité maximale.
- Deux appareils connectés au même compte peuvent écraser leurs modifications sur un même tableau. L’application ne propose pas de coédition en direct.
- Les photos et leurs versions occupent le volume privé. Surveille l’espace disponible, planifie des sauvegardes indépendantes et teste leur restauration.
- Les nouvelles inscriptions exigent une vérification par mail. Les comptes existants restent inchangés. Avant une ouverture au grand public, renforce la longueur minimale du mot de passe et du code, prévois des quotas de stockage et limite les requêtes côté hébergeur. Pour plusieurs instances, il faudra partager les sessions et remplacer les écritures JSON par un stockage transactionnel.

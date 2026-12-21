# Connexion locale

Avec Node.js 24 et les dépendances installées, exécute `npm start` depuis la racine.
Ouvre http://localhost:4200 et inscris-toi avec une adresse vérifiée et un mot de passe unique de 5 à 128 caractères.
Les anciens comptes de démonstration sont supprimés.

## Envoi des mails

Copie [.env.example](../.env.example) dans un fichier nommé `.env` à la racine du projet. Renseigne les valeurs du fournisseur de messagerie puis redémarre avec `npm start`. Ne partage jamais ce fichier.

| Variable | Valeur |
| --- | --- |
| `SMTP_HOST` | Serveur SMTP du fournisseur |
| `SMTP_PORT` | 587 avec STARTTLS ou 465 avec TLS |
| `SMTP_USER` | Identifiant SMTP |
| `SMTP_PASS` | Secret SMTP ou mot de passe d’application |
| `SMTP_FROM` | Adresse d’expédition autorisée |

Sans ces réglages, les comptes existants peuvent se connecter, mais les nouvelles inscriptions restent indisponibles. Le code à trois chiffres expire au bout de 20 minutes ou après trois essais incorrects. Un nouvel envoi réussi remplace le précédent. Attends une minute entre les demandes, avec trois envois maximum en 20 minutes par adresse. Si un compte existe déjà, son propriétaire reçoit un rappel de connexion.

Après vérification, tu as 10 minutes pour choisir un mot de passe. Reste dans le même onglet et évite de recharger la page. Les demandes sont temporaires et disparaissent au redémarrage du serveur. Le code du Studio Admin reste indépendant.

## Données

Le premier compte crée le fichier `%USERPROFILE%\.visionboard\comptes.json` sous Windows.
Il contient les adresses e-mail, les rôles, les sels, les empreintes scrypt et le titre du tableau.
Garde ce fichier privé. Il ne contient ni mots de passe en clair, ni photos, ni jetons de session.
Chaque compte peut créer plusieurs tableaux. Les images et leur disposition sont
enregistrées dans un fichier tableau-….json privé par utilisateur, dans le même dossier.
Les images sont encodées en base64, sans chiffrement. La requête de sauvegarde
est limitée à 32 Mio, soit un peu moins de 24 Mio de photos par tableau.
Le dashboard reçoit une miniature JPEG du tableau complet avec son titre et le nombre d’emplacements.
Pour les tableaux sans miniature, le navigateur charge les images pour calculer l’aperçu.
Le prochain enregistrement conserve la miniature côté serveur.
Pour les anciens emplacements sans image, réassocie les originaux et enregistre une fois.
Les modifications non enregistrées sont perdues au rechargement ou à la déconnexion.

Les sessions restent en mémoire sur le serveur. Seule une clé aléatoire est gardée
dans sessionStorage pour cet onglet. Aucun cookie. À chaque rechargement, Angular
vérifie la clé auprès du serveur et rouvre directement le bon espace.
Fermer l’onglet efface normalement la clé. La restauration des onglets peut la rétablir.
Pour révoquer immédiatement la session, utilise le bouton de déconnexion.

L’onglet contacte le serveur toutes les dix minutes. Une session est invalidée après
une heure sans contact (par exemple si le navigateur suspend l’onglet) ou si le serveur redémarre.
Les fonctions ouvrir, lire et fermer sont dans sessions.mjs.

## Administration

### Connexion au Studio par code

1. Si le fichier privé `activation-admin.txt` est absent, lance `npm run invitation` à la racine du projet.
2. Ouvre [Studio Admin](http://localhost:4200/#admin) ou clique sur **Studio Admin** depuis la connexion.
3. Copie le code depuis `%USERPROFILE%\.visionboard\activation-admin.txt` sous Windows et clique sur **Ouvrir le Studio**. Aucune adresse ni aucun mot de passe à saisir.

Le serveur ouvre le compte dédié `admin@visionboard.local` et le crée au premier accès. Le code est réutilisable pendant 24 h. Le serveur accepte 5 à 7 caractères ASCII (lettres, chiffres, tiret et tiret bas) et génère 7 caractères à chaque renouvellement. Si le serveur était arrêté à l’expiration, il renouvelle le fichier au démarrage.

Garde le fichier privé. Toute personne qui connaît le code peut accéder au Studio. Pour le changer immédiatement, lance `npm run invitation -- --renouveler`. Le changement concerne les nouvelles connexions. Les sessions ouvertes restent actives jusqu’à la déconnexion, leur expiration ou un redémarrage du serveur.

## Tests et limites

Lance `npm test` pour tester l’API sur des données temporaires.
Pour héberger le site, utilise le [serveur Express de production](DEPLOIEMENT.md) avec un seul processus et un volume persistant.
Pour une mise en ligne, prévois notamment HTTPS, une protection contre les injections de scripts
et un stockage adapté aux accès concurrents. Le serveur Angular de développement ne doit pas être exposé.

## Studio Admin et assistance

Dans l’espace utilisateur, ouvre « Aide et questions » pour poser une question, signaler un problème ou demander une récupération. L’administration voit toutes les demandes. Chaque utilisateur voit uniquement ses propres conversations. La messagerie ouverte vérifie les réponses toutes les 15 secondes.

Dans le Studio Admin, ouvre « Messagerie » puis « Compte et tableaux » ou recherche un compte dans « Utilisateurs ». La suspension révoque ses sessions côté serveur. Les administrateurs peuvent réactiver les comptes et modifier leur nom interne.

« Restaurer une copie » ajoute un tableau dans le compte sélectionné. L’utilisateur peut ensuite cliquer sur « Actualiser » dans son tableau de bord. Les cinq dernières versions enregistrées de chaque tableau sont conservées dans le fichier .versions.json du compte. Les sauvegardes antérieures à la mise en place de cet historique ne sont pas reconstituées. Une version courante existante est reprise au premier enregistrement suivant.

Les archives contiennent les images et augmentent l’espace disque utilisé. Elles sont sur le même disque que les tableaux. Elles ne protègent pas contre la perte du disque. Conserve une sauvegarde indépendante du dossier privé. Les conversations sont dans messages.json et les images de la bibliothèque dans medias.json. Seuls les médias explicitement ajoutés à la bibliothèque sont partagés.

Les modèles masqués sont retirés des nouveaux projets. Les tableaux déjà créés restent modifiables.

# Connexion locale

Avec Node.js 24 et les dépendances installées, exécute `npm start` depuis la racine.
Ouvre http://localhost:4200 et inscris-toi avec un mot de passe unique de 15 à 128 caractères.
Les anciens comptes de démonstration sont supprimés.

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

1. Crée ton compte et vérifie que tu peux te connecter.
2. Arrête le serveur avec Ctrl+C.
3. Exécute `npm run admin -- ton-adresse@example.com` avec l’adresse de ton compte.
4. Relance `npm start` et reconnecte-toi.

Ne promeus pas un compte sur la seule base de son adresse. Les e-mails ne sont pas vérifiés.

## Tests et limites

Lance `npm test` pour tester l’API sur des données temporaires.
Cette version est réservée au développement local, avec un seul processus serveur.
Pour une mise en ligne, prévois notamment HTTPS, une protection contre les injections de scripts, une vérification des adresses
et un stockage adapté aux accès concurrents. Le serveur Angular de développement ne doit pas être exposé.

## Studio Admin et assistance

Dans l’espace utilisateur, ouvre « Aide et questions » pour poser une question, signaler un problème ou demander une récupération. L’administration voit toutes les demandes. Chaque utilisateur voit uniquement ses propres conversations. La messagerie ouverte vérifie les réponses toutes les 15 secondes.

Dans le Studio Admin, ouvre « Messagerie » puis « Compte et tableaux » ou recherche un compte dans « Utilisateurs ». La suspension révoque ses sessions côté serveur. Les administrateurs peuvent réactiver les comptes et modifier leur nom interne.

« Restaurer une copie » ajoute un tableau dans le compte sélectionné. L’utilisateur peut ensuite cliquer sur « Actualiser » dans son tableau de bord. Les cinq dernières versions enregistrées de chaque tableau sont conservées dans le fichier .versions.json du compte. Les sauvegardes antérieures à la mise en place de cet historique ne sont pas reconstituées. Une version courante existante est reprise au premier enregistrement suivant.

Les archives contiennent les images et augmentent l’espace disque utilisé. Elles sont sur le même disque que les tableaux. Elles ne protègent pas contre la perte du disque. Conserve une sauvegarde indépendante du dossier privé. Les conversations sont dans messages.json et les images de la bibliothèque dans medias.json. Seuls les médias explicitement ajoutés à la bibliothèque sont partagés.

Les modèles masqués sont retirés des nouveaux projets. Les tableaux déjà créés restent modifiables.

## Créer un compte Studio Admin séparé

Lance `npm run invitation` puis ouvre http://localhost:4200/#admin et choisis « Activer mon compte admin ». Copie le code du fichier personnel indiqué dans le terminal et choisis un mot de passe de 15 à 128 caractères. Le code est valable 24 h et supprimé après activation. Pour remplacer un code inutilisé, lance `npm run invitation -- --renouveler`.

Le compte admin@visionboard.local est créé à l’activation. Les comptes existants conservent leurs rôles.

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

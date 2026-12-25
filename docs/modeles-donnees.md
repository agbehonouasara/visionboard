# Vision Board · Modèles de données

Le site enregistre les données dans des fichiers JSON avec le serveur Node.js ou dans IndexedDB sur GitHub Pages sans serveur. Le MCD décrit les règles du site. Le MLD propose une organisation relationnelle équivalente pour le projet scolaire.

## MCD — Modèle conceptuel de données

Chaque extrémité indique combien de fois l’entité peut intervenir pour une occurrence de l’autre entité. On lit `||` pour exactement une, `o|` pour zéro ou une, `o{` pour zéro à plusieurs et `|{` pour une à plusieurs.

```mermaid
erDiagram
    COMPTE ||--o{ TABLEAU : cree
    COMPTE ||--o{ OBJECTIF : poursuit
    COMPTE ||--o{ DEMANDE : ouvre
    DEMANDE ||--|{ MESSAGE : contient
    THEME ||--o{ TABLEAU : habille
    TABLEAU ||--o{ ELEMENT : contient
    TABLEAU ||--o{ VERSION : conserve
    OBJECTIF |o--o{ ELEMENT : inspire

    COMPTE {
        string email
        string nom
        string role
        boolean suspendu
    }
    TABLEAU {
        string titre
        int annee
        image miniature
    }
    THEME {
        string nom
        string fond
        boolean masque
    }
    ELEMENT {
        string nature
        string contenu
        string position
        string style
    }
    OBJECTIF {
        string texte
        int annee
        boolean fait
        date faitLe
    }
    VERSION {
        datetime dateSauvegarde
        document copieTableau
    }
    DEMANDE {
        string sujet
        boolean resolue
    }
    MESSAGE {
        string roleAuteur
        string texte
        datetime dateEnvoi
    }
    MEDIA {
        string nom
        image contenu
    }
```

### Règles de gestion

- Un compte peut avoir plusieurs tableaux et jusqu’à 100 objectifs. Chaque tableau utilise un thème, y compris le canevas libre.
- Lors de l’import d’une photo, l’éditeur demande un objectif. Un objectif saisi dans **Mes objectifs** peut exister sans photo. La référence reste facultative pour les autres éléments, les anciennes photos et les objectifs retirés. Une copie de tableau peut réutiliser la même référence.
- Le site conserve jusqu’à cinq versions par tableau. Chaque version contient une copie complète du projet à la date de sauvegarde.
- Une demande d’aide commence par un message. Le site conserve le rôle de chaque auteur, utilisateur ou administrateur.
- Les médias de la bibliothèque sont partagés. À l’import, le tableau conserve sa propre copie de l’image, sans lien permanent avec le média d’origine. Cela explique l’entité isolée.

## MLD — Modèle logique de données

**PK** désigne la clé primaire, **FK** une clé étrangère et **UK** une valeur unique. Les identifiants techniques permettent de distinguer les lignes, y compris les éléments et messages actuellement enregistrés dans des listes.

```mermaid
erDiagram
    COMPTE ||..o{ TABLEAU : possede
    COMPTE ||..o{ OBJECTIF : definit
    COMPTE ||..o{ DEMANDE : ouvre
    DEMANDE ||..|{ MESSAGE : regroupe
    THEME ||..o{ TABLEAU : configure
    TABLEAU ||..o{ ELEMENT : contient
    TABLEAU ||..o{ VERSION : archive
    OBJECTIF |o..o{ ELEMENT : motive

    COMPTE {
        uuid idCompte PK
        string email UK
        string nom
        string role
        bytes sel
        bytes empreinte
        boolean suspendu
        boolean notifications
        boolean discret
        int revision
    }
    TABLEAU {
        uuid idTableau PK
        uuid idCompte FK
        string idTheme FK
        string titre
        int annee
        text miniature
    }
    THEME {
        string idTheme PK
        string nom
        string fond
        boolean masque
    }
    ELEMENT {
        uuid idElement PK
        uuid idTableau FK
        uuid idObjectif FK "facultatif"
        string nature
        string nom
        text contenu
        float x
        float y
        float angle
        float taille
        int plan
        int numeroCase
        string police
        string couleur
        string cleMotif
    }
    OBJECTIF {
        uuid idObjectif PK
        uuid idCompte FK
        text texte
        int annee
        boolean fait
        date faitLe "facultatif"
    }
    VERSION {
        uuid idVersion PK
        uuid idTableau FK
        datetime dateSauvegarde
        json copieTableau
    }
    DEMANDE {
        uuid idDemande PK
        uuid idCompte FK
        string sujet
        boolean resolue
    }
    MESSAGE {
        uuid idMessage PK
        uuid idDemande FK
        string roleAuteur
        text texte
        datetime dateEnvoi
    }
    MEDIA {
        uuid idMedia PK
        string nom
        text contenu
    }
```

### Correspondance avec l’application

Le MLD regroupe le profil et les préférences dans **COMPTE**. **ELEMENT** représente les photos, cases vides, textes, formes, autocollants, motifs et décors. Le champ `nature` indique quels attributs utiliser. Le modèle prévoit un seul décor par tableau. **THEME** réunit le catalogue défini dans le code et les réglages de visibilité du Studio Admin.

Dans une base relationnelle, il faudrait vérifier que l’objectif et le tableau appartiennent au même compte. Supprimer un objectif mettrait `ELEMENT.idObjectif` à `NULL` pour conserver la photo. Les anciennes références orphelines seraient également converties en `NULL`.

Le pourcentage de progression dépend des objectifs cochés. Le compte à rebours dépend de l’année choisie et de la date locale. Le post-it et son autocollant changent avec la date. Ces valeurs sont calculées à l’affichage. Les sessions et codes temporaires sont hors du périmètre des données persistantes.

Les structures de référence sont dans [le stockage navigateur](../src/demo.ts), [l’API](../serveur/api.mjs), [le Studio Admin](../serveur/studio.mjs) et [l’éditeur](../src/user/user.ts).

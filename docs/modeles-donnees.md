```text
%% MCD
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

```text
%% MLD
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

# Mon site de streaming perso : plan de création

**But :** importer mes films, puis les regarder depuis un PC, un téléphone ou la télé. Un seul utilisateur, tout est paramétrable.

## 1. Choix de départ

| Sujet | Choix | Pourquoi |
|---|---|---|
| Langage | TypeScript partout | Un seul langage pour tout le projet |
| Serveur | Node.js + Fastify | Léger, gère bien l'envoi de gros fichiers |
| Interface | React + Vite | Facile à personnaliser |
| Base de données | SQLite | Un simple fichier, rien à administrer |
| Vidéo | FFmpeg + ffprobe | Analyse et convertit tous les formats courants |
| Stockage | Disque local | Simple et gratuit ; S3 possible plus tard |
| Installation | Docker | Tout se lance avec une commande |
| Télé | PC branché en HDMI | Évite les limites de la PS5 |

**Règle centrale :** chaque film est rendu compatible **à l'import**, pas pendant la lecture. L'import est plus long, mais la lecture reste simple.

## 2. Fonctionnement

```text
Import (navigateur ou dossier)
        |
        v
Analyse du fichier (ffprobe)
        |
        v
File d'attente -> conversion (FFmpeg) -> MP4 + sous-titres + affiche
        |
        v
Catalogue -> lecteur -> position sauvegardée
```

## 3. Structure du projet

```text
mon-streaming/
├── docker-compose.yml
├── Dockerfile
├── .env                 # secrets, jamais dans Git
├── server/
│   ├── routes/          # connexion, films, import, réglages
│   ├── media/           # analyse, conversion, file d'attente
│   ├── storage/         # local.ts, puis s3.ts si besoin
│   └── db/              # tables et migrations
├── web/                 # interface React
└── media/
    ├── import/          # fichiers déposés
    ├── films/           # fichiers prêts à lire
    └── images/          # affiches
```

## 4. Étapes

### Étape 1 : préparer la base

- [ ] Installer Docker Desktop, Node.js (version LTS), Git et VS Code
- [ ] Créer le serveur Fastify et l'interface React
- [ ] Écrire le `Dockerfile` (image Node + paquet `ffmpeg`)
- [ ] Écrire le `docker-compose.yml`

```yaml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file: .env
    volumes:
      - app-data:/data      # base SQLite
      - ./media:/media      # films et affiches
    restart: unless-stopped

volumes:
  app-data:
```

La base est dans un volume Docker, car SQLite peut mal fonctionner dans un dossier partagé avec Windows ou macOS.

**Terminé quand :** `docker compose up -d --build` affiche une page sur `http://localhost:3000`.

### Étape 2 : lire un premier film

- [ ] Mettre à la main un MP4 (H.264 + AAC) dans `media/films`
- [ ] Créer la route `GET /api/films/:id/video`
- [ ] Gérer les requêtes HTTP `Range` (réponse `206`), indispensables pour avancer dans le film
- [ ] Afficher le film avec la balise `<video>`

**Terminé quand :** le film se lit sur PC et téléphone, et on peut sauter au milieu.

### Étape 3 : protéger l'accès

- [ ] Créer une page de connexion avec un seul compte
- [ ] Hacher le mot de passe avec Argon2
- [ ] Utiliser un cookie de session `HttpOnly` et `SameSite=Lax`
- [ ] Limiter le nombre d'essais de connexion
- [ ] Protéger **toutes** les routes, y compris les vidéos et les images

**Terminé quand :** le lien direct d'une vidéo est refusé en navigation privée.

### Étape 4 : créer le catalogue

Tables à prévoir :

| Table | Contenu |
|---|---|
| `films` | titre, année, résumé, durée, affiche, chemin du fichier, statut |
| `sous_titres` | film, langue, chemin du fichier |
| `lecture` | film, position en secondes, vu ou non, date |
| `taches` | film, état, progression, message d'erreur |
| `reglages` | clé, valeur |

- [ ] Créer la grille d'affiches, la recherche, les filtres et la fiche film
- [ ] Permettre de modifier ou supprimer un film

**Terminé quand :** on trouve un film et on le lance depuis l'accueil.

### Étape 5 : importer des films

- [ ] **Par dossier :** détecter les fichiers déposés dans `media/import`
- [ ] Attendre que la taille du fichier soit stable avant de le traiter
- [ ] **Par navigateur :** utiliser le protocole `tus`, qui reprend un envoi interrompu
- [ ] Vérifier l'espace disque disponible
- [ ] Renommer les fichiers avec un identifiant, sans réutiliser le nom d'origine comme chemin

Commencer par le dossier : c'est plus simple, et plus pratique pour les très gros fichiers.

**Terminé quand :** un fichier de plusieurs Go s'importe sans erreur.

### Étape 6 : analyser et convertir

Analyser le fichier :

```bash
ffprobe -v error -show_format -show_streams -of json entree.mkv
```

Choisir le traitement :

| Vidéo d'origine | Traitement |
|---|---|
| H.264 8 bits | Copier l'image, convertir seulement le son : rapide |
| HEVC, AV1, 10 bits ou autre | Tout convertir : long |

Copie de l'image, son en AAC :

```bash
ffmpeg -i entree.mkv -map 0:v:0 -map 0:a:0? -c:v copy -c:a aac -b:a 192k -ac 2 -movflags +faststart sortie.mp4
```

Conversion complète :

```bash
ffmpeg -i entree.mkv -map 0:v:0 -map 0:a:0? -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -ac 2 -movflags +faststart sortie.mp4
```

Extraction du premier sous-titre texte :

```bash
ffmpeg -i entree.mkv -map 0:s:0 -c:s webvtt sous-titres.vtt
```

- [ ] Traiter un seul film à la fois
- [ ] Afficher la progression et les erreurs
- [ ] Reprendre la file d'attente après un redémarrage
- [ ] Supprimer l'original seulement si la conversion a réussi et que le réglage l'autorise

À savoir :

- `0:a:0` prend la **première** piste audio. Il faudra choisir la piste selon la langue préférée (VF ou VO).
- Les sous-titres en image (PGS, VobSub), fréquents sur les Blu-ray, ne se convertissent pas en WebVTT.
- Un film HDR aura des couleurs ternes sans traitement supplémentaire (*tone mapping*).

**Terminé quand :** un MKV avec son AC3 ou DTS se lit avec le son sur tous les appareils.

### Étape 7 : soigner le lecteur

- [ ] Sauvegarder la position toutes les 10 secondes et à la mise en pause
- [ ] Ajouter une rangée « Reprendre » sur l'accueil
- [ ] Ajouter les sous-titres, la vitesse et les raccourcis clavier
- [ ] Créer un « mode télé » : grands boutons, navigation au clavier ou à la manette

**Terminé quand :** un film commencé sur PC reprend au même endroit sur téléphone.

### Étape 8 : tout rendre paramétrable

Créer une page **Réglages**, enregistrée dans la table `reglages` :

| Catégorie | Réglages |
|---|---|
| Apparence | thème, couleurs, taille des affiches, nom du site |
| Accueil | rangées affichées, ordre, tri par défaut |
| Lecture | langue audio, sous-titres, durée des sauts, volume |
| Conversion | qualité (CRF), vitesse, résolution maximale, débit audio |
| Import | import automatique, garder ou supprimer l'original |
| Stockage | alerte d'espace disque |

- [ ] Donner une valeur par défaut à chaque réglage
- [ ] Valider les valeurs côté serveur
- [ ] Ajouter l'export et l'import des réglages en JSON
- [ ] Laisser les mots de passe et les clés dans `.env`, jamais dans cette page

**Terminé quand :** un réglage modifié survit à un redémarrage, sans toucher au code.

### Étape 9 : accéder depuis partout

- [ ] **À la maison :** ouvrir `http://ADRESSE-IP-DU-PC:3000` et autoriser le port dans le pare-feu
- [ ] **À l'extérieur :** installer Tailscale sur le PC et le téléphone
- [ ] **Sur la télé :** brancher le PC en HDMI et ouvrir le mode télé
- [ ] Désactiver la mise en veille du PC quand le site doit rester accessible

Ne pas ouvrir de port sur la box : Tailscale évite d'exposer le site sur Internet.

**Terminé quand :** un film se lit sur le téléphone en 4G/5G.

### Étape 10 : sauvegarder

- [ ] Sauvegarder chaque jour la base SQLite (avec sa commande `.backup`)
- [ ] Copier les films importants sur un second disque
- [ ] Tester une restauration

**Terminé quand :** le catalogue a été restauré une fois avec succès.

## 5. Ordre conseillé

1. **Version 1, utilisable :** étapes 1 à 4
2. **Version 2, confortable :** étapes 5 à 7
3. **Version 3, vraiment à moi :** étapes 8 à 10

## 6. Idées pour plus tard

- Affiches et résumés automatiques avec l'API TMDB
- Séries, saisons et épisode suivant
- Conversion accélérée par la carte graphique
- Plusieurs qualités par film (HLS), utile avec une connexion lente
- Stockage S3 : ajouter `storage/s3.ts` sans modifier le reste du site

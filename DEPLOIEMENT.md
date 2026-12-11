# Déploiement du site CV

Site statique Astro, servi par nginx dans un conteneur, derrière le Traefik du VPS OVH.

## En local

1. `npm ci`
2. `npm run dev` : site en développement sur http://localhost:4321.
3. `npm run build` : contrôle public, `astro check`, build, contrôle de `dist/`.
4. `npx astro preview` : sert `dist/` (jeux et téléchargements compris).

Le contrôle public lit la liste des noms interdits hors du dépôt (`../.private/noms-interdits.txt` ou `$CV_DENYLIST`).
Sans cette liste (Docker, CI), seul le contrôle du tiret cadratin et des scripts en ligne tourne.

## Médias, jeux et téléchargements

Tout est dans le dépôt, dans `public/`, et part dans l'image :

- `public/media/` : images et vidéos des projets (webp, mp4).
- `public/demos/` : petites démos jouables (Tanks, Démineur).
- `public/dl/` : zips à télécharger et jeux Unity WebGL (Carmino, Basketttooo), environ 330 Mo.

Règles pour `public/dl/` :

1. Aucun fichier au-dessus de 100 Mo (limite de GitHub). Le plus gros fait 82 Mo.
2. Les builds Unity sont décompressés (pas de `.br` ni de `.gz`) : nginx les compresse à la volée.
3. Un nouveau jeu WebGL : le mettre dans `public/dl/<Nom>/` et pointer `play.src` du projet sur `/dl/<Nom>/index.html`.

`.dockerignore` n'exclut pas `public/dl/`. Le schéma de contenu vérifie que chaque fichier cité existe.

## nginx (`docker/`)

- `nginx.conf` : cache long pour `/_astro/` (un an, immuable), une semaine pour `/dl/`, un jour pour `/cv/`, `/og/` et `/demos/`.
- `/media/` : le build ajoute à chaque URL de média une empreinte de son contenu (`?v=1a2b3c4d`, dans `src/content.config.ts`). Une URL versionnée est gardée un an (immuable) ; un fichier modifié change d'URL au build suivant. Sans `?v=`, une semaine.
- `/dl/` : types MIME explicites (`.wasm` en `application/wasm`, `.data` en `application/octet-stream`), compression gzip du wasm et des données, zips en pièce jointe avec un débit plafonné après 10 Mo.
- `security-headers.conf` : CSP stricte des pages (`script-src 'self'`, aucun script en ligne, `frame-src 'self'` pour les démos).
- `game-headers.conf` : CSP des démos et jeux (`/demos/`, `/dl/`) : scripts en ligne, WebAssembly et `blob:` permis, affichage en cadre par le site seulement.
- `redirects.conf` : anciennes URL du site Angular, dont `/assets/dl/*` vers `/dl/*`.

## Mise en ligne

1. Lire le journal du projet chez Brio et reporter dans le dépôt toute modification faite sur le serveur.
2. Sur le VPS : récupérer le dépôt (`git pull`).
3. `docker compose -f docker-compose.ovh.yml up -d --build`
4. Vérifier : la page d'accueil, une page projet, `/dl/Carmino/index.html`, `/healthz`.

L'image pèse environ 330 Mo de plus qu'avant à cause de `public/dl/`. Aucun volume n'est à créer.

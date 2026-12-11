# Situation en gare – Châtelet et Monceau

Application web installable (PWA) qui propose où garer les trains et les locs sur les voies de Châtelet (320, 353, 354, 362) et Monceau (858, 859), avec Monceau en secours quand Châtelet est plein.

- S'installe sur l'écran d'accueil (Android et iPhone), fonctionne sans réseau.
- Synchronisation en direct entre collègues avec un **code d'équipe** (Firebase Firestore, offre gratuite).
- Sans configuration Firebase, l'appli fonctionne quand même : les données restent sur chaque téléphone et le partage par message reste disponible.

## Mise en ligne (une seule fois, environ 1 heure)

### 1. GitHub Pages
1. Sur GitHub, crée un dépôt **public** vide nommé `garage-trains` et mets-y ces fichiers.
2. Dépôt > **Settings** > **Pages** > Source : *Deploy from a branch*, branche `main`, dossier `/ (root)` > **Save**.
3. Après une minute, l'appli est en ligne sur `https://florentdrx-tech.github.io/garage-trains/`.

### 2. Firebase (synchronisation)
1. Va sur <https://console.firebase.google.com> > **Créer un projet** (nom : `garage-trains`, Google Analytics inutile).
2. **Build > Authentication** > Commencer > onglet *Sign-in method* > active **Anonyme**.
3. **Authentication > Settings > Domaines autorisés** > ajoute `florentdrx-tech.github.io`.
4. **Build > Firestore Database** > Créer une base > emplacement **europe-west1 (Belgique)** > mode production.
5. Firestore > onglet **Règles** > colle le contenu de `firestore.rules` > **Publier**.
6. **Paramètres du projet** (roue dentée) > *Vos applications* > icône **Web `</>`** > nom `garage-trains` (sans Hosting) > copie l'objet `firebaseConfig`.
7. Colle ces valeurs dans `firebase-config.js` à la place de `A_REMPLIR` et des champs vides, puis enregistre le fichier sur GitHub.

### 3. Première utilisation
1. Ouvre le lien sur ton téléphone > onglet **Équipe** > **Créer un code** > **Rejoindre**.
2. Donne le code (12 caractères) à tes collègues : ils ouvrent le lien, tapent le code et appuient sur **Rejoindre**.
3. Installation : Android, bouton **Installer** dans l'onglet Équipe (ou menu Chrome > *Installer l'application*) ; iPhone, Safari > Partager > *Sur l'écran d'accueil*.

## Sécurité
- Les données d'une équipe ne sont lisibles qu'avec son code d'équipe. Garde-le dans l'équipe ; s'il circule trop, crée-en un nouveau.
- La clé `apiKey` de Firebase n'est pas un secret (elle identifie le projet) ; la protection vient des règles Firestore.
- Avant d'y mettre des données d'exploitation réelles, vérifie avec ta hiérarchie que leur stockage chez Google Firebase est autorisé.

## Mise à jour de l'appli
Modifie les fichiers sur GitHub. À l'ouverture suivante, l'appli affiche « Nouvelle version disponible : recharger ». Si le service worker change, augmente `VERSION` dans `sw.js`.

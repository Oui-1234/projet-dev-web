# Location de matériel

Application web de **location de matériel** (thème 3) : les utilisateurs consultent le catalogue et réservent du matériel, les administrateurs gèrent le catalogue, valident les réservations et suivent l'usage du matériel.

- **Front** : React 18 + Vite
- **Back** : NodeJS + Express 5, API REST
- **Base de données** : PostgreSQL 17 (via Sequelize)
- **Authentification** : JWT, mots de passe hachés avec bcrypt
- Tout se lance avec **Docker Compose**

---

## Lancer le projet

### Prérequis
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installé et **démarré**
- Git
- Les ports **3000** (API) et **5173** (site) doivent être libres

### Installation (première fois)
```bash
git clone https://github.com/Oui-1234/projet-dev-web.git
cd projet-dev-web

# 1. Installer les dépendances (dans les conteneurs, pas sur la machine)
docker compose run --rm --no-deps backend npm install
docker compose run --rm --no-deps frontend npm install

# 2. Démarrer la base de données, l'API et le site
docker compose up -d

# 3. Attendre que l'API réponde (environ 15 à 30 secondes), puis remplir la base
docker compose exec backend npm run seed
```

L'étape 1 est obligatoire : le dépôt ne contient pas les dossiers `node_modules`. Elle est faite dans les conteneurs Linux car Vite utilise des binaires différents selon le système.

L'API est prête quand http://localhost:3000/healthz répond `"status":"OK"`. Le backend attend automatiquement que PostgreSQL soit prêt (healthcheck dans `compose.yml`).

### Ouvrir l'application
- **Site** : http://localhost:5173
- **API** : http://localhost:3000/api

### Comptes de démonstration
Créés par `npm run seed`, mot de passe **`Secret123!`** pour tous :

| Email | Rôle |
|---|---|
| `alice@test.com` | **admin** |
| `bob@test.com` | user |
| `carol@test.com` | user |

Le seed crée aussi 3 catégories et 7 équipements. Il peut être relancé sans créer de doublons.

### Commandes utiles
```bash
docker compose logs -f backend    # voir les logs de l'API
docker compose restart backend    # recharger l'API après une modification (Windows)
docker compose down               # tout arrêter (les données sont gardées)
docker compose down -v            # tout arrêter ET effacer la base de données
```

---

## Fonctionnalités

### Utilisateur
- Inscription et connexion (la session reste active après rechargement, jeton valable 1 h)
- **Catalogue** : liste paginée des équipements, filtre par catégorie
- **Réserver** un équipement disponible entre deux dates
  - refusé si l'équipement est en maintenance, si les dates sont dans le passé ou inversées, ou si elles chevauchent une autre réservation
- **Mes réservations** : suivi du statut, annulation avec confirmation

### Administrateur
En plus de tout ce que peut faire un utilisateur :
- **Réservations** : voir celles de tous les utilisateurs, filtrer par statut, accepter, refuser, marquer comme rendue, annuler, supprimer
- **Catégories** et **Équipements** : ajouter, modifier, supprimer (CRUD complet)
- **Historique d'usage** : journal des sorties, retours, maintenances et réparations
- **Utilisateurs** : liste, passage user ↔ admin, suppression

Cycle de vie d'une réservation (vérifié côté API) :
```
en attente ──→ acceptée ──→ rendue
    │              │
    ├──→ refusée   │
    └──→ annulée ←─┘
```

---

## Sécurité et droits

Les droits sont vérifiés **dans l'API**, pas seulement cachés dans l'interface.

| Ressource | Sans compte | User | Admin |
|---|---|---|---|
| Catégories, équipements | Lecture | Lecture | Lecture + écriture |
| Réservations | — | **Les siennes uniquement** : lire, créer, annuler | Toutes : lire, changer le statut, supprimer |
| Historique d'usage | — | — | Lecture + écriture |
| Utilisateurs | — | — | Lecture + écriture |

- **Authentification** : middleware `checkAuth` (401 si jeton absent, invalide ou expiré)
- **Rôles** : middleware `checkRole("admin")` (403 pour un user)
- **Propriété** : le propriétaire d'une réservation est toujours pris dans le jeton (`req.user.id`), jamais dans le body. La liste d'un user est filtrée sur son id, même s'il envoie `?userId=` d'un autre.
- **Pas de fuite** :
  - la réservation d'un autre user renvoie **404** (on ne révèle pas qu'elle existe) ;
  - le mot de passe n'est jamais renvoyé (`toJSON` + `attributes` dans les `include`) ;
  - les erreurs serveur renvoient un simple 500, sans trace.
- **Pas de modification des données des autres** :
  - un user ne peut que **annuler** sa réservation (pas l'accepter, ni changer ses dates) ;
  - à l'inscription, le champ `role` est ignoré ;
  - le statut d'une nouvelle réservation est toujours « en attente ».
- **Validation** : erreurs renvoyées en 422 au format `{ "champ": ["message"] }`, affichées sous les champs des formulaires.

---

## Composants génériques (React)

| Composant | Rôle | Utilisé dans |
|---|---|---|
| [`DataTable`](frontend/src/components/DataTable.jsx) | Tableau générique : reçoit `columns` (avec `render` optionnel), `rows` et `actions(row)` | 7 pages |
| [`ConfirmModal`](frontend/src/components/ConfirmModal.jsx) | Modale « Voulez-vous vraiment… ? » : `message`, `onConfirm`, `onCancel` | 6 pages |
| [`Pagination`](frontend/src/components/Pagination.jsx) | Précédent / page / Suivant, branché sur `page` et `itemsPerPage` de l'API | 6 pages |
| [`Button`](frontend/src/components/Button.jsx) | Bouton polymorphe (prop `component`) | Partout |
| [`Menu`](frontend/src/components/Menu.jsx) | Menu qui affiche les liens qu'on lui donne | `App.jsx` |

Ces composants ne connaissent pas les données qu'ils affichent. Par exemple, le même `DataTable` affiche des équipements dans le catalogue et des comptes dans la page Utilisateurs, avec des colonnes différentes.

**Interface selon le rôle** : `App.jsx` filtre la liste des pages (`adminOnly`) selon `user.role`. Un user ne voit que « Catalogue » et « Mes réservations ».

---

## API REST

Toutes les routes sont préfixées par `/api`. Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`.

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/register` | Public | Inscription |
| POST | `/login` | Public | Connexion, renvoie `{ token }` |
| GET | `/me` | Connecté | Utilisateur connecté |
| GET | `/categories`, `/categories/:id` | Public | Lister / lire |
| POST, PATCH, DELETE | `/categories`, `/categories/:id` | Admin | Créer / modifier / supprimer |
| GET | `/equipments`, `/equipments/:id` | Public | Lister / lire (avec la catégorie) |
| POST, PATCH, DELETE | `/equipments`, `/equipments/:id` | Admin | Créer / modifier / supprimer |
| GET | `/reservations`, `/reservations/:id` | Connecté | Les siennes (user) ou toutes (admin) |
| POST | `/reservations` | Connecté | Réserver (`equipmentId`, `startDate`, `endDate`, `comment`) |
| PATCH | `/reservations/:id` | Connecté | Changer le statut (`{ "status": "..." }`) |
| DELETE | `/reservations/:id` | Admin | Supprimer |
| GET, POST, PATCH, DELETE | `/usage-logs`, `/usage-logs/:id` | Admin | Historique d'usage |
| GET, POST, PATCH, DELETE | `/users`, `/users/:id` | Admin | Gestion des comptes |

**Listes** : paramètres `page`, `itemsPerPage` (10 par défaut), `sort` (`name`, `-createdAt` pour l'ordre décroissant…) et filtres sur les champs (`?status=pending`, `?categoryId=2`…).

**Codes de réponse** : `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409` (dates déjà réservées), `422` (données invalides).

Des exemples de requêtes prêts à lancer sont dans [`requests.http`](requests.http) (extension VS Code *REST Client*).

---

## Modèle de données

| Entité | Champs principaux | Relations |
|---|---|---|
| **User** | email (unique), password (haché), firstname, lastname, role (`user` / `admin`) | a des Reservations et des UsageLogs |
| **Category** | name (unique), description | a des Equipments |
| **Equipment** | name, description, status (`available` / `maintenance` / `retired`) | appartient à une Category |
| **Reservation** | startDate, endDate, status (`pending` / `approved` / `rejected` / `cancelled` / `returned`), comment | appartient à un User et à un Equipment |
| **UsageLog** | type (`checkout` / `return` / `maintenance` / `repair`), notes, date | appartient à un Equipment et à un User |

Quatre entités en plus de User. Les tables sont créées automatiquement au démarrage (`sequelize.sync`).

---

## Structure du projet

```
├── compose.yml              # base de données, API et site
├── requests.http            # exemples de requêtes pour tester l'API
├── backend/
│   ├── server.js            # Express : CORS, JSON, routes, gestion des erreurs
│   ├── seed.js              # données de démonstration
│   ├── models/              # modèles Sequelize et relations
│   ├── routes/              # une route par ressource + api.js qui les regroupe
│   ├── middlewares/         # checkAuth (JWT) et checkRole
│   └── outils/Erreurs.js    # format des erreurs 422
└── frontend/
    └── src/
        ├── App.jsx          # session, menu selon le rôle, choix de la page
        ├── api.js           # fetch vers l'API avec le jeton
        ├── labels.js        # traductions des statuts, format des dates
        ├── components/      # composants génériques
        └── views/           # pages (user) et views/admin/ (admin)
```

---

## Dépannage

| Problème | Solution |
|---|---|
| `failed to connect to the docker API` | Lancer Docker Desktop et attendre qu'il soit prêt |
| `Cannot find package 'express'` ou `vite: not found` | L'étape 1 (`npm install`) n'a pas été faite |
| `port is already allocated` | Un autre programme utilise le port 3000 ou 5173 : l'arrêter |
| Tout répond 401 | Le jeton a expiré (1 h) : se déconnecter puis se reconnecter |
| Une modification du backend n'est pas prise en compte (Windows) | `docker compose restart backend` |

---

## Équipe

| Membre | GitHub |
|---|---|
| Gregor Thom | [Oui-1234](https://github.com/Oui-1234) |
| Maxime Martel | [max5846](https://github.com/max5846) |

Projet réalisé à l'ESILV. Le code s'appuie sur les exemples du cours ([esilv-back-front](https://github.com/kmarques/esilv-back-front)).

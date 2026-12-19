# ☁ CloudOps Manager

🌐 **Français** | [English](README.en.md)

Mini-console cloud (Mini Projet CIM 2026-2027) : gestion des projets, équipes, environnements, serveurs et applications, avec un monitoring CPU/RAM simulé, des alertes sur seuils et un dashboard.

| Couche | Technologie |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Recharts (graphiques) |
| Backend | NestJS 11, TypeScript, API REST, `@nestjs/schedule` (job de simulation) |
| Données | PostgreSQL 16 + TypeORM |
| Sécurité | JWT, Guards globaux (`AuthGuard` + `RolesGuard`), rôles Admin / DevOps / Viewer |
| Infra | Dockerfiles multi-stage, Docker Compose, volume PostgreSQL persistant |

---

## 1. Structure du projet

```
cloudops-manager/
├── docker-compose.yml        # db + backend + frontend
├── .env.example              # variables d'environnement (copier en .env)
├── README.md                 # documentation (FR)
├── README.en.md              # documentation (EN)
│
├── backend/                  # API NestJS (port 3001, préfixe /api)
│   ├── Dockerfile
│   └── src/
│       ├── main.ts           # démarrage de l'API
│       ├── app.module.ts     # connexion BDD + guards globaux + modules
│       ├── seed.service.ts   # crée l'admin + données de démo au démarrage
│       ├── entities/         # les 9 entités du diagramme de classes + enum Role
│       ├── auth/             # login, register, profil, JWT, guards, @Roles, @Public
│       ├── users/            # gestion des utilisateurs et rôles (Admin)
│       ├── teams/            # équipes et membres
│       ├── projects/         # projets + environnements (dev, staging, prod)
│       ├── servers/          # fiches VPS/VM
│       ├── applications/     # applications installées sur les serveurs
│       ├── monitoring/       # job qui génère les mesures + historique/disponibilité
│       ├── alerts/           # seuils (AlertRule) + alertes (Alert)
│       └── dashboard/        # compteurs et données des graphiques
│
└── frontend/                 # Next.js (port 3000)
    ├── Dockerfile
    ├── next.config.mjs       # proxy /api/* vers le backend
    ├── lib/api.ts            # fetch + token JWT + session
    ├── components/Shell.tsx  # menu latéral, protection des pages, badges
    └── app/
        ├── login/  register/ # authentification
        ├── page.tsx          # dashboard
        ├── projects/         # liste + détail (/projects/[id]) avec environnements
        ├── teams/            # équipes
        ├── servers/          # liste + monitoring (/servers/[id])
        ├── applications/
        ├── alerts/
        ├── users/            # Admin uniquement
        └── profile/
```

Chaque module backend suit le même schéma : `xxx.module.ts` (déclaration), `xxx.controller.ts` (routes), `xxx.service.ts` (logique + TypeORM).

---

## 2. Lancer le projet avec Docker (recommandé)

Prérequis : Docker et Docker Compose.

```bash
cp .env.example .env          # optionnel : des valeurs par défaut existent
docker compose up -d --build
```

- Application : http://localhost:3000
- API : http://localhost:3001/api

Arrêter : `docker compose down` (les données restent dans le volume `db_data`).
Tout réinitialiser : `docker compose down -v`.

### Comptes disponibles

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | `admin@cloudops.local` | `admin123` (modifiable dans `.env`) |
| DevOps (démo) | `devops@cloudops.local` | `password123` |
| Viewer (démo) | `viewer@cloudops.local` | `password123` |

Les comptes DevOps et Viewer, ainsi qu'un projet, 3 serveurs, 3 applications et 2 seuils d'alerte, sont créés automatiquement si la base est vide (`SEED_DEMO=true`).

---

## 3. Déploiement sur une VM / un VPS

```bash
# 1. Installer Docker (Ubuntu)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # puis se reconnecter

# 2. Récupérer le projet
git clone <lien-github> cloudops-manager && cd cloudops-manager

# 3. Configurer puis lancer
cp .env.example .env
openssl rand -hex 32            # génère une clé aléatoire pour JWT_SECRET
# (ou avec Node.js : node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
nano .env                       # coller JWT_SECRET et changer ADMIN_PASSWORD, DB_PASSWORD
docker compose up -d --build

# 4. Ouvrir le port 3000 dans le pare-feu de la VM / du cloud
sudo ufw allow 3000
```

L'application est ensuite accessible sur `http://<IP_DE_LA_VM>:3000`.
Le navigateur ne parle qu'au front (port 3000) : Next.js transmet les appels `/api/*` au backend via le réseau Docker, donc aucune IP à configurer.

---

## 4. Lancer en développement (sans Docker)

```bash
# PostgreSQL seul via Docker
docker compose up -d db

# Backend
cd backend && npm install && npm run start:dev      # http://localhost:3001/api

# Frontend (autre terminal)
cd frontend && npm install && npm run dev           # http://localhost:3000
```

---

## 5. Droits par rôle

| Action | Admin | DevOps | Viewer |
|---|:-:|:-:|:-:|
| Se connecter, gérer son profil | ✅ | ✅ | ✅ |
| Consulter dashboard, monitoring, projets, serveurs, applications, alertes | ✅ | ✅ | ✅ |
| Gérer les serveurs (CRUD) | ✅ | ✅ | ❌ |
| Gérer les applications (CRUD) | ✅ | ✅ | ❌ |
| Gérer les seuils d'alerte | ✅ | ✅ | ❌ |
| Acquitter / résoudre une alerte | ✅ | ✅ | ❌ |
| Gérer projets, équipes, environnements | ✅ | ❌ | ❌ |
| Gérer utilisateurs et rôles | ✅ | ❌ | ❌ |

Les droits sont vérifiés **côté API** (décorateur `@Roles(...)` + `RolesGuard`) et le front masque simplement les boutons non autorisés.

---

## 6. Principales routes de l'API

Toutes les routes sont préfixées par `/api` et demandent un header `Authorization: Bearer <token>`, sauf login et register.

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | public |
| GET / PATCH | `/auth/me` | connecté |
| GET POST PATCH DELETE | `/users` | Admin |
| GET / POST PATCH DELETE | `/teams` | tous / Admin |
| GET / POST PATCH DELETE | `/projects?search=&teamId=&envType=` | tous / Admin |
| GET / POST PATCH DELETE | `/environments` | tous / Admin |
| GET / POST PATCH DELETE | `/servers?search=&status=&provider=&projectId=` | tous / Admin, DevOps |
| GET / POST PATCH DELETE | `/applications?search=&serverId=&status=&envType=` | tous / Admin, DevOps |
| GET | `/monitoring/servers/:id?limit=30` | tous |
| GET / POST PATCH DELETE | `/alerts/rules?serverId=` | tous / Admin, DevOps |
| GET | `/alerts?status=&severity=&serverId=` | tous |
| PATCH | `/alerts/:id/acknowledge`, `/alerts/:id/resolve` | Admin, DevOps |
| GET | `/dashboard?projectId=&status=&provider=` | tous |

---

## 7. Fonctionnement du monitoring et des alertes

1. `MonitoringService.generateMetrics()` est un job NestJS (`@Interval`) exécuté toutes les `METRICS_INTERVAL_MS` ms (10 s par défaut).
2. Pour chaque serveur il enregistre une `Metric` : CPU et RAM aléatoires, `isUp` (un serveur `running` est disponible à 95 %, un serveur `stopped` ou `maintenance` est toujours DOWN).
3. `AlertsService.checkMetric()` compare la mesure à chaque `AlertRule` du serveur (ex. CPU > 90 %). Si le seuil est dépassé et qu'aucune alerte n'est déjà ouverte pour cette règle, une `Alert` est créée (`ACTIVE`, avec la gravité de la règle).
4. Un Admin ou DevOps peut l'acquitter (`ACKNOWLEDGED`) puis la résoudre (`RESOLVED`, date enregistrée). Toutes les alertes restent dans l'historique.
5. La disponibilité d'un serveur = % de mesures `isUp` parmi les 30 dernières.

---

## 8. ✅ Checklist : demandé vs implémenté

### Stack technologique

| Demandé | Implémenté | Où |
|---|:-:|---|
| Frontend Next.js + TypeScript + App Router | ✅ | `frontend/app/` |
| Backend NestJS + TypeScript + API REST | ✅ | `backend/src/` |
| PostgreSQL (ou MySQL) + TypeORM | ✅ PostgreSQL 16 | `app.module.ts`, `entities/` |
| JWT, Guards, contrôle d'accès par rôle | ✅ | `auth/auth.guard.ts`, `auth/roles.guard.ts`, `auth/decorators.ts` |
| Docker + Docker Compose + VM/VPS/Cloud | ✅ | `Dockerfile` x2, `docker-compose.yml`, section 3 |

### Modules fonctionnels

| Module | Objectif demandé | Statut | Détail / fichiers |
|---|---|:-:|---|
| **Authentification** | Connexion | ✅ | `POST /auth/login`, page `/login` |
| | Inscription ou création administrateur | ✅ | `POST /auth/register` (rôle Viewer) + admin créé au démarrage (`seed.service.ts`) + création d'utilisateurs par l'admin (`/users`) |
| | JWT | ✅ | `@nestjs/jwt`, token valable 1 jour, stocké côté front dans `localStorage` |
| | Rôles Admin / DevOps / Viewer | ✅ | `enum Role`, `@Roles()` + `RolesGuard` global |
| | Profils utilisateurs | ✅ | `GET/PATCH /auth/me`, page `/profile` (nom, mot de passe, équipes) |
| **Projets** | CRUD projets | ✅ | `projects/`, pages `/projects` et `/projects/[id]` |
| | Équipes | ✅ | `teams/`, page `/teams` (membres = relation many-to-many) |
| | Affectations | ✅ | équipe affectée à un projet, utilisateurs affectés à une équipe, serveurs affectés à un projet |
| | Environnements | ✅ | `Environment` (`dev` / `staging` / `prod`) : ajout, modification et suppression sur `/projects/[id]` |
| | Filtres | ✅ | recherche par nom, par équipe, par type d'environnement |
| **Serveurs** | CRUD VPS/VM | ✅ | `servers/`, page `/servers` (créer, modifier, supprimer) |
| | Fournisseur, région, CPU, RAM, stockage, IP, statut | ✅ | tous les champs de l'entité `Server` |
| | Filtres | ✅ (bonus) | recherche, statut, fournisseur, projet |
| **Monitoring** | Mesures CPU/RAM | ✅ | entité `Metric`, job `@Interval` (valeurs aléatoires, autorisées par le sujet) |
| | Historique | ✅ | `GET /monitoring/servers/:id` (30 dernières mesures) |
| | Disponibilité | ✅ | `isUp` + % de disponibilité affiché |
| | Graphiques | ✅ | courbe CPU/RAM (Recharts) sur `/servers/[id]` |
| | Mise à jour périodique | ✅ | génération toutes les 10 s, rafraîchissement du graphique toutes les 5 s |
| **Applications** | Applications associées aux serveurs | ✅ | relation `Server` 1-* `Application`, page `/applications` (environnements filtrés par projet du serveur) |
| | Version, environnement, statut | ✅ | + filtres par serveur, statut, environnement |
| **Alertes** | Seuils configurables | ✅ | `AlertRule` (CPU ou RAM, seuil, gravité) : ajout, modification et suppression sur `/servers/[id]` |
| | Création d'alertes | ✅ | automatique quand une mesure dépasse un seuil (`checkMetric`) |
| | Gravité | ✅ | LOW / MEDIUM / HIGH / CRITICAL |
| | Historique des incidents | ✅ | page `/alerts` avec filtres serveur / statut / gravité |
| | Acquitter / résoudre | ✅ | `ACTIVE` → `ACKNOWLEDGED` → `RESOLVED` (+ date de résolution) |
| **Dashboard** | Vue globale | ✅ | page d'accueil `/` |
| | Compteurs | ✅ | projets, serveurs, serveurs actifs, applications, alertes actives |
| | Indicateurs | ✅ | dernière mesure CPU/RAM par serveur, dernières alertes |
| | Graphiques | ✅ | barres CPU/RAM + deux camemberts séparés (serveurs par statut et alertes ouvertes par gravité) |
| | Filtres | ✅ | filtres par projet, statut et fournisseur |
| **Déploiement** | Dockerfiles | ✅ | `backend/Dockerfile`, `frontend/Dockerfile` (multi-stage) |
| | Compose | ✅ | `docker-compose.yml` (db, backend, frontend) |
| | Variables d'environnement | ✅ | `.env.example` |
| | Base persistante | ✅ | volume `db_data` |
| | Déploiement | ✅ | procédure VM/VPS en section 3 (à exécuter sur votre VM) |

### Diagramme de cas d'utilisation

| Cas d'utilisation | Acteur | Statut |
|---|---|:-:|
| S'authentifier, gérer son profil | tous | ✅ |
| Consulter dashboard, monitoring, projets / serveurs / applications, historique des alertes | Viewer et + | ✅ |
| Gérer les serveurs, les applications, les seuils d'alerte | DevOps et Admin | ✅ |
| Acquitter / résoudre une alerte | DevOps et Admin | ✅ |
| Gérer utilisateurs et rôles | Admin | ✅ |
| Gérer projets, équipes et environnements | Admin | ✅ |
| Enregistrer les métriques | Simulateur (système) | ✅ job `@Interval` |
| Déclencher une alerte («extend», seuil dépassé) | Simulateur (système) | ✅ `checkMetric` |

### Diagramme de classes

| Classe | Statut | Relations |
|---|:-:|---|
| User (id, email, password, fullName, role) | ✅ | * - * Team (membres) |
| Role (ADMIN, DEVOPS, VIEWER) | ✅ | enum |
| Team (id, name) | ✅ | 1 - * Project (gère) |
| Project (id, name, description, createdAt) | ✅ | composition 1 - * Environment, 1 - * Server |
| Environment (id, name, type) | ✅ | 1 - * Application |
| Server (id, name, provider, region, cpu, ram, storage, ip, status) | ✅ | 1 - * Application (héberge), composition 1 - * Metric, 1 - * AlertRule |
| Application (id, name, version, status) | ✅ | |
| Metric (id, cpuUsage, ramUsage, isUp, timestamp) | ✅ | |
| AlertRule (id, metricType, threshold, severity) | ✅ | 1 - * Alert (déclenche) |
| Alert (id, message, severity, status, createdAt) | ✅ | + `resolvedAt` ajouté pour l'historique |

### Livrables

| Livrable | Statut |
|---|:-:|
| Lien GitHub | ⬜ à faire : pousser ce dossier sur votre dépôt |
| Application déployée ou démontrable sur VM | ⬜ à faire : suivre la section 3 sur votre VM |
| Fichiers Docker | ✅ |
| README d'installation | ✅ `README.md` (FR) et `README.en.md` (EN) |

---

## 9. Choix de simplicité (à connaître pour la soutenance)

- `synchronize: true` dans TypeORM : les tables sont créées automatiquement à partir des entités (pas de migrations, suffisant pour un mini-projet).
- Validation légère côté services (`BadRequestException`) sans bibliothèque externe supplémentaire : chaque champ obligatoire, plage numérique et valeur d'énumération est vérifié avant écriture.
- `AuthGuard` recharge le rôle courant depuis PostgreSQL à chaque requête authentifiée : un changement de rôle ou une suppression de compte prend effet immédiatement.
- Les mesures sont fausses (aléatoires) comme autorisé par le sujet, avec une première série générée automatiquement au démarrage, et ne sont jamais purgées.

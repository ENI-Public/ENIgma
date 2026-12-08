# Carte d'ENIgma

Une application **monolithique** : un seul fichier serveur, des vues, une base. Rien de plus.

```
app/
├── serveur.js          ← TOUT le code serveur : configuration, routes, requêtes SQL
├── package.json        ← dépendances du projet
├── views/              ← pages HTML générées par EJS (une vue = une page)
│   ├── partials/       ← morceaux communs (en-tête, pied de page, encadré « boucle »)
│   └── ateliers/       ← consignes des ateliers
└── public/             ← fichiers envoyés tels quels au navigateur (CSS, images, scripts, listes)
db/init/01-enigma.sql   ← création de la base et données de départ (fictives)
```

## Comment une page est produite

```
Navigateur ──GET /dashboard──▶ serveur.js : app.get('/dashboard', …)
                                   │  (éventuellement) requête SQL ──▶ MySQL
                                   ▼
                               res.render('dashboard', { données })
                                   │
                                   ▼
                    views/dashboard.ejs  ──HTML──▶ Navigateur
```

## Routes

| Méthode | Route | Rôle | Vue | Table(s) |
|---|---|---|---|---|
| GET | `/` | Accueil, liste des ateliers | `index.ejs` | — |
| GET | `/atelier-1` … `/atelier-8` | Consignes des ateliers | `ateliers/atelier-N.ejs` | — |
| GET / POST | `/register` | Inscription | `register.ejs` | `users` |
| GET / POST | `/login` | Connexion | `login.ejs` | `users` |
| GET | `/logout` | Déconnexion | — | — |
| GET | `/dashboard` | Tableau de bord | `dashboard.ejs` | — |
| GET | `/profil/:id` | Profil d'un utilisateur | `profil.ejs` | `users`, `profils` |
| GET | `/search` | Recherche | `search.ejs` | — |
| GET | `/end` | Fin du parcours | `end.ejs` | — |

## Tables

- `users` : `id`, `username`, `password` (empreinte), `admin` (1 = administrateur)
- `profils` : `user_id`, `nom_complet`, `email`, `telephone`, `adresse`, `note`

## Les 3 balises EJS à connaître

| Balise | Effet | Exemple |
|---|---|---|
| `<% … %>` | Exécute du JavaScript, n'affiche rien | `<% if (user) { %> … <% } %>` |
| `<%= … %>` | Affiche une valeur **en l'échappant** (`<` devient `&lt;`) | `<%= user.username %>` |
| `<%- … %>` | Affiche une valeur **brute, sans échappement** | `<%- include('partials/head') %>` |

`<%-` est normal pour inclure un morceau de page écrit par les développeurs ; il devient dangereux dès qu'il affiche
une donnée venue de l'utilisateur.

## Commandes utiles

| Besoin | Commande |
|---|---|
| Lancer | `docker compose up -d` |
| Voir les journaux de l'application | `docker compose logs -f app` |
| Redémarrer l'application | `docker compose restart app` |
| Installer un paquet npm | `docker compose exec app npm install <paquet>` |
| Repartir d'une base neuve | `docker compose down -v` puis `docker compose up -d` |
| Tout arrêter | `docker compose down` |

Adminer (consultation de la base) : http://127.0.0.1:8080 — serveur `db`, utilisateur `enigma`, mot de passe
`enigma`, base `enigma`.

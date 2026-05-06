# StockEnvie — Contexte projet

Application web de gestion de stock pour **Envie Charente-Maritime** (association de réparation d'électroménager).

---

## Stack technique

| Couche | Technologie |
|---|---|
| Backend | Node.js + Express + mysql2 |
| Base de données | MySQL / MariaDB |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Frontend | React 18 + Vite + React Router v6 |
| Style | CSS Modules (pas de lib UI externe) |
| HTTP client | Axios |

---

## Structure du projet

```
Envie-code/
├── backend/
│   ├── config/db.js              # Pool de connexion MySQL
│   ├── controllers/              # auth, users, ateliers, marques, pieces, mouvements, dashboard
│   ├── middleware/auth.js        # Vérification JWT
│   ├── middleware/role.js        # Contrôle des rôles (admin / gestionnaire)
│   ├── routes/                   # 7 fichiers de routes
│   ├── database/schema.sql       # Schéma MySQL (référence)
│   ├── database/seed.sql         # Données initiales
│   ├── scripts/hash-password.js  # Utilitaire bcrypt
│   ├── server.js
│   └── .env                      # Variables d'environnement (ne pas committer)
├── database/
│   └── schema.sql                # Ancien schéma (ignorer, utiliser backend/database/schema.sql)
└── frontend/
    ├── src/
    │   ├── App.jsx               # Routes React
    │   ├── context/AuthContext.jsx
    │   ├── hooks/useApi.js       # Hook GET générique
    │   ├── services/api.js       # Instance Axios + intercepteurs JWT
    │   ├── services/exportCsv.js # Export CSV avec BOM UTF-8
    │   ├── components/
    │   │   ├── Layout.jsx / .module.css
    │   │   ├── MouvementForm.jsx         # Formulaire entrée/sortie complet
    │   │   ├── SortieRapideModal.jsx     # Sortie rapide depuis la fiche pièce
    │   │   └── ChangePasswordModal.jsx
    │   └── pages/
    │       ├── Login, Dashboard, Pieces, PieceDetail
    │       ├── Mouvements, Utilisateurs, Parametres
    └── vite.config.js            # Proxy /api → localhost:3001
```

---

## Base de données — tables clés

- **ateliers** : LAVAGE, CUISSON, FROID, MULTIMEDIA
- **marques** : 21 marques (Bosch, Samsung, LG…)
- **utilisateurs** : rôles `admin` | `gestionnaire`
- **pieces** : `code_piece` unique, stock séparé neuf/occasion, `stock_mini` pour alertes
- **mouvements** : tout l'historique entrées/sorties
  - `qte_entree_neuf`, `qte_entree_occasion`, `qte_sortie_neuf`, `qte_sortie_occasion`
  - `destinataire_nom` : personne qui reçoit la pièce (sortie rapide)
  - `atelier_demandeur_id` : atelier destinataire (sortie vers atelier)
  - `provenance_*` : appareil démonté (entrée occasion)
  - `destination_*` : appareil réparé (sortie)

---

## Rôles utilisateurs

| Rôle | Droits |
|---|---|
| `admin` | Tout : CRUD pièces, users, ateliers, marques, suppressions |
| `gestionnaire` | Voir/créer/modifier pièces, saisir mouvements, pas de suppression ni gestion users |

---

## Lancer le projet

### Démarrage via raccourci Bureau (production)

Le serveur se lance **manuellement** via les raccourcis sur le Bureau :

- **DEMARRER-SERVEUR.bat** — démarre le serveur PM2
- **ARRETER-SERVEUR.bat** — arrête le serveur PM2

Le backend Express sert à la fois l'API et le frontend (build statique `frontend/dist/`).

Commandes utiles (terminal) :
```bash
pm2 list                       # voir l'état du serveur
pm2 restart stockenvie-backend # redémarrer
pm2 stop stockenvie-backend    # arrêter
pm2 logs stockenvie-backend    # logs
```

Fichier de config PM2 : `ecosystem.config.cjs` (à la racine du projet)

**⚠️ Après chaque modification du frontend :** rebuild obligatoire pour que les changements soient visibles :
```bash
cd frontend && npm run build
pm2 restart stockenvie-backend
```

### Démarrage manuel (développement)

```bash
# Backend (port 3001)
cd backend && npm run dev

# Frontend (port 5173, avec proxy vers le backend)
cd frontend && npm run dev
```

Accès dev : http://localhost:5173

**Accès réseau local (WiFi) — production :**
- Une seule URL : `http://192.168.17.128:3001`
- Le backend Express sert le build React (`frontend/dist/`)
- Chargement rapide, pas de serveur Vite nécessaire
- Si la connexion échoue : autoriser le port 3001 dans *Pare-feu Windows Defender > Règles de trafic entrant*

**Compte admin de test :**
- Email : `admin@envie17.fr`
- Mot de passe : `Admin1234`

---

## Variables d'environnement (backend/.env)

```
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_NAME=stock_envie
DB_USER=root
DB_PASSWORD=
JWT_SECRET=stockenvie_secret_dev_32chars_min_
JWT_EXPIRES_IN=8h
```

---

## Fonctionnalités implémentées

- [x] Authentification JWT (login, logout, changement de mot de passe)
- [x] Dashboard avec stats, alertes stock, derniers mouvements
- [x] Catalogue pièces avec filtres (atelier, alerte, recherche texte)
- [x] Fiche pièce : création/modification, checkboxes neuf/occasion activent les prix
- [x] Mouvements : formulaire guidé (entrée/sortie → neuf/occasion → quantité → contexte)
- [x] Sortie rapide depuis la fiche pièce (bouton rouge) avec destinataire personne/atelier
- [x] Historique des mouvements par pièce et global
- [x] Export CSV pièces et mouvements (BOM UTF-8 pour Excel)
- [x] Gestion utilisateurs (admin seulement)
- [x] Paramètres : ajout/suppression ateliers et marques (admin seulement)

## Fonctionnalités non encore implémentées

- [ ] Module inventaire (tables `inventaires` / `inventaire_lignes` prévues dans le schéma)
- [ ] Validation des entrées avec express-validator (installé mais pas utilisé)
- [ ] Wrapper asyncHandler sur les controllers (erreurs DB non catchées)
- [ ] Pagination côté UI sur la liste des pièces

---

## Conventions de code

- CSS : **CSS Modules** exclusivement, un fichier `.module.css` par composant
- API : toutes les routes commencent par `/api/`
- Pas de bibliothèque UI (pas de MUI, Ant Design, etc.)
- Les stocks neuf et occasion sont **toujours séparés** dans la DB et l'UI
- Les suppressions sont physiques pour les pièces sans mouvements, logiques (actif=0) pour les utilisateurs

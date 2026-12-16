# StockEnvie — Gestion des pièces détachées

Application web de gestion de stock développée pour **Envie Charente-Maritime**, une association qui reconditionne de l'électroménager.

Elle remplace un fichier Excel de plus de **400 références** par une application utilisée par l'équipe de l'atelier sur le réseau local.

> Projet réalisé en CDD (octobre 2025 – juillet 2026), en parallèle de ma formation CDA (Concepteur Développeur d'Applications).

---

## ✨ Fonctionnalités

- **Authentification** sécurisée (JWT) avec changement de mot de passe
- **Tableau de bord** : statistiques, graphiques, alertes de stock minimum et derniers mouvements
- **Catalogue des pièces** avec filtres (atelier, alerte, recherche texte)
- **Stock neuf et occasion séparés** pour chaque pièce
- **Mouvements guidés** : entrée / sortie → neuf / occasion → quantité → contexte
- **Traçabilité** : appareil d'origine (pièce récupérée) et appareil réparé (pièce utilisée)
- **Sortie rapide** depuis la fiche d'une pièce, vers une personne ou un atelier
- **Étiquettes avec QR code** pour identifier les pièces
- **Export CSV** des pièces et des mouvements (compatible Excel)
- **Gestion des utilisateurs, ateliers et marques** (réservée à l'administrateur)

## 👥 Rôles

| Rôle | Droits |
|---|---|
| **Administrateur** | Tout : pièces, utilisateurs, ateliers, marques, suppressions |
| **Gestionnaire** | Consulter, créer et modifier les pièces, saisir les mouvements |

Les pièces sont organisées par atelier : **Lavage, Cuisson, Froid, Multimédia**.

---

## 🛠️ Stack technique

| Couche | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Recharts, CSS Modules |
| Backend | Node.js, Express |
| Base de données | MySQL / MariaDB |
| Sécurité | JWT, bcrypt, Helmet, express-rate-limit |
| Déploiement | Serveur local Windows + PM2 (réseau de l'atelier) |

## 🏗️ Architecture

```
Envie/
├── backend/
│   ├── config/         # Connexion MySQL
│   ├── controllers/    # Logique métier (pièces, mouvements, utilisateurs…)
│   ├── middleware/     # Authentification JWT et contrôle des rôles
│   ├── routes/         # Routes de l'API REST (/api/...)
│   ├── database/       # Schéma SQL et données initiales
│   └── server.js       # Sert l'API et le build React
└── frontend/
    └── src/
        ├── pages/      # Tableau de bord, Pièces, Mouvements, Utilisateurs, Paramètres
        ├── components/ # Formulaires et fenêtres (mouvement, sortie rapide, étiquette…)
        ├── context/    # Authentification
        └── services/   # Appels API et export CSV
```

---

## 🚀 Installation (développement)

### Prérequis
- Node.js 18 ou plus
- MySQL ou MariaDB

### 1. Base de données
```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

### 2. Backend (port 3001)
```bash
cd backend
cp .env.example .env   # puis renseigner les valeurs
npm install
npm run dev
```

### 3. Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```

L'application est disponible sur http://localhost:5173.

### Production
```bash
cd frontend && npm run build   # le backend sert le dossier frontend/dist
pm2 start ecosystem.config.cjs
```

---

## 👤 Auteur

**Sabah Al-Azzawi** — Développeur Web & Mobile Full-Stack
[LinkedIn](https://www.linkedin.com/in/sabah-al-azzawi-72a82a164) · [GitHub](https://github.com/Alazzawi92)

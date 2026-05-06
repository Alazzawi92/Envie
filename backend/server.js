// Charge les variables d'environnement depuis le fichier .env (PORT, DB_*, JWT_*)
require('dotenv').config();

// Importation du framework Express pour créer le serveur HTTP
const express = require('express');

// Importation de CORS pour autoriser les requêtes venant d'autres origines (ex: le frontend sur :5173)
const cors = require('cors');

// Importation du module path pour construire des chemins de fichiers compatibles tous OS
const path = require('path');

// En-têtes de sécurité HTTP (XSS, clickjacking, MIME sniffing, etc.)
const helmet = require('helmet');

// Rate limiter login : max 10 tentatives sur 8h par IP
const rateLimit = require('express-rate-limit');
const loginLimiter = rateLimit({
  windowMs: 8 * 60 * 60 * 1000,
  max: 200,
  message: { message: 'Trop de tentatives de connexion. Réessayez dans 8 heures.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Création de l'application Express
const app = express();

// ── Middlewares globaux ──────────────────────────────────────────────────────

// Autorise toutes les origines (réseau local : tablettes, PC de l'atelier, etc.)
app.use(cors({ origin: '*' }));

// Ajoute les en-têtes de sécurité HTTP sur toutes les réponses
app.use(helmet());

// Permet à Express de lire le corps des requêtes JSON (ex: { email, mot_de_passe })
app.use(express.json({ limit: '10kb' }));

// ── Routes API ───────────────────────────────────────────────────────────────
// Chaque fichier de routes gère un domaine fonctionnel de l'application

app.post('/api/auth/login', loginLimiter);
app.use('/api/auth',       require('./routes/auth.routes'));       // login, logout, changement de mot de passe
app.use('/api/users',      require('./routes/users.routes'));      // gestion des utilisateurs (admin)
app.use('/api/ateliers',   require('./routes/ateliers.routes'));   // ateliers (LAVAGE, CUISSON, etc.)
app.use('/api/marques',    require('./routes/marques.routes'));    // marques de pièces (Bosch, Samsung, etc.)
app.use('/api/pieces',     require('./routes/pieces.routes'));     // catalogue des pièces détachées
app.use('/api/mouvements', require('./routes/mouvements.routes')); // entrées/sorties de stock
app.use('/api/dashboard',  require('./routes/dashboard.routes')); // statistiques du tableau de bord
app.use('/api/salaries',   require('./routes/salaries.routes'));  // liste des salariés

// ── Serveur du frontend React en production ──────────────────────────────────
// En mode production, Express sert directement les fichiers HTML/JS/CSS générés par Vite

// Chemin vers le dossier de build du frontend (frontend/dist/)
const frontendBuild = path.join(__dirname, '..', 'frontend', 'dist');

// Sert les fichiers statiques (JS, CSS, images)
app.use(express.static(frontendBuild));

// Toute URL non reconnue renvoie index.html → React Router gère la navigation côté client
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendBuild, 'index.html'));
});

// ── Gestionnaire d'erreurs global ────────────────────────────────────────────
// Intercepte toutes les erreurs non gérées lancées dans les routes/controllers

app.use((err, req, res, _next) => {
  // Affiche l'erreur complète dans la console serveur pour le débogage
  console.error(err);

  // Erreur MySQL : doublon sur une colonne UNIQUE (ex: code_piece ou email déjà existant)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Cette valeur existe déjà' });
  }

  // Erreur générique : renvoie un message neutre au client sans exposer les détails internes
  res.status(500).json({ message: 'Erreur serveur interne' });
});

// ── Démarrage du serveur ─────────────────────────────────────────────────────

// Récupère le port depuis .env, ou utilise 3001 par défaut
const PORT = process.env.PORT || 3001;

// Démarre le serveur sur toutes les interfaces réseau (0.0.0.0 = accessible sur le LAN)
app.listen(PORT, 'localhost', () => {
  console.log(`StockEnvie API démarrée sur le port ${PORT}`);
});

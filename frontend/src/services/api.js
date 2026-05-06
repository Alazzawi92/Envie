// Importation d'axios, la bibliothèque HTTP utilisée pour toutes les requêtes vers l'API
import axios from 'axios';

// Création d'une instance axios configurée pour ce projet
// baseURL '/api' : toutes les requêtes seront relatives à /api
// En développement, Vite redirige /api → http://localhost:3001/api (voir vite.config.js)
// En production, Express sert directement /api depuis le même serveur
const api = axios.create({ baseURL: '/api' });

// ── Intercepteur de REQUÊTE ───────────────────────────────────────────────────
// Exécuté automatiquement avant chaque requête envoyée au serveur
api.interceptors.request.use(cfg => {
  // Récupère le token JWT stocké dans le localStorage du navigateur après le login
  const token = localStorage.getItem('token');

  // Si un token existe, on l'ajoute dans l'en-tête Authorization de chaque requête
  // Format attendu par le backend : "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  if (token) cfg.headers.Authorization = `Bearer ${token}`;

  // Retourne la configuration modifiée pour qu'axios l'utilise
  return cfg;
});

// ── Intercepteur de RÉPONSE ───────────────────────────────────────────────────
// Exécuté automatiquement après chaque réponse reçue du serveur
api.interceptors.response.use(
  // Cas succès (code HTTP 2xx) : retourne la réponse sans modification
  r => r,

  // Cas erreur (code HTTP 4xx, 5xx)
  err => {
    // Si le serveur répond 401 (Non autorisé) → le token est expiré ou invalide
    if (err.response?.status === 401) {
      // Supprime le token invalide du localStorage
      localStorage.removeItem('token');

      // Redirige l'utilisateur vers la page de connexion
      window.location.href = '/login';
    }

    // Propage l'erreur pour que le code appelant puisse la gérer (try/catch)
    return Promise.reject(err);
  }
);

// Export de l'instance configurée — tous les composants/pages l'importent via :
// import api from '../services/api';
export default api;

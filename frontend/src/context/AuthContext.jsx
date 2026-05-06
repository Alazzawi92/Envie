// Importation des hooks React nécessaires
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

// Instance axios configurée avec le token JWT
import api from '../services/api';

// ── Création du contexte ──────────────────────────────────────────────────────
// Le contexte permet de partager l'état d'authentification (user, login, logout)
// avec tous les composants de l'application sans passer de props manuellement
const AuthContext = createContext(null);

// ── Provider ──────────────────────────────────────────────────────────────────
// Composant qui enveloppe toute l'application (dans App.jsx)
// et fournit les données d'auth à tous ses enfants
export function AuthProvider({ children }) {
  // user : objet { id, nom, prenom, email, role } ou null si non connecté
  const [user,    setUser]    = useState(null);

  // loading : true pendant la vérification initiale du token (évite un flash de la page login)
  const [loading, setLoading] = useState(true);

  // ── Récupération de l'utilisateur connecté ──────────────────────────────────
  // Appelée au démarrage si un token existe dans localStorage
  // useCallback mémorise la fonction pour éviter des re-renders inutiles
  const fetchMe = useCallback(async () => {
    try {
      // Appel à GET /api/auth/me avec le token JWT (ajouté automatiquement par l'intercepteur)
      const { data } = await api.get('/auth/me');
      setUser(data); // stocke l'utilisateur dans le state
    } catch {
      // Le token est invalide ou expiré → déconnecte silencieusement
      setUser(null);
      localStorage.removeItem('token');
    } finally {
      // Dans tous les cas, on arrête le chargement initial
      setLoading(false);
    }
  }, []); // [] = pas de dépendances, la fonction ne change jamais

  // ── Vérification au démarrage de l'application ──────────────────────────────
  // S'exécute une seule fois au montage du composant (tableau de dépendances [fetchMe])
  useEffect(() => {
    // Si un token est présent dans localStorage, on vérifie qu'il est encore valide
    if (localStorage.getItem('token')) fetchMe();
    else setLoading(false); // pas de token → pas connecté, fin du chargement
  }, [fetchMe]);

  // ── Fonction de connexion ────────────────────────────────────────────────────
  const login = async (email, mot_de_passe) => {
    // Envoi des identifiants au backend
    const { data } = await api.post('/auth/login', { email, mot_de_passe });

    // Stockage du token JWT dans localStorage (persistant entre les rechargements de page)
    localStorage.setItem('token', data.token);

    // Stockage de l'utilisateur dans le state React (disponible dans toute l'app)
    setUser(data.user);

    return data.user;
  };

  // ── Fonction de déconnexion ──────────────────────────────────────────────────
  const logout = () => {
    // Supprime le token du localStorage → les prochaines requêtes seront rejetées par le backend
    localStorage.removeItem('token');

    // Réinitialise l'utilisateur → l'app redirige vers /login (via PrivateRoute dans App.jsx)
    setUser(null);
  };

  // Fournit les données et fonctions à tous les composants enfants
  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook personnalisé ─────────────────────────────────────────────────────────
// Permet d'utiliser le contexte d'auth dans n'importe quel composant :
// const { user, login, logout } = useAuth();
export const useAuth = () => useContext(AuthContext);

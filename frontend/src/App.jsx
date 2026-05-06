// Importation des composants de routage de React Router v6
import { Routes, Route, Navigate } from 'react-router-dom';

// Contexte d'authentification — fournit user, login, logout à toute l'app
import { AuthProvider, useAuth } from './context/AuthContext';

// Composant Layout : barre latérale + zone de contenu principale
import Layout    from './components/Layout';

// Pages de l'application
import Login        from './pages/Login';
import Dashboard    from './pages/Dashboard';
import Pieces       from './pages/Pieces';
import PieceDetail  from './pages/PieceDetail';
import Mouvements   from './pages/Mouvements';
import Utilisateurs from './pages/Utilisateurs';
import Parametres   from './pages/Parametres';

// ── Garde de route : utilisateur connecté ────────────────────────────────────
// Redirige vers /login si l'utilisateur n'est pas connecté
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  // Pendant la vérification du token au démarrage, on affiche un écran de chargement
  // (évite un flash de la page login si l'utilisateur est en fait connecté)
  if (loading) return <div style={{ padding: 40 }}>Chargement…</div>;

  // Si connecté : affiche la page demandée. Sinon : redirige vers /login
  return user ? children : <Navigate to="/login" replace />;
}

// ── Garde de route : admin seulement ─────────────────────────────────────────
// Redirige vers le dashboard si l'utilisateur n'est pas admin
function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  // Non connecté → /login
  if (!user) return <Navigate to="/login" replace />;

  // Connecté mais pas admin → tableau de bord (accès refusé silencieux)
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  return children;
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function App() {
  return (
    // AuthProvider enveloppe tout pour que useAuth() fonctionne dans toutes les pages
    <AuthProvider>
      <Routes>
        {/* Page de connexion — accessible sans être connecté */}
        <Route path="/login" element={<Login />} />

        {/* Routes protégées — imbriquées dans Layout (barre latérale + menu) */}
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>

          {/* index = route par défaut quand on est sur "/" */}
          <Route index element={<Dashboard />} />

          {/* Catalogue des pièces */}
          <Route path="pieces"     element={<Pieces />} />

          {/* Fiche d'une pièce (:id) — "new" pour créer une nouvelle pièce */}
          <Route path="pieces/:id" element={<PieceDetail />} />

          {/* Historique global des mouvements */}
          <Route path="mouvements" element={<Mouvements />} />

          {/* Gestion des utilisateurs — admin seulement */}
          <Route path="utilisateurs" element={<AdminRoute><Utilisateurs /></AdminRoute>} />

          {/* Paramètres (ateliers, marques) — admin seulement */}
          <Route path="parametres"   element={<AdminRoute><Parametres /></AdminRoute>} />
        </Route>

        {/* Toute URL inconnue redirige vers le tableau de bord */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

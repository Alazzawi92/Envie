import { useState, useEffect, useRef } from 'react';

// NavLink : comme <Link> mais ajoute automatiquement une classe "active" sur le lien courant
// Outlet : emplacement où React Router affiche la page correspondant à l'URL
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';

// Contexte d'auth pour accéder à l'utilisateur connecté et à la fonction logout
import { useAuth } from '../context/AuthContext';

// Hook générique GET (charge /api/pieces?alerte=1 pour les notifications)
import { useApi } from '../hooks/useApi';

// Modale de changement de mot de passe
import ChangePasswordModal from './ChangePasswordModal';

// Styles CSS Modules — chaque classe est scopée à ce composant
import styles from './Layout.module.css';

export default function Layout() {
  // Récupère l'utilisateur connecté et la fonction de déconnexion depuis le contexte
  const { user, logout } = useAuth();

  // Hook de navigation programmatique (rediriger après logout)
  const navigate = useNavigate();

  // Contrôle l'affichage de la modale de changement de mot de passe
  const [showPwd, setShowPwd] = useState(false);

  // Contrôle l'ouverture du panneau de notifications
  const [showNotifs, setShowNotifs] = useState(false);

  // Référence sur le conteneur de la cloche pour fermer le panneau au clic extérieur
  const bellRef = useRef(null);

  // Charge les pièces en alerte ou rupture (polling toutes les 60 s)
  const { data: alertes } = useApi('/pieces', { alerte: '1' });

  // Ferme le panneau si l'utilisateur clique en dehors
  useEffect(() => {
    const handler = e => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Déconnexion : efface le token + state, puis redirige vers /login
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className={styles.shell}>

      {/* ── Barre latérale ────────────────────────────────────────────────── */}
      <aside className={styles.sidebar}>

        {/* Logo de l'application */}
        <div className={styles.logo}>
          <img src="/envie-logo.png" alt="Envie" className={styles.logoImg} />
          <div className={styles.logoText}>
            <strong>StockEnvie</strong>
            <span>Envie 17</span>
          </div>
        </div>

        {/* Menu de navigation principal */}
        <nav className={styles.nav}>
          {/* NavLink ajoute styles.active si l'URL correspond */}
          <NavLink to="/" end className={({ isActive }) => isActive ? styles.active : ''}>
            Tableau de bord
          </NavLink>
          <NavLink to="/pieces"     className={({ isActive }) => isActive ? styles.active : ''}>
            Pièces
          </NavLink>
          <NavLink to="/mouvements" className={({ isActive }) => isActive ? styles.active : ''}>
            Mouvements
          </NavLink>

          {/* Ces liens n'apparaissent que pour les administrateurs */}
          {user?.role === 'admin' && (
            <>
              <NavLink to="/utilisateurs" className={({ isActive }) => isActive ? styles.active : ''}>
                Utilisateurs
              </NavLink>
              <NavLink to="/parametres"   className={({ isActive }) => isActive ? styles.active : ''}>
                Paramètres
              </NavLink>
            </>
          )}
        </nav>

        {/* Bloc utilisateur en bas de la barre latérale */}
        <div className={styles.userInfo}>
          {/* Nom et rôle de l'utilisateur connecté */}
          <span>{user?.prenom} {user?.nom}</span>
          <small>{user?.role}</small>

          {/* Bouton pour ouvrir la modale de changement de mot de passe */}
          <button
            className={`btn btn-secondary btn-sm ${styles.logoutBtn}`}
            onClick={() => setShowPwd(true)}
          >
            Mot de passe
          </button>

          {/* Bouton de déconnexion */}
          <button
            className={`btn btn-danger btn-sm ${styles.logoutBtn}`}
            onClick={handleLogout}
          >
            Déconnexion
          </button>
        </div>
      </aside>

      {/* ── Zone de contenu principale ────────────────────────────────────── */}
      <div className={styles.content}>

        {/* Barre du haut avec la cloche de notifications */}
        <div className={styles.topbar}>
          <div ref={bellRef} className={styles.bellWrapper}>

            {/* Bouton cloche — badge rouge si des pièces sont en alerte/rupture */}
            <button
              className={styles.bellBtn}
              onClick={() => setShowNotifs(v => !v)}
              aria-label="Notifications stock"
            >
              {/* Icône cloche SVG */}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              {/* Badge compteur — masqué si aucune alerte */}
              {alertes?.length > 0 && (
                <span className={styles.badge}>{alertes.length}</span>
              )}
            </button>

            {/* Panneau déroulant des pièces en alerte/rupture */}
            {showNotifs && (
              <div className={styles.notifPanel}>
                <div className={styles.notifHeader}>
                  Pièces en alerte / rupture
                </div>
                {!alertes?.length
                  ? <p className={styles.notifEmpty}>Aucune alerte</p>
                  : alertes.map(p => (
                    <Link
                      key={p.id}
                      to={`/pieces/${p.id}`}
                      className={styles.notifItem}
                      onClick={() => setShowNotifs(false)}
                    >
                      <span className={styles.notifCode}>{p.code_piece}</span>
                      <span className={styles.notifDesig}>{p.designation}</span>
                      {/* Badge état : rupture en rouge foncé, alerte en orange */}
                      <span className={`badge badge-${p.etat_stock}`}>{p.etat_stock}</span>
                    </Link>
                  ))
                }
              </div>
            )}
          </div>
        </div>

        {/* Page courante */}
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>

      {/* Modale de changement de mot de passe — affichée conditionnellement */}
      {showPwd && <ChangePasswordModal onClose={() => setShowPwd(false)} />}
    </div>
  );
}

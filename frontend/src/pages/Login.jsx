import { useState } from 'react';

// useNavigate : redirige l'utilisateur après connexion
import { useNavigate } from 'react-router-dom';

// Contexte d'auth : fournit la fonction login
import { useAuth } from '../context/AuthContext';

// Champ mot de passe avec bouton afficher/masquer
import PasswordInput from '../components/PasswordInput';

import styles from './Login.module.css';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  // Champs du formulaire
  const [form, setForm] = useState({ email: '', mot_de_passe: '' });

  // Message d'erreur en cas d'identifiants incorrects
  const [error, setError] = useState('');

  // true pendant l'appel API (désactive le bouton pour éviter les double-clics)
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault(); // empêche le rechargement de la page
    setError('');
    setLoading(true);
    try {
      // Appelle login() du contexte → POST /api/auth/login → stocke le token + user
      await login(form.email, form.mot_de_passe);

      // Connexion réussie → redirige vers le tableau de bord
      navigate('/');
    } catch (err) {
      // Affiche le message d'erreur du serveur (ex: "Identifiants incorrects")
      setError(err.response?.data?.message || 'Connexion impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
        <div className={styles.header}>
          <img src="/envie-logo.png" alt="Envie" className={styles.logoIcon} />
        </div>
      <div className={styles.card}>

        {/* En-tête avec logo et titre */}
        <div className={styles.header}>
          <h1>Gestion des stocks</h1>
          <p>Envie 17</p>
        </div>

        {/* Message d'erreur visible si la connexion échoue */}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email" type="email"
              autoFocus // focus automatique sur ce champ à l'ouverture
              required
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Mot de passe</label>
            <PasswordInput
              id="password" required
              value={form.mot_de_passe}
              onChange={e => setForm(f => ({ ...f, mot_de_passe: e.target.value }))}
            />
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={loading} // désactivé pendant la requête
          >
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}

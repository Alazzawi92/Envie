import { useState } from 'react';

import api from '../services/api';
import PasswordInput from './PasswordInput';

import styles from './ChangePasswordModal.module.css';

// ─────────────────────────────────────────────────────────────────────────────
// Modale de changement de mot de passe
// Accessible depuis le bas de la barre latérale pour tous les utilisateurs connectés
//
// Props :
//   onClose — fonction appelée pour fermer la modale
// ─────────────────────────────────────────────────────────────────────────────
export default function ChangePasswordModal({ onClose }) {
  // Les trois champs du formulaire
  const [form, setForm] = useState({
    ancien:  '',  // mot de passe actuel (vérifié côté serveur)
    nouveau: '',  // nouveau mot de passe
    confirm: '',  // confirmation du nouveau (vérifié côté client)
  });

  const [error, setError] = useState(''); // message d'erreur affiché en rouge
  const [ok,    setOk]    = useState(false); // true quand le changement a réussi
  const [busy,  setBusy]  = useState(false); // true pendant l'envoi (désactive le bouton)

  // Raccourci pour mettre à jour un seul champ du formulaire
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async e => {
    e.preventDefault(); // empêche le rechargement de la page
    setError('');

    // Validation côté client : les deux nouveaux mots de passe doivent correspondre
    if (form.nouveau !== form.confirm) {
      return setError('Les deux nouveaux mots de passe ne correspondent pas');
    }

    // Validation de la longueur minimale (même règle que côté serveur)
    if (form.nouveau.length < 8) {
      return setError('Le nouveau mot de passe doit contenir au moins 8 caractères');
    }

    setBusy(true);
    try {
      // Appel à PUT /api/auth/password
      // Le serveur vérifie l'ancien mot de passe et met à jour le hash bcrypt
      await api.put('/auth/password', {
        ancien_mot_de_passe:  form.ancien,
        nouveau_mot_de_passe: form.nouveau,
      });

      // Succès : affiche le message de confirmation
      setOk(true);
    } catch (e) {
      // Affiche le message d'erreur du serveur (ex: "Ancien mot de passe incorrect")
      setError(e.response?.data?.message || 'Erreur lors du changement');
    } finally {
      setBusy(false);
    }
  };

  return (
    // Cliquer sur l'overlay (fond sombre) ferme la modale
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>

        {/* En-tête avec titre et bouton de fermeture */}
        <div className={styles.header}>
          <h2>Changer mon mot de passe</h2>
          <button className={styles.close} onClick={onClose} aria-label="Fermer">×</button>
        </div>

        {/* Écran de succès — affiché après un changement réussi */}
        {ok ? (
          <div>
            <div className="alert alert-success">Mot de passe modifié avec succès.</div>
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              onClick={onClose}
            >
              Fermer
            </button>
          </div>

        ) : (
          /* Formulaire de changement */
          <form onSubmit={handleSubmit}>
            {/* Affichage de l'erreur éventuelle */}
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label htmlFor="ancien">Mot de passe actuel</label>
              <PasswordInput
                id="ancien" required autoFocus
                value={form.ancien}
                onChange={e => set('ancien', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="nouveau">Nouveau mot de passe</label>
              <PasswordInput
                id="nouveau" required
                value={form.nouveau}
                onChange={e => set('nouveau', e.target.value)}
              />
              <small style={{ color: '#6b7280', fontSize: 12 }}>8 caractères minimum</small>
            </div>

            <div className="form-group">
              <label htmlFor="confirm">Confirmer le nouveau mot de passe</label>
              <PasswordInput
                id="confirm" required
                value={form.confirm}
                onChange={e => set('confirm', e.target.value)}
              />
            </div>

            <div className={styles.actions}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Annuler
              </button>
              {/* Désactivé pendant l'envoi pour éviter les double-soumissions */}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Enregistrement…' : 'Modifier'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

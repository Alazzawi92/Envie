import { useState } from 'react';
import styles from './PasswordInput.module.css';

/**
 * Champ mot de passe avec bouton "afficher / masquer"
 *
 * Accepte les mêmes props qu'un <input> standard (value, onChange, required, etc.)
 * Usage :
 *   <PasswordInput value={form.pwd} onChange={e => set('pwd', e.target.value)} required />
 */
export default function PasswordInput({ id, ...props }) {
  // false = masqué (type="password"), true = visible (type="text")
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.wrapper}>
      <input
        id={id}
        // Bascule entre "password" (masqué) et "text" (visible) selon l'état
        type={visible ? 'text' : 'password'}
        className={styles.input}
        {...props} // transmet value, onChange, required, autoFocus, etc.
      />
      {/* Bouton toggle — œil ouvert ou barré selon l'état */}
      <button
        type="button" // important : ne pas soumettre le formulaire au clic
        className={styles.toggle}
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        tabIndex={-1} // exclu de la navigation clavier (le champ seul suffit)
      >
        {visible ? (
          // Œil barré — mot de passe visible, cliquer pour masquer
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
            <line x1="1" y1="1" x2="23" y2="23"/>
          </svg>
        ) : (
          // Œil ouvert — mot de passe masqué, cliquer pour afficher
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        )}
      </button>
    </div>
  );
}

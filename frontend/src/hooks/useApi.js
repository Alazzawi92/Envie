// Hooks React : useState pour stocker les données, useEffect pour déclencher le chargement,
// useCallback pour mémoriser la fonction de chargement
import { useState, useEffect, useCallback } from 'react';

// Instance axios configurée avec le token JWT
import api from '../services/api';

// ─────────────────────────────────────────────────────────────────────────────
// Hook générique pour les requêtes GET
//
// Usage :
//   const { data, loading, error, reload } = useApi('/ateliers');
//   const { data } = useApi('/pieces', { atelier_id: 2 });
//
// @param {string} url    - chemin de l'API (ex: '/pieces')
// @param {object} params - paramètres de filtrage optionnels (query string)
// @returns {{ data, loading, error, reload }}
// ─────────────────────────────────────────────────────────────────────────────
export function useApi(url, params = {}) {
  // data    : les données retournées par l'API (null avant le premier chargement)
  const [data,    setData]    = useState(null);

  // loading : true pendant la requête, false quand terminée
  const [loading, setLoading] = useState(true);

  // error   : message d'erreur si la requête échoue, null sinon
  const [error,   setError]   = useState(null);

  // Sérialisation de l'URL + paramètres en clé unique
  // Quand url ou params changent, useEffect re-déclenche le chargement
  const key = JSON.stringify({ url, params });

  // useCallback mémorise la fonction load pour éviter une boucle infinie dans useEffect
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Requête GET avec les paramètres passés en query string
      const { data: res } = await api.get(url, { params });
      setData(res);
    } catch (e) {
      // Affiche le message d'erreur du serveur, ou un message générique
      setError(e.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]); // se recréé uniquement si url ou params changent

  // Déclenche le chargement au montage du composant et à chaque changement de `load`
  useEffect(() => { load(); }, [load]);

  // reload : fonction exposée pour forcer un rechargement manuel (ex: après une création)
  return { data, loading, error, reload: load };
}

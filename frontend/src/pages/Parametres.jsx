import { useState } from 'react';
import api from '../services/api';
import { useApi } from '../hooks/useApi';

// ─────────────────────────────────────────────────────────────────────────────
// Composant générique pour gérer une liste (ateliers ou marques)
// Réutilisé deux fois dans la page Paramètres pour éviter la duplication de code
//
// Props :
//   title     — titre affiché (ex: "Ateliers")
//   endpoint  — chemin API (ex: "ateliers" → GET/POST/DELETE /api/ateliers)
//   nameField — nom du champ contenant le libellé (ex: "nom")
// ─────────────────────────────────────────────────────────────────────────────
const PAGE_SIZE = 5;

function ListeEditor({ title, endpoint, nameField = 'nom' }) {
  const { data, loading, error, reload } = useApi(`/${endpoint}`);

  const [nom,  setNom]  = useState('');
  const [msg,  setMsg]  = useState('');
  const [err,  setErr]  = useState('');
  const [page, setPage] = useState(1); // page courante (commence à 1)

  const total      = data?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Tranche visible
  const items = data?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) ?? [];

  const create = async e => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.post(`/${endpoint}`, { [nameField]: nom.trim() });
      setNom('');
      reload();
      setMsg('Ajouté');
      // Aller à la dernière page pour voir l'élément ajouté
      setPage(Math.ceil((total + 1) / PAGE_SIZE));
    } catch (e) {
      setErr(e.response?.data?.message || 'Erreur');
    }
  };

  const remove = async id => {
    if (!window.confirm('Supprimer ?')) return;
    setMsg(''); setErr('');
    try {
      await api.delete(`/${endpoint}/${id}`);
      reload();
      // Si la page courante est vide après suppression, reculer d'une page
      if (items.length === 1 && page > 1) setPage(p => p - 1);
    } catch (e) {
      setErr(e.response?.data?.message || 'Impossible de supprimer');
    }
  };

  return (
    <div className="card">
      <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>{title}</h2>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      <form onSubmit={create} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          required
          placeholder={`Nouveau ${title.toLowerCase().replace(/s$/, '')}`}
          value={nom}
          onChange={e => setNom(e.target.value)}
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary btn-sm">Ajouter</button>
      </form>

      {loading && <p>Chargement…</p>}
      {error   && <div className="alert alert-error">{error}</div>}

      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4, minHeight: 170 }}>
        {items.map(item => (
          <li key={item.id} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '6px 0', borderBottom: '1px solid #f1f5f9',
          }}>
            <span>{item[nameField]}</span>
            <button className="btn btn-danger btn-sm" onClick={() => remove(item.id)}>✕</button>
          </li>
        ))}
      </ul>

      {/* Pagination — masquée si tout tient en une page */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, fontSize: 13 }}>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
          >‹ Préc.</button>
          <span style={{ color: '#6b7280' }}>{page} / {totalPages} ({total})</span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page === totalPages}
            onClick={() => setPage(p => p + 1)}
          >Suiv. ›</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page Paramètres — admin seulement
// Permet de gérer les listes de référence : ateliers et marques
// ─────────────────────────────────────────────────────────────────────────────
export default function Parametres() {
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Paramètres</h1>
      {/* Deux colonnes côte à côte */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <ListeEditor title="Ateliers"  endpoint="ateliers"  />
        <ListeEditor title="Marques"   endpoint="marques"   />
        <ListeEditor title="Salariés"  endpoint="salaries"  />
      </div>
    </div>
  );
}

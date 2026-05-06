import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { exportCsv } from '../services/exportCsv';
import styles from './Pieces.module.css';

export default function Pieces() {
  const { user }   = useAuth();
  const isAdmin    = user?.role === 'admin';
  const navigate   = useNavigate();

  const { data: ateliers } = useApi('/ateliers');
  const { data: marques  } = useApi('/marques');

  const [filters, setFilters] = useState({
    search:     '',
    atelier_id: '',
    marque_id:  '',
    etat_stock: '',
  });

  const hasFilters = filters.search || filters.atelier_id || filters.marque_id || filters.etat_stock;
  const resetFilters = () => setFilters({ search: '', atelier_id: '', marque_id: '', etat_stock: '' });

  // Tri : colonne active + direction
  const [sort, setSort] = useState({ col: 'designation', dir: 'asc' });

  const [pieces,  setPieces]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const params = {};
      if (filters.search)     params.search     = filters.search;
      if (filters.atelier_id) params.atelier_id = filters.atelier_id;
      if (filters.marque_id)  params.marque_id  = filters.marque_id;
      if (filters.etat_stock) params.etat_stock = filters.etat_stock;
      const { data } = await api.get('/pieces', { params });
      setPieces(data);
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filters]);

  // ── Tri côté client ────────────────────────────────────────────────────────
  const sortedPieces = useMemo(() => {
    const { col, dir } = sort;
    return [...pieces].sort((a, b) => {
      let va = a[col], vb = b[col];
      // Valeurs nulles toujours en dernier
      if (va == null) return 1;
      if (vb == null) return -1;
      // Comparaison numérique ou alphabétique selon le type
      const cmp = typeof va === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'fr', { sensitivity: 'base' });
      return dir === 'asc' ? cmp : -cmp;
    });
  }, [pieces, sort]);

  // Clic sur un en-tête : même colonne → inverse la direction, nouvelle colonne → asc
  const handleSort = col => {
    setSort(s => s.col === col
      ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' }
      : { col, dir: 'asc' }
    );
  };

  // Indicateur visuel ▲▼ dans l'en-tête actif
  const arrow = col => {
    if (sort.col !== col) return <span style={{ color: '#d1d5db', marginLeft: 4 }}>↕</span>;
    return <span style={{ color: '#2563eb', marginLeft: 4 }}>{sort.dir === 'asc' ? '▲' : '▼'}</span>;
  };

  // Style d'en-tête cliquable
  const thStyle = { cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' };

  // ── Export CSV ────────────────────────────────────────────────────────────
  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10);
    exportCsv(
      `pieces_${date}`,
      ['Code', 'Désignation', 'Réf. fournisseur', 'Atelier', 'Marque',
       'Stock neuf', 'Stock occasion', 'Stock total', 'Stock mini',
       'Prix neuf (€)', 'Prix occasion (€)', 'Valeur stock (€)', 'État'],
      sortedPieces.map(p => [
        p.code_piece, p.designation, p.reference_fournisseur,
        p.atelier_nom, p.marque_nom,
        p.stock_neuf, p.stock_occasion, p.stock_total, p.stock_mini,
        p.prix_neuf, p.prix_occasion, p.valeur_stock,
        p.etat_stock,
      ])
    );
  };

  // ── Suppression ───────────────────────────────────────────────────────────
  const handleDelete = async id => {
    if (!window.confirm('Supprimer cette pièce ?')) return;
    try {
      await api.delete(`/pieces/${id}`);
      setPieces(ps => ps.filter(p => p.id !== id));
    } catch (e) {
      alert(e.response?.data?.message || 'Erreur lors de la suppression');
    }
  };

  return (
    <div>
      {/* ── Barre du haut ──────────────────────────────────────────────────── */}
      <div className={styles.topBar}>
        <h1 className={styles.title}>Pièces détachées</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={handleExport} disabled={pieces.length === 0}>
            ↓ Export CSV
          </button>
          <Link to="/pieces/new" className="btn btn-primary">+ Nouvelle pièce</Link>
        </div>
      </div>

      {/* ── Filtres ────────────────────────────────────────────────────────── */}
      <div className={`card ${styles.filters}`}>
        <input
          type="search"
          placeholder="Rechercher (code, désignation, référence…)"
          value={filters.search}
          onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
          style={{ maxWidth: 300 }}
        />
        <select
          value={filters.atelier_id}
          onChange={e => setFilters(f => ({ ...f, atelier_id: e.target.value }))}
          style={{ width: 150 }}
        >
          <option value="">Tous les ateliers</option>
          {ateliers?.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
        </select>
        <select
          value={filters.marque_id}
          onChange={e => setFilters(f => ({ ...f, marque_id: e.target.value }))}
          style={{ width: 150 }}
        >
          <option value="">Toutes les marques</option>
          {marques?.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
        </select>
        <select
          value={filters.etat_stock}
          onChange={e => setFilters(f => ({ ...f, etat_stock: e.target.value }))}
          style={{ width: 150 }}
        >
          <option value="">Tous les stocks</option>
          <option value="rupture">🔴 Rupture (stock = 0)</option>
          <option value="alerte">🟠 Alerte (stock ≤ mini)</option>
          <option value="disponible">🟢 Disponible (stock &gt; mini)</option>
        </select>
        {hasFilters && (
          <button className="btn btn-secondary btn-sm" onClick={resetFilters}>
            ✕ Effacer
          </button>
        )}
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p>Chargement…</p>}

      {/* ── Tableau ────────────────────────────────────────────────────────── */}
      {!loading && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {/* Cliquer sur un en-tête trie par cette colonne */}
                  <th style={thStyle} onClick={() => handleSort('code_piece')}>
                    Code{arrow('code_piece')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('designation')}>
                    Désignation{arrow('designation')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('atelier_nom')}>
                    Atelier{arrow('atelier_nom')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('marque_nom')}>
                    Marque{arrow('marque_nom')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('stock_neuf')}>
                    Stock N{arrow('stock_neuf')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('stock_occasion')}>
                    Stock O{arrow('stock_occasion')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('stock_mini')}>
                    Mini{arrow('stock_mini')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('updated_at')}>
                    Modifié{arrow('updated_at')}
                  </th>
                  <th style={thStyle} onClick={() => handleSort('etat_stock')}>
                    État{arrow('etat_stock')}
                  </th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sortedPieces.length === 0
                  ? <tr>
                      <td colSpan={10} style={{ color: '#9ca3af', textAlign: 'center' }}>
                        Aucune pièce trouvée
                      </td>
                    </tr>
                  : sortedPieces.map(p => (
                    <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/pieces/${p.id}`)}>
                      <td>{p.code_piece}</td>
                      <td>{p.designation}</td>
                      <td>{p.atelier_nom}</td>
                      <td>{p.marque_nom || '—'}</td>
                      <td>{p.stock_neuf}</td>
                      <td>{p.stock_occasion}</td>
                      <td>{p.stock_mini}</td>
                      <td style={{ fontSize: 12, color: '#6b7280' }}>
                        {new Date(p.updated_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td>
                        <span className={`badge badge-${p.etat_stock}`}>{p.etat_stock}</span>
                      </td>
                      {isAdmin && (
                        <td style={{ whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(p.id)}
                          >
                            Suppr.
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 8, color: '#6b7280', fontSize: 12 }}>{sortedPieces.length} pièce(s)</div>
        </div>
      )}
    </div>
  );
}

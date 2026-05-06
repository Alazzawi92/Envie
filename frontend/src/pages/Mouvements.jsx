import { useState, useEffect } from 'react';
import api from '../services/api';
import { useApi } from '../hooks/useApi';
import { Link } from 'react-router-dom';
import { exportCsv } from '../services/exportCsv';
import MouvementDetailModal from '../components/MouvementDetailModal';

export default function Mouvements() {
  // Chargement de la liste des ateliers pour le filtre
  const { data: ateliers } = useApi('/ateliers');

  // Liste des mouvements affichés
  const [mouvements, setMvts]   = useState([]);
  const [loading,    setLoading] = useState(true);
  const [error,      setError]   = useState('');

  // Filtres
  const [atelier_id,     setAtelier]  = useState('');
  const [utilisateur_id, setUser]     = useState('');
  const [date_debut,     setDateDeb]  = useState('');
  const [date_fin,       setDateFin]  = useState('');

  // Liste des utilisateurs ayant fait des mouvements (pour le sélecteur)
  const [utilisateurs, setUtilisateurs] = useState([]);

  // Mouvement sélectionné pour la modale de détail
  const [selected, setSelected] = useState(null);

  // Pagination : offset = index du premier élément affiché
  const [offset, setOffset] = useState(0);
  const LIMIT = 50; // nombre de mouvements par page

  // ── Chargement de la liste des utilisateurs (une seule fois) ─────────────
  useEffect(() => {
    api.get('/mouvements/utilisateurs')
      .then(r => setUtilisateurs(r.data))
      .catch(() => {});
  }, []);

  // ── Chargement des mouvements ─────────────────────────────────────────────
  const load = async (off = 0) => {
    setLoading(true); setError('');
    try {
      const params = { limit: LIMIT, offset: off };
      if (atelier_id)     params.atelier_id     = atelier_id;
      if (utilisateur_id) params.utilisateur_id = utilisateur_id;
      if (date_debut)     params.date_debut     = date_debut;
      if (date_fin)       params.date_fin       = date_fin;
      const { data } = await api.get('/mouvements', { params });
      setMvts(data);
      setOffset(off);
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  // Recharge depuis le début quand un filtre change
  useEffect(() => { load(0); }, [atelier_id, utilisateur_id, date_debut, date_fin]);

  // ── Export CSV ─────────────────────────────────────────────────────────────
  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10); // format YYYY-MM-DD
    exportCsv(
      `mouvements_${date}`,
      // Colonnes du fichier CSV
      ['Date', 'Code pièce', 'Désignation', 'Utilisateur',
       'Entrée neuf', 'Entrée occasion', 'Sortie neuf', 'Sortie occasion',
       'Provenance modèle', 'Provenance N° série', 'Provenance marque',
       'Destination modèle', 'Destination N° série', 'Destination marque',
       'Atelier demandeur', 'Commentaire'],
      // Une ligne par mouvement
      mouvements.map(m => [
        new Date(m.date_mouvement).toLocaleString('fr-FR'),
        m.code_piece, m.designation, m.utilisateur_nom,
        m.qte_entree_neuf || 0, m.qte_entree_occasion || 0,
        m.qte_sortie_neuf || 0, m.qte_sortie_occasion || 0,
        m.provenance_modele, m.provenance_num_serie, m.provenance_marque,
        m.destination_modele, m.destination_num_serie, m.destination_marque,
        m.atelier_demandeur_nom, m.commentaire,
      ])
    );
  };

  return (
    <div>
      {/* En-tête avec titre et bouton export */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Mouvements de stock</h1>
        {/* Désactivé s'il n'y a rien à exporter */}
        <button className="btn btn-secondary" onClick={handleExport} disabled={mouvements.length === 0}>
          ↓ Export CSV
        </button>
      </div>

      {/* ── Filtres ─────────────────────────────────────────────────────────── */}
      <div className="card" style={{ display: 'flex', gap: 12, marginBottom: 16, padding: '14px 16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Atelier</label>
          <select value={atelier_id} onChange={e => setAtelier(e.target.value)} style={{ width: 160 }}>
            <option value="">Tous</option>
            {ateliers?.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Utilisateur</label>
          <select value={utilisateur_id} onChange={e => setUser(e.target.value)} style={{ width: 180 }}>
            <option value="">Tous</option>
            {utilisateurs.map(u => <option key={u.id} value={u.id}>{u.nom}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Du</label>
          <input type="date" value={date_debut} onChange={e => setDateDeb(e.target.value)} style={{ width: 150 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Au</label>
          <input type="date" value={date_fin} onChange={e => setDateFin(e.target.value)} style={{ width: 150 }} />
        </div>

        {/* Bouton reset — visible seulement si au moins un filtre est actif */}
        {(atelier_id || utilisateur_id || date_debut || date_fin) && (
          <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-end' }}
            onClick={() => { setAtelier(''); setUser(''); setDateDeb(''); setDateFin(''); }}>
            ✕ Effacer
          </button>
        )}

      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p>Chargement…</p>}

      {/* Modale de détail d'un mouvement */}
      <MouvementDetailModal mvt={selected} onClose={() => setSelected(null)} />

      {!loading && (
        <>
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Pièce</th>
                    <th>Utilisateur</th>
                    <th>Entrée N</th>  {/* N = Neuf */}
                    <th>Entrée O</th>  {/* O = Occasion */}
                    <th>Sortie N</th>
                    <th>Sortie O</th>
                    <th>Destination</th>
                    <th>Commentaire</th>
                  </tr>
                </thead>
                <tbody>
                  {mouvements.length === 0
                    ? <tr><td colSpan={9} style={{ color: '#9ca3af', textAlign: 'center' }}>Aucun mouvement</td></tr>
                    : mouvements.map(m => (
                      <tr key={m.id}
                        onClick={() => setSelected(m)}
                        style={{ cursor: 'pointer' }}
                        title="Cliquer pour voir les détails"
                      >
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {new Date(m.date_mouvement).toLocaleString('fr-FR')}
                        </td>
                        <td>
                          {/* Clic sur la pièce ne propage pas vers la ligne */}
                          <Link to={`/pieces/${m.piece_id}`}
                            onClick={e => e.stopPropagation()}>
                            {m.code_piece}<br />
                            <small style={{ color: '#6b7280' }}>{m.designation}</small>
                          </Link>
                        </td>
                        <td>{m.utilisateur_nom}</td>
                        {/* Quantités en vert pour les entrées */}
                        <td style={{ color: '#059669', fontWeight: m.qte_entree_neuf ? 600 : undefined }}>
                          {m.qte_entree_neuf || ''}
                        </td>
                        <td style={{ color: '#059669', fontWeight: m.qte_entree_occasion ? 600 : undefined }}>
                          {m.qte_entree_occasion || ''}
                        </td>
                        {/* Quantités en rouge pour les sorties */}
                        <td style={{ color: '#dc2626', fontWeight: m.qte_sortie_neuf ? 600 : undefined }}>
                          {m.qte_sortie_neuf || ''}
                        </td>
                        <td style={{ color: '#dc2626', fontWeight: m.qte_sortie_occasion ? 600 : undefined }}>
                          {m.qte_sortie_occasion || ''}
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {/* Priorité : destinataire personne > appareil destination > atelier > — */}
                          {m.destinataire_nom
                            || (m.destination_modele
                                ? `${m.destination_marque || ''} ${m.destination_modele}`.trim()
                                : null)
                            || m.atelier_demandeur_nom
                            || '—'}
                        </td>
                        <td style={{ fontSize: 12, maxWidth: 160 }}>{m.commentaire || '—'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Pagination ────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {/* Précédent — désactivé sur la première page */}
            <button className="btn btn-secondary btn-sm"
              disabled={offset === 0}
              onClick={() => load(offset - LIMIT)}>
              ← Précédent
            </button>
            {/* Suivant — désactivé si on a reçu moins de LIMIT résultats (dernière page) */}
            <button className="btn btn-secondary btn-sm"
              disabled={mouvements.length < LIMIT}
              onClick={() => load(offset + LIMIT)}>
              Suivant →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

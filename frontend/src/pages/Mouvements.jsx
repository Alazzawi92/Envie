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

  // Filtre par atelier (vide = tous les ateliers)
  const [atelier_id, setAtelier] = useState('');

  // Mouvement sélectionné pour la modale de détail
  const [selected, setSelected] = useState(null);

  // Pagination : offset = index du premier élément affiché
  const [offset, setOffset] = useState(0);
  const LIMIT = 50; // nombre de mouvements par page

  // ── Chargement des mouvements ─────────────────────────────────────────────
  const load = async (off = 0) => {
    setLoading(true); setError('');
    try {
      const params = { limit: LIMIT, offset: off };
      // Ajoute le filtre atelier si sélectionné
      if (atelier_id) params.atelier_id = atelier_id;
      const { data } = await api.get('/mouvements', { params });
      setMvts(data);
      setOffset(off); // mémorise l'offset courant pour la pagination
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  // Recharge depuis le début quand le filtre atelier change
  useEffect(() => { load(0); }, [atelier_id]);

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

      {/* Filtre par atelier */}
      <div className="card" style={{ display: 'flex', gap: 12, marginBottom: 16, padding: '14px 16px' }}>
        <select value={atelier_id} onChange={e => setAtelier(e.target.value)} style={{ width: 200 }}>
          <option value="">Tous les ateliers</option>
          {ateliers?.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
        </select>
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

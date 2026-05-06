// Hook GET générique pour charger les données du dashboard
import { useApi } from '../hooks/useApi';

// Link pour les liens cliquables vers les fiches pièces
import { Link } from 'react-router-dom';

import { exportCsv } from '../services/exportCsv';
import styles from './Dashboard.module.css';

// ── Composant carte de statistique ───────────────────────────────────────────
// Affiche un chiffre clé avec un label et une barre colorée en haut
function StatCard({ label, value, color }) {
  return (
    // borderTop coloré = indicateur visuel (bleu=total, vert=stock, orange=alerte, rouge=rupture)
    <div className={`card ${styles.statCard}`} style={{ borderTop: `4px solid ${color}` }}>
      <div className={styles.statValue}>{value ?? '—'}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}

export default function Dashboard() {
  // Chargement de toutes les données du tableau de bord en une seule requête
  const { data, loading, error } = useApi('/dashboard');

  // Pendant le chargement ou en cas d'erreur
  if (loading) return <p>Chargement…</p>;
  if (error)   return <div className="alert alert-error">{error}</div>;

  // Déstructuration des 4 sections retournées par l'API
  const { totaux, par_atelier, derniers_mouvements, dernieres_modifications } = data;

  const date = new Date().toISOString().slice(0, 10);

  const exportAteliers = () => exportCsv(
    `stocks_atelier_${date}`,
    ['Atelier', 'Pièces', 'Stock total', 'Alertes'],
    par_atelier.map(a => [a.nom, a.nb_pieces, a.stock_total ?? 0, a.nb_alertes])
  );

  const exportMouvements = () => exportCsv(
    `derniers_mouvements_${date}`,
    ['Date', 'Code pièce', 'Désignation', 'Utilisateur', 'Entrée N', 'Entrée O', 'Sortie N', 'Sortie O'],
    derniers_mouvements.map(m => [
      new Date(m.date_mouvement).toLocaleString('fr-FR'),
      m.code_piece, m.designation, m.utilisateur,
      m.qte_entree_neuf, m.qte_entree_occasion,
      m.qte_sortie_neuf, m.qte_sortie_occasion,
    ])
  );

  const exportModifications = () => exportCsv(
    `modifications_fiches_${date}`,
    ['Date', 'Code pièce', 'Désignation', 'Utilisateur', 'Champ', 'Ancienne valeur', 'Nouvelle valeur'],
    (dernieres_modifications || []).map(h => [
      new Date(h.date_modif).toLocaleString('fr-FR'),
      h.code_piece, h.designation, h.utilisateur,
      h.champ, h.ancienne_valeur, h.nouvelle_valeur,
    ])
  );

  return (
    <div>
      <h1 className={styles.title}>Tableau de bord</h1>

      {/* ── Statistiques globales ─────────────────────────────────────────── */}
      <div className={styles.statsGrid}>
        <StatCard label="Pièces cataloguées" value={totaux.total_pieces}   color="#2563eb" />
        <StatCard label="Unités en stock"     value={totaux.total_stock}    color="#10b981" />
        <StatCard label="Alertes de stock"    value={totaux.pieces_alerte}  color="#f59e0b" />
        <StatCard label="Ruptures de stock"   value={totaux.pieces_rupture} color="#ef4444" />
        <StatCard
          label="Valeur du stock"
          // Formatage en euros avec séparateur de milliers français (ex: 1 234,56 €)
          value={totaux.valeur_totale != null
            ? `${Number(totaux.valeur_totale).toLocaleString('fr-FR')} €`
            : '—'}
          color="#8b5cf6"
        />
      </div>

      {/* ── Stocks par atelier ───────────────────────────────────────────── */}
      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14}}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Stocks par atelier</h2>
          <button style={{background:'green' , color:'white'}} className="btn btn-secondary btn-sm"   onClick={exportAteliers}>↓ Export CSV</button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Atelier</th><th>Pièces</th><th>Stock total</th><th>Alertes</th>
              </tr>
            </thead>
            <tbody>
              {par_atelier.map(a => (
                <tr key={a.id}>
                  <td>{a.nom}</td>
                  <td>{a.nb_pieces}</td>
                  <td>{a.stock_total ?? 0}</td>
                  <td>
                    {a.nb_alertes > 0
                      ? <span className="badge badge-alerte">{a.nb_alertes}</span>
                      : <span className="badge badge-disponible">OK</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 10 derniers mouvements ────────────────────────────────────────── */}
      <div className="card" style={{ marginTop: 24}}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Derniers mouvements</h2>
          <button style={{background:'green' , color:'white'}} className="btn btn-secondary btn-sm" onClick={exportMouvements}>↓ Export CSV</button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Pièce</th><th>Utilisateur</th>
                {/* N = neuf, O = occasion */}
                <th>Entrée N</th><th>Entrée O</th><th>Sortie N</th><th>Sortie O</th>
              </tr>
            </thead>
            <tbody>
              {derniers_mouvements.map(m => (
                <tr key={m.id}>
                  {/* Formatage de la date en français (ex: 15/01/2024 à 14:32:05) */}
                  <td>{new Date(m.date_mouvement).toLocaleString('fr-FR')}</td>
                  <td>
                    <Link to={`/pieces/${m.piece_id}`}>
                      {m.code_piece} — {m.designation}
                    </Link>
                  </td>
                  <td>{m.utilisateur}</td>
                  {/* Cellules vides si la quantité est 0 (plus lisible qu'afficher 0) */}
                  <td>{m.qte_entree_neuf     || ''}</td>
                  <td>{m.qte_entree_occasion || ''}</td>
                  <td>{m.qte_sortie_neuf     || ''}</td>
                  <td>{m.qte_sortie_occasion || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 10 dernières modifications de fiches ─────────────────────────── */}
      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>Dernières modifications de fiches</h2>
          <button style={{background:'green' , color:'white'}} className="btn btn-secondary btn-sm" onClick={exportModifications}>↓ Export CSV</button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Pièce</th><th>Utilisateur</th>
                <th>Champ</th><th>Ancienne valeur</th><th>Nouvelle valeur</th>
              </tr>
            </thead>
            <tbody>
              {!dernieres_modifications?.length
                ? <tr>
                    <td colSpan={6} style={{ color: '#9ca3af', textAlign: 'center' }}>
                      Aucune modification enregistrée
                    </td>
                  </tr>
                : dernieres_modifications.map(h => (
                  <tr key={h.id}>
                    <td>{new Date(h.date_modif).toLocaleString('fr-FR')}</td>
                    <td>
                      <Link to={`/pieces/${h.piece_id}`}>
                        {h.code_piece} — {h.designation}
                      </Link>
                    </td>
                    <td>{h.utilisateur}</td>
                    <td>{h.champ}</td>
                    <td style={{ color: '#dc2626' }}>{h.ancienne_valeur ?? '—'}</td>
                    <td style={{ color: '#16a34a' }}>{h.nouvelle_valeur ?? '—'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

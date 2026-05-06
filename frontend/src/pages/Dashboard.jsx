import { useApi } from '../hooks/useApi';
import { Link } from 'react-router-dom';
import { exportCsv } from '../services/exportCsv';
import styles from './Dashboard.module.css';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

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
  const { totaux, par_atelier, derniers_mouvements, dernieres_modifications, evolution, top_sorties } = data;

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

      {/* ── Graphiques ───────────────────────────────────────────────────── */}
      <div className={styles.chartsRow}>

        {/* Évolution des mouvements sur 30 jours */}
        <div className="card" style={{ flex: 2, minWidth: 0 }}>
          <h2 className={styles.sectionTitle}>Mouvements — 30 derniers jours</h2>
          {evolution?.length === 0
            ? <p style={{ color: '#9ca3af', fontSize: 14 }}>Aucun mouvement sur cette période.</p>
            : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={evolution.map(e => ({
                  jour: new Date(e.jour).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
                  Entrées: Number(e.entrees),
                  Sorties: Number(e.sorties),
                }))} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="jour" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Entrées" fill="#10b981" radius={[3,3,0,0]} />
                  <Bar dataKey="Sorties" fill="#ef4444" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )
          }
        </div>

        {/* Top 10 pièces les plus sorties */}
        <div className="card" style={{ flex: 1, minWidth: 0 }}>
          <h2 className={styles.sectionTitle}>Top pièces sorties (30j)</h2>
          {top_sorties?.length === 0
            ? <p style={{ color: '#9ca3af', fontSize: 14 }}>Aucune sortie sur cette période.</p>
            : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  layout="vertical"
                  data={top_sorties.map(p => ({
                    nom: p.code_piece,
                    title: p.designation,
                    Sorties: Number(p.total_sorties),
                  }))}
                  margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis dataKey="nom" type="category" tick={{ fontSize: 11 }} width={64} />
                  <Tooltip formatter={(v, n, props) => [v, props.payload.title]} />
                  <Bar dataKey="Sorties" fill="#2563eb" radius={[0,3,3,0]} />
                </BarChart>
              </ResponsiveContainer>
            )
          }
        </div>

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

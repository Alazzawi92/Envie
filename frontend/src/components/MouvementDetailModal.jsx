import { Link } from 'react-router-dom';
import styles from './MouvementDetailModal.module.css';

const TYPE_SORTIE_LABELS = {
  atelier:      'Vers atelier',
  vente_client: 'Vente client',
  pret:         'Prêt',
  garantie:     'Garantie',
  destruction:  'Destruction',
};

export default function MouvementDetailModal({ mvt, onClose }) {
  if (!mvt) return null;

  const isEntree = (mvt.qte_entree_neuf || 0) + (mvt.qte_entree_occasion || 0) > 0;
  const isSortie = (mvt.qte_sortie_neuf  || 0) + (mvt.qte_sortie_occasion  || 0) > 0;

  // Blocs de quantité à afficher (on n'affiche que les > 0)
  const qtes = [
    mvt.qte_entree_neuf     > 0 && { num: mvt.qte_entree_neuf,     label: 'Entrée neuf',     type: 'entree' },
    mvt.qte_entree_occasion > 0 && { num: mvt.qte_entree_occasion,  label: 'Entrée occasion', type: 'entree' },
    mvt.qte_sortie_neuf     > 0 && { num: mvt.qte_sortie_neuf,     label: 'Sortie neuf',     type: 'sortie' },
    mvt.qte_sortie_occasion > 0 && { num: mvt.qte_sortie_occasion,  label: 'Sortie occasion', type: 'sortie' },
  ].filter(Boolean);

  const hasProvenance = mvt.provenance_modele || mvt.provenance_num_serie || mvt.provenance_marque || mvt.provenance_autre;
  const hasDestination = mvt.destination_modele || mvt.destination_num_serie || mvt.destination_marque;
  const hasClientInfo  = mvt.sortie_nom_client || mvt.sortie_tel_client || mvt.sortie_num_dossier || mvt.sortie_num_fap;

  return (
    <div className={styles.overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modal}>

        {/* ── En-tête ───────────────────────────────────────────────────────── */}
        <div className={styles.header}>
          <div>
            <h2>Détails du mouvement #{mvt.id}</h2>
            <div className={styles.date}>
              {new Date(mvt.date_mouvement).toLocaleString('fr-FR', {
                day: '2-digit', month: 'long', year: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}
            </div>
          </div>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        {/* ── Pièce & utilisateur ───────────────────────────────────────────── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Pièce</div>
          <div className={styles.row}>
            <span className={styles.label}>Code</span>
            <Link className={styles.pieceLink} to={`/pieces/${mvt.piece_id}`} onClick={onClose}>
              {mvt.code_piece}
            </Link>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Désignation</span>
            <span className={styles.value}>{mvt.designation}</span>
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Saisi par</span>
            <span className={styles.value}>{mvt.utilisateur_nom}</span>
          </div>
        </div>

        {/* ── Quantités ─────────────────────────────────────────────────────── */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            Mouvement&nbsp;
            {isEntree && <span className={`${styles.badge} ${styles.badgeEntree}`}>Entrée</span>}
            {isSortie && <span className={`${styles.badge} ${styles.badgeSortie}`}>Sortie</span>}
          </div>
          <div className={styles.qteGrid}>
            {qtes.map((q, i) => (
              <div key={i} className={`${styles.qteBox} ${q.type === 'entree' ? styles.qteBoxEntree : styles.qteBoxSortie}`}>
                <div className={`${styles.qteNum} ${q.type === 'entree' ? styles.qteNumEntree : styles.qteNumSortie}`}>
                  {q.type === 'entree' ? '+' : '-'}{q.num}
                </div>
                <div className={styles.qteType}>{q.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Contexte de la sortie ─────────────────────────────────────────── */}
        {isSortie && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Contexte de la sortie</div>
            {mvt.type_sortie && (
              <div className={styles.row}>
                <span className={styles.label}>Type</span>
                <span className={styles.value}>{TYPE_SORTIE_LABELS[mvt.type_sortie] || mvt.type_sortie}</span>
              </div>
            )}
            {mvt.atelier_demandeur_nom && (
              <div className={styles.row}>
                <span className={styles.label}>Atelier</span>
                <span className={styles.value}>{mvt.atelier_demandeur_nom}</span>
              </div>
            )}
            {mvt.sortie_demandeur && (
              <div className={styles.row}>
                <span className={styles.label}>Demandeur</span>
                <span className={styles.value}>{mvt.sortie_demandeur}</span>
              </div>
            )}
            {mvt.destinataire_nom && (
              <div className={styles.row}>
                <span className={styles.label}>Destinataire</span>
                <span className={styles.value}>{mvt.destinataire_nom}</span>
              </div>
            )}
            {hasClientInfo && (
              <>
                {mvt.sortie_nom_client && (
                  <div className={styles.row}>
                    <span className={styles.label}>Client</span>
                    <span className={styles.value}>{mvt.sortie_nom_client}</span>
                  </div>
                )}
                {mvt.sortie_tel_client && (
                  <div className={styles.row}>
                    <span className={styles.label}>Téléphone</span>
                    <span className={styles.value}>{mvt.sortie_tel_client}</span>
                  </div>
                )}
                {mvt.sortie_num_dossier && (
                  <div className={styles.row}>
                    <span className={styles.label}>N° dossier</span>
                    <span className={styles.value}>{mvt.sortie_num_dossier}</span>
                  </div>
                )}
                {mvt.sortie_num_fap && (
                  <div className={styles.row}>
                    <span className={styles.label}>N° FAP</span>
                    <span className={styles.value}>{mvt.sortie_num_fap}</span>
                  </div>
                )}
              </>
            )}
            {hasDestination && (
              <>
                {mvt.destination_marque && (
                  <div className={styles.row}>
                    <span className={styles.label}>Marque appareil</span>
                    <span className={styles.value}>{mvt.destination_marque}</span>
                  </div>
                )}
                {mvt.destination_modele && (
                  <div className={styles.row}>
                    <span className={styles.label}>Modèle appareil</span>
                    <span className={styles.value}>{mvt.destination_modele}</span>
                  </div>
                )}
                {mvt.destination_num_serie && (
                  <div className={styles.row}>
                    <span className={styles.label}>N° de série</span>
                    <span className={styles.value}>{mvt.destination_num_serie}</span>
                  </div>
                )}
              </>
            )}
            {mvt.remplacement_physique ? (
              <div className={styles.row}>
                <span className={styles.label}>Remplacement physique</span>
                <span className={styles.value}>Oui</span>
              </div>
            ) : null}
          </div>
        )}

        {/* ── Provenance (entrée occasion) ───────────────────────────────────── */}
        {hasProvenance && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Provenance (appareil démonté)</div>
            {mvt.provenance_marque && (
              <div className={styles.row}>
                <span className={styles.label}>Marque</span>
                <span className={styles.value}>{mvt.provenance_marque}</span>
              </div>
            )}
            {mvt.provenance_modele && (
              <div className={styles.row}>
                <span className={styles.label}>Modèle</span>
                <span className={styles.value}>{mvt.provenance_modele}</span>
              </div>
            )}
            {mvt.provenance_num_serie && (
              <div className={styles.row}>
                <span className={styles.label}>N° de série</span>
                <span className={styles.value}>{mvt.provenance_num_serie}</span>
              </div>
            )}
            {mvt.provenance_autre && (
              <div className={styles.row}>
                <span className={styles.label}>Autre</span>
                <span className={styles.value}>{mvt.provenance_autre}</span>
              </div>
            )}
          </div>
        )}

        {/* ── Commentaire ───────────────────────────────────────────────────── */}
        {mvt.commentaire && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>Commentaire</div>
            <div className={styles.comment}>« {mvt.commentaire} »</div>
          </div>
        )}

        {/* ── Pied de modale ────────────────────────────────────────────────── */}
        <div className={styles.footer}>
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
        </div>

      </div>
    </div>
  );
}

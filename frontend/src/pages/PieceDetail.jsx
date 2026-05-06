import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import MouvementForm from '../components/MouvementForm';
import EtiquetteModal from '../components/EtiquetteModal';
import styles from './PieceDetail.module.css';

// Valeurs initiales du formulaire pour une nouvelle pièce
const EMPTY = {
  designation: '', reference_fournisseur: '',
  atelier_id: '', marque_id: '', stock_mini: 0,
  emplacement_physique: '',
};

export default function PieceDetail() {
  // :id depuis l'URL — vaut "new" pour la création, sinon un identifiant numérique
  const { id }   = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin  = user?.role === 'admin';

  // true si on est sur /pieces/new (création), false si on édite une pièce existante
  const isNew = id === 'new';

  // Listes pour les sélecteurs du formulaire
  const { data: ateliers } = useApi('/ateliers');
  const { data: marques  } = useApi('/marques');

  // Données du formulaire
  const [form,       setForm]      = useState(EMPTY);

  // Checkboxes neuf/occasion — contrôlent l'activation des champs prix
  const [hasNeuf,    setHasNeuf]   = useState(true);  // neuf activé par défaut
  const [hasOcc,     setHasOcc]    = useState(false);

  // Objet pièce complet retourné par l'API (contient les stocks actuels)
  const [piece,      setPiece]     = useState(null);

  // Historique des mouvements de cette pièce
  const [mouvements, setMvts]      = useState([]);

  // Historique des modifications de la fiche pièce
  const [historique, setHistorique] = useState([]);

  const [error,      setError]     = useState('');
  const [success,    setSuccess]   = useState('');

  // true pendant le chargement initial (masque le formulaire pour éviter un flash)
  const [loading,    setLoading]   = useState(!isNew);

  // Mode lecture seule par défaut — basculé en "edit" par le bouton Modifier
  // Pour une nouvelle pièce on est directement en édition
  const [editMode,   setEditMode]  = useState(isNew);

  // Contrôle l'affichage des modales
  const [showMvtForm,    setShowMvtForm]    = useState(false);
  const [showEtiquette,  setShowEtiquette]  = useState(false);

  // ── Chargement de la pièce existante ─────────────────────────────────────
  useEffect(() => {
    if (isNew) return;

    (async () => {
      try {
        // Charge la pièce et ses mouvements — critique, toute erreur ici bloque la page
        const [{ data: p }, { data: mvts }] = await Promise.all([
          api.get(`/pieces/${id}`),
          api.get('/mouvements', { params: { piece_id: id, limit: 50 } }),
        ]);

        setPiece(p);
        setForm({
          designation:           p.designation,
          reference_fournisseur: p.reference_fournisseur || '',
          atelier_id:            p.atelier_id,
          marque_id:             p.marque_id || '',
          stock_mini:            p.stock_mini,
          prix_neuf:             p.prix_neuf,
          prix_occasion:         p.prix_occasion,
          emplacement_physique:  p.emplacement_physique || '',
        });
        setHasNeuf(Number(p.prix_neuf) > 0 || p.stock_neuf > 0);
        setHasOcc(Number(p.prix_occasion) > 0 || p.stock_occasion > 0);
        setMvts(mvts);
      } catch {
        setError('Pièce introuvable');
      } finally {
        setLoading(false);
      }

      // Charge l'historique séparément — une erreur ici n'empêche pas d'afficher la fiche
      try {
        const { data: hist } = await api.get(`/pieces/${id}/historique`);
        setHistorique(hist);
      } catch {
        // Table pieces_historique pas encore créée ou autre erreur — on ignore silencieusement
      }
    })();
  }, [id, isNew]);

  // ── Sauvegarde (création ou modification) ────────────────────────────────
  const handleSave = async e => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      if (isNew) {
        const { data } = await api.post('/pieces', form);
        navigate(`/pieces/${data.id}`);
      } else {
        await api.put(`/pieces/${id}`, form);
        setSuccess('Pièce sauvegardée');
        // Recharge l'historique des modifications après sauvegarde
        try {
          const { data: hist } = await api.get(`/pieces/${id}/historique`);
          setHistorique(hist);
        } catch { /* table pas encore créée — ignoré */ }
        setEditMode(false); // repasse en mode lecture après sauvegarde
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur lors de la sauvegarde');
    }
  };

  // Annuler l'édition — recharge les données originales et repasse en lecture
  const handleCancel = async () => {
    setError(''); setSuccess('');
    try {
      const { data: p } = await api.get(`/pieces/${id}`);
      setPiece(p);
      setForm({
        designation:           p.designation,
        reference_fournisseur: p.reference_fournisseur || '',
        atelier_id:            p.atelier_id,
        marque_id:             p.marque_id || '',
        stock_mini:            p.stock_mini,
        prix_neuf:             p.prix_neuf,
        prix_occasion:         p.prix_occasion,
        emplacement_physique:  p.emplacement_physique || '',
      });
      setHasNeuf(Number(p.prix_neuf) > 0 || p.stock_neuf > 0);
      setHasOcc(Number(p.prix_occasion) > 0 || p.stock_occasion > 0);
    } catch { /* en cas d'erreur, on laisse le form tel quel */ }
    setEditMode(false);
  };

  // Raccourci pour mettre à jour un seul champ du formulaire
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // ── Rechargement après un mouvement ──────────────────────────────────────
  const reloadApresMovement = async () => {
    const [{ data: p }, { data: mvts }] = await Promise.all([
      api.get(`/pieces/${id}`),
      api.get('/mouvements', { params: { piece_id: id, limit: 50 } }),
    ]);
    setPiece(p);
    setMvts(mvts);
  };

  // ── Suppression de la pièce (admin seulement) ────────────────────────────
  const handleDelete = async () => {
    if (!window.confirm(`Supprimer la pièce "${piece?.designation}" ? Cette action est irréversible.`)) return;
    try {
      await api.delete(`/pieces/${id}`);
      navigate('/pieces');
    } catch (e) {
      setError(e.response?.data?.message || 'Erreur lors de la suppression');
    }
  };

  // Champ en lecture seule : même apparence visuelle que disabled mais sélectionnable
  const readonlyStyle = { background: '#f3f4f6', cursor: 'default', color: '#374151' };

  if (loading) return <p>Chargement…</p>;

  return (
    <div>
      {/* ── Barre du haut ─────────────────────────────────────────────────── */}
      <div className={styles.topBar}>
        <div>
          <Link to="/pieces" className={styles.back}>← Retour aux pièces</Link>
          <h1 className={styles.title}>{isNew ? 'Nouvelle pièce' : form.designation}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {/* Boutons d'action sur une pièce existante en mode lecture */}
          {!isNew && !editMode && (
            <>
              <button className="btn btn-primary" onClick={() => setShowMvtForm(true)}>
                + Mouvement
              </button>
              <button className="btn btn-secondary" onClick={() => setShowEtiquette(true)}>
                🏷 Étiquette
              </button>
              <button className="btn btn-secondary" onClick={() => setEditMode(true)}>
                ✏ Modifier
              </button>
              {isAdmin && (
                <button className="btn btn-danger" onClick={handleDelete}>
                  🗑 Supprimer
                </button>
              )}
            </>
          )}
          {/* Boutons en mode édition */}
          {!isNew && editMode && (
            <button className="btn btn-secondary" onClick={handleCancel}>
              Annuler
            </button>
          )}
        </div>
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* ── Fiche pièce ──────────────────────────────────────────────────── */}
      <div className={`card ${styles.formCard}`}>
        <form onSubmit={handleSave}>
          <div className={styles.grid2}>
            {/* Code pièce — toujours en lecture seule */}
            {!isNew && (
              <div className="form-group">
                <label>Code pièce</label>
                <input value={piece?.code_piece || ''} readOnly style={readonlyStyle} />
              </div>
            )}
            <div className="form-group">
              <label>Désignation *</label>
              <input
                required
                value={form.designation}
                readOnly={!editMode}
                style={editMode ? undefined : readonlyStyle}
                onChange={e => set('designation', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Référence fournisseur</label>
              <input
                value={form.reference_fournisseur}
                readOnly={!editMode}
                style={editMode ? undefined : readonlyStyle}
                onChange={e => set('reference_fournisseur', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Atelier *</label>
              {editMode ? (
                <select required value={form.atelier_id}
                  onChange={e => set('atelier_id', e.target.value)}>
                  <option value="">— Sélectionner —</option>
                  {ateliers?.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                </select>
              ) : (
                <input
                  value={ateliers?.find(a => String(a.id) === String(form.atelier_id))?.nom || ''}
                  readOnly style={readonlyStyle}
                />
              )}
            </div>
            <div className="form-group">
              <label>Marque</label>
              {editMode ? (
                <select value={form.marque_id}
                  onChange={e => set('marque_id', e.target.value)}>
                  <option value="">— Aucune —</option>
                  {marques?.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                </select>
              ) : (
                <input
                  value={marques?.find(m => String(m.id) === String(form.marque_id))?.nom || '—'}
                  readOnly style={readonlyStyle}
                />
              )}
            </div>
            <div className="form-group">
              <label>Stock minimum</label>
              <input
                type="number" min="0"
                value={form.stock_mini}
                readOnly={!editMode}
                style={editMode ? undefined : readonlyStyle}
                onChange={e => set('stock_mini', parseInt(e.target.value))}
              />
            </div>
            <div className="form-group">
              <label>Emplacement physique</label>
              <input
                placeholder="ex: Étagère A3, Armoire 2…"
                value={form.emplacement_physique}
                readOnly={!editMode}
                style={editMode ? undefined : readonlyStyle}
                onChange={e => set('emplacement_physique', e.target.value)}
              />
            </div>
          </div>

          {/* ── Section disponibilité & prix (pièce existante seulement) ──── */}
          {!isNew && <div className={styles.prixSection}>
            <p className={styles.prixSectionTitle}>État de la pièce &amp; prix</p>
            <div className={styles.prixRow}>

              {/* ── Carte Neuf ─────────────────────────────────────────────── */}
              <div className={`${styles.prixCard} ${hasNeuf ? styles.prixCardActive : ''}`}>
                <label className={styles.prixCheck}>
                  <input
                    type="checkbox" checked={hasNeuf}
                    disabled={!editMode}
                    onChange={e => {
                      setHasNeuf(e.target.checked);
                      if (!e.target.checked) { set('prix_neuf', 0); set('stock_neuf', 0); }
                    }}
                  />
                  <span>Disponible en <strong>neuf</strong></span>
                </label>
                {isNew && (
                  <div className="form-group" style={{ marginBottom: 0, marginTop: 10 }}>
                    <label>Quantité initiale neuf</label>
                    <input
                      type="number" min="0"
                      value={form.stock_neuf}
                      disabled={!hasNeuf}
                      onChange={e => set('stock_neuf', parseInt(e.target.value) || 0)}
                      style={{ opacity: hasNeuf ? 1 : 0.4 }}
                    />
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0, marginTop: 10 }}>
                  <label>Prix neuf (€)</label>
                  <input
                    type="number" min="0" step="0.01"
                    value={form.prix_neuf}
                    disabled={!hasNeuf || !editMode}
                    readOnly={!editMode}
                    onChange={e => set('prix_neuf', parseFloat(e.target.value) || 0)}
                    style={{ opacity: hasNeuf ? 1 : 0.4, ...(!editMode ? readonlyStyle : {}) }}
                  />
                </div>
              </div>

              {/* ── Carte Occasion ─────────────────────────────────────────── */}
              <div className={`${styles.prixCard} ${hasOcc ? styles.prixCardActive : ''}`}>
                <label className={styles.prixCheck}>
                  <input
                    type="checkbox" checked={hasOcc}
                    disabled={!editMode}
                    onChange={e => {
                      setHasOcc(e.target.checked);
                      if (!e.target.checked) { set('prix_occasion', 0); set('stock_occasion', 0); }
                    }}
                  />
                  <span>Disponible en <strong>occasion</strong></span>
                </label>
                {isNew && (
                  <div className="form-group" style={{ marginBottom: 0, marginTop: 10 }}>
                    <label>Quantité initiale occasion</label>
                    <input
                      type="number" min="0"
                      value={form.stock_occasion}
                      disabled={!hasOcc}
                      onChange={e => set('stock_occasion', parseInt(e.target.value) || 0)}
                      style={{ opacity: hasOcc ? 1 : 0.4 }}
                    />
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0, marginTop: 10 }}>
                  <label>Prix occasion (€)</label>
                  <input
                    type="number" min="0" step="0.01"
                    value={form.prix_occasion}
                    disabled={!hasOcc || !editMode}
                    readOnly={!editMode}
                    onChange={e => set('prix_occasion', parseFloat(e.target.value) || 0)}
                    style={{ opacity: hasOcc ? 1 : 0.4, ...(!editMode ? readonlyStyle : {}) }}
                  />
                </div>
              </div>
            </div>
          </div>}

          {/* Résumé des stocks actuels */}
          {!isNew && piece && (
            <div className={styles.stockInfo}>
              <span>Stock neuf : <strong>{piece.stock_neuf}</strong></span>
              <span>Stock occasion : <strong>{piece.stock_occasion}</strong></span>
              <span>
                État :
                <span className={`badge badge-${piece.etat_stock || 'disponible'}`}>
                  {piece.etat_stock || '—'}
                </span>
              </span>
            </div>
          )}

          {/* Bouton submit uniquement en mode édition */}
          {editMode && (
            <div style={{ marginTop: 8 }}>
              <button type="submit" className="btn btn-primary">
                {isNew ? 'Créer la pièce' : 'Enregistrer'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* ── Historique des modifications de la fiche ─────────────────────── */}
      {!isNew && (
        <div className="card" style={{ marginTop: 20 }}>
          <h2 className={styles.sectionTitle}>Historique des modifications</h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Utilisateur</th>
                  <th>Champ</th>
                  <th>Ancienne valeur</th>
                  <th>Nouvelle valeur</th>
                </tr>
              </thead>
              <tbody>
                {historique.length === 0
                  ? <tr>
                      <td colSpan={5} style={{ color: '#9ca3af', textAlign: 'center' }}>
                        Aucune modification enregistrée
                      </td>
                    </tr>
                  : historique.map(h => (
                    <tr key={h.id}>
                      <td>{new Date(h.date_modif).toLocaleString('fr-FR')}</td>
                      <td>{h.utilisateur_nom}</td>
                      <td>{h.champ}</td>
                      <td style={{ color: '#dc2626' }}>{h.ancienne_valeur ?? '—'}</td>
                      <td style={{ color: '#16a34a' }}>{h.nouvelle_valeur ?? '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Historique des mouvements ────────────────────────────────────── */}
      {!isNew && (
        <div className="card" style={{ marginTop: 20 }}>
          <h2 className={styles.sectionTitle}>Historique des mouvements</h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th><th>Utilisateur</th>
                  <th>Entrée N</th><th>Entrée O</th>
                  <th>Sortie N</th><th>Sortie O</th>
                  <th>Destinataire</th>
                  <th>Commentaire</th>
                </tr>
              </thead>
              <tbody>
                {mouvements.length === 0
                  ? <tr>
                      <td colSpan={8} style={{ color: '#9ca3af', textAlign: 'center' }}>
                        Aucun mouvement
                      </td>
                    </tr>
                  : mouvements.map(m => (
                    <tr key={m.id}>
                      <td>{new Date(m.date_mouvement).toLocaleString('fr-FR')}</td>
                      <td>{m.utilisateur_nom}</td>
                      <td>{m.qte_entree_neuf     || ''}</td>
                      <td>{m.qte_entree_occasion || ''}</td>
                      <td>{m.qte_sortie_neuf     || ''}</td>
                      <td>{m.qte_sortie_occasion || ''}</td>
                      <td style={{ fontSize: 12 }}>
                        {m.destinataire_nom || m.atelier_demandeur_nom || ''}
                      </td>
                      <td>{m.commentaire || ''}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modales ────────────────────────────────────────────────────────── */}
      {showMvtForm && (
        <MouvementForm
          piece={piece}
          ateliers={ateliers || []}
          onClose={() => setShowMvtForm(false)}
          onSaved={async () => {
            setShowMvtForm(false);
            await reloadApresMovement();
          }}
        />
      )}

      {/* ── Modale étiquette QR code ─────────────────────────────────────── */}
      {showEtiquette && (
        <EtiquetteModal
          piece={piece}
          onClose={() => setShowEtiquette(false)}
        />
      )}
    </div>
  );
}

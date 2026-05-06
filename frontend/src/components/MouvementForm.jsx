import { useState } from 'react';
import api from '../services/api';
import { useApi } from '../hooks/useApi';
import styles from './MouvementForm.module.css';

// ─────────────────────────────────────────────────────────────────────────────
// Formulaire de mouvement guidé en 3 étapes
//
// Props :
//   piece    — objet pièce pré-sélectionnée (optionnel)
//   pieces   — liste de toutes les pièces pour la recherche (optionnel)
//   ateliers — liste des ateliers pour le champ "atelier demandeur"
//   onClose  — ferme la modale
//   onSaved  — callback appelé après enregistrement réussi
// ─────────────────────────────────────────────────────────────────────────────
export default function MouvementForm({ piece, pieces, ateliers, onClose, onSaved }) {
  const { data: salaries } = useApi('/salaries');

  // Pièce sélectionnée (pré-remplie si prop piece fournie, sinon à choisir)
  const [selectedPiece, setSelectedPiece] = useState(piece || null);
  const [pieceSearch,   setPieceSearch]   = useState('');

  // Étape 1 : direction du mouvement
  const [direction, setDirection] = useState('');

  // Étape 2 : état de la pièce
  const [typeNeuf, setTypeNeuf] = useState(false);
  const [typeOcc,  setTypeOcc]  = useState(false);

  // Quantités
  const [qteNeuf, setQteNeuf] = useState(1);
  const [qteOcc,  setQteOcc]  = useState(1);

  // Prix (entrée seulement — mis à jour sur la pièce)
  const [prixNeuf, setPrixNeuf] = useState('');
  const [prixOcc,  setPrixOcc]  = useState('');

  // Champs provenance (entrée occasion)
  const [provModele, setProvModele] = useState('');
  const [provSerie,  setProvSerie]  = useState('');
  const [provMarque, setProvMarque] = useState('');

  // Champs destination (sortie — appareil réparé)
  const [destModele,  setDestModele]  = useState('');
  const [destSerie,   setDestSerie]   = useState('');
  const [destMarque,  setDestMarque]  = useState('');
  const [atelierDem,  setAtelierDem]  = useState('');
  const [salarieDest, setSalarieDest] = useState('');

  // ── Étape 3 : type de sortie ────────────────────────────────────────────────
  const [typeSortie,        setTypeSortie]        = useState('');
  const [sortieDemandeur,   setSortieDemandeur]   = useState('');
  const [sortieNomClient,   setSortieNomClient]   = useState('');
  const [sortieTelClient,   setSortieTelClient]   = useState('');
  const [sortieNumDossier,  setSortieNumDossier]  = useState('');
  const [sortieNumFap,      setSortieNumFap]      = useState('');

  // true si la pièce est physiquement posée sur un appareil (sortie seulement)
  const [remplacementPhysique, setRemplacementPhysique] = useState(false);
  const [commentaire, setCommentaire] = useState('');

  // true = affiche l'écran de confirmation avant d'enregistrer une sortie
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [busy,  setBusy]  = useState(false); // true pendant l'appel API

  const aucunType = !typeNeuf && !typeOcc;

  const handleDirectionChange = d => {
    setDirection(d);
    setTypeNeuf(false);
    setTypeOcc(false);
    setPrixNeuf('');
    setPrixOcc('');
    setTypeSortie('');
    setSortieDemandeur('');
    setSortieNomClient('');
    setSortieTelClient('');
    setSortieNumDossier('');
    setSortieNumFap('');
  };

  // ── Recherche de pièce ──────────────────────────────────────────────────────
  const piecesFiltrees = pieces && pieceSearch.trim()
    ? pieces.filter(p =>
        p.designation.toLowerCase().includes(pieceSearch.toLowerCase()) ||
        p.code_piece.toLowerCase().includes(pieceSearch.toLowerCase())
      ).slice(0, 8)
    : [];

  const handleSelectPiece = p => {
    setSelectedPiece(p);
    setPieceSearch('');
  };

  // Validation du type de sortie : champs obligatoires selon le type
  const typeSortieValide = () => {
    if (!typeSortie) return false;
    if (!sortieDemandeur.trim()) return false;
    if (typeSortie === 'SAV') {
      return atelierDem && sortieNomClient.trim() && sortieTelClient.trim() && sortieNumDossier.trim();
    }
    if (typeSortie === 'produit') {
      return atelierDem && sortieNumFap.trim();
    }
    if (typeSortie === 'vente_contraire') {
      return sortieNomClient.trim() && sortieTelClient.trim();
    }
    return false;
  };

  // ── Construction du payload API ─────────────────────────────────────────────
  // Centralise la logique : les champs nulls sont filtrés côté backend
  // Les quantités non concernées par la direction sont mises à 0 (pas null)
  // car la DB attend des INT et le backend additionne/soustrait ces valeurs au stock
  const buildPayload = () => ({
    piece_id: selectedPiece.id,
    // Entrée : quantités positives pour neuf/occasion selon les cases cochées
    qte_entree_neuf:      direction === 'entree' && typeNeuf ? qteNeuf : 0,
    qte_entree_occasion:  direction === 'entree' && typeOcc  ? qteOcc  : 0,
    // Sortie : idem mais dans l'autre direction
    qte_sortie_neuf:      direction === 'sortie' && typeNeuf ? qteNeuf : 0,
    qte_sortie_occasion:  direction === 'sortie' && typeOcc  ? qteOcc  : 0,
    // Provenance : appareil démonté (entrée occasion uniquement)
    provenance_modele:    direction === 'entree' && typeOcc ? provModele : null,
    provenance_num_serie: direction === 'entree' && typeOcc ? provSerie  : null,
    provenance_marque:    direction === 'entree' && typeOcc ? provMarque : null,
    // Destination : appareil réparé (sortie uniquement)
    destination_modele:    direction === 'sortie' ? destModele : null,
    destination_num_serie: direction === 'sortie' ? destSerie  : null,
    destination_marque:    direction === 'sortie' ? destMarque : null,
    atelier_demandeur_id:  direction === 'sortie' && atelierDem  ? atelierDem  : null,
    destinataire_nom:      direction === 'sortie' && salarieDest ? salarieDest : null,
    // Remplacement physique : true si la pièce est installée sur un appareil
    remplacement_physique: direction === 'sortie' ? remplacementPhysique : false,
    // Prix : envoyé uniquement pour les entrées et si saisi — met à jour pieces.prix_neuf/occasion
    prix_neuf:     direction === 'entree' && typeNeuf && prixNeuf !== '' ? parseFloat(prixNeuf) : undefined,
    prix_occasion: direction === 'entree' && typeOcc  && prixOcc  !== '' ? parseFloat(prixOcc)  : undefined,
    commentaire: commentaire || null,
    // Champs type de sortie (SAV, produit, vente contraire)
    type_sortie:        direction === 'sortie' ? typeSortie       : null,
    sortie_demandeur:   direction === 'sortie' ? sortieDemandeur  : null,
    sortie_nom_client:  direction === 'sortie' ? sortieNomClient  : null,
    sortie_tel_client:  direction === 'sortie' ? sortieTelClient  : null,
    sortie_num_dossier: direction === 'sortie' ? sortieNumDossier : null,
    sortie_num_fap:     direction === 'sortie' ? sortieNumFap     : null,
  });

  // ── Soumission ──────────────────────────────────────────────────────────────
  const handleSubmit = e => {
    e.preventDefault();
    setError('');

    if (!direction)  return setError('Choisissez Entrée ou Sortie');
    if (aucunType)   return setError('Cochez au moins Neuf ou Occasion');
    if (direction === 'sortie' && !typeSortieValide()) {
      return setError('Complétez tous les champs obligatoires du type de sortie');
    }

    // Sortie : intercepte et affiche l'écran de confirmation avant d'envoyer
    // L'entrée est directement sauvegardée sans confirmation
    if (direction === 'sortie') {
      setShowConfirm(true);
      return;
    }

    doSave();
  };

  // ── Envoi réel vers l'API ────────────────────────────────────────────────────
  // Appelé soit directement (entrée), soit depuis le panneau de confirmation (sortie)
  const doSave = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/mouvements', buildPayload());
      onSaved(); // ferme la modale et recharge les données dans la page parente
    } catch (e) {
      setShowConfirm(false); // revient au formulaire si erreur depuis la confirmation
      setError(e.response?.data?.message || 'Erreur lors de l\'enregistrement');
    } finally {
      setBusy(false);
    }
  };

  // ── Panneau de confirmation (sortie uniquement) ──────────────────────────────
  // Affiché à la place du formulaire — montre les quantités et le stock restant
  // avant que l'utilisateur ne valide définitivement
  if (showConfirm) {
    // Calcul du stock restant après la sortie (affiché à titre informatif)
    const sortieNeuf = typeNeuf ? qteNeuf : 0;
    const sortieOcc  = typeOcc  ? qteOcc  : 0;
    const resteNeuf  = (selectedPiece.stock_neuf    || 0) - sortieNeuf;
    const resteOcc   = (selectedPiece.stock_occasion || 0) - sortieOcc;
    return (
      <div className={styles.overlay}>
        <div className={styles.modal}>
          <div className={styles.header}>
            <h2>Confirmer la sortie</h2>
          </div>
          <div className={styles.confirmBody}>
            <p className={styles.confirmPiece}>
              {selectedPiece.code_piece} — {selectedPiece.designation}
            </p>
            <div className={styles.confirmGrid}>
              {sortieNeuf > 0 && (
                <div className={styles.confirmRow}>
                  <span>Sortie neuf</span>
                  <strong className={styles.confirmQte}>−{sortieNeuf}</strong>
                  <span className={styles.confirmReste}>→ reste {resteNeuf}</span>
                </div>
              )}
              {sortieOcc > 0 && (
                <div className={styles.confirmRow}>
                  <span>Sortie occasion</span>
                  <strong className={styles.confirmQte}>−{sortieOcc}</strong>
                  <span className={styles.confirmReste}>→ reste {resteOcc}</span>
                </div>
              )}
              {remplacementPhysique && (
                <div className={styles.confirmRemplacement}>
                  Remplacement physique
                </div>
              )}
            </div>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowConfirm(false)}>
              Modifier
            </button>
            <button type="button" className="btn btn-primary" onClick={doSave} disabled={busy}>
              {busy ? 'Enregistrement…' : 'Confirmer la sortie'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h2>Mouvement de stock</h2>
            {selectedPiece && (
              <p className={styles.pieceLabel}>
                {selectedPiece.code_piece} — {selectedPiece.designation}
                {pieces && !piece && (
                  <button className={styles.changePiece} onClick={() => {
                    setSelectedPiece(null);
                    setDirection('');
                    setTypeNeuf(false);
                    setTypeOcc(false);
                    setTypeSortie('');
                  }}>
                    Changer
                  </button>
                )}
              </p>
            )}
          </div>
          <button className={styles.close} onClick={onClose} aria-label="Fermer">×</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* ── Sélection de pièce (quand pas de pièce pré-sélectionnée) ────── */}
        {!selectedPiece && pieces && (
          <div className={styles.pieceSearch}>
            <div className="form-group">
              <label>Rechercher une pièce *</label>
              <input
                autoFocus
                placeholder="Code ou désignation…"
                value={pieceSearch}
                onChange={e => setPieceSearch(e.target.value)}
              />
            </div>
            {piecesFiltrees.length > 0 && (
              <div className={styles.pieceList}>
                {piecesFiltrees.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    className={styles.pieceItem}
                    onClick={() => handleSelectPiece(p)}
                  >
                    <span className={styles.pieceItemCode}>{p.code_piece}</span>
                    <span className={styles.pieceItemDes}>{p.designation}</span>
                    <span className={styles.pieceItemAtelier}>{p.atelier_nom}</span>
                  </button>
                ))}
              </div>
            )}
            {pieceSearch.trim() && piecesFiltrees.length === 0 && (
              <p className={styles.pieceVide}>Aucune pièce trouvée</p>
            )}
            <div className={styles.actions}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            </div>
          </div>
        )}

        {/* ── Formulaire de mouvement (après sélection de pièce) ────────── */}
        {selectedPiece && (
          <form onSubmit={handleSubmit}>

            {/* ── Étape 1 : Entrée ou Sortie ─────────────────────────────── */}
            <fieldset className={styles.fieldset}>
              <legend>1. Type de mouvement</legend>
              <div className={styles.directionRow}>
                <label className={`${styles.dirBtn} ${direction === 'entree' ? styles.dirBtnEntree : ''}`}>
                  <input type="radio" name="direction" value="entree"
                    checked={direction === 'entree'}
                    onChange={() => handleDirectionChange('entree')} />
                  <span className={styles.dirIcon}>↓</span>
                  Entrée
                </label>
                <label className={`${styles.dirBtn} ${direction === 'sortie' ? styles.dirBtnSortie : ''}`}>
                  <input type="radio" name="direction" value="sortie"
                    checked={direction === 'sortie'}
                    onChange={() => handleDirectionChange('sortie')} />
                  <span className={styles.dirIcon}>↑</span>
                  Sortie
                </label>
              </div>
            </fieldset>

            {/* ── Étape 2 : Neuf / Occasion ──────────────────────────────── */}
            {direction && (
              <fieldset className={styles.fieldset}>
                <legend>2. État de la pièce</legend>
                <div className={styles.typeRow}>
                  <label className={`${styles.typeCard} ${typeNeuf ? styles.typeCardActive : ''}`}>
                    <div className={styles.typeCardHeader}>
                      <input type="checkbox" checked={typeNeuf}
                        onChange={e => setTypeNeuf(e.target.checked)}
                        onClick={e => e.stopPropagation()} />
                      <span className={styles.typeTitle}>Neuf</span>
                      {direction === 'sortie' && (
                        <span className={`${styles.prixTag} ${typeNeuf ? styles.prixTagActive : ''}`}>
                          {selectedPiece.prix_neuf > 0 ? `${Number(selectedPiece.prix_neuf).toFixed(2)} €` : 'Prix non défini'}
                        </span>
                      )}
                    </div>
                    <div className={styles.qteInline} style={{ opacity: typeNeuf ? 1 : 0.35 }} onClick={e => e.stopPropagation()}>
                      <label>Quantité</label>
                      <input
                        type="number" min="1" value={qteNeuf}
                        disabled={!typeNeuf}
                        onChange={e => setQteNeuf(parseInt(e.target.value) || 1)}
                        onClick={e => e.stopPropagation()}
                      />
                      {direction === 'entree' && (
                        <>
                          <label>Prix unitaire (€)</label>
                          <input
                            type="number" min="0" step="0.01"
                            placeholder="0.00"
                            value={prixNeuf}
                            disabled={!typeNeuf}
                            onChange={e => setPrixNeuf(e.target.value)}
                            onClick={e => e.stopPropagation()}
                          />
                        </>
                      )}
                    </div>
                  </label>
                  <label className={`${styles.typeCard} ${typeOcc ? styles.typeCardActive : ''}`}>
                    <div className={styles.typeCardHeader}>
                      <input type="checkbox" checked={typeOcc}
                        onChange={e => setTypeOcc(e.target.checked)}
                        onClick={e => e.stopPropagation()} />
                      <span className={styles.typeTitle}>Occasion</span>
                      {direction === 'sortie' && (
                        <span className={`${styles.prixTag} ${typeOcc ? styles.prixTagActive : ''}`}>
                          {selectedPiece.prix_occasion > 0 ? `${Number(selectedPiece.prix_occasion).toFixed(2)} €` : 'Prix non défini'}
                        </span>
                      )}
                    </div>
                    <div className={styles.qteInline} style={{ opacity: typeOcc ? 1 : 0.35 }} onClick={e => e.stopPropagation()}>
                      <label>Quantité</label>
                      <input
                        type="number" min="1" value={qteOcc}
                        disabled={!typeOcc}
                        onChange={e => setQteOcc(parseInt(e.target.value) || 1)}
                        onClick={e => e.stopPropagation()}
                      />
                      {direction === 'entree' && (
                        <>
                          <label>Prix unitaire (€)</label>
                          <input
                            type="number" min="0" step="0.01"
                            placeholder="0.00"
                            value={prixOcc}
                            disabled={!typeOcc}
                            onChange={e => setPrixOcc(e.target.value)}
                            onClick={e => e.stopPropagation()}
                          />
                        </>
                      )}
                    </div>
                  </label>
                </div>
                <div className={styles.stockInfo}>
                  <span>Stock actuel — neuf : <strong>{selectedPiece.stock_neuf}</strong></span>
                  <span>occasion : <strong>{selectedPiece.stock_occasion}</strong></span>
                </div>
              </fieldset>
            )}

            {/* ── Provenance (entrée occasion) ───────────────────────────── */}
            {direction === 'entree' && typeOcc && (
              <fieldset className={styles.fieldset}>
                <legend>Provenance (appareil démonté)</legend>
                <div className={styles.grid3}>
                  <div className="form-group">
                    <label>Modèle</label>
                    <input value={provModele} onChange={e => setProvModele(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>N° série</label>
                    <input value={provSerie} onChange={e => setProvSerie(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Marque</label>
                    <input value={provMarque} onChange={e => setProvMarque(e.target.value)} />
                  </div>
                </div>
              </fieldset>
            )}

            {/* ── Étape 3 : Type de sortie ───────────────────────────────── */}
            {direction === 'sortie' && !aucunType && (
              <fieldset className={styles.fieldset}>
                <legend>3. Type de sortie</legend>
                <div className={styles.typeSortieRow}>
                  {[
                    { val: 'SAV',             label: 'SAV',             icon: '🔧' },
                    { val: 'produit',         label: 'Produit',         icon: '📦' },
                    { val: 'vente_contraire', label: 'Vente contraire', icon: '🛒' },
                  ].map(({ val, label, icon }) => (
                    <label
                      key={val}
                      className={`${styles.typeSortieBtn} ${typeSortie === val ? styles.typeSortieBtnActive : ''}`}
                    >
                      <input
                        type="radio" name="typeSortie" value={val}
                        checked={typeSortie === val}
                        onChange={() => {
                          setTypeSortie(val);
                          setAtelierDem('');
                          setSortieNomClient('');
                          setSortieTelClient('');
                          setSortieNumDossier('');
                          setSortieNumFap('');
                        }}
                      />
                      <span className={styles.typeSortieIcon}>{icon}</span>
                      {label}
                    </label>
                  ))}
                </div>

                {/* ── SAV ──────────────────────────────────────── */}
                {typeSortie === 'SAV' && (
                  <div className={styles.typeSortieFields}>
                    <div className={styles.grid2}>
                      <div className="form-group">
                        <label>Demandeur *</label>
                        <select value={sortieDemandeur} onChange={e => setSortieDemandeur(e.target.value)}>
                          <option value="">— Choisir —</option>
                          {salaries?.map(s => <option key={s.id} value={s.nom}>{s.nom}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Atelier *</label>
                        <select value={atelierDem} onChange={e => setAtelierDem(e.target.value)}>
                          <option value="">— Choisir —</option>
                          {ateliers.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className={styles.grid2}>
                      <div className="form-group">
                        <label>Nom du client *</label>
                        <input
                          value={sortieNomClient}
                          onChange={e => setSortieNomClient(e.target.value)}
                          placeholder="Nom Prénom"
                        />
                      </div>
                      <div className="form-group">
                        <label>Numéro de téléphone *</label>
                        <input
                          type="tel"
                          value={sortieTelClient}
                          onChange={e => setSortieTelClient(e.target.value)}
                          placeholder="06 xx xx xx xx"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Numéro de dossier *</label>
                      <input
                        value={sortieNumDossier}
                        onChange={e => setSortieNumDossier(e.target.value)}
                        placeholder="N° dossier SAV"
                      />
                    </div>
                  </div>
                )}

                {/* ── Produit ──────────────────────────────────── */}
                {typeSortie === 'produit' && (
                  <div className={styles.typeSortieFields}>
                    <div className={styles.grid2}>
                      <div className="form-group">
                        <label>Demandeur *</label>
                        <select value={sortieDemandeur} onChange={e => setSortieDemandeur(e.target.value)}>
                          <option value="">— Choisir —</option>
                          {salaries?.map(s => <option key={s.id} value={s.nom}>{s.nom}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Atelier *</label>
                        <select value={atelierDem} onChange={e => setAtelierDem(e.target.value)}>
                          <option value="">— Choisir —</option>
                          {ateliers.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Numéro FAP *</label>
                      <input
                        value={sortieNumFap}
                        onChange={e => setSortieNumFap(e.target.value)}
                        placeholder="N° FAP"
                      />
                    </div>
                  </div>
                )}

                {/* ── Vente contraire ──────────────────────────── */}
                {typeSortie === 'vente_contraire' && (
                  <div className={styles.typeSortieFields}>
                    <div className="form-group">
                      <label>Demandeur *</label>
                      <select value={sortieDemandeur} onChange={e => setSortieDemandeur(e.target.value)}>
                        <option value="">— Choisir —</option>
                        {salaries?.map(s => <option key={s.id} value={s.nom}>{s.nom}</option>)}
                      </select>
                    </div>
                    <div className={styles.grid2}>
                      <div className="form-group">
                        <label>Nom du client *</label>
                        <input
                          value={sortieNomClient}
                          onChange={e => setSortieNomClient(e.target.value)}
                          placeholder="Nom Prénom"
                        />
                      </div>
                      <div className="form-group">
                        <label>Numéro de téléphone *</label>
                        <input
                          type="tel"
                          value={sortieTelClient}
                          onChange={e => setSortieTelClient(e.target.value)}
                          placeholder="06 xx xx xx xx"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </fieldset>
            )}

            {/* ── Destination appareil réparé (sortie) ──────────────────── */}
            {direction === 'sortie' && !aucunType && typeSortie && (
              <fieldset className={styles.fieldset}>
                <legend>Appareil réparé (optionnel)</legend>
                <div className={styles.grid3}>
                  <div className="form-group">
                    <label>Modèle</label>
                    <input value={destModele} onChange={e => setDestModele(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>N° série</label>
                    <input value={destSerie} onChange={e => setDestSerie(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Marque</label>
                    <input value={destMarque} onChange={e => setDestMarque(e.target.value)} />
                  </div>
                </div>
              </fieldset>
            )}

            {direction === 'sortie' && !aucunType && typeSortie && (
              <label className={styles.remplacementCheck}>
                <input
                  type="checkbox"
                  checked={remplacementPhysique}
                  onChange={e => setRemplacementPhysique(e.target.checked)}
                />
                Remplacement physique (pièce installée sur l'appareil)
              </label>
            )}

            {direction && !aucunType && (
              <div className="form-group">
                <label>Commentaire</label>
                <textarea rows={2} value={commentaire}
                  onChange={e => setCommentaire(e.target.value)} />
              </div>
            )}

            <div className={styles.actions}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
              <button type="submit" className="btn btn-primary"
                disabled={busy || !direction || aucunType || (direction === 'sortie' && !typeSortieValide())}>
                {busy ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

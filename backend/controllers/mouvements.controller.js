// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/mouvements
// Liste l'historique des mouvements avec filtres optionnels :
//   ?piece_id=5         → mouvements d'une pièce précise
//   ?atelier_id=2       → mouvements des pièces d'un atelier
//   ?limit=50&offset=0  → pagination (50 par page, page 1)
// ─────────────────────────────────────────────────────────────────────────────
exports.list = async (req, res) => {
  const { piece_id, atelier_id, utilisateur_id, date_debut, date_fin, limit = 100, offset = 0 } = req.query;

  // Requête avec toutes les jointures nécessaires pour afficher les informations lisibles
  // (noms au lieu d'identifiants numériques)
  let sql = `
    SELECT
      mv.id, mv.date_mouvement,
      mv.piece_id, p.code_piece, p.designation,
      mv.utilisateur_id,
      CONCAT(u.prenom, ' ', u.nom) AS utilisateur_nom,  -- nom complet du gestionnaire
      mv.qte_entree_neuf, mv.qte_entree_occasion,
      mv.qte_sortie_neuf, mv.qte_sortie_occasion,
      mv.provenance_autre, mv.provenance_modele,
      mv.provenance_num_serie, mv.provenance_marque,
      mv.destination_modele, mv.destination_num_serie, mv.destination_marque,
      mv.atelier_demandeur_id,
      ad.nom AS atelier_demandeur_nom,  -- nom de l'atelier destinataire
      mv.destinataire_nom,              -- nom libre de la personne destinataire (sortie rapide)
      mv.commentaire,
      mv.remplacement_physique,
      mv.type_sortie, mv.sortie_demandeur, mv.sortie_nom_client,
      mv.sortie_tel_client, mv.sortie_num_dossier, mv.sortie_num_fap,
      mv.created_at
    FROM mouvements mv
    JOIN pieces p ON p.id = mv.piece_id           -- pour avoir code_piece et designation
    JOIN utilisateurs u ON u.id = mv.utilisateur_id  -- pour avoir le nom du gestionnaire
    LEFT JOIN ateliers ad ON ad.id = mv.atelier_demandeur_id  -- LEFT JOIN car optionnel
    WHERE 1=1
  `;

  const params = [];

  // Filtre sur une pièce précise (utilisé dans la fiche pièce)
  if (piece_id)       { sql += ' AND mv.piece_id = ?';       params.push(piece_id); }

  // Filtre sur un atelier (filtre via la table pieces)
  if (atelier_id)     { sql += ' AND p.atelier_id = ?';      params.push(atelier_id); }

  // Filtre sur un utilisateur précis
  if (utilisateur_id) { sql += ' AND mv.utilisateur_id = ?'; params.push(utilisateur_id); }

  // Filtre par plage de dates (date_debut et date_fin sont au format YYYY-MM-DD)
  if (date_debut)     { sql += ' AND mv.date_mouvement >= ?'; params.push(date_debut + ' 00:00:00'); }
  if (date_fin)       { sql += ' AND mv.date_mouvement <= ?'; params.push(date_fin   + ' 23:59:59'); }

  // Tri du plus récent au plus ancien + pagination
  sql += ' ORDER BY mv.date_mouvement DESC LIMIT ? OFFSET ?';
  params.push(Math.min(parseInt(limit) || 100, 1000), parseInt(offset) || 0);

  const [rows] = await db.query(sql, params);
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/mouvements/utilisateurs
// Retourne la liste des utilisateurs ayant saisi au moins un mouvement
// Utilisé pour le filtre "par utilisateur" sur la page Mouvements
// ─────────────────────────────────────────────────────────────────────────────
exports.listUtilisateurs = async (req, res) => {
  const [rows] = await db.query(`
    SELECT DISTINCT u.id, CONCAT(u.prenom, ' ', u.nom) AS nom
    FROM mouvements mv
    JOIN utilisateurs u ON u.id = mv.utilisateur_id
    ORDER BY nom
  `);
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/mouvements
// Enregistre un nouveau mouvement et met à jour le stock de la pièce
// Utilise une transaction SQL pour garantir la cohérence :
//   si l'insertion ou la mise à jour du stock échoue, tout est annulé (rollback)
// ─────────────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const {
    piece_id,
    qte_entree_neuf = 0, qte_entree_occasion = 0,
    qte_sortie_neuf = 0, qte_sortie_occasion = 0,
    provenance_autre, provenance_modele, provenance_num_serie, provenance_marque,
    destination_modele, destination_num_serie, destination_marque,
    atelier_demandeur_id, destinataire_nom, commentaire,
    remplacement_physique = false,
    prix_neuf, prix_occasion,
    // Champs type de sortie
    type_sortie, sortie_demandeur, sortie_nom_client, sortie_tel_client,
    sortie_num_dossier, sortie_num_fap,
  } = req.body;

  // La pièce est obligatoire
  if (!piece_id) return res.status(400).json({ message: 'piece_id requis' });

  // Calcul des totaux pour valider qu'au moins une quantité est non nulle
  const totalEntree = (qte_entree_neuf || 0) + (qte_entree_occasion || 0);
  const totalSortie = (qte_sortie_neuf || 0) + (qte_sortie_occasion || 0);

  if (totalEntree === 0 && totalSortie === 0) {
    return res.status(400).json({ message: 'Au moins une quantité doit être non nulle' });
  }

  // ── Vérification du stock disponible avant sortie ──────────────────────────
  // On vérifie AVANT la transaction pour renvoyer une erreur claire à l'utilisateur
  if (totalSortie > 0) {
    const [rows] = await db.query(
      'SELECT stock_neuf, stock_occasion FROM pieces WHERE id = ?',
      [piece_id]
    );

    if (!rows.length) return res.status(404).json({ message: 'Pièce introuvable' });

    const { stock_neuf, stock_occasion } = rows[0];

    // Impossible de sortir plus de pièces neuves qu'il n'y en a en stock
    if ((qte_sortie_neuf || 0) > stock_neuf) {
      return res.status(400).json({ message: `Stock neuf insuffisant (disponible : ${stock_neuf})` });
    }

    // Idem pour les pièces d'occasion
    if ((qte_sortie_occasion || 0) > stock_occasion) {
      return res.status(400).json({ message: `Stock occasion insuffisant (disponible : ${stock_occasion})` });
    }
  }

  // ── Transaction SQL ────────────────────────────────────────────────────────
  // On utilise une connexion dédiée (pas le pool) pour pouvoir contrôler la transaction
  const conn = await db.getConnection();
  try {
    // Démarre la transaction : les deux opérations suivantes seront atomiques
    await conn.beginTransaction();

    // 1. Insère le mouvement dans l'historique
    const [result] = await conn.query(
      `INSERT INTO mouvements
        (piece_id, utilisateur_id,
         qte_entree_neuf, qte_entree_occasion,
         qte_sortie_neuf, qte_sortie_occasion,
         provenance_autre, provenance_modele, provenance_num_serie, provenance_marque,
         destination_modele, destination_num_serie, destination_marque,
         atelier_demandeur_id, destinataire_nom, commentaire,
         remplacement_physique,
         type_sortie, sortie_demandeur, sortie_nom_client, sortie_tel_client,
         sortie_num_dossier, sortie_num_fap)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        piece_id,
        req.user.id,
        qte_entree_neuf || 0, qte_entree_occasion || 0,
        qte_sortie_neuf || 0, qte_sortie_occasion || 0,
        provenance_autre || null, provenance_modele || null,
        provenance_num_serie || null, provenance_marque || null,
        destination_modele || null, destination_num_serie || null, destination_marque || null,
        atelier_demandeur_id || null, destinataire_nom || null, commentaire || null,
        remplacement_physique ? 1 : 0,
        type_sortie || null, sortie_demandeur || null, sortie_nom_client || null,
        sortie_tel_client || null, sortie_num_dossier || null, sortie_num_fap || null,
      ]
    );

    // 2. Met à jour les stocks de la pièce
    //    stock_neuf     = stock actuel + entrées neuves - sorties neuves
    //    stock_occasion = stock actuel + entrées occasion - sorties occasion
    await conn.query(
      `UPDATE pieces SET
        stock_neuf     = stock_neuf     + ? - ?,
        stock_occasion = stock_occasion + ? - ?
       WHERE id = ?`,
      [
        qte_entree_neuf || 0, qte_sortie_neuf || 0,
        qte_entree_occasion || 0, qte_sortie_occasion || 0,
        piece_id,
      ]
    );

    // 3. Met à jour le prix sur la pièce si fourni lors d'une entrée
    if (totalEntree > 0 && (prix_neuf !== undefined || prix_occasion !== undefined)) {
      const updates = [];
      const vals    = [];
      if (prix_neuf     !== undefined) { updates.push('prix_neuf = ?');     vals.push(parseFloat(prix_neuf));     }
      if (prix_occasion !== undefined) { updates.push('prix_occasion = ?'); vals.push(parseFloat(prix_occasion)); }
      vals.push(piece_id);
      await conn.query(`UPDATE pieces SET ${updates.join(', ')} WHERE id = ?`, vals);
    }

    // Les opérations ont réussi → on valide la transaction
    await conn.commit();
    res.status(201).json({ id: result.insertId, message: 'Mouvement enregistré' });

  } catch (err) {
    // En cas d'erreur (ex: contrainte SQL), on annule tout ce qui a été fait dans la transaction
    await conn.rollback();
    throw err; // remonte l'erreur au gestionnaire global dans server.js
  } finally {
    // Libère la connexion pour qu'elle retourne dans le pool (toujours exécuté)
    conn.release();
  }
};

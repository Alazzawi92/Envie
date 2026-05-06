// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/pieces
// Liste les pièces avec filtres optionnels passés en query string :
//   ?search=pompe       → filtre sur la désignation, le code ou la référence fournisseur
//   ?atelier_id=2       → filtre sur l'atelier
//   ?marque_id=3        → filtre sur la marque
//   ?alerte=1           → ne retourne que les pièces dont le stock est ≤ stock_mini
// ─────────────────────────────────────────────────────────────────────────────
exports.list = async (req, res) => {
  // Extraction des paramètres de filtrage depuis l'URL
  const { atelier_id, marque_id, search, alerte, etat_stock } = req.query;

  // Requête SQL de base avec jointures pour récupérer les noms d'atelier et de marque
  // et calcul de l'état du stock (disponible / alerte / rupture) via CASE
  let sql = `
    SELECT
      p.id, p.code_piece, p.designation, p.reference_fournisseur,
      p.atelier_id, a.nom AS atelier_nom,
      p.marque_id, m.nom AS marque_nom,
      p.stock_mini, p.stock_neuf, p.stock_occasion,
      (p.stock_neuf + p.stock_occasion) AS stock_total,
      p.prix_neuf, p.prix_occasion,
      ROUND(p.stock_neuf * p.prix_neuf + p.stock_occasion * p.prix_occasion, 2) AS valeur_stock,
      CASE
        WHEN (p.stock_neuf + p.stock_occasion) = 0 THEN 'rupture'
        WHEN (p.stock_neuf + p.stock_occasion) <= p.stock_mini THEN 'alerte'
        ELSE 'disponible'
      END AS etat_stock,
      p.created_at, p.updated_at
    FROM pieces p
    JOIN ateliers a ON a.id = p.atelier_id
    LEFT JOIN marques m ON m.id = p.marque_id
    WHERE 1=1
  `;

  // Tableau des valeurs à substituer dans la requête (protection contre l'injection SQL)
  const params = [];

  // Ajout dynamique des filtres selon les paramètres reçus
  if (atelier_id) { sql += ' AND p.atelier_id = ?'; params.push(atelier_id); }
  if (marque_id)  { sql += ' AND p.marque_id = ?';  params.push(marque_id); }

  // Recherche textuelle sur 3 colonnes avec LIKE (% = n'importe quels caractères)
  if (search) {
    sql += ' AND (p.designation LIKE ? OR p.code_piece LIKE ? OR p.reference_fournisseur LIKE ?)';
    const like = `%${search}%`; // ex: "%pompe%" trouve "pompe de vidange"
    params.push(like, like, like);
  }

  // Filtre alerte (ancien paramètre, conservé pour compatibilité)
  if (alerte === '1') {
    sql += ' AND (p.stock_neuf + p.stock_occasion) <= p.stock_mini';
  }

  // Filtre par état du stock
  if (etat_stock === 'rupture') {
    sql += ' AND (p.stock_neuf + p.stock_occasion) = 0';
  } else if (etat_stock === 'alerte') {
    sql += ' AND (p.stock_neuf + p.stock_occasion) > 0 AND (p.stock_neuf + p.stock_occasion) <= p.stock_mini';
  } else if (etat_stock === 'disponible') {
    sql += ' AND (p.stock_neuf + p.stock_occasion) > p.stock_mini';
  }

  // Tri par atelier puis par désignation pour un affichage cohérent
  sql += ' ORDER BY a.nom, p.designation';

  const [rows] = await db.query(sql, params);
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/pieces/:id
// Retourne le détail complet d'une pièce par son identifiant
// ─────────────────────────────────────────────────────────────────────────────
exports.get = async (req, res) => {
  const [rows] = await db.query(
    // Jointures pour inclure le nom de l'atelier et de la marque dans la réponse
    `SELECT p.*, a.nom AS atelier_nom, m.nom AS marque_nom
     FROM pieces p
     JOIN ateliers a ON a.id = p.atelier_id
     LEFT JOIN marques m ON m.id = p.marque_id
     WHERE p.id = ?`,
    [req.params.id]
  );

  // 404 si la pièce n'existe pas en base
  if (!rows.length) return res.status(404).json({ message: 'Pièce introuvable' });
  res.json(rows[0]);
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/pieces
// Crée une nouvelle pièce dans le catalogue
// Note : les stocks initiaux peuvent être passés mais il vaut mieux utiliser
//        un mouvement d'entrée pour garder l'historique cohérent
// ─────────────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const {
    designation, reference_fournisseur,
    atelier_id, marque_id, stock_mini,
    stock_neuf, stock_occasion,
    prix_neuf, prix_occasion, emplacement_physique,
  } = req.body;

  // Les 2 champs obligatoires
  if (!designation || !atelier_id) {
    return res.status(400).json({ message: 'designation et atelier_id sont requis' });
  }

  // ── Génération automatique du code pièce ──────────────────────────────────
  // Format : <3 premières lettres de l'atelier en majuscules>-<numéro sur 3 chiffres>
  // Exemple : LAV-001, CUI-007
  const [atelierRow] = await db.query('SELECT nom FROM ateliers WHERE id = ?', [atelier_id]);
  if (!atelierRow.length) return res.status(400).json({ message: 'Atelier introuvable' });

  // Préfixe = 3 premières lettres du nom de l'atelier (ex: "LAVAGE" → "LAV")
  const prefix = atelierRow[0].nom.substring(0, 3).toUpperCase();

  // Trouve le dernier code existant pour ce préfixe afin d'incrémenter le numéro
  const [lastRow] = await db.query(
    'SELECT code_piece FROM pieces WHERE code_piece LIKE ? ORDER BY code_piece DESC LIMIT 1',
    [`${prefix}-%`]
  );

  let nextNum = 1;
  if (lastRow.length) {
    // Extrait le numéro après le tiret (ex: "LAV-007" → 7)
    const parts = lastRow[0].code_piece.split('-');
    const lastNum = parseInt(parts[parts.length - 1]);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }

  // Formate le numéro sur 3 chiffres (ex: 7 → "007")
  const code_piece = `${prefix}-${String(nextNum).padStart(3, '0')}`;

  const [result] = await db.query(
    `INSERT INTO pieces
      (code_piece, designation, reference_fournisseur, atelier_id, marque_id,
       stock_mini, stock_neuf, stock_occasion, prix_neuf, prix_occasion, emplacement_physique)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code_piece,
      designation.trim(),
      reference_fournisseur || null,
      atelier_id,
      marque_id || null,
      stock_mini || 0,
      stock_neuf || 0,
      stock_occasion || 0,
      prix_neuf || 0,
      prix_occasion || 0,
      emplacement_physique || null,
    ]
  );

  const pieceId = result.insertId;

  // Si un stock initial est renseigné, on crée un mouvement d'entrée automatique
  // pour que l'historique reste cohérent dès la création
  const qteNeuf = parseInt(stock_neuf) || 0;
  const qteOcc  = parseInt(stock_occasion) || 0;
  if (qteNeuf > 0 || qteOcc > 0) {
    await db.query(
      `INSERT INTO mouvements
        (piece_id, utilisateur_id, qte_entree_neuf, qte_entree_occasion, commentaire)
       VALUES (?, ?, ?, ?, 'Stock initial à la création')`,
      [pieceId, req.user.id, qteNeuf, qteOcc]
    );
  }

  res.status(201).json({ id: pieceId, code_piece, message: 'Pièce créée' });
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/pieces/:id
// Modifie les informations d'une pièce
// IMPORTANT : ne modifie PAS les stocks directement — toujours passer par un mouvement
// Archive chaque champ modifié dans pieces_historique
// ─────────────────────────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  const {
    designation, reference_fournisseur,
    atelier_id, marque_id, stock_mini,
    prix_neuf, prix_occasion, emplacement_physique,
  } = req.body;

  // Récupère les valeurs actuelles pour comparer avant modification
  const [rows] = await db.query('SELECT * FROM pieces WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'Pièce introuvable' });
  const avant = rows[0];

  // Libellés lisibles pour l'historique
  const LABELS = {
    designation:           'Désignation',
    reference_fournisseur: 'Référence fournisseur',
    atelier_id:            'Atelier',
    marque_id:             'Marque',
    stock_mini:            'Stock minimum',
    prix_neuf:             'Prix neuf',
    prix_occasion:         'Prix occasion',
    emplacement_physique:  'Emplacement physique',
  };

  // Valeurs normalisées (même type) pour comparaison fiable
  const apres = {
    designation:           designation,
    reference_fournisseur: reference_fournisseur || null,
    atelier_id:            Number(atelier_id),
    marque_id:             marque_id ? Number(marque_id) : null,
    stock_mini:            Number(stock_mini) || 0,
    prix_neuf:             Number(prix_neuf)  || 0,
    prix_occasion:         Number(prix_occasion) || 0,
    emplacement_physique:  emplacement_physique || null,
  };

  // Détecte les champs qui ont changé et les insère dans pieces_historique
  const diffs = Object.keys(LABELS).filter(champ => {
    const a = avant[champ] === null ? null : String(avant[champ]);
    const b = apres[champ]  === null ? null : String(apres[champ]);
    return a !== b;
  });

  if (diffs.length > 0) {
    const lignes = diffs.map(champ => [
      req.params.id,
      req.user.id,
      LABELS[champ],
      avant[champ] === null ? null : String(avant[champ]),
      apres[champ]  === null ? null : String(apres[champ]),
    ]);
    try {
      await db.query(
        `INSERT INTO pieces_historique (piece_id, utilisateur_id, champ, ancienne_valeur, nouvelle_valeur)
         VALUES ?`,
        [lignes]
      );
    } catch (e) {
      if (e.code !== 'ER_NO_SUCH_TABLE') throw e;
      // Table pas encore créée — on continue sans archiver
    }
  }

  // code_piece n'est pas modifiable après création (identifiant généré automatiquement)
  await db.query(
    `UPDATE pieces SET
      designation=?, reference_fournisseur=?,
      atelier_id=?, marque_id=?, stock_mini=?,
      prix_neuf=?, prix_occasion=?, emplacement_physique=?
     WHERE id=?`,
    [
      designation, reference_fournisseur || null,
      atelier_id, marque_id || null, stock_mini || 0,
      prix_neuf || 0, prix_occasion || 0,
      emplacement_physique || null,
      req.params.id,
    ]
  );
  res.json({ message: 'Pièce modifiée' });
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/pieces/:id/historique
// Retourne l'historique des modifications de la fiche pièce
// ─────────────────────────────────────────────────────────────────────────────
exports.getHistorique = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ph.id, ph.date_modif, ph.champ, ph.ancienne_valeur, ph.nouvelle_valeur,
              CONCAT(u.prenom, ' ', u.nom) AS utilisateur_nom
       FROM pieces_historique ph
       JOIN utilisateurs u ON u.id = ph.utilisateur_id
       WHERE ph.piece_id = ?
       ORDER BY ph.date_modif DESC
       LIMIT 200`,
      [req.params.id]
    );
    res.json(rows);
  } catch (e) {
    // Table pas encore créée — retourne un tableau vide sans crasher
    if (e.code === 'ER_NO_SUCH_TABLE') return res.json([]);
    throw e;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/pieces/:id
// Suppression physique d'une pièce — admin seulement
// Bloqué si la pièce a des mouvements (pour ne pas perdre l'historique)
// ─────────────────────────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  // Vérifie l'existence d'au moins un mouvement lié à cette pièce
  const [mvts] = await db.query(
    'SELECT id FROM mouvements WHERE piece_id = ? LIMIT 1',
    [req.params.id]
  );

  // S'il y a des mouvements, on refuse : l'historique doit rester cohérent
  if (mvts.length) {
    return res.status(409).json({ message: 'Impossible : des mouvements existent pour cette pièce' });
  }

  // Aucun mouvement → suppression physique sécurisée
  await db.query('DELETE FROM pieces WHERE id = ?', [req.params.id]);
  res.json({ message: 'Pièce supprimée' });
};

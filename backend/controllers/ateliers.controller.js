// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/ateliers
// Liste tous les ateliers triés par nom (CUISSON, FROID, LAVAGE, MULTIMEDIA)
// ─────────────────────────────────────────────────────────────────────────────
exports.list = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM ateliers ORDER BY nom');
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/ateliers
// Crée un nouvel atelier — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const { nom, description } = req.body;

  // Le nom est obligatoire
  if (!nom) return res.status(400).json({ message: 'Nom requis' });

  // trim() supprime les espaces, toUpperCase() normalise le nom en majuscules (convention)
  const [result] = await db.query(
    'INSERT INTO ateliers (nom, description) VALUES (?, ?)',
    [nom.trim().toUpperCase(), description || null]
  );
  res.status(201).json({ id: result.insertId, message: 'Atelier créé' });
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/ateliers/:id
// Modifie le nom et la description d'un atelier — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  const { nom, description } = req.body;
  await db.query(
    'UPDATE ateliers SET nom=?, description=? WHERE id=?',
    [nom.trim().toUpperCase(), description || null, req.params.id]
  );
  res.json({ message: 'Atelier modifié' });
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/ateliers/:id
// Supprime un atelier — admin seulement
// Refuse la suppression si des pièces sont encore rattachées à cet atelier
// (intégrité référentielle : on ne peut pas orpheliner des pièces)
// ─────────────────────────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  // Vérifie si au moins une pièce utilise cet atelier
  const [pieces] = await db.query(
    'SELECT id FROM pieces WHERE atelier_id = ? LIMIT 1',
    [req.params.id]
  );

  // S'il existe des pièces associées, on bloque la suppression
  if (pieces.length) {
    return res.status(409).json({ message: 'Impossible : des pièces sont associées à cet atelier' });
  }

  // Aucune pièce associée → suppression physique de l'atelier
  await db.query('DELETE FROM ateliers WHERE id = ?', [req.params.id]);
  res.json({ message: 'Atelier supprimé' });
};

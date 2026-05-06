// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/marques
// Liste toutes les marques triées alphabétiquement
// ─────────────────────────────────────────────────────────────────────────────
exports.list = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM marques ORDER BY nom');
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/marques
// Ajoute une nouvelle marque — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const { nom } = req.body;

  if (!nom) return res.status(400).json({ message: 'Nom requis' });

  const [result] = await db.query(
    'INSERT INTO marques (nom) VALUES (?)',
    [nom.trim()] // trim() pour éviter les espaces accidentels
  );
  res.status(201).json({ id: result.insertId, message: 'Marque créée' });
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/marques/:id
// Renomme une marque existante — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  const { nom } = req.body;
  if (!nom) return res.status(400).json({ message: 'Nom requis' });

  await db.query('UPDATE marques SET nom=? WHERE id=?', [nom.trim(), req.params.id]);
  res.json({ message: 'Marque modifiée' });
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/marques/:id
// Supprime une marque — admin seulement
// Refuse la suppression si des pièces utilisent encore cette marque
// ─────────────────────────────────────────────────────────────────────────────
exports.remove = async (req, res) => {
  // Vérifie si au moins une pièce référence cette marque
  const [pieces] = await db.query(
    'SELECT id FROM pieces WHERE marque_id = ? LIMIT 1',
    [req.params.id]
  );

  // Blocage si la marque est encore utilisée
  if (pieces.length) {
    return res.status(409).json({ message: 'Impossible : des pièces utilisent cette marque' });
  }

  await db.query('DELETE FROM marques WHERE id = ?', [req.params.id]);
  res.json({ message: 'Marque supprimée' });
};

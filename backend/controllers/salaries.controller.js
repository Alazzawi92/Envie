const db = require('../config/db');

// GET /api/salaries — liste tous les salariés triés par nom
exports.list = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM salaries ORDER BY nom');
  res.json(rows);
};

// POST /api/salaries — ajoute un salarié — admin seulement
exports.create = async (req, res) => {
  const { nom } = req.body;
  if (!nom?.trim()) return res.status(400).json({ message: 'Nom requis' });
  const [result] = await db.query(
    'INSERT INTO salaries (nom) VALUES (?)',
    [nom.trim()]
  );
  res.status(201).json({ id: result.insertId, message: 'Salarié ajouté' });
};

// DELETE /api/salaries/:id — supprime un salarié — admin seulement
exports.remove = async (req, res) => {
  await db.query('DELETE FROM salaries WHERE id = ?', [req.params.id]);
  res.json({ message: 'Salarié supprimé' });
};

// bcryptjs pour hasher les mots de passe avant de les stocker en base
const bcrypt = require('bcryptjs');

// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/users
// Liste tous les utilisateurs (actifs et inactifs) — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.list = async (req, res) => {
  // On ne renvoie jamais le mot de passe hashé
  const [rows] = await db.query(
    'SELECT id, nom, prenom, email, role, actif, created_at FROM utilisateurs ORDER BY nom, prenom'
  );
  res.json(rows);
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/users
// Crée un nouvel utilisateur avec un mot de passe hashé — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.create = async (req, res) => {
  const { nom, prenom, email, mot_de_passe, role } = req.body;

  // Vérification que les champs obligatoires sont présents
  if (!nom || !prenom || !email || !mot_de_passe) {
    return res.status(400).json({ message: 'Champs obligatoires manquants' });
  }

  // Hash du mot de passe (jamais stocker en clair dans la base)
  const hash = await bcrypt.hash(mot_de_passe, 10);

  // Insertion en base — trim() enlève les espaces, toLowerCase() normalise l'email
  const [result] = await db.query(
    'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)',
    [nom.trim(), prenom.trim(), email.trim().toLowerCase(), hash, role || 'gestionnaire']
  );

  // Retourne l'identifiant généré automatiquement par MySQL (AUTO_INCREMENT)
  res.status(201).json({ id: result.insertId, message: 'Utilisateur créé' });
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/users/:id
// Modifie les informations d'un utilisateur — admin seulement
// Note : ne modifie pas le mot de passe (utiliser reset-password pour ça)
// ─────────────────────────────────────────────────────────────────────────────
exports.update = async (req, res) => {
  const { nom, prenom, email, role, actif } = req.body;

  await db.query(
    'UPDATE utilisateurs SET nom=?, prenom=?, email=?, role=?, actif=? WHERE id=?',
    // Si actif n'est pas envoyé, on garde la valeur 1 (actif par défaut)
    [nom, prenom, email, role, actif !== undefined ? actif : 1, req.params.id]
  );
  res.json({ message: 'Utilisateur modifié' });
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/users/:id
// Désactive un utilisateur (suppression logique : actif=0, données conservées)
// On ne supprime pas physiquement pour garder l'historique des mouvements intègre
// ─────────────────────────────────────────────────────────────────────────────
exports.deactivate = async (req, res) => {
  // Empêche un admin de se désactiver lui-même (sinon plus d'accès admin)
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'Impossible de désactiver votre propre compte' });
  }

  // Passe actif à 0 — l'utilisateur ne pourra plus se connecter
  await db.query('UPDATE utilisateurs SET actif = 0 WHERE id = ?', [req.params.id]);
  res.json({ message: 'Utilisateur désactivé' });
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/users/:id/reset-password
// Réinitialise le mot de passe d'un utilisateur — admin seulement
// ─────────────────────────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  const { nouveau_mot_de_passe } = req.body;

  // Validation de la longueur minimale
  if (!nouveau_mot_de_passe || nouveau_mot_de_passe.length < 8) {
    return res.status(400).json({ message: 'Mot de passe trop court (min 8 caractères)' });
  }

  // Hash du nouveau mot de passe avant stockage
  const hash = await bcrypt.hash(nouveau_mot_de_passe, 10);

  await db.query(
    'UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?',
    [hash, req.params.id]
  );
  res.json({ message: 'Mot de passe réinitialisé' });
};

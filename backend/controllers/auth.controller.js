// Importation de bcryptjs pour comparer les mots de passe hashés en base de données
const bcrypt = require('bcryptjs');

// Importation de jsonwebtoken pour créer et signer les tokens JWT
const jwt = require('jsonwebtoken');

// Importation du pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Connexion de l'utilisateur : vérifie email + mot de passe, retourne un token JWT
// ─────────────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  // Récupère les champs envoyés dans le corps de la requête JSON
  const { email, mot_de_passe } = req.body;

  // Validation basique : les deux champs sont obligatoires
  if (!email || !mot_de_passe) {
    return res.status(400).json({ message: 'Email et mot de passe requis' });
  }

  // Recherche l'utilisateur par email, uniquement s'il est actif (actif=1)
  // Les comptes désactivés (actif=0) ne peuvent pas se connecter
  const [rows] = await db.query(
    'SELECT * FROM utilisateurs WHERE email = ? AND actif = 1',
    [email]
  );

  // Si aucun utilisateur trouvé avec cet email, on refuse sans préciser pourquoi
  // (message générique pour ne pas indiquer si l'email existe ou non — sécurité)
  if (!rows.length) {
    return res.status(401).json({ message: 'Identifiants incorrects' });
  }

  // L'utilisateur trouvé en base
  const user = rows[0];

  // Compare le mot de passe en clair envoyé avec le hash bcrypt stocké en base
  // bcrypt.compare() retourne true si le mot de passe correspond
  const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe);

  // Mot de passe incorrect → même message générique (sécurité)
  if (!valid) {
    return res.status(401).json({ message: 'Identifiants incorrects' });
  }

  // Création du token JWT avec les infos de l'utilisateur
  // Ces données seront accessibles via req.user dans les routes protégées
  const token = jwt.sign(
    {
      id:     user.id,      // identifiant unique en base
      role:   user.role,    // 'admin' ou 'gestionnaire' — utilisé par le middleware role.js
      nom:    user.nom,
      prenom: user.prenom,
    },
    process.env.JWT_SECRET,                    // clé secrète pour signer le token
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' } // durée de validité (8h par défaut)
  );

  // Retourne le token et les infos de base de l'utilisateur au frontend
  // Le frontend stocke le token dans localStorage et l'envoie dans chaque requête suivante
  res.json({
    token,
    user: {
      id:     user.id,
      nom:    user.nom,
      prenom: user.prenom,
      email:  user.email,
      role:   user.role,
    },
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auth/me
// Retourne les infos de l'utilisateur actuellement connecté (depuis son token)
// ─────────────────────────────────────────────────────────────────────────────
exports.me = async (req, res) => {
  // req.user.id est rempli par le middleware auth.js à partir du token JWT
  const [rows] = await db.query(
    // On ne renvoie pas le mot de passe hashé au frontend
    'SELECT id, nom, prenom, email, role FROM utilisateurs WHERE id = ? AND actif = 1',
    [req.user.id]
  );

  // Si l'utilisateur a été désactivé depuis la création du token
  if (!rows.length) return res.status(404).json({ message: 'Utilisateur introuvable' });

  // Retourne les infos de l'utilisateur connecté
  res.json(rows[0]);
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/auth/password
// Permet à un utilisateur de changer son propre mot de passe
// ─────────────────────────────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  const { ancien_mot_de_passe, nouveau_mot_de_passe } = req.body;

  // Les deux champs sont obligatoires
  if (!ancien_mot_de_passe || !nouveau_mot_de_passe) {
    return res.status(400).json({ message: 'Champs requis manquants' });
  }

  // Le nouveau mot de passe doit faire au moins 8 caractères
  if (nouveau_mot_de_passe.length < 8) {
    return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' });
  }

  // Récupère le hash du mot de passe actuel en base pour le comparer
  const [rows] = await db.query(
    'SELECT mot_de_passe FROM utilisateurs WHERE id = ?',
    [req.user.id]
  );

  // Vérifie que l'ancien mot de passe saisi est correct
  const valid = await bcrypt.compare(ancien_mot_de_passe, rows[0].mot_de_passe);
  if (!valid) {
    return res.status(400).json({ message: 'Ancien mot de passe incorrect' });
  }

  // Hash le nouveau mot de passe avec un facteur de coût de 10 (standard recommandé)
  const hash = await bcrypt.hash(nouveau_mot_de_passe, 10);

  // Met à jour le mot de passe en base de données
  await db.query(
    'UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?',
    [hash, req.user.id]
  );

  res.json({ message: 'Mot de passe modifié' });
};

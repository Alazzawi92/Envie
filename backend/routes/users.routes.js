// Routeur pour la gestion des utilisateurs (réservé aux admins)
const router      = require('express').Router();
const ctrl        = require('../controllers/users.controller');
const auth        = require('../middleware/auth');
const requireRole = require('../middleware/role');

// Applique les deux middlewares sur TOUTES les routes de ce fichier :
// 1. auth        → vérifie que l'utilisateur est connecté (token JWT valide)
// 2. requireRole → vérifie que son rôle est 'admin'
// Si l'une de ces vérifications échoue, la requête est rejetée avant d'atteindre le controller
router.use(auth, requireRole('admin'));

// GET /api/users — liste tous les utilisateurs
router.get('/', ctrl.list);

// POST /api/users — crée un nouvel utilisateur
router.post('/', ctrl.create);

// PUT /api/users/:id — modifie un utilisateur existant (:id = identifiant en base)
router.put('/:id', ctrl.update);

// DELETE /api/users/:id — désactive un utilisateur (suppression logique, actif=0)
router.delete('/:id', ctrl.deactivate);

// PUT /api/users/:id/reset-password — réinitialise le mot de passe d'un utilisateur
router.put('/:id/reset-password', ctrl.resetPassword);

module.exports = router;

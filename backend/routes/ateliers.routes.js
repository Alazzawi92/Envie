// Routeur pour la gestion des ateliers (LAVAGE, CUISSON, FROID, MULTIMEDIA)
const router      = require('express').Router();
const ctrl        = require('../controllers/ateliers.controller');
const auth        = require('../middleware/auth');
const requireRole = require('../middleware/role');

// GET /api/ateliers — liste tous les ateliers
// Accessible à tous les utilisateurs connectés (admin et gestionnaire)
router.get('/', auth, ctrl.list);

// POST /api/ateliers — crée un nouvel atelier
// Réservé à l'admin : requireRole('admin') bloque les gestionnaires
router.post('/', auth, requireRole('admin'), ctrl.create);

// PUT /api/ateliers/:id — modifie un atelier existant
router.put('/:id', auth, requireRole('admin'), ctrl.update);

// DELETE /api/ateliers/:id — supprime un atelier (uniquement si aucune pièce associée)
router.delete('/:id', auth, requireRole('admin'), ctrl.remove);

module.exports = router;

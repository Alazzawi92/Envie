// Routeur pour la gestion des marques (Bosch, Samsung, LG, etc.)
const router      = require('express').Router();
const ctrl        = require('../controllers/marques.controller');
const auth        = require('../middleware/auth');
const requireRole = require('../middleware/role');

// GET /api/marques — liste toutes les marques
// Accessible à tous les utilisateurs connectés
router.get('/', auth, ctrl.list);

// POST /api/marques — ajoute une nouvelle marque
// Réservé à l'admin
router.post('/', auth, requireRole('admin'), ctrl.create);

// PUT /api/marques/:id — renomme une marque existante
router.put('/:id', auth, requireRole('admin'), ctrl.update);

// DELETE /api/marques/:id — supprime une marque (uniquement si aucune pièce l'utilise)
router.delete('/:id', auth, requireRole('admin'), ctrl.remove);

module.exports = router;

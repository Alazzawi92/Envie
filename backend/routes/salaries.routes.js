const router      = require('express').Router();
const ctrl        = require('../controllers/salaries.controller');
const auth        = require('../middleware/auth');
const requireRole = require('../middleware/role');

// GET /api/salaries — accessible à tous les utilisateurs connectés
router.get('/', auth, ctrl.list);

// POST /api/salaries — admin seulement
router.post('/', auth, requireRole('admin'), ctrl.create);

// DELETE /api/salaries/:id — admin seulement
router.delete('/:id', auth, requireRole('admin'), ctrl.remove);

module.exports = router;

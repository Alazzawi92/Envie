// Routeur pour le tableau de bord (statistiques globales)
const router = require('express').Router();
const ctrl   = require('../controllers/dashboard.controller');
const auth   = require('../middleware/auth');

// GET /api/dashboard — retourne les statistiques globales :
//   - totaux (nb pièces, stock total, ruptures, alertes, valeur)
//   - stocks par atelier
//   - 10 derniers mouvements
//   - liste des pièces en alerte ou rupture
router.get('/', auth, ctrl.stats);

module.exports = router;

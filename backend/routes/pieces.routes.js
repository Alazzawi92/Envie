// Routeur pour la gestion du catalogue de pièces détachées
const router      = require('express').Router();
const ctrl        = require('../controllers/pieces.controller');
const auth        = require('../middleware/auth');
const requireRole = require('../middleware/role');

// GET /api/pieces — liste les pièces avec filtres optionnels (?search=&atelier_id=&alerte=1)
// Accessible à tous les utilisateurs connectés
router.get('/', auth, ctrl.list);

// GET /api/pieces/:id/historique — historique des modifications de la fiche pièce
// DOIT être avant /:id pour ne pas être absorbé par le pattern générique
router.get('/:id/historique', auth, ctrl.getHistorique);

// GET /api/pieces/:id — détail d'une pièce (stocks, prix, infos complètes)
router.get('/:id', auth, ctrl.get);

// POST /api/pieces — crée une nouvelle pièce dans le catalogue
// Accessible à admin et gestionnaire
router.post('/', auth, ctrl.create);

// PUT /api/pieces/:id — modifie les infos d'une pièce (sauf les stocks — géré via mouvements)
router.put('/:id', auth, ctrl.update);

// DELETE /api/pieces/:id — supprime physiquement une pièce
// Réservé à l'admin, et uniquement si la pièce n'a aucun mouvement en historique
router.delete('/:id', auth, requireRole('admin'), ctrl.remove);

module.exports = router;

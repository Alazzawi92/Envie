const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/mouvements.controller');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

router.get('/', auth, ctrl.list);
router.get('/utilisateurs', auth, ctrl.listUtilisateurs);

router.post('/', auth,
  body('piece_id').isInt({ min: 1 }).withMessage('piece_id doit être un entier positif'),
  body('qte_entree_neuf').optional().isInt({ min: 0 }).withMessage('qte_entree_neuf invalide'),
  body('qte_entree_occasion').optional().isInt({ min: 0 }).withMessage('qte_entree_occasion invalide'),
  body('qte_sortie_neuf').optional().isInt({ min: 0 }).withMessage('qte_sortie_neuf invalide'),
  body('qte_sortie_occasion').optional().isInt({ min: 0 }).withMessage('qte_sortie_occasion invalide'),
  body('remplacement_physique').optional({ nullable: true }).isBoolean().withMessage('remplacement_physique invalide'),
  body('prix_neuf').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('prix_neuf invalide'),
  body('prix_occasion').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('prix_occasion invalide'),
  body('commentaire').optional({ nullable: true }).isString().isLength({ max: 500 }).withMessage('Commentaire trop long'),
  body('destinataire_nom').optional({ nullable: true }).isString().isLength({ max: 100 }).withMessage('Nom destinataire trop long'),
  validate,
  ctrl.create
);

module.exports = router;

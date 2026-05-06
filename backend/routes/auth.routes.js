const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/auth.controller');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

router.post('/login',
  body('email').isEmail().withMessage('Email invalide'),
  body('mot_de_passe').isString().notEmpty().isLength({ max: 100 }).withMessage('Mot de passe invalide'),
  validate,
  ctrl.login
);

router.get('/me', auth, ctrl.me);

router.put('/password', auth,
  body('ancien_mot_de_passe').isString().notEmpty().withMessage('Ancien mot de passe requis'),
  body('nouveau_mot_de_passe').isString().isLength({ min: 8, max: 100 }).withMessage('Le nouveau mot de passe doit contenir au moins 8 caractères'),
  validate,
  ctrl.changePassword
);

module.exports = router;

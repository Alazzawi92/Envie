// Middleware de contrôle des rôles
// Retourne un middleware configuré pour n'autoriser que certains rôles
// Utilisation : router.delete('/:id', auth, requireRole('admin'), ctrl.remove)
//
// Le paramètre ...roles permet de passer un ou plusieurs rôles autorisés :
//   requireRole('admin')              → seul l'admin peut accéder
//   requireRole('admin', 'gestionnaire') → les deux rôles peuvent accéder
module.exports = function requireRole(...roles) {
  // Retourne le vrai middleware Express
  return (req, res, next) => {
    // req.user est rempli par le middleware auth.js juste avant
    // On vérifie que le rôle de l'utilisateur connecté est dans la liste autorisée
    if (!roles.includes(req.user?.role)) {
      // 403 Forbidden = authentifié mais pas autorisé (différent de 401 = non authentifié)
      return res.status(403).json({ message: 'Accès interdit' });
    }

    // Rôle autorisé → on passe à la route suivante
    next();
  };
};

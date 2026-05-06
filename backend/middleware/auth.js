// Importation de jsonwebtoken pour vérifier les tokens JWT
const jwt = require('jsonwebtoken');

// Middleware d'authentification — à placer sur toutes les routes protégées
// Un middleware Express reçoit (req, res, next) :
//   req  = la requête HTTP entrante
//   res  = la réponse HTTP à envoyer
//   next = fonction à appeler pour passer au middleware/route suivant
module.exports = function auth(req, res, next) {
  // Récupère l'en-tête Authorization envoyé par le frontend
  // Format attendu : "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  const header = req.headers['authorization'];

  // Si l'en-tête est absent ou ne commence pas par "Bearer ", on refuse l'accès
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant' });
  }

  // Extrait le token en supprimant les 7 premiers caractères ("Bearer ")
  const token = header.slice(7);

  try {
    // Vérifie la signature du token avec le secret JWT défini dans .env
    // Si le token est valide, jwt.verify() retourne les données qu'il contient
    // (id, role, nom, prenom — enregistrés lors du login)
    req.user = jwt.verify(token, process.env.JWT_SECRET);

    // Token valide → on passe à la route suivante
    next();
  } catch {
    // Token invalide (mauvaise signature) ou expiré (après 8h par défaut)
    res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};

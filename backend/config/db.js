// Importation de mysql2 avec support des Promises (async/await)
// mysql2/promise permet d'utiliser await sur les requêtes SQL sans callbacks
const mysql = require('mysql2/promise');

// Création d'un "pool" de connexions MySQL
// Un pool maintient plusieurs connexions ouvertes en permanence et les réutilise,
// ce qui est plus performant qu'ouvrir/fermer une connexion à chaque requête
const pool = mysql.createPool({
  // Adresse du serveur MySQL (localhost = même machine)
  host:     process.env.DB_HOST     || 'localhost',

  // Port MySQL (3306 par défaut)
  port:     parseInt(process.env.DB_PORT) || 3306,

  // Nom de la base de données à utiliser
  database: process.env.DB_NAME     || 'stock_envie',

  // Nom d'utilisateur MySQL
  user:     process.env.DB_USER     || 'root',

  // Mot de passe MySQL (vide par défaut en développement local)
  password: process.env.DB_PASSWORD || '',

  // Attendre qu'une connexion soit disponible si le pool est plein (plutôt que d'échouer)
  waitForConnections: true,

  // Nombre maximum de connexions simultanées dans le pool
  connectionLimit:    10,

  // 0 = pas de limite de requêtes en attente si toutes les connexions sont occupées
  queueLimit:         0,

  // Force le fuseau horaire UTC pour éviter les décalages d'heure en base de données
  timezone: '+00:00',
});

// Export du pool pour l'utiliser dans tous les controllers via require('../config/db')
module.exports = pool;

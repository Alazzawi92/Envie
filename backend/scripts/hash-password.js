// Utilitaire pour générer un hash bcrypt
// Usage : node backend/scripts/hash-password.js <mot_de_passe>
const bcrypt = require('bcryptjs');

const password = process.argv[2];
if (!password) {
  console.error('Usage: node hash-password.js <mot_de_passe>');
  process.exit(1);
}

bcrypt.hash(password, 10).then(hash => {
  console.log(hash);
});

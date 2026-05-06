-- ============================================================
-- StockEnvie — Données initiales
-- Envie Charente-Maritime
-- ============================================================
-- Mot de passe des utilisateurs de test : Admin1234
-- ============================================================

USE stock_envie;

-- Ateliers
INSERT IGNORE INTO ateliers (nom, description) VALUES
  ('LAVAGE',     'Lave-linge, lave-vaisselle, sèche-linge'),
  ('CUISSON',    'Fours, plaques de cuisson, cuisinières'),
  ('FROID',      'Réfrigérateurs, congélateurs'),
  ('MULTIMEDIA', 'Téléviseurs, équipements multimédia');

-- Marques
INSERT IGNORE INTO marques (nom) VALUES
  ('Amica'), ('Beko'), ('Bosch'), ('Brandt'), ('Candy'),
  ('Electrolux'), ('Essentiel B'), ('Fagor'), ('Hisense'), ('Hotpoint'),
  ('Laden'), ('LG'), ('Miele'), ('Neff'), ('PP'),
  ('Samsung'), ('Scholtes'), ('Siemens'), ('Vedette'), ('Vestel'),
  ('Whirlpool');

-- Utilisateurs (mot de passe : Admin1234)
-- Pour générer un nouveau hash : node backend/scripts/hash-password.js <mot_de_passe>
INSERT IGNORE INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES
  ('Administrateur', 'Envie', 'admin@envie17.fr',
   '$2a$10$yixZpjiN7XWA0S9DR/04NefVSG2HiBmoU.z97NvhBarW32sjfDQyS', 'admin'),
  ('Dupont', 'Marie', 'marie.dupont@envie17.fr',
   '$2a$10$yixZpjiN7XWA0S9DR/04NefVSG2HiBmoU.z97NvhBarW32sjfDQyS', 'gestionnaire'),
  ('Martin', 'Jean', 'jean.martin@envie17.fr',
   '$2a$10$yixZpjiN7XWA0S9DR/04NefVSG2HiBmoU.z97NvhBarW32sjfDQyS', 'gestionnaire');

-- Pièces de démonstration
INSERT IGNORE INTO pieces
  (code_piece, designation, reference_fournisseur, atelier_id, marque_id,
   stock_mini, stock_neuf, stock_occasion, prix_neuf, prix_occasion, emplacement_physique)
VALUES
  ('LAV-001', 'Balai essuie-glace lave-linge',  'REF-LAV-001', 1, NULL, 2,  5,  3, 12.50,  6.00, 'A1-01'),
  ('LAV-002', 'Pompe de vidange universelle',    'REF-LAV-002', 1, NULL, 1,  3,  2, 25.00, 10.00, 'A1-02'),
  ('LAV-003', 'Joint de hublot Bosch/Siemens',   'REF-LAV-003', 1,    3, 2,  4,  1, 18.00,  8.00, 'A1-03'),
  ('CUI-001', 'Résistance four circulaire 2200W', 'REF-CUI-001', 2, NULL, 1,  2,  1, 22.00,  9.00, 'B2-01'),
  ('CUI-002', 'Thermostat four 50-300°C',         'REF-CUI-002', 2, NULL, 1,  3,  0, 15.00,  0.00, 'B2-02'),
  ('FRO-001', 'Motoventilateur réfrigérateur',    'REF-FRO-001', 3, NULL, 1,  2,  2, 28.00, 12.00, 'C3-01'),
  ('FRO-002', 'Thermostat réfrigérateur',          'REF-FRO-002', 3, NULL, 2,  1,  0,  8.50,  0.00, 'C3-02'),
  ('MUL-001', 'Alimentation TV LED 32"',           'REF-MUL-001', 4, NULL, 1,  2,  1, 35.00, 15.00, 'D4-01'),
  ('MUL-002', 'Dalle LED 32" HD',                  'REF-MUL-002', 4, NULL, 1,  1,  0, 90.00,  0.00, 'D4-02');

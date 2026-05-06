-- ============================================================
-- StockEnvie - Schéma base de données MySQL
-- Envie Charente-Maritime
-- ============================================================

CREATE DATABASE IF NOT EXISTS stockenvie
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stockenvie;

-- ============================================================
-- Table : ateliers
-- Gérée exclusivement par l'administrateur
-- ============================================================
CREATE TABLE ateliers (
  id         INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  nom        VARCHAR(50)     NOT NULL,
  description VARCHAR(255)   NULL,
  created_at TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_atelier_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Données initiales
INSERT INTO ateliers (nom, description) VALUES
  ('LAVAGE',     'Lave-linge, lave-vaisselle, sèche-linge'),
  ('CUISSON',    'Fours, plaques de cuisson, cuisinières'),
  ('FROID',      'Réfrigérateurs, congélateurs'),
  ('MULTIMEDIA', 'Téléviseurs, équipements multimédia');

-- ============================================================
-- Table : marques
-- Extensible par l'administrateur
-- ============================================================
CREATE TABLE marques (
  id         INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  nom        VARCHAR(100)    NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_marque_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Données initiales (21 marques du cahier des charges)
INSERT INTO marques (nom) VALUES
  ('Amica'), ('Beko'), ('Bosch'), ('Brandt'), ('Candy'),
  ('Electrolux'), ('Essentiel B'), ('Fagor'), ('Hisense'), ('Hotpoint'),
  ('Laden'), ('LG'), ('Miele'), ('Neff'), ('PP'),
  ('Samsung'), ('Scholtes'), ('Siemens'), ('Vedette'), ('Vestel'),
  ('Whirlpool');

-- ============================================================
-- Table : utilisateurs
-- Rôles : 'admin' | 'gestionnaire'
-- ============================================================
CREATE TABLE utilisateurs (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  nom          VARCHAR(100)    NOT NULL,
  prenom       VARCHAR(100)    NOT NULL,
  email        VARCHAR(255)    NOT NULL,
  mot_de_passe VARCHAR(255)    NOT NULL,   -- bcrypt hash
  role         ENUM('admin','gestionnaire') NOT NULL DEFAULT 'gestionnaire',
  actif        TINYINT(1)      NOT NULL DEFAULT 1,
  created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_utilisateur_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : pieces
-- Catalogue complet des pièces détachées
-- ============================================================
CREATE TABLE pieces (
  id                    INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  atelier_id            INT UNSIGNED    NOT NULL,
  designation           VARCHAR(255)    NOT NULL,
  reference_fournisseur VARCHAR(100)    NULL,
  marque_id             INT UNSIGNED    NULL,
  stock_mini            INT UNSIGNED    NOT NULL DEFAULT 0,
  stock_neuf            INT UNSIGNED    NOT NULL DEFAULT 0,
  stock_occasion        INT UNSIGNED    NOT NULL DEFAULT 0,
  prix_neuf             DECIMAL(10,2)   NULL DEFAULT 0.00,
  prix_occasion         DECIMAL(10,2)   NULL DEFAULT 0.00,
  emplacement           VARCHAR(100)    NULL,
  created_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_piece_atelier    (atelier_id),
  KEY idx_piece_marque     (marque_id),
  KEY idx_piece_designation (designation(50)),
  CONSTRAINT fk_piece_atelier FOREIGN KEY (atelier_id) REFERENCES ateliers (id),
  CONSTRAINT fk_piece_marque  FOREIGN KEY (marque_id)  REFERENCES marques  (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vue utilitaire : état du stock avec alerte
CREATE OR REPLACE VIEW v_pieces_stock AS
SELECT
  p.id,
  p.designation,
  p.reference_fournisseur,
  a.nom                         AS atelier,
  m.nom                         AS marque,
  p.stock_mini,
  p.stock_neuf,
  p.stock_occasion,
  (p.stock_neuf + p.stock_occasion) AS stock_total,
  p.prix_neuf,
  p.prix_occasion,
  ROUND(p.stock_neuf    * p.prix_neuf    +
        p.stock_occasion * p.prix_occasion, 2) AS valeur_stock,
  p.emplacement,
  CASE
    WHEN (p.stock_neuf + p.stock_occasion) = 0
      THEN 'rupture'
    WHEN (p.stock_neuf + p.stock_occasion) <= p.stock_mini
      THEN 'alerte'
    ELSE 'disponible'
  END AS etat_stock
FROM  pieces p
JOIN  ateliers a ON a.id = p.atelier_id
LEFT JOIN marques  m ON m.id = p.marque_id;

-- ============================================================
-- Table : mouvements
-- Historique de tous les mouvements d'entrée / sortie
-- ============================================================
CREATE TABLE mouvements (
  id                        INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  piece_id                  INT UNSIGNED    NOT NULL,
  utilisateur_id            INT UNSIGNED    NOT NULL,
  date_mouvement            DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Quantités (4 types distincts, cohérent avec le fichier Excel)
  entree_neuf               INT UNSIGNED    NOT NULL DEFAULT 0,
  entree_occasion           INT UNSIGNED    NOT NULL DEFAULT 0,
  sortie_neuf               INT UNSIGNED    NOT NULL DEFAULT 0,
  sortie_occasion           INT UNSIGNED    NOT NULL DEFAULT 0,

  -- Provenance appareil (pour les entrées occasion = démontage)
  provenance_modele         VARCHAR(150)    NULL,
  provenance_numero_serie   VARCHAR(100)    NULL,
  provenance_marque         VARCHAR(100)    NULL,

  -- Destination appareil (pour les sorties = réparation)
  destination_modele        VARCHAR(150)    NULL,
  destination_numero_serie  VARCHAR(100)    NULL,
  destination_marque        VARCHAR(100)    NULL,

  -- Atelier demandeur (pour les sorties)
  atelier_demandeur_id      INT UNSIGNED    NULL,

  note                      TEXT            NULL,
  created_at                TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_mvt_piece       (piece_id),
  KEY idx_mvt_utilisateur (utilisateur_id),
  KEY idx_mvt_date        (date_mouvement),
  CONSTRAINT fk_mvt_piece
    FOREIGN KEY (piece_id)       REFERENCES pieces      (id),
  CONSTRAINT fk_mvt_utilisateur
    FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id),
  CONSTRAINT fk_mvt_atelier_dem
    FOREIGN KEY (atelier_demandeur_id) REFERENCES ateliers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : inventaires
-- Sessions d'inventaire physique
-- ============================================================
CREATE TABLE inventaires (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  utilisateur_id INT UNSIGNED  NOT NULL,
  date_debut   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_fin     DATETIME        NULL,
  statut       ENUM('en_cours','termine') NOT NULL DEFAULT 'en_cours',
  PRIMARY KEY (id),
  KEY idx_inv_utilisateur (utilisateur_id),
  CONSTRAINT fk_inv_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : inventaire_lignes
-- Détail de chaque ligne d'inventaire physique
-- ============================================================
CREATE TABLE inventaire_lignes (
  id                  INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  inventaire_id       INT UNSIGNED    NOT NULL,
  piece_id            INT UNSIGNED    NOT NULL,
  quantite_theorique_neuf     INT NOT NULL,
  quantite_theorique_occasion INT NOT NULL,
  quantite_comptee_neuf       INT NOT NULL DEFAULT 0,
  quantite_comptee_occasion   INT NOT NULL DEFAULT 0,
  ecart_neuf          INT GENERATED ALWAYS AS
                        (quantite_comptee_neuf - quantite_theorique_neuf) STORED,
  ecart_occasion      INT GENERATED ALWAYS AS
                        (quantite_comptee_occasion - quantite_theorique_occasion) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inv_piece (inventaire_id, piece_id),
  CONSTRAINT fk_invl_inventaire FOREIGN KEY (inventaire_id) REFERENCES inventaires (id),
  CONSTRAINT fk_invl_piece      FOREIGN KEY (piece_id)      REFERENCES pieces      (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : audit_log
-- Journalisation des actions critiques (exigence sécurité 6.3)
-- ============================================================
CREATE TABLE audit_log (
  id             BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  utilisateur_id INT UNSIGNED     NULL,
  action         VARCHAR(100)     NOT NULL,
  table_cible    VARCHAR(50)      NULL,
  entite_id      INT UNSIGNED     NULL,
  details        JSON             NULL,
  ip_address     VARCHAR(45)      NULL,
  created_at     TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_utilisateur (utilisateur_id),
  KEY idx_audit_date        (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

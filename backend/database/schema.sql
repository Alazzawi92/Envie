-- ============================================================
-- StockEnvie — Schéma base de données MySQL
-- Envie Charente-Maritime
-- ============================================================

CREATE DATABASE IF NOT EXISTS stock_envie
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stock_envie;

-- ============================================================
-- Table : ateliers
-- ============================================================
CREATE TABLE IF NOT EXISTS ateliers (
  id          INT           NOT NULL AUTO_INCREMENT,
  nom         VARCHAR(100)  NOT NULL,
  description TEXT          NULL,
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_atelier_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : marques
-- ============================================================
CREATE TABLE IF NOT EXISTS marques (
  id   INT          NOT NULL AUTO_INCREMENT,
  nom  VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_marque_nom (nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : utilisateurs
-- ============================================================
CREATE TABLE IF NOT EXISTS utilisateurs (
  id           INT          NOT NULL AUTO_INCREMENT,
  nom          VARCHAR(100) NOT NULL,
  prenom       VARCHAR(100) NOT NULL,
  email        VARCHAR(255) NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  role         ENUM('admin','gestionnaire') NOT NULL DEFAULT 'gestionnaire',
  actif        TINYINT(1)   NOT NULL DEFAULT 1,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_utilisateur_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : pieces
-- ============================================================
CREATE TABLE IF NOT EXISTS pieces (
  id                    INT            NOT NULL AUTO_INCREMENT,
  code_piece            VARCHAR(50)    NOT NULL,
  designation           VARCHAR(255)   NOT NULL,
  reference_fournisseur VARCHAR(255)   NULL,
  atelier_id            INT            NOT NULL,
  marque_id             INT            NULL,
  stock_mini            INT            NOT NULL DEFAULT 0,
  stock_neuf            INT            NOT NULL DEFAULT 0,
  stock_occasion        INT            NOT NULL DEFAULT 0,
  prix_neuf             DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  prix_occasion         DECIMAL(10,2)  NOT NULL DEFAULT 0.00,
  emplacement_physique  VARCHAR(255)   NULL,
  created_at            TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_piece_code (code_piece),
  KEY idx_piece_atelier (atelier_id),
  KEY idx_piece_marque  (marque_id),
  CONSTRAINT fk_piece_atelier FOREIGN KEY (atelier_id) REFERENCES ateliers (id),
  CONSTRAINT fk_piece_marque  FOREIGN KEY (marque_id)  REFERENCES marques  (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : mouvements
-- ============================================================
CREATE TABLE IF NOT EXISTS mouvements (
  id                      INT          NOT NULL AUTO_INCREMENT,
  piece_id                INT          NOT NULL,
  utilisateur_id          INT          NOT NULL,
  date_mouvement          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Provenance (appareil source, pour entrées occasion = démontage)
  provenance_autre        VARCHAR(255) NULL,
  provenance_modele       VARCHAR(255) NULL,
  provenance_num_serie    VARCHAR(255) NULL,
  provenance_marque       VARCHAR(255) NULL,

  -- Destination (appareil cible, pour les sorties = réparation)
  destination_modele      VARCHAR(255) NULL,
  destination_num_serie   VARCHAR(255) NULL,
  destination_marque      VARCHAR(255) NULL,

  -- Quantités (4 types distincts)
  qte_entree_neuf         INT          NOT NULL DEFAULT 0,
  qte_entree_occasion     INT          NOT NULL DEFAULT 0,
  qte_sortie_neuf         INT          NOT NULL DEFAULT 0,
  qte_sortie_occasion     INT          NOT NULL DEFAULT 0,

  atelier_demandeur_id    INT          NULL,
  destinataire_nom        VARCHAR(150) NULL,
  commentaire             TEXT         NULL,
  remplacement_physique   TINYINT(1)   NOT NULL DEFAULT 0,

  -- Type de sortie (SAV / produit / vente contraire)
  type_sortie             ENUM('SAV','produit','vente_contraire') NULL,
  sortie_demandeur        VARCHAR(150) NULL,  -- salarié demandeur (tous types)
  sortie_nom_client       VARCHAR(150) NULL,  -- SAV + vente contraire
  sortie_tel_client       VARCHAR(30)  NULL,  -- SAV + vente contraire
  sortie_num_dossier      VARCHAR(100) NULL,  -- SAV uniquement
  sortie_num_fap          VARCHAR(100) NULL,  -- Produit uniquement

  created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_mvt_piece       (piece_id),
  KEY idx_mvt_utilisateur (utilisateur_id),
  KEY idx_mvt_date        (date_mouvement),
  CONSTRAINT fk_mvt_piece
    FOREIGN KEY (piece_id)            REFERENCES pieces      (id),
  CONSTRAINT fk_mvt_utilisateur
    FOREIGN KEY (utilisateur_id)      REFERENCES utilisateurs (id),
  CONSTRAINT fk_mvt_atelier_dem
    FOREIGN KEY (atelier_demandeur_id) REFERENCES ateliers   (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Table : pieces_historique
-- Trace chaque modification de fiche pièce (qui, quand, quoi)
-- ============================================================
CREATE TABLE IF NOT EXISTS pieces_historique (
  id              INT          NOT NULL AUTO_INCREMENT,
  piece_id        INT          NOT NULL,
  utilisateur_id  INT          NOT NULL,
  date_modif      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  champ           VARCHAR(100) NOT NULL,  -- nom du champ modifié
  ancienne_valeur TEXT         NULL,      -- valeur avant modification
  nouvelle_valeur TEXT         NULL,      -- valeur après modification
  PRIMARY KEY (id),
  KEY idx_ph_piece (piece_id),
  CONSTRAINT fk_ph_piece       FOREIGN KEY (piece_id)       REFERENCES pieces      (id),
  CONSTRAINT fk_ph_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
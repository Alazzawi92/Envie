-- ============================================================
-- Migration : ajout des colonnes type de sortie sur mouvements
-- ============================================================

ALTER TABLE mouvements
  ADD COLUMN type_sortie        ENUM('SAV','produit','vente_contraire') NULL AFTER commentaire,
  ADD COLUMN sortie_demandeur   VARCHAR(150) NULL AFTER type_sortie,
  ADD COLUMN sortie_nom_client  VARCHAR(150) NULL AFTER sortie_demandeur,
  ADD COLUMN sortie_tel_client  VARCHAR(30)  NULL AFTER sortie_nom_client,
  ADD COLUMN sortie_num_dossier VARCHAR(100) NULL AFTER sortie_tel_client,
  ADD COLUMN sortie_num_fap     VARCHAR(100) NULL AFTER sortie_num_dossier;

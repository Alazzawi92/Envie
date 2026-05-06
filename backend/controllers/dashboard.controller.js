// Pool de connexion MySQL
const db = require('../config/db');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dashboard
// Retourne en une seule requête toutes les données du tableau de bord :
//   - totaux globaux du stock
//   - répartition par atelier
//   - 10 derniers mouvements
//   - liste des pièces en alerte ou rupture
// ─────────────────────────────────────────────────────────────────────────────
exports.stats = async (req, res) => {
  // ── Statistiques globales ─────────────────────────────────────────────────
  // Une seule requête SQL avec plusieurs agrégats (COUNT, SUM, CASE)
  // [[totaux]] = déstructuration : db.query retourne [rows, fields], et rows[0] = la première ligne
  const [[totaux]] = await db.query(`
    SELECT
      COUNT(*)                                                             AS total_pieces,
      SUM(stock_neuf + stock_occasion)                                    AS total_stock,
      -- Nombre de pièces en rupture totale (neuf + occasion = 0)
      SUM(CASE WHEN (stock_neuf + stock_occasion) = 0 THEN 1 ELSE 0 END) AS pieces_rupture,
      -- Nombre de pièces dont le stock total est positif mais sous le minimum
      SUM(CASE WHEN (stock_neuf + stock_occasion) > 0
                AND (stock_neuf + stock_occasion) <= stock_mini THEN 1 ELSE 0 END) AS pieces_alerte,
      -- Valeur totale du stock = somme(qté neuf × prix neuf + qté occasion × prix occasion)
      ROUND(SUM(stock_neuf * prix_neuf + stock_occasion * prix_occasion), 2) AS valeur_totale
    FROM pieces
  `);

  // ── Stocks par atelier ────────────────────────────────────────────────────
  // LEFT JOIN pour inclure les ateliers sans pièces (nb_pieces = 0)
  const [par_atelier] = await db.query(`
    SELECT
      a.id, a.nom,
      COUNT(p.id)                          AS nb_pieces,    -- nombre de références dans l'atelier
      SUM(p.stock_neuf + p.stock_occasion) AS stock_total,  -- unités totales en stock
      -- Nombre de pièces en alerte ou rupture dans cet atelier
      SUM(CASE WHEN (p.stock_neuf + p.stock_occasion) <= p.stock_mini THEN 1 ELSE 0 END) AS nb_alertes
    FROM ateliers a
    LEFT JOIN pieces p ON p.atelier_id = a.id
    GROUP BY a.id, a.nom
    ORDER BY a.nom
  `);

  // ── 10 derniers mouvements ────────────────────────────────────────────────
  const [derniers_mouvements] = await db.query(`
    SELECT
      mv.id, mv.date_mouvement,
      p.code_piece, p.designation,
      CONCAT(u.prenom, ' ', u.nom) AS utilisateur,
      mv.qte_entree_neuf, mv.qte_entree_occasion,
      mv.qte_sortie_neuf, mv.qte_sortie_occasion
    FROM mouvements mv
    JOIN pieces p ON p.id = mv.piece_id
    JOIN utilisateurs u ON u.id = mv.utilisateur_id
    ORDER BY mv.date_mouvement DESC
    LIMIT 10  -- seulement les 10 plus récents pour le tableau de bord
  `);

  // ── Pièces en alerte ou rupture ───────────────────────────────────────────
  // Triées par stock croissant (les ruptures en premier) puis par désignation
  const [alertes] = await db.query(`
    SELECT
      p.id, p.code_piece, p.designation,
      a.nom AS atelier,
      p.stock_neuf, p.stock_occasion,
      (p.stock_neuf + p.stock_occasion) AS stock_total,
      p.stock_mini,
      CASE WHEN (p.stock_neuf + p.stock_occasion) = 0 THEN 'rupture' ELSE 'alerte' END AS etat
    FROM pieces p
    JOIN ateliers a ON a.id = p.atelier_id
    WHERE (p.stock_neuf + p.stock_occasion) <= p.stock_mini  -- stock total ≤ minimum
    ORDER BY (p.stock_neuf + p.stock_occasion) ASC, p.designation
    LIMIT 20  -- limité à 20 pour ne pas surcharger le tableau de bord
  `);

  // ── 10 dernières modifications de fiches pièces ───────────────────────────
  let dernieres_modifications = [];
  try {
    [dernieres_modifications] = await db.query(`
      SELECT
        ph.id, ph.date_modif, ph.champ, ph.ancienne_valeur, ph.nouvelle_valeur,
        p.id AS piece_id, p.code_piece, p.designation,
        CONCAT(u.prenom, ' ', u.nom) AS utilisateur
      FROM pieces_historique ph
      JOIN pieces p ON p.id = ph.piece_id
      JOIN utilisateurs u ON u.id = ph.utilisateur_id
      ORDER BY ph.date_modif DESC
      LIMIT 10
    `);
  } catch (e) {
    if (e.code !== 'ER_NO_SUCH_TABLE') throw e;
  }

  // ── Évolution des mouvements sur les 30 derniers jours ───────────────────
  // Une ligne par jour avec total entrées et total sorties
  const [evolution] = await db.query(`
    SELECT
      DATE(mv.date_mouvement)                                          AS jour,
      SUM(mv.qte_entree_neuf + mv.qte_entree_occasion)                AS entrees,
      SUM(mv.qte_sortie_neuf + mv.qte_sortie_occasion)                AS sorties
    FROM mouvements mv
    WHERE mv.date_mouvement >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    GROUP BY jour
    ORDER BY jour ASC
  `);

  // ── Top 10 pièces les plus sorties (30 derniers jours) ────────────────────
  const [top_sorties] = await db.query(`
    SELECT
      p.code_piece, p.designation,
      SUM(mv.qte_sortie_neuf + mv.qte_sortie_occasion) AS total_sorties
    FROM mouvements mv
    JOIN pieces p ON p.id = mv.piece_id
    WHERE mv.date_mouvement >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      AND (mv.qte_sortie_neuf + mv.qte_sortie_occasion) > 0
    GROUP BY p.id, p.code_piece, p.designation
    ORDER BY total_sorties DESC
    LIMIT 10
  `);

  // Retourne toutes les données en un seul objet JSON
  res.json({ totaux, par_atelier, derniers_mouvements, alertes, dernieres_modifications, evolution, top_sorties });
};

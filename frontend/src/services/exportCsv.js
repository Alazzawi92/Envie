/**
 * Génère et télécharge un fichier CSV depuis un tableau d'objets.
 *
 * @param {string}   filename - nom du fichier sans extension (ex: "pieces_2024-01-15")
 * @param {string[]} headers  - libellés des colonnes (première ligne du CSV)
 * @param {Array}    rows     - tableau de tableaux de valeurs (une ligne = une pièce/mouvement)
 */
export function exportCsv(filename, headers, rows) {

  // Fonction d'échappement : protège les valeurs qui contiennent des séparateurs ou guillemets
  const escape = v => {
    // Convertit null/undefined en chaîne vide
    if (v === null || v === undefined) return '';

    const s = String(v);

    // Si la valeur contient un point-virgule (séparateur), des guillemets ou un saut de ligne,
    // on l'entoure de guillemets doubles et on double les guillemets internes
    // ex: 'Bosch "Pro"' → '"Bosch ""Pro"""'
    return s.includes(';') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  // Construction des lignes CSV :
  // - Première ligne = en-têtes des colonnes
  // - Lignes suivantes = données, chaque valeur séparée par un point-virgule
  // Le point-virgule est utilisé car Excel français l'attend par défaut
  const lines = [
    headers.map(escape).join(';'),          // ligne d'en-tête
    ...rows.map(r => r.map(escape).join(';')), // lignes de données
  ];

  // BOM UTF-8 (\uFEFF) : caractère spécial au début du fichier
  // Indique à Excel que le fichier est en UTF-8 → les accents s'affichent correctement
  const bom = '\uFEFF';

  // Création d'un objet Blob (fichier en mémoire) avec le contenu CSV
  // \r\n = retour chariot Windows (compatible Excel sur Windows)
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });

  // Crée une URL temporaire pointant vers le Blob en mémoire
  const url = URL.createObjectURL(blob);

  // Crée un lien <a> invisible, simule un clic pour déclencher le téléchargement
  const a = document.createElement('a');
  a.href     = url;
  a.download = `${filename}.csv`; // nom du fichier téléchargé
  a.click();

  // Libère la mémoire allouée pour l'URL temporaire
  URL.revokeObjectURL(url);
}

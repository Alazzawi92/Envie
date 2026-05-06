import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import styles from './EtiquetteModal.module.css';

export default function EtiquetteModal({ piece, onClose }) {
  if (!piece) return null;

  // URL qui sera encodée dans le QR code — pointe vers la fiche pièce sur le réseau local
  const url = `${window.location.origin}/pieces/${piece.id}`;
  const qrRef = useRef(null);

  const handlePrint = () => {
    // Récupère le SVG du QR code pour l'embarquer dans la fenêtre d'impression
    const svgEl  = qrRef.current?.querySelector('svg');
    const qrHtml = svgEl ? svgEl.outerHTML : '';

    const win = window.open('', '_blank', 'width=400,height=300');
    win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Étiquette — ${piece.code_piece}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      background: #fff;
    }
    .label {
      display: flex;
      align-items: center;
      gap: 12px;
      border: 2px solid #000;
      border-radius: 6px;
      padding: 12px 14px;
      width: 240px;
    }
    .qr svg { display: block; }
    .info { flex: 1; min-width: 0; }
    .code {
      font-size: 11px;
      font-weight: 700;
      color: #1d4ed8;
      font-family: monospace;
      letter-spacing: .05em;
      margin-bottom: 4px;
    }
    .des {
      font-size: 12px;
      font-weight: 700;
      color: #000;
      line-height: 1.3;
      margin-bottom: 6px;
      word-break: break-word;
    }
    .meta { font-size: 10px; color: #555; line-height: 1.6; }
    @media print {
      body { min-height: unset; }
      .label { border-color: #000; }
    }
  </style>
</head>
<body>
  <div class="label">
    <div class="qr">${qrHtml}</div>
    <div class="info">
      <div class="code">${piece.code_piece}</div>
      <div class="des">${piece.designation}</div>
      <div class="meta">
        ${piece.atelier_nom || ''}<br>
        ${piece.marque_nom  ? piece.marque_nom + '<br>' : ''}
        ${piece.emplacement_physique ? '📍 ' + piece.emplacement_physique : ''}
      </div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }<\/script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className={styles.overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modal}>

        <div className={styles.header}>
          <h2>Étiquette pièce</h2>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        {/* ── Aperçu de l'étiquette ── */}
        <div className={styles.preview} ref={qrRef}>
          <div className={styles.qrWrap}>
            <QRCodeSVG value={url} size={90} level="M" />
          </div>
          <div className={styles.info}>
            <div className={styles.code}>{piece.code_piece}</div>
            <div className={styles.designation}>{piece.designation}</div>
            <div className={styles.meta}>
              {piece.atelier_nom && <div>{piece.atelier_nom}</div>}
              {piece.marque_nom  && <div>{piece.marque_nom}</div>}
              {piece.emplacement_physique && <div>📍 {piece.emplacement_physique}</div>}
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <button className="btn btn-secondary" onClick={onClose}>Fermer</button>
          <button className="btn btn-primary" onClick={handlePrint}>🖨 Imprimer</button>
        </div>

      </div>
    </div>
  );
}

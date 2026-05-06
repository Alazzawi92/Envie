// Point d'entrée de l'application React
// Ce fichier est le premier exécuté par Vite au démarrage

import React from 'react';
import ReactDOM from 'react-dom/client';

// BrowserRouter active le routage côté client (URLs sans rechargement de page)
import { BrowserRouter } from 'react-router-dom';

// Composant racine de l'application (définit toutes les routes)
import App from './App';

// Styles globaux : reset CSS, variables de couleurs, classes utilitaires (.btn, .card, etc.)
import './index.css';

// Monte l'application React dans la div #root de index.html
// React.StrictMode active des vérifications supplémentaires en développement
// (détection d'effets de bord, API dépréciées, double rendu intentionnel)
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* BrowserRouter doit envelopper App pour que useNavigate/Link fonctionnent */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

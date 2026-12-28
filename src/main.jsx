import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Register relative-path Service Worker for PWA offline support (GitHub Pages safe)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('[Kairos PWA] Service worker registration skipped:', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/nunito';
import './styles.css';
import { initIAP } from './services/iap';
import { initAds } from './services/ads';
import { track } from './services/analytics';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// SDK монетизации грузим после первого кадра, чтобы не тормозить запуск.
setTimeout(() => {
  initIAP().catch((e) => console.warn('[iap] init failed', e));
  initAds().catch((e) => console.warn('[ads] init failed', e));
  track('app_open');
}, 500);

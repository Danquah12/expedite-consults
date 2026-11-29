import React from 'react';
import { createRoot } from 'react-dom/client';
import BazaarBusinessPage from './page';

const mountEl = document.getElementById('root');
if (mountEl) {
  const root = createRoot(mountEl);
  root.render(
    <React.StrictMode>
      <BazaarBusinessPage />
    </React.StrictMode>
  );
}

import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import './index.css'

// Client-side redirect from nostrnips.com to nostrhub.io
if (window.location.hostname === 'nostrnips.com') {
  const newUrl = window.location.href.replace('nostrnips.com', 'nostrhub.io');
  window.location.replace(newUrl);
}

createRoot(document.getElementById("root")!).render(<App />);

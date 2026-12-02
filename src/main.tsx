import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AtelierProvider } from './context/AtelierContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AtelierProvider>
      <App />
    </AtelierProvider>
  </StrictMode>
);

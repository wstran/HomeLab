import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { Buffer } from 'buffer';

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
};

import './styles/index.css'

import { TonConnectUIProvider } from '@tonconnect/ui-react';

const manifestUrl = 'https://miniapp.ronus.io/tonconnect-manifest.json';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <TonConnectUIProvider manifestUrl={manifestUrl}>
    <React.StrictMode>
      <App />
    </React.StrictMode>
  </TonConnectUIProvider>
)
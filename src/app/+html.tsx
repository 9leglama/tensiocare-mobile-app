import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

// Prefixes static file URLs with the web base path when the site is hosted in a sub-folder
const BASE_URL = process.env.EXPO_BASE_URL || '';

// Configures the root HTML of the web build so the app can be added to a phone's home screen.
// This file is web-only and runs in Node.js during the static export, not in the browser.
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />

        {/* Home screen installation (iOS Safari and Android Chrome) */}
        <link rel="manifest" href={`${BASE_URL}/manifest.json`} />
        <link rel="apple-touch-icon" href={`${BASE_URL}/pwa/apple-touch-icon.png`} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="TensioCare" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#FFFFFF" />

        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}

import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://cv.adrien-syrotnik.fr',
  trailingSlash: 'always',
  build: { format: 'directory' },
  i18n: {
    locales: ['fr', 'en'],
    defaultLocale: 'fr',
    routing: { prefixDefaultLocale: false },
  },
  // Satoshi (Fontshare, ITF Free Font License): free for commercial and web use. Replaces PP Mori.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Satoshi',
      cssVariable: '--font-body',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/Satoshi-Variable.woff2'], weight: '300 900', style: 'normal' },
        ],
      },
    },
  ],
  vite: {
    // Never inline a script or an asset into the HTML: the CSP of nginx allows scripts from 'self' only.
    build: { assetsInlineLimit: 0 },
  },
  integrations: [
    sitemap({ filter: (page) => !page.includes('/c3/'), i18n: { defaultLocale: 'fr', locales: { fr: 'fr-FR', en: 'en-US' } } }),
  ],
});

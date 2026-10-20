import type { MetadataRoute } from 'next';

/**
 * PWA manifest — makes the admin console installable on any platform.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Boilab Admin',
    short_name: 'Boilab',
    description: 'Boilab staff admin console',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#ffffff',
    theme_color: '#0a0a0a',
    categories: ['productivity', 'business'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

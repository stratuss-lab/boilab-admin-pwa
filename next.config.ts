import withBundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // Allow an isolated build dir (used by the e2e server so it can coexist with
  // a developer's running `next dev`). Defaults to Next's standard `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
        port: '3000',
        pathname: '/**',
      },
    ],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

const withBundleAnalyzerConfig = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

// Build CSP dynamically: dev needs unsafe-eval for React HMR debugging;
// Cognito OIDC metadata + Hosted UI must be allowed in connect-src.
const isDev = process.env.NODE_ENV === 'development';
const cognitoConnectSrc = [
  "'self'",
  'http://localhost:3000',
  'https://localhost:3000',
  'ws:',
  'wss:',
  // Cognito OIDC metadata + token endpoints
  'https://cognito-idp.ap-south-1.amazonaws.com',
  // Cognito Hosted UI (login/authorize/logout)
  'https://boilab-dev-auth.auth.ap-south-1.amazoncognito.com',
  // E2E stubbed storage presigned uploads (playwright page.route)
  ...(isDev ? ['https://storage.test'] : []),
].join(' ');

const scriptSrc = isDev
  ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
  : ["'self'", "'unsafe-inline'"];

const nextConfigWithHeaders: NextConfig = {
  ...nextConfig,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src ${scriptSrc.join(' ')}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self'",
              `connect-src ${cognitoConnectSrc}`,
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
        ],
      },
    ];
  },
};

export default withBundleAnalyzerConfig(nextConfigWithHeaders);

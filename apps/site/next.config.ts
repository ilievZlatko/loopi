import type { NextConfig } from 'next';

/** An address without a language goes to the visitor's first language, or to English. */
const withoutLanguage = ['bg', 'uk', 'de', 'en'].flatMap((language) =>
  ['', '/support', '/privacy'].map((path) => ({
    source: path || '/',
    destination: `/${language}${path}`,
    permanent: false,
    // Matches the start of "bg-BG,bg;q=0.9,en;q=0.8". English is last and takes everyone else.
    ...(language !== 'en' && {
      has: [{ type: 'header' as const, key: 'accept-language', value: `${language}(?:[-,;].*)?` }],
    }),
  })),
);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: { qualities: [85] },
  redirects: () => Promise.resolve(withoutLanguage),
  // Without this, /fr would reach the pages as an unknown language and get an empty 404.
  // Files (with a dot) and Next.js's own addresses (with a _) pass.
  rewrites: () =>
    Promise.resolve({
      beforeFiles: [
        {
          source: '/:other((?!(?:bg|en|uk|de)(?:/|$))[^/._][^/.]*)/:rest*',
          destination: '/_not-found',
        },
      ],
      afterFiles: [],
      fallback: [],
    }),
  experimental: {
    // Loads only the icons used, not all of them. Next.js knows other icon sets by itself.
    optimizePackageImports: ['@phosphor-icons/react'],
    // The root layout needs a language, so an address without one has its own 404 page.
    globalNotFound: true,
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

export default nextConfig;

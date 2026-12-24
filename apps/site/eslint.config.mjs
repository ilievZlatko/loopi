import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';

// `eslint .` at the root uses this file for everything inside apps/site.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  { settings: { next: { rootDir: import.meta.dirname } } },
  prettier,
  globalIgnores(['.next/**', 'next-env.d.ts']),
]);

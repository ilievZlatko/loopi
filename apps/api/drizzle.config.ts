import { defineConfig } from 'drizzle-kit';

// `make migration name=…` writes SQL migrations from the schema. They run when the
// API starts.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
});

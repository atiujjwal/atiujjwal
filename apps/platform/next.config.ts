import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// D-050: one .env.local at the repo root. Variables already set are not overwritten.
const envFile = resolve(process.cwd(), '../../.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const config: NextConfig = {
  transpilePackages: ['@platform/adapters', '@platform/db', '@platform/ui-app'],
  // Tailwind (D-067).
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'] } } },
  serverExternalPackages: ['@prisma/client'],
  // forbidden() and the 403 pages (D-061).
  experimental: { authInterrupts: true },
};

export default config;

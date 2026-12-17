import 'dotenv/config';
import { createApp } from '../src/app.js';

// Vercel serverless entry point: the same Express app used by src/server.ts,
// exported as a request handler. Local development keeps using `npm run dev`.
// Supabase's Vercel integration provides POSTGRES_* variables instead of
// DATABASE_URL, which Prisma reads. Map it before the app (and Prisma
// client) initialise, without exposing the value anywhere.
process.env.DATABASE_URL ??=
  process.env.POSTGRES_PRISMA_URL ?? process.env.POSTGRES_URL;

export default createApp();

import { z } from 'zod';

const originsSchema = z.string().optional().default('')
  .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean))
  .refine((o) => !o.includes('*'), 'CORS_ORIGINS must not contain a wildcard')
  .refine((o) => o.every((x) => /^https?:\/\/[^/\s]+$/.test(x)), 'CORS_ORIGINS entries must be http(s) origins');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string({ error: 'DATABASE_URL is required' })
    .refine((u) => /^postgres(ql)?:\/\//.test(u), 'DATABASE_URL must be a PostgreSQL connection string'),
  JWT_SECRET: z.string({ error: 'JWT_SECRET is required' }).min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CORS_ORIGINS: originsSchema,
});

export type AppEnv = z.infer<typeof envSchema>;
export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv { return envSchema.parse(source); }
let cached: AppEnv | undefined;
export function getEnv(): AppEnv { cached ??= loadEnv(); return cached; }

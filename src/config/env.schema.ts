import { Duration } from '@nestjs/authentication';
import { z } from 'zod';

export const envSchema = z.object({
    // App
    NODE_ENV: z
        .enum(['development', 'production', 'test'])
        .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),

    // Database
    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string().min(1),
    DB_NAME: z.string().min(1),
    DATABASE_URL: z.string().min(1),

    // CORS (có thể nhiều domain cách nhau bởi dấu phẩy)
    CORS_ORIGINS: z.string().default('http://localhost:5173'),

    // JWT
    JWT_SECRET: z.string().min(32, 'JWT_SECRET phải có ít nhất 32 ký tự'),
    JWT_EXPIRES_IN: z
        .string()
        .regex(
            /^\d+(ms|s|m|h|d|w)$/,
            'JWT_EXPIRES_IN phải có định dạng như 15m, 1h, 7d',
        )
        .default('7d')
        .transform((val) => val as Duration),
});

export type EnvConfig = z.infer<typeof envSchema>;
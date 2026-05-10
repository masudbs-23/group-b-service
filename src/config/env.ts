import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z
    .string()
    .min(1)
    .refine(
      (s) => /^postgres(ql)?:\/\//i.test(s),
      "DATABASE_URL must be a PostgreSQL connection string"
    ),
  JWT_SECRET: z
    .string()
    .min(16)
    .default("dev-only-change-me-16chars"),
  INVITE_CODE: z.string().min(4).optional(),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

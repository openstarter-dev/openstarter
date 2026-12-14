// Server auth environment schema with production placeholder-secret guard.
// 服务端认证环境变量校验模式，包含生产环境默认占位密钥防呆拦截。

import * as z from "zod";

import { NodeEnv } from "@/shared/constants";

const SECRET_PLACEHOLDER = "replace-with-a-strong-secret-at-least-32-chars";
const MIN_PRODUCTION_SECRET_LENGTH = 32;

const envSchema = z
  .object({
    NODE_ENV: z.enum(NodeEnv).default(NodeEnv.DEVELOPMENT),

    BETTER_AUTH_SECRET: z.string(),

    APPLE_CLIENT_ID: z.string().optional().default(""),
    APPLE_CLIENT_SECRET: z.string().optional().default(""),
    APPLE_APP_BUNDLE_IDENTIFIER: z.string().optional().default(""),
    GOOGLE_CLIENT_ID: z.string().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
    GITHUB_CLIENT_ID: z.string().optional().default(""),
    GITHUB_CLIENT_SECRET: z.string().optional().default(""),

    EXTENSION_ORIGIN: z.string().optional().default(""),
    TRUSTED_ORIGINS: z.string().optional().default(""),

    MOBILE_APP_SCHEME: z.string().optional().default("openstarter"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== NodeEnv.PRODUCTION) {
      return;
    }
    const secret = data.BETTER_AUTH_SECRET.trim();
    if (!secret || secret === SECRET_PLACEHOLDER || secret.length < MIN_PRODUCTION_SECRET_LENGTH) {
      ctx.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_SECRET"],
        message:
          "BETTER_AUTH_SECRET must be a strong non-placeholder secret of at least 32 characters in production.",
      });
    }
  });

export type AuthEnv = z.infer<typeof envSchema>;

/**
 * Parse and validate server auth environment variables.
 * 解析并校验服务端认证环境变量（生产环境会拦截占位密钥与弱密钥）。
 */
export function parseAuthEnv(rawEnv: Record<string, unknown>): AuthEnv {
  return envSchema.parse(rawEnv);
}

export const env: AuthEnv = parseAuthEnv(process.env);

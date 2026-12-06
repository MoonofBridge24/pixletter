/**
 * Better Auth 設定（Phase 2: マルチテナント認証）。
 *
 * Drizzle アダプター + カスタムスキーマで ba_user テーブルを "user" としてマッピング。
 * databaseHooks で Sign up 時に pixletter の tenants テーブルにレコードを自動作成する。
 */

import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/d1';
import { tenants, users } from '@pixletter/db';
import { createDb } from '../lib/db';
import { getSignupSwitch } from '../lib/appSettings';
import * as authSchema from './schema';
import type { Env } from '../lib/types';

export async function createAuth(env: Env) {
  const db = createDb(env.DB);
  const authDb = drizzle(env.DB, { schema: authSchema });

  // 注册开关：优先读 D1 里的 app_settings（面板开关，实时生效），
  // 没有再回落到环境变量 ALLOW_SIGNUP；两者都没有时关闭（fail-closed）。
  const { enabled: allowSignup } = await getSignupSwitch(env);

  return betterAuth({
    database: drizzleAdapter(authDb, {
      provider: 'sqlite',
      schema: authSchema,
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [
      env.BETTER_AUTH_URL || '',
      ...(env.ALLOWED_ORIGINS?.split(',').map((s: string) => s.trim()) || []),
    ].filter(Boolean),
    emailAndPassword: {
      enabled: true,
      // Better Auth 端的正确选项名是 disableSignUp（之前误写成 allowSignup，被静默忽略）
      disableSignUp: !allowSignup,
    },
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {}),
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    databaseHooks: {
      user: {
        create: {
          // 兜底：任何途径创建新用户前都检查开关，防止社交登录等绕过 disableSignUp
          before: async () => {
            // 每次现读，确保面板一改就立刻生效（不依赖部署时注入的值）
            const { enabled } = await getSignupSwitch(env);
            if (!enabled) {
              throw new APIError('FORBIDDEN', {
                message: 'Sign up is currently disabled.',
              });
            }
          },
          after: async (baUser: { id: string; name: string; email: string }) => {
            try {
              await db.insert(tenants).values({
                id: baUser.id,
                name: baUser.name || baUser.email,
                plan: 'free',
                monthlyEmailLimit: 500,
                monthlyEmailCount: 0,
              });

              await db.insert(users).values({
                id: baUser.id,
                tenantId: baUser.id,
                email: baUser.email,
                name: baUser.name,
                oauthProvider: 'email',
              });
            } catch (err) {
              console.error('Failed to create tenant/user for:', baUser.id, err);
            }
          },
        },
      },
    },
  });
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;

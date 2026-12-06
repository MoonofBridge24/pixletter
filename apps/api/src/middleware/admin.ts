import { createMiddleware } from 'hono/factory';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { users } from '@pixletter/db';
import { createDb } from '../lib/db';
import { isAdminEmail } from '../lib/appSettings';
import * as authSchema from '../auth/schema';
import type { Env } from '../lib/types';

/**
 * 管理者判定ミドルウェア（tenantMiddleware の後段で使う）。
 *
 * - HOSTING_MODE が "hosted" 以外（OSS / セルフホスト）: 運用者 1 人がすべての管理者
 * - "hosted": 環境変数 ADMIN_EMAIL（カンマ区切り可）に載っているアカウントだけ管理者
 *
 * 判定結果は c.get('isAdmin') に入れる。拒否はここではせず、各ルートで 403 を返す。
 */
export const adminMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: { tenantId: string; userId: string; isAdmin: boolean };
}>(async (c, next) => {
  const mode = c.env.HOSTING_MODE || 'self';

  if (mode !== 'hosted') {
    c.set('isAdmin', true);
    await next();
    return;
  }

  const userId = c.get('userId');
  let email: string | null = null;

  try {
    const db = createDb(c.env.DB);
    const row = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .get();
    email = row?.email ?? null;

    // users 行が無い（旧データ / OAuth 直後など）場合は Better Auth 側から拾う
    if (!email) {
      const authDb = drizzle(c.env.DB, { schema: authSchema });
      const baRow = await authDb
        .select({ email: authSchema.user.email })
        .from(authSchema.user)
        .where(eq(authSchema.user.id, userId))
        .get();
      email = baRow?.email ?? null;
    }
  } catch (err) {
    console.error('adminMiddleware: failed to resolve email for', userId, err);
  }

  c.set('isAdmin', isAdminEmail(c.env, email));
  await next();
});

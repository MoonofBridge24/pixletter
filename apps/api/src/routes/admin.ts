import { Hono } from 'hono';
import {
  ALLOW_SIGNUP_KEY,
  adminEmails,
  getSignupSwitch,
  maskEmail,
  writeSetting,
} from '../lib/appSettings';
import type { Env } from '../lib/types';

const app = new Hono<{
  Bindings: Env;
  Variables: { tenantId: string; userId: string; isAdmin: boolean };
}>();

/** 管理者向けの現在値（管理者以外には 403） */
async function adminState(c: any) {
  const signup = await getSignupSwitch(c.env);
  return {
    isAdmin: true,
    allowSignup: signup.enabled,
    source: signup.source,
    updatedAt: signup.updatedAt,
    updatedBy: signup.updatedBy,
    // 誰が管理者かは伏せて返す（環境変数 ADMIN_EMAIL の中身をそのまま出さない）
    adminEmails: adminEmails(c.env).map(maskEmail),
    mode: c.env.HOSTING_MODE || 'self',
  };
}

/**
 * GET /api/admin/settings
 * 管理者なら現在の登録スイッチを返す。非管理者は 403（面板はこれを隠すのに使う）。
 */
app.get('/settings', async (c) => {
  if (!c.get('isAdmin')) {
    return c.json({ isAdmin: false, error: 'Admin only' }, 403);
  }
  return c.json(await adminState(c), 200, { 'Cache-Control': 'no-store' });
});

/**
 * PUT /api/admin/settings
 * 登録スイッチを切り替える。D1 に保存するので次のリクエストから即時反映（再デプロイ不要）。
 */
app.put('/settings', async (c) => {
  if (!c.get('isAdmin')) {
    return c.json({ isAdmin: false, error: 'Admin only' }, 403);
  }

  const body = await c.req
    .json<{ allowSignup?: unknown }>()
    .catch(() => ({} as { allowSignup?: unknown }));

  if (typeof body.allowSignup !== 'boolean') {
    return c.json({ error: 'allowSignup must be a boolean' }, 400);
  }

  await writeSetting(
    c.env,
    ALLOW_SIGNUP_KEY,
    body.allowSignup ? 'true' : 'false',
    c.get('userId'),
  );

  return c.json(await adminState(c), 200, { 'Cache-Control': 'no-store' });
});

export default app;

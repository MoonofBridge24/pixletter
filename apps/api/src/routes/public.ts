import { Hono } from 'hono';
import { getSignupSwitch } from '../lib/appSettings';
import type { Env } from '../lib/types';

const app = new Hono<{ Bindings: Env }>();

/**
 * GET /api/public/signup-status
 * 認証不要。ログイン画面が「登録を出すかどうか」を決めるのに使う。
 * D1 を毎回読むので、管理者が面板で切り替えればリロードだけで反映される。
 */
app.get('/signup-status', async (c) => {
  const signup = await getSignupSwitch(c.env);
  return c.json(
    { enabled: signup.enabled, source: signup.source },
    200,
    { 'Cache-Control': 'no-store' },
  );
});

export default app;

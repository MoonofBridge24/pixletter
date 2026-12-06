/**
 * Cloudflare Workers environment bindings.
 * Hono の Context で env.DB 等にアクセスするための型定義。
 */
export interface Env {
  DB: D1Database;
  // Cloudflare Pages advanced mode (_worker.js): static asset binding.
  // Absent when the same app is deployed as a standalone Worker.
  ASSETS?: Fetcher;
  HOSTING_MODE: string; // "self" | "hosted"
  // 新規登録スイッチの初期値。パネル（app_settings）に値が入るとそちらが優先される。
  // 'true' 才开放注册；未设置或其它值均关闭（fail-closed）
  ALLOW_SIGNUP?: string;
  // 管理者アカウント（hosted モード）。カンマ区切りで複数指定可。
  // 例: "you@example.com" or "a@example.com,b@example.com"
  ADMIN_EMAIL?: string;
  API_KEY?: string;
  SENTRY_DSN?: string;
  // 新規アカウント作成後 24h の送信上限（デフォルト 100）。Pages ダッシュボードで変更可。
  NEW_USER_EMAIL_LIMIT?: string;
  // 送信直後に既読と数えない猶予期間（ミリ秒、デフォルト 10000 = 10秒）。
  OPEN_GRACE_MS?: string;
  // 送信から何日で追跡を自動停止するか（デフォルト 7 日）。
  TRACKING_TTL_DAYS?: string;
  // Server酱³ sendkey（全ユーザー共通のフォールバック。個別設定が優先）
  SERVERCHAN_SENDKEY?: string;
  PIXEL_DOMAIN?: string;
  ALLOWED_ORIGINS?: string; // カンマ区切り。例: "https://your-dashboard.pages.dev,http://localhost:5173"
  // Telemetry（オプトイン）。送信先は各自で設定。既定の送信先は埋め込まない。
  TELEMETRY_ENABLED?: string;
  TELEMETRY_ENDPOINT?: string;
  // Phase 2: Better Auth
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  // Phase 3: Stripe
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRO_PRICE_ID?: string; // Stripe Price ID for Pro plan
}

/**
 * 認証済みリクエストのコンテキスト変数。
 * Hono の c.get('tenant') / c.get('userId') でアクセスする。
 */
export interface AuthContext {
  tenantId: string;
  userId: string;
}

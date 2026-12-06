/**
 * グローバル設定（D1 の app_settings テーブル）の読み書きと、
 * 「新規登録の可否」スイッチの判定。
 *
 * 優先順位:
 *   1) app_settings に保存された値（管理者が面板から変更 → 即時反映）
 *   2) 環境変数 ALLOW_SIGNUP（互換 / 初期値）— 未設定なら登録不可（fail-closed）
 *
 * テーブルが未作成（マイグレーション未適用）でも 500 にせず env にフォールバックする。
 */

import { eq } from 'drizzle-orm';
import { appSettings } from '@pixletter/db';
import { createDb } from './db';
import type { Env } from './types';

/** 新規登録の可否を保存するキー */
export const ALLOW_SIGNUP_KEY = 'allow_signup';

export interface SettingRow {
  value: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface SignupSwitch {
  enabled: boolean;
  /** 'db' = 面板で設定済み / 'env' = 環境変数（または未設定）由来 */
  source: 'db' | 'env';
  updatedAt: string | null;
  updatedBy: string | null;
}

/** 1件読み出す（無ければ null、テーブル未作成でも例外を投げない） */
export async function readSetting(env: Env, key: string): Promise<SettingRow | null> {
  try {
    const db = createDb(env.DB);
    const row = await db
      .select({
        value: appSettings.value,
        updatedAt: appSettings.updatedAt,
        updatedBy: appSettings.updatedBy,
      })
      .from(appSettings)
      .where(eq(appSettings.key, key))
      .get();
    if (!row) return null;
    const updatedAt = row.updatedAt instanceof Date
      ? row.updatedAt.toISOString()
      : row.updatedAt
        ? new Date(Number(row.updatedAt) * 1000).toISOString()
        : null;
    return { value: row.value, updatedAt, updatedBy: row.updatedBy ?? null };
  } catch (err) {
    console.error('readSetting failed:', key, err);
    return null;
  }
}

/** 1件書き込む（upsert） */
export async function writeSetting(
  env: Env,
  key: string,
  value: string,
  updatedBy?: string | null,
): Promise<void> {
  const db = createDb(env.DB);
  const now = new Date();
  await db
    .insert(appSettings)
    .values({ key, value, updatedBy: updatedBy ?? null, updatedAt: now })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value, updatedBy: updatedBy ?? null, updatedAt: now },
    });
}

/** 新規登録の可否（DB 優先、未設定なら env、最終的に fail-closed） */
export async function getSignupSwitch(env: Env): Promise<SignupSwitch> {
  const row = await readSetting(env, ALLOW_SIGNUP_KEY);
  if (row) {
    return {
      enabled: row.value === 'true',
      source: 'db',
      updatedAt: row.updatedAt,
      updatedBy: row.updatedBy,
    };
  }
  return {
    enabled: env.ALLOW_SIGNUP === 'true',
    source: 'env',
    updatedAt: null,
    updatedBy: null,
  };
}

/** ADMIN_EMAIL（カンマ区切り可）を正規化して返す */
export function adminEmails(env: Env): string[] {
  return (env.ADMIN_EMAIL || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** 管理者かどうか（メールアドレスの大文字小文字は無視） */
export function isAdminEmail(env: Env, email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails(env).includes(email.trim().toLowerCase());
}

/** 画面表示用にメールアドレスを伏せる（例: ab***@example.com） */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at);
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***${domain}`;
}

/**
 * 对外公开 URL の解決。
 *
 * 方針: 「実際にリクエストが来たドメイン」を最優先する。
 * Chrome 拡張が https://pixletter.mb24api.de5.net/ に投げてきたなら、
 * 返す pixelUrl / trackingUrl / optoutUrl も同じドメインで組み立てる。
 * PIXEL_DOMAIN はローカル開発など「リクエスト元がローカル」のときだけのフォールバック。
 */

import type { Env } from './types';

/** そのまま公開 URL に使うと壊れるホスト名 */
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

/** PIXEL_DOMAIN の表記ゆれ（スキーム有無・末尾スラッシュ）を吸収する */
function normalizeDomain(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withScheme.replace(/\/+$/, '');
}

interface BaseUrlContext {
  env: Env;
  req: { url: string };
}

/**
 * メール本文に埋め込む公開 URL のベースを返す（末尾スラッシュなし）。
 */
export function resolvePublicBaseUrl(c: BaseUrlContext): string {
  let origin = '';
  try {
    origin = new URL(c.req.url).origin;
  } catch {
    origin = '';
  }

  if (origin && origin !== 'null') {
    let host = '';
    try {
      host = new URL(origin).hostname.toLowerCase();
    } catch {
      host = '';
    }
    if (host && !LOCAL_HOSTNAMES.has(host)) return origin;
  }

  return normalizeDomain(c.env.PIXEL_DOMAIN) || origin;
}

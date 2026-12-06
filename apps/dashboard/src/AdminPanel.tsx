import React, { useEffect, useState } from 'react';
import { fetchAdminSettings, setAllowSignup, type AdminSettings } from './api';

/**
 * 管理员设置卡片。
 *
 * - 只有管理员看得到：`/api/admin/settings` 返回 403 时直接不渲染。
 * - 管理员身份由 Cloudflare 环境变量 ADMIN_EMAIL 决定，前端无法伪造。
 * - 开关值存在 D1（app_settings），保存后下一次请求就生效，不需要重新部署。
 */
export function AdminPanel() {
  const [state, setState] = useState<AdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminSettings()
      .then((data) => setState(data))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, []);

  async function handleToggle(next: boolean) {
    setSaving(true);
    setError(null);
    try {
      const updated = await setAllowSignup(next);
      setState(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !state) return null;

  const on = state.allowSignup;

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
            管理员设置 · 允许新用户注册
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
            {on ? '已开启：任何人都可以创建账号。' : '已关闭：只有已有账号才能登录。'}
            {' '}修改后立即生效，无需重新部署。
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="允许新用户注册"
          onClick={() => handleToggle(!on)}
          disabled={saving}
          style={{
            flex: '0 0 auto',
            width: 46,
            height: 26,
            borderRadius: 13,
            border: 'none',
            padding: 0,
            position: 'relative',
            cursor: saving ? 'wait' : 'pointer',
            background: on ? '#2e7d32' : '#c4c4c4',
            transition: 'background .15s',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 3,
              left: on ? 23 : 3,
              width: 20,
              height: 20,
              borderRadius: '50%',
              background: '#fff',
              transition: 'left .15s',
            }}
          />
        </button>
      </div>

      <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '10px 0 0' }}>
        {saving ? '保存中...' : (
          state.updatedAt
            ? `上次修改：${new Date(state.updatedAt).toLocaleString('zh-CN')}`
            : '尚未在面板里修改过'
        )}
        {state.source === 'env' && '（当前值来自环境变量 ALLOW_SIGNUP）'}
        {state.adminEmails.length > 0 && ` · 管理员：${state.adminEmails.join('、')}`}
      </p>

      {error && (
        <div className="error" style={{ marginTop: 8, fontSize: 12 }}>
          {error}
        </div>
      )}
    </div>
  );
}

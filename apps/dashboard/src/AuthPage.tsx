import React, { useEffect, useState } from 'react';
import { setToken } from './auth';
import { fetchSignupStatus } from './api';

const API_BASE = import.meta.env.VITE_API_URL || '';

interface Props {
  onAuth: () => void;
}

export function AuthPage({ onAuth }: Props) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // null = 未知（取得中/取得失敗）。false のときは登録導線を出さない。
  const [signupEnabled, setSignupEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    void fetchSignupStatus().then(setSignupEnabled);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint =
        mode === 'signup'
          ? `${API_BASE}/api/auth/sign-up/email`
          : `${API_BASE}/api/auth/sign-in/email`;

      const body: Record<string, string> = { email, password };
      if (mode === 'signup') body['name'] = name || email.split('@')[0] || '';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as Record<string, string>).message || `错误：${res.status}`);
      }

      const data = await res.json() as { token?: string };
      if (data.token) {
        setToken(data.token);
      }

      onAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : '出错了，请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '80px auto', padding: '0 16px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{ fontSize: 36, marginBottom: 8 }}>📬</div>
        <h1 style={{ fontSize: 20, fontWeight: 500 }}>
          {mode === 'signup' ? '创建账号' : '登录'}
        </h1>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                名称
              </label>
              <input
                className="search-bar"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="你的名字"
                style={{ marginBottom: 0 }}
              />
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
              邮箱
            </label>
            <input
              className="search-bar"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{ marginBottom: 0 }}
            />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
              密码
            </label>
            <input
              className="search-bar"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 8 个字符"
              required
              minLength={8}
              style={{ marginBottom: 0 }}
            />
          </div>

          {error && (
            <div className="error" style={{ marginBottom: 12, fontSize: 13 }}>
              {error}
            </div>
          )}

          <button className="btn" type="submit" disabled={loading} style={{ marginBottom: 12 }}>
            {loading ? '处理中...' : mode === 'signup' ? '创建账号' : '登录'}
          </button>
        </form>

        <div style={{ textAlign: 'center', margin: '12px 0', fontSize: 12, color: 'var(--text-secondary)' }}>
          或
        </div>

        <a
          href={`${API_BASE}/login/google`}
          className="btn"
          style={{
            display: 'block',
            textAlign: 'center',
            background: 'var(--surface)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            textDecoration: 'none',
          }}
        >
          使用 Google 继续
        </a>

        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
          {mode === 'login' && signupEnabled === false ? (
            <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
              本站当前未开放注册，请使用已有账号登录。
            </span>
          ) : mode === 'login' ? (
            <>
              还没有账号？{' '}
              <a href="#" onClick={(e) => { e.preventDefault(); setMode('signup'); }}>
                立即注册
              </a>
            </>
          ) : (
            <>
              已有账号？{' '}
              <a href="#" onClick={(e) => { e.preventDefault(); setMode('login'); }}>
                去登录
              </a>
            </>
          )}
        </div>
      </div>

      <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-secondary)' }}>
        AGPLv3 开源项目 ·{' '}
        <a href="https://github.com/MoonofBridge24/pixletter" target="_blank" rel="noopener">
          本仓库源码
        </a>
      </p>
    </div>
  );
}

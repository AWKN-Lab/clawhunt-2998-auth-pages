import { useEffect, useState } from 'react';
import { Button, Input } from 'tdesign-react';
import { login, startQrLogin } from '../lib/api';

/**
 * /login：集团代码、登录名、密码表单。
 * 失败统一显示「账号或密码错误」；423 时显示剩余锁定时间倒计时，
 * 倒计时结束后登录按钮恢复可点（AC1）。
 * 下方「企业微信扫码」「飞书扫码」两个入口按配置显示，点击后调用
 * /api/iam/auth/qr/{provider}/start 并跳转。
 */
export default function LoginPage() {
  const [orgCode, setOrgCode] = useState('');
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [lockedSeconds, setLockedSeconds] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (lockedSeconds === null || lockedSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockedSeconds((s) => (s === null ? null : Math.max(0, s - 1)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedSeconds]);

  const locked = lockedSeconds !== null && lockedSeconds > 0;

  async function handleSubmit() {
    setError('');
    const result = await login(orgCode, loginName, password);
    if (result.status === 423) {
      setLockedSeconds(result.lockedSeconds ?? 0);
      return;
    }
    if (!result.ok) {
      setError(result.message ?? '账号或密码错误');
      return;
    }
    if (result.totpRequired) {
      window.location.hash = '#/login/totp';
      return;
    }
    if (result.requirePasswordChange) {
      window.location.hash = '#/login/change-password';
      return;
    }
    setSuccess(true);
  }

  async function handleQr(provider: 'wecom' | 'feishu') {
    const { authUrl } = await startQrLogin(provider);
    window.location.hash = authUrl.replace(/^#/, '');
  }

  if (success) return <p data-testid="login-success">登录成功</p>;

  return (
    <div>
      <h1>工作台登录</h1>
      <label>
        集团代码
        <Input
          value={orgCode}
          onChange={(v) => setOrgCode(v as string)}
          placeholder="请输入集团代码"
        />
      </label>
      <label>
        登录名
        <Input
          value={loginName}
          onChange={(v) => setLoginName(v as string)}
          placeholder="请输入登录名"
        />
      </label>
      <label>
        密码
        <Input
          type="password"
          value={password}
          onChange={(v) => setPassword(v as string)}
          placeholder="请输入密码"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {locked && (
        <p data-testid="lock-countdown">
          账号已锁定，剩余锁定时间：{lockedSeconds} 秒
        </p>
      )}
      <Button
        theme="primary"
        data-testid="login-button"
        disabled={locked}
        onClick={handleSubmit}
      >
        登录
      </Button>
      <div>
        <Button variant="outline" onClick={() => handleQr('wecom')}>
          企业微信扫码
        </Button>
        <Button variant="outline" onClick={() => handleQr('feishu')}>
          飞书扫码
        </Button>
      </div>
    </div>
  );
}

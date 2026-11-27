import { useState } from 'react';
import { Button, Input } from 'tdesign-react';
import { activateAccount } from '../lib/api';

/**
 * /activate?token=：激活账号并设置密码。
 */
export default function ActivatePage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const token = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(
    'token',
  );

  async function handleSubmit() {
    setError('');
    if (!token) {
      setError('激活链接无效或已过期');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    const result = await activateAccount(token, password);
    if (!result.ok) {
      setError(result.message ?? '激活失败');
      return;
    }
    setDone(true);
  }

  if (done) return <p data-testid="activate-done">账号激活成功，请登录</p>;

  return (
    <div>
      <h1>激活账号</h1>
      <p>请设置登录密码，完成账号激活。</p>
      <label>
        新密码
        <Input
          type="password"
          value={password}
          onChange={(v) => setPassword(v as string)}
          placeholder="请输入新密码"
        />
      </label>
      <label>
        确认新密码
        <Input
          type="password"
          value={confirmPassword}
          onChange={(v) => setConfirmPassword(v as string)}
          placeholder="请再次输入新密码"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button theme="primary" onClick={handleSubmit}>
        激活并设置密码
      </Button>
    </div>
  );
}

import { useState } from 'react';
import { Button, Input } from 'tdesign-react';
import { changePassword } from '../lib/api';
import {
  PASSWORD_RULE_LABELS,
  checkPassword,
  type PasswordRuleCode,
} from '../lib/passwordRules';

/**
 * /login/change-password：首次登录或被重置后强制改密。
 * 实时展示密码规则校验结果（与后端规则代码一一对应）。
 */
const ALL_RULES: PasswordRuleCode[] = [
  'too_short',
  'too_simple',
  'contains_identity',
  'weak_list',
  'reused',
];

export default function ChangePasswordPage() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const failed = checkPassword({
    password: newPassword,
    loginName: 'demo-user',
    orgCode: 'DEMO-ORG',
    oldPassword,
  });

  async function handleSubmit() {
    setError('');
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }
    const result = await changePassword(oldPassword, newPassword);
    if (!result.ok) {
      setError(result.message ?? '改密失败');
      return;
    }
    setDone(true);
  }

  if (done) return <p data-testid="password-changed">密码修改成功，请重新登录</p>;

  return (
    <div>
      <h1>首次登录，请修改密码</h1>
      <label>
        旧密码
        <Input
          type="password"
          value={oldPassword}
          onChange={(v) => setOldPassword(v as string)}
          placeholder="请输入旧密码"
        />
      </label>
      <label>
        新密码
        <Input
          type="password"
          value={newPassword}
          onChange={(v) => setNewPassword(v as string)}
          placeholder="请输入新密码"
        />
      </label>
      <ul>
        {ALL_RULES.map((code) => (
          <li key={code} data-testid={`rule-${code}`}>
            {failed.includes(code) ? '未通过' : '通过'}：{PASSWORD_RULE_LABELS[code]}
          </li>
        ))}
      </ul>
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
        确认修改
      </Button>
    </div>
  );
}

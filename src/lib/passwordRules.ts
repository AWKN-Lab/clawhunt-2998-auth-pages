/**
 * 密码规则：规则代码与后端一一对应（任务描述约定）。
 * - too_short：长度不足 8 位
 * - too_simple：缺少字母、数字、符号中的至少两类
 * - contains_identity：包含登录名或集团代码
 * - weak_list：命中弱口令表
 * - reused：与旧密码相同
 */

export type PasswordRuleCode =
  | 'too_short'
  | 'too_simple'
  | 'contains_identity'
  | 'weak_list'
  | 'reused';

export const PASSWORD_RULE_LABELS: Record<PasswordRuleCode, string> = {
  too_short: '长度至少 8 位',
  too_simple: '至少包含字母、数字、符号中的两类',
  contains_identity: '不得包含登录名或集团代码',
  weak_list: '不得使用弱口令',
  reused: '不得与旧密码相同',
};

/** 虚构弱口令表示例（仅样品演示用，不含任何真实口令）。 */
export const WEAK_PASSWORDS = new Set([
  'password',
  '12345678',
  'qwertyui',
  'abcdefgh',
  'demo1234',
]);

export interface PasswordCheckInput {
  password: string;
  loginName: string;
  orgCode: string;
  oldPassword: string;
}

/** 返回未通过的规则代码；全部通过返回空数组。 */
export function checkPassword(input: PasswordCheckInput): PasswordRuleCode[] {
  const failed: PasswordRuleCode[] = [];
  const { password, loginName, orgCode, oldPassword } = input;
  if (password.length < 8) failed.push('too_short');
  const classes = [
    /[A-Za-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  if (classes < 2) failed.push('too_simple');
  const lower = password.toLowerCase();
  if (
    (loginName && lower.includes(loginName.toLowerCase())) ||
    (orgCode && lower.includes(orgCode.toLowerCase()))
  ) {
    failed.push('contains_identity');
  }
  if (WEAK_PASSWORDS.has(lower)) failed.push('weak_list');
  if (oldPassword && password === oldPassword) failed.push('reused');
  return failed;
}

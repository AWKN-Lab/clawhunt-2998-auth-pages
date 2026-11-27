/** 密码规则单测：五个后端规则代码逐个覆盖。 */
import { describe, expect, it } from 'vitest';
import { checkPassword } from '../src/lib/passwordRules';

const base = {
  password: 'NewPass!9',
  loginName: 'demo-user',
  orgCode: 'DEMO-ORG',
  oldPassword: 'Demo1234!',
};

describe('密码规则', () => {
  it('合规口令全部通过', () => {
    expect(checkPassword(base)).toEqual([]);
  });
  it('too_short：不足 8 位', () => {
    expect(checkPassword({ ...base, password: 'Ab1!' })).toContain('too_short');
  });
  it('too_simple：只有一类字符', () => {
    expect(checkPassword({ ...base, password: 'abcdefgh' })).toContain('too_simple');
  });
  it('contains_identity：包含登录名', () => {
    expect(checkPassword({ ...base, password: 'demo-user!9' })).toContain(
      'contains_identity',
    );
  });
  it('contains_identity：包含集团代码', () => {
    expect(checkPassword({ ...base, password: 'DEMO-ORG!9' })).toContain(
      'contains_identity',
    );
  });
  it('weak_list：命中弱口令表', () => {
    expect(checkPassword({ ...base, password: 'password' })).toContain('weak_list');
  });
  it('reused：与旧密码相同', () => {
    expect(checkPassword({ ...base, password: 'Demo1234!' })).toContain('reused');
  });
});

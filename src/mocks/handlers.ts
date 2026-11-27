/**
 * MSW mock：任务描述约定“接口先用 MSW mock”。
 * 全部数据均为虚构演示值，不含任何真实账号、口令或令牌。
 *
 * 演示口令（虚构，仅样品用）：Demo1234!
 * - 登录名 locked-demo + 任意口令 -> 423 锁定 120 秒（AC1 演示）
 * - 登录名 totp-user + Demo1234! -> 需二次验证（跳 /login/totp）
 * - 登录名 first-login + Demo1234! -> 首次登录强制改密（跳 /login/change-password）
 * - 其他登录名 + Demo1234! -> 登录成功，返回虚构令牌
 * - 口令错误 -> 401，统一文案「账号或密码错误」（不区分账号/口令对错）
 * TOTP 演示码：123456；恢复码：RECOVERY-01 ~ RECOVERY-10（用掉后剩余数递减）。
 */
import { http, HttpResponse } from 'msw';
import { checkPassword } from '../lib/passwordRules';

export const DEMO_PASSWORD = 'Demo1234!';
export const DEMO_TOKEN = 'demo-access-token-00000000-0000-4000-8000-000000000000';
export const DEMO_TOTP_CODE = '123456';
export const DEMO_RECOVERY_CODES = Array.from(
  { length: 10 },
  (_, i) => `RECOVERY-${String(i + 1).padStart(2, '0')}`,
);
export const DEMO_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';
export const DEMO_OTPAUTH_URL = `otpauth://totp/%E4%BC%9A%E5%91%98%E7%A9%BA%E9%97%B4%E5%B9%B3%E5%8F%B0:demo-user?secret=${DEMO_TOTP_SECRET}&issuer=%E4%BC%9A%E5%91%98%E7%A9%BA%E9%97%B4%E5%B9%B3%E5%8F%B0`;

const usedRecoveryCodes = new Set<string>();

export function resetMockState(): void {
  usedRecoveryCodes.clear();
}

export const handlers = [
  http.post('/api/iam/auth/login', async ({ request }) => {
    const body = (await request.json()) as {
      org_code?: string;
      login_name?: string;
      password?: string;
    };
    if (body.login_name === 'locked-demo') {
      return HttpResponse.json({ locked_seconds: 120 }, { status: 423 });
    }
    if (body.password !== DEMO_PASSWORD) {
      return HttpResponse.json({ message: '账号或密码错误' }, { status: 401 });
    }
    if (body.login_name === 'totp-user') {
      return HttpResponse.json({ totp_required: true });
    }
    if (body.login_name === 'first-login') {
      return HttpResponse.json({ require_password_change: true });
    }
    return HttpResponse.json({ access_token: DEMO_TOKEN });
  }),

  http.post('/api/iam/auth/totp/verify', async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    if (body.code === DEMO_TOTP_CODE) {
      return HttpResponse.json({ access_token: DEMO_TOKEN });
    }
    return HttpResponse.json({ message: '验证码错误' }, { status: 401 });
  }),

  http.post('/api/iam/auth/totp/recovery', async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    const code = (body.code ?? '').trim().toUpperCase();
    if (DEMO_RECOVERY_CODES.includes(code) && !usedRecoveryCodes.has(code)) {
      usedRecoveryCodes.add(code);
      return HttpResponse.json({
        access_token: DEMO_TOKEN,
        remaining: DEMO_RECOVERY_CODES.length - usedRecoveryCodes.size,
      });
    }
    return HttpResponse.json({ message: '恢复码错误' }, { status: 401 });
  }),

  http.get('/api/iam/auth/totp/setup', () => {
    return HttpResponse.json({
      secret: DEMO_TOTP_SECRET,
      otpauth_url: DEMO_OTPAUTH_URL,
      recovery_codes: DEMO_RECOVERY_CODES,
    });
  }),

  http.post('/api/iam/auth/totp/setup/confirm', async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    if (body.code === DEMO_TOTP_CODE) {
      return HttpResponse.json({ ok: true });
    }
    return HttpResponse.json({ message: '验证码错误' }, { status: 401 });
  }),

  http.post('/api/iam/auth/change-password', async ({ request }) => {
    const body = (await request.json()) as {
      old_password?: string;
      new_password?: string;
    };
    if (body.old_password !== DEMO_PASSWORD) {
      return HttpResponse.json({ message: '旧密码错误' }, { status: 401 });
    }
    const failed = checkPassword({
      password: body.new_password ?? '',
      loginName: 'demo-user',
      orgCode: 'DEMO-ORG',
      oldPassword: DEMO_PASSWORD,
    });
    if (failed.length > 0) {
      return HttpResponse.json({ failed_rules: failed }, { status: 422 });
    }
    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/iam/auth/qr/:provider/start', ({ params }) => {
    const provider = String(params.provider);
    return HttpResponse.json({
      auth_url: `#/login/qr-callback?provider=${provider}&code=demo-code`,
    });
  }),

  http.get('/api/iam/auth/qr/:provider/callback', ({ request }) => {
    const code = new URL(request.url).searchParams.get('code');
    if (code === 'bound-demo') {
      return HttpResponse.json({ status: 'bound', access_token: DEMO_TOKEN });
    }
    if (code === 'demo-code') {
      return HttpResponse.json({
        status: 'bind_required',
        message: '该扫码账号尚未绑定，请先用账号密码登录后完成绑定。',
      });
    }
    return HttpResponse.json({ status: 'invalid', message: '扫码回调无效' });
  }),

  http.post('/api/iam/auth/activate', async ({ request }) => {
    const body = (await request.json()) as { token?: string; password?: string };
    if (body.token !== 'valid-demo-token') {
      return HttpResponse.json({ message: '激活链接无效或已过期' }, { status: 400 });
    }
    const failed = checkPassword({
      password: body.password ?? '',
      loginName: 'demo-user',
      orgCode: 'DEMO-ORG',
      oldPassword: '',
    });
    if (failed.length > 0) {
      return HttpResponse.json({ failed_rules: failed }, { status: 422 });
    }
    return HttpResponse.json({ access_token: DEMO_TOKEN });
  }),
];

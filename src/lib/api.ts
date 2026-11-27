/** 前端调用的认证接口（MSW mock 覆盖，见 src/mocks/handlers.ts）。 */
import { setToken } from './tokenStore';

export interface LoginResult {
  ok: boolean;
  status: number;
  message?: string;
  lockedSeconds?: number;
  totpRequired?: boolean;
  requirePasswordChange?: boolean;
}

export async function login(
  orgCode: string,
  loginName: string,
  password: string,
): Promise<LoginResult> {
  const res = await fetch('/api/iam/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ org_code: orgCode, login_name: loginName, password }),
  });
  const data: {
    message?: string;
    locked_seconds?: number;
    totp_required?: boolean;
    require_password_change?: boolean;
    access_token?: string;
  } = await res.json();
  if (res.status === 423) {
    return { ok: false, status: 423, lockedSeconds: data.locked_seconds ?? 0 };
  }
  if (!res.ok) {
    return { ok: false, status: res.status, message: data.message ?? '账号或密码错误' };
  }
  if (data.access_token) setToken(data.access_token);
  return {
    ok: true,
    status: 200,
    totpRequired: data.totp_required,
    requirePasswordChange: data.require_password_change,
  };
}

export async function verifyTotp(
  code: string,
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/iam/auth/totp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data: { message?: string; access_token?: string } = await res.json();
  if (!res.ok) return { ok: false, message: data.message ?? '验证码错误' };
  if (data.access_token) setToken(data.access_token);
  return { ok: true };
}

export async function verifyRecoveryCode(
  code: string,
): Promise<{ ok: boolean; remaining?: number; message?: string }> {
  const res = await fetch('/api/iam/auth/totp/recovery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data: { message?: string; access_token?: string; remaining?: number } =
    await res.json();
  if (!res.ok) return { ok: false, message: data.message ?? '恢复码错误' };
  if (data.access_token) setToken(data.access_token);
  return { ok: true, remaining: data.remaining };
}

export async function changePassword(
  oldPassword: string,
  newPassword: string,
): Promise<{ ok: boolean; failedRules?: string[]; message?: string }> {
  const res = await fetch('/api/iam/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  });
  const data: { message?: string; failed_rules?: string[] } = await res.json();
  if (!res.ok) {
    return { ok: false, failedRules: data.failed_rules ?? [], message: data.message };
  }
  return { ok: true };
}

export async function fetchTotpSetup(): Promise<{
  secret: string;
  otpauthUrl: string;
  recoveryCodes: string[];
}> {
  const res = await fetch('/api/iam/auth/totp/setup');
  const data: {
    secret: string;
    otpauth_url: string;
    recovery_codes: string[];
  } = await res.json();
  return {
    secret: data.secret,
    otpauthUrl: data.otpauth_url,
    recoveryCodes: data.recovery_codes,
  };
}

export async function confirmTotpSetup(
  code: string,
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/iam/auth/totp/setup/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  const data: { message?: string } = await res.json();
  if (!res.ok) return { ok: false, message: data.message ?? '验证码错误' };
  return { ok: true };
}

export async function startQrLogin(
  provider: string,
): Promise<{ authUrl: string }> {
  const res = await fetch(`/api/iam/auth/qr/${provider}/start`, { method: 'POST' });
  const data: { auth_url: string } = await res.json();
  return { authUrl: data.auth_url };
}

export async function handleQrCallback(
  provider: string,
  code: string,
): Promise<{ status: string; message?: string }> {
  const res = await fetch(
    `/api/iam/auth/qr/${provider}/callback?code=${encodeURIComponent(code)}`,
  );
  const data: { status: string; message?: string; access_token?: string } =
    await res.json();
  if (data.access_token) setToken(data.access_token);
  return { status: data.status, message: data.message };
}

export async function activateAccount(
  token: string,
  password: string,
): Promise<{ ok: boolean; message?: string }> {
  const res = await fetch('/api/iam/auth/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
  const data: { message?: string; access_token?: string } = await res.json();
  if (!res.ok) return { ok: false, message: data.message ?? '激活失败' };
  if (data.access_token) setToken(data.access_token);
  return { ok: true };
}

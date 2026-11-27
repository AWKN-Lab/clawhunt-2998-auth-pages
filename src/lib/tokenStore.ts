/**
 * 访问令牌只存内存，绝不写入 localStorage / sessionStorage。
 * 刷新依赖 HttpOnly Cookie 由浏览器自动完成（任务描述约定）。
 * 本模块是 AC4 的实现锚点：测试断言登录完成后两处存储里查不到令牌，
 * 变异自证通过给 setToken 加一行 localStorage 写入来证伪测试。
 */

let accessToken: string | null = null;

export function setToken(token: string): void {
  accessToken = token;
}

export function getToken(): string | null {
  return accessToken;
}

export function clearToken(): void {
  accessToken = null;
}

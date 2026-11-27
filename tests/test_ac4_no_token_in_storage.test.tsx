/**
 * AC4：登录完成后 localStorage 与 sessionStorage 中查不到访问令牌（测试断言）
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN } from '../src/mocks/handlers';
import { getToken } from '../src/lib/tokenStore';
import LoginPage from '../src/pages/LoginPage';

describe('AC4 登录后存储里查不到访问令牌', () => {
  it('登录成功后令牌只在内存，两处存储均无令牌', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    render(<LoginPage />);
    fireEvent.change(screen.getByPlaceholderText('请输入集团代码'), {
      target: { value: 'DEMO-ORG' },
    });
    fireEvent.change(screen.getByPlaceholderText('请输入登录名'), {
      target: { value: 'demo-user' },
    });
    fireEvent.change(screen.getByPlaceholderText('请输入密码'), {
      target: { value: 'Demo1234!' },
    });
    fireEvent.click(screen.getByTestId('login-button'));
    expect(await screen.findByTestId('login-success')).toHaveTextContent('登录成功');

    // 令牌确实拿到了，但只在内存
    expect(getToken()).toBe(DEMO_TOKEN);
    // 两处存储里查不到令牌：按 key 查、按值扫，全无
    expect(window.localStorage.getItem('access_token')).toBeNull();
    expect(window.sessionStorage.getItem('access_token')).toBeNull();
    expect(window.localStorage.getItem('token')).toBeNull();
    expect(window.sessionStorage.getItem('token')).toBeNull();
    const dump = (s: Storage) =>
      Array.from({ length: s.length }, (_, i) => s.getItem(s.key(i) as string)).join(
        '\n',
      );
    expect(dump(window.localStorage)).not.toContain(DEMO_TOKEN);
    expect(dump(window.sessionStorage)).not.toContain(DEMO_TOKEN);
    // 登录流程中没有任何代码向存储写过东西
    expect(setItemSpy).not.toHaveBeenCalled();
    setItemSpy.mockRestore();
  });
});

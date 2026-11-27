/**
 * AC1：423 锁定时页面显示倒计时，倒计时结束后登录按钮恢复可点（组件测试）
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../src/pages/LoginPage';

describe('AC1 423 锁定倒计时', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('423 后显示倒计时、登录按钮不可点；倒计时结束后恢复可点', async () => {
    render(<LoginPage />);
    const button = screen.getByTestId('login-button');
    expect(button).toBeEnabled();

    fireEvent.change(screen.getByPlaceholderText('请输入集团代码'), {
      target: { value: 'DEMO-ORG' },
    });
    fireEvent.change(screen.getByPlaceholderText('请输入登录名'), {
      target: { value: 'locked-demo' },
    });
    fireEvent.change(screen.getByPlaceholderText('请输入密码'), {
      target: { value: 'Wrong1234!' },
    });
    fireEvent.click(button);

    // 假时钟下 findBy* 的轮询定时器不会自己走：先推 100ms 刷掉 fetch 与
    // React 状态更新，再同步断言；100ms 不会触发 1 秒倒计时间隔。
    await vi.advanceTimersByTimeAsync(100);
    const countdown = screen.getByTestId('lock-countdown');
    expect(countdown).toHaveTextContent('剩余锁定时间：120 秒');
    // TDesign 的 Button 在 disabled 时渲染为 div（带 t-is-disabled 类），
    // 旧 button 节点会被替换，故每次重新查询；jest-dom 的 toBeDisabled
    // 只认表单元素，div 用类名断言。
    expect(screen.getByTestId('login-button')).toHaveClass('t-is-disabled');

    await vi.advanceTimersByTimeAsync(60_000);
    expect(screen.getByTestId('lock-countdown')).toHaveTextContent(
      '剩余锁定时间：60 秒',
    );
    expect(screen.getByTestId('login-button')).toHaveClass('t-is-disabled');

    await vi.advanceTimersByTimeAsync(60_000);
    const restored = screen.getByTestId('login-button');
    expect(restored.tagName).toBe('BUTTON');
    expect(restored).not.toHaveClass('t-is-disabled');
    expect(restored).toBeEnabled();
  });

  it('普通口令错误只显示统一文案，不出现倒计时', async () => {
    vi.useRealTimers();
    render(<LoginPage />);
    fireEvent.change(screen.getByPlaceholderText('请输入登录名'), {
      target: { value: 'demo-user' },
    });
    fireEvent.change(screen.getByPlaceholderText('请输入密码'), {
      target: { value: 'Wrong1234!' },
    });
    fireEvent.click(screen.getByTestId('login-button'));
    expect(await screen.findByRole('alert')).toHaveTextContent('账号或密码错误');
    expect(screen.queryByTestId('lock-countdown')).toBeNull();
  });
});

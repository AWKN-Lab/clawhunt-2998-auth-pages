/**
 * AC3：恢复码页面未勾选「我已保存」时继续按钮不可点（组件测试；
 * 截图证据见 docs/screenshots/totp-setup-recovery.png）
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TotpSetupPage from '../src/pages/TotpSetupPage';

describe('AC3 恢复码未勾选不可继续', () => {
  async function reachRecoveryStep() {
    render(<TotpSetupPage />);
    // 等二维码与密钥加载完成，再输入演示验证码确认绑定
    await screen.findByAltText('二次验证二维码');
    fireEvent.change(
      screen.getByPlaceholderText('请输入验证器 App 显示的 6 位验证码'),
      { target: { value: '123456' } },
    );
    fireEvent.click(screen.getByText('确认绑定'));
    await screen.findByText('恢复码（仅展示一次）');
  }

  it('未勾选时继续按钮不可点，勾选后可点', async () => {
    await reachRecoveryStep();
    // TDesign 的 Button 在 disabled 时渲染为 div（带 t-is-disabled 类），
    // jest-dom 的 toBeDisabled 只认表单元素，故用类名断言。
    expect(screen.getByTestId('continue-button')).toHaveClass('t-is-disabled');
    expect(screen.getByText('RECOVERY-01')).toBeInTheDocument();
    expect(screen.getByText('RECOVERY-10')).toBeInTheDocument();
    fireEvent.click(screen.getByText('我已保存'));
    const enabled = screen.getByTestId('continue-button');
    expect(enabled).not.toHaveClass('t-is-disabled');
    expect(enabled.tagName).toBe('BUTTON');
    fireEvent.click(enabled);
    expect(await screen.findByTestId('setup-done')).toHaveTextContent('绑定完成');
  });

  it('手动输入密钥默认隐藏，点击显示后可见', async () => {
    render(<TotpSetupPage />);
    await screen.findByAltText('二次验证二维码');
    expect(screen.getByTestId('totp-secret')).toHaveTextContent('••••••••••••••••');
    fireEvent.click(screen.getByText('显示'));
    expect(screen.getByTestId('totp-secret')).toHaveTextContent('JBSWY3DPEHPK3PXP');
  });
});

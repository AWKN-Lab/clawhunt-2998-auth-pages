/**
 * AC2：粘贴 6 位数字到 TOTP 输入框后自动填满并提交（组件测试）
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TotpPage from '../src/pages/TotpPage';

describe('AC2 TOTP 粘贴自动填满并提交', () => {
  it('粘贴 123456 后 6 个输入框填满并自动提交成功', async () => {
    render(<TotpPage />);
    const first = screen.getByTestId('totp-digit-0');
    fireEvent.paste(first, {
      clipboardData: { getData: () => '123456' },
    });
    expect(screen.getByTestId('totp-digit-0')).toHaveValue('1');
    expect(screen.getByTestId('totp-digit-1')).toHaveValue('2');
    expect(screen.getByTestId('totp-digit-2')).toHaveValue('3');
    expect(screen.getByTestId('totp-digit-3')).toHaveValue('4');
    expect(screen.getByTestId('totp-digit-4')).toHaveValue('5');
    expect(screen.getByTestId('totp-digit-5')).toHaveValue('6');
    expect(await screen.findByTestId('login-success')).toHaveTextContent('登录成功');
  });

  it('粘贴错误验证码后显示错误，不进入成功态', async () => {
    render(<TotpPage />);
    fireEvent.paste(screen.getByTestId('totp-digit-0'), {
      clipboardData: { getData: () => '000000' },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('验证码错误');
    expect(screen.queryByTestId('login-success')).toBeNull();
  });

  it('恢复码剩余不足 3 个时提示重新生成', async () => {
    // 先用掉 8 个恢复码（直接调接口，mock 状态在同一用例内保持），
    // 再在页面上用第 9 个登录，剩余 1 个，触发提示分支。
    const { verifyRecoveryCode } = await import('../src/lib/api');
    for (let i = 1; i <= 8; i++) {
      const r = await verifyRecoveryCode(`RECOVERY-${String(i).padStart(2, '0')}`);
      expect(r.ok).toBe(true);
    }
    render(<TotpPage />);
    fireEvent.click(screen.getByText('使用恢复码'));
    fireEvent.change(screen.getByPlaceholderText('请输入恢复码，如 RECOVERY-01'), {
      target: { value: 'RECOVERY-09' },
    });
    fireEvent.click(screen.getByText('提交'));
    expect(await screen.findByTestId('login-success')).toHaveTextContent('登录成功');
    expect(
      screen.getByText('恢复码剩余不足 3 个，请重新生成。'),
    ).toBeInTheDocument();
  });
});

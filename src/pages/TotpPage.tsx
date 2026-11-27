import { useRef, useState } from 'react';
import { Button, Input } from 'tdesign-react';
import { verifyRecoveryCode, verifyTotp } from '../lib/api';

/**
 * /login/totp：6 位验证码输入（自动聚焦，粘贴整段自动拆分并提交，AC2）。
 * 「使用恢复码」切换入口；剩余恢复码少于 3 个时提示重新生成。
 */
export default function TotpPage() {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  async function submitCode(code: string) {
    const result = await verifyTotp(code);
    if (!result.ok) {
      setError(result.message ?? '验证码错误');
      return;
    }
    setSuccess(true);
  }

  function handleChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    if (digit && index < 5) inputsRef.current[index + 1]?.focus();
    if (digit && index === 5 && next.every((d) => d !== '')) {
      void submitCode(next.join(''));
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const text = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (text.length === 0) return;
    const next = text.split('').concat(Array(6).fill('')).slice(0, 6);
    setDigits(next);
    if (text.length === 6) {
      void submitCode(text);
    } else {
      inputsRef.current[text.length]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && digits[index] === '' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  async function handleRecoverySubmit() {
    setError('');
    const result = await verifyRecoveryCode(recoveryCode);
    if (!result.ok) {
      setError(result.message ?? '恢复码错误');
      return;
    }
    setRemaining(result.remaining ?? null);
    setSuccess(true);
  }

  if (success) {
    return (
      <div>
        <p data-testid="login-success">登录成功</p>
        {remaining !== null && remaining < 3 && (
          <p>恢复码剩余不足 3 个，请重新生成。</p>
        )}
      </div>
    );
  }

  if (useRecovery) {
    return (
      <div>
        <h1>使用恢复码登录</h1>
        <label>
          恢复码
          <Input
            value={recoveryCode}
            onChange={(v) => setRecoveryCode(v as string)}
            placeholder="请输入恢复码，如 RECOVERY-01"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button theme="primary" onClick={handleRecoverySubmit}>
          提交
        </Button>
        <Button variant="text" onClick={() => setUseRecovery(false)}>
          返回验证码登录
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1>二次验证</h1>
      <p>请输入 6 位验证码（粘贴整段验证码会自动填满并提交）</p>
      <div>
        {digits.map((d, i) => (
          <input
            key={i}
            data-testid={`totp-digit-${i}`}
            aria-label={`验证码第 ${i + 1} 位`}
            inputMode="numeric"
            maxLength={1}
            value={d}
            ref={(el) => {
              inputsRef.current[i] = el;
            }}
            onChange={(e) => handleChange(i, e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => handleKeyDown(i, e)}
            style={{ width: 44, height: 44, textAlign: 'center', marginRight: 8 }}
          />
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <Button variant="text" onClick={() => setUseRecovery(true)}>
        使用恢复码
      </Button>
    </div>
  );
}

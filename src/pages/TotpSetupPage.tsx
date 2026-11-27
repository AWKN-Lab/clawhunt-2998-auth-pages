import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button, Checkbox, Input } from 'tdesign-react';
import { confirmTotpSetup, fetchTotpSetup } from '../lib/api';

/**
 * /login/totp-setup：强制绑定页。
 * 展示二维码与手动输入密钥（默认隐藏，点击显示）；确认成功后一次性展示
 * 10 个恢复码并提供下载 txt；必须勾选「我已保存」才能继续（AC3，
 * 未勾选时继续按钮不可点，见 docs/screenshots/totp-setup-recovery.png）。
 */
export default function TotpSetupPage() {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const setup = await fetchTotpSetup();
      if (cancelled) return;
      setSecret(setup.secret);
      setRecoveryCodes(setup.recoveryCodes);
      // toDataURL 走 canvas，jsdom 下不可用；改用纯 JS 的 SVG 字符串转 data URL，
      // 真实浏览器与测试环境均可渲染，扫码内容一致。
      const svg = await QRCode.toString(setup.otpauthUrl, { type: 'svg' });
      setQrDataUrl(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleConfirm() {
    setError('');
    const result = await confirmTotpSetup(code);
    if (!result.ok) {
      setError(result.message ?? '验证码错误');
      return;
    }
    setConfirmed(true);
  }

  function handleDownload() {
    const blob = new Blob([recoveryCodes.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (done) return <p data-testid="setup-done">绑定完成</p>;

  if (confirmed) {
    return (
      <div>
        <h1>恢复码（仅展示一次）</h1>
        <p>请妥善保存以下 10 个恢复码，离开本页后不再展示。</p>
        <ul>
          {recoveryCodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <Button onClick={handleDownload}>下载 txt</Button>
        <div>
          <Checkbox checked={saved} onChange={(v) => setSaved(v as boolean)}>
            我已保存
          </Checkbox>
        </div>
        <Button
          theme="primary"
          data-testid="continue-button"
          disabled={!saved}
          onClick={() => setDone(true)}
        >
          继续
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1>绑定二次验证</h1>
      <p>请用验证器 App 扫描二维码，或手动输入密钥完成绑定。</p>
      {qrDataUrl && <img src={qrDataUrl} alt="二次验证二维码" width={200} height={200} />}
      <p>
        手动输入密钥：
        <span data-testid="totp-secret">
          {showSecret ? secret : '••••••••••••••••'}
        </span>
        <Button variant="text" onClick={() => setShowSecret((s) => !s)}>
          {showSecret ? '隐藏' : '显示'}
        </Button>
      </p>
      <label>
        验证码
        <Input
          value={code}
          onChange={(v) => setCode(v as string)}
          placeholder="请输入验证器 App 显示的 6 位验证码"
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button theme="primary" onClick={handleConfirm}>
        确认绑定
      </Button>
    </div>
  );
}

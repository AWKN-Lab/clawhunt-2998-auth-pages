import { useEffect, useState } from 'react';
import { Button } from 'tdesign-react';
import { handleQrCallback } from '../lib/api';

/**
 * /login/qr-callback：处理 bind_required，引导用户账号密码登录后完成绑定。
 */
export default function QrCallbackPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const query = new URLSearchParams(hash.split('?')[1] ?? '');
    const provider = query.get('provider') ?? 'wecom';
    const code = query.get('code') ?? '';
    let cancelled = false;
    void (async () => {
      const result = await handleQrCallback(provider, code);
      if (cancelled) return;
      setStatus(result.status);
      setMessage(result.message ?? '');
      if (result.status === 'bound') setDone(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (done) return <p data-testid="qr-bound">扫码账号绑定成功</p>;
  if (status === null) return <p>正在处理扫码回调…</p>;
  if (status === 'bind_required') {
    return (
      <div>
        <h1>需要绑定账号</h1>
        <p>{message}</p>
        <Button
          theme="primary"
          onClick={() => {
            window.location.hash = '#/login';
          }}
        >
          去账号密码登录
        </Button>
      </div>
    );
  }
  return <p role="alert">{message || '扫码回调无效'}</p>;
}

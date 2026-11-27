import { useEffect, useState } from 'react';
import LoginPage from './pages/LoginPage';
import TotpPage from './pages/TotpPage';
import TotpSetupPage from './pages/TotpSetupPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import QrCallbackPage from './pages/QrCallbackPage';
import ActivatePage from './pages/ActivatePage';

const NAV = [
  { hash: '#/login', label: '登录' },
  { hash: '#/login/totp', label: '二次验证' },
  { hash: '#/login/totp-setup', label: '绑定二次验证' },
  { hash: '#/login/change-password', label: '首次改密' },
  { hash: '#/login/qr-callback?provider=wecom&code=demo-code', label: '扫码回调' },
  { hash: '#/activate?token=valid-demo-token', label: '激活账号' },
];

function route(): string {
  const hash = window.location.hash || '#/login';
  return hash.split('?')[0];
}

export default function App() {
  const [current, setCurrent] = useState(route());
  useEffect(() => {
    const onHash = () => setCurrent(route());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
      <nav style={{ marginBottom: 24 }}>
        {NAV.map((item) => (
          <a key={item.hash} href={item.hash} style={{ marginRight: 12 }}>
            {item.label}
          </a>
        ))}
      </nav>
      {current === '#/login' && <LoginPage />}
      {current === '#/login/totp' && <TotpPage />}
      {current === '#/login/totp-setup' && <TotpSetupPage />}
      {current === '#/login/change-password' && <ChangePasswordPage />}
      {current === '#/login/qr-callback' && <QrCallbackPage />}
      {current === '#/activate' && <ActivatePage />}
    </div>
  );
}

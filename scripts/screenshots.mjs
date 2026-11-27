#!/usr/bin/env node
/**
 * 各页面截图：vite preview + Playwright（本机缓存的 Chromium）。
 * 用法：先 npm run build，再 node scripts/screenshots.mjs。
 * 产物：docs/screenshots/*.png（8 张，覆盖 6 个页面，含 423 倒计时与恢复码两态）。
 */
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = new URL('..', import.meta.url).pathname;
const BASE = 'http://127.0.0.1:4173';
const CHROME =
  '/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const SHOTS = 'docs/screenshots';

async function waitReady(tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      // 未起服，继续等
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('vite preview 未在 20 秒内就绪');
}

const preview = spawn(
  'npx',
  ['vite', 'preview', '--port', '4173', '--strictPort', '--host', '127.0.0.1'],
  { cwd: ROOT, stdio: 'ignore' },
);
try {
  await waitReady();
  const browser = await chromium.launch({
    executablePath: CHROME,
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  async function shot(name, hash, ready) {
    await page.goto(`${BASE}/${hash}`);
    await ready();
    await page.screenshot({ path: `${ROOT}${SHOTS}/${name}.png` });
    console.log(`shot: ${name}.png`);
  }

  await shot('login', '#/login', async () => {
    await page.waitForSelector('[data-testid="login-button"]');
  });
  await shot('login-locked', '#/login', async () => {
    await page.waitForSelector('[data-testid="login-button"]');
    await page.getByPlaceholder('请输入集团代码').fill('DEMO-ORG');
    await page.getByPlaceholder('请输入登录名').fill('locked-demo');
    await page.getByPlaceholder('请输入密码').fill('Wrong1234!');
    await page.getByTestId('login-button').click();
    await page.waitForSelector('[data-testid="lock-countdown"]');
  });
  await shot('totp', '#/login/totp', async () => {
    await page.waitForSelector('[data-testid="totp-digit-0"]');
  });
  await shot('totp-setup', '#/login/totp-setup', async () => {
    await page.waitForSelector('img[alt="二次验证二维码"]');
  });
  await shot('totp-setup-recovery', '#/login/totp-setup', async () => {
    await page.waitForSelector('img[alt="二次验证二维码"]');
    await page
      .getByPlaceholder('请输入验证器 App 显示的 6 位验证码')
      .fill('123456');
    await page.getByText('确认绑定').click();
    await page.waitForSelector('[data-testid="continue-button"]');
  });
  await shot('change-password', '#/login/change-password', async () => {
    await page.waitForSelector('[data-testid="rule-too_short"]');
    await page.getByPlaceholder('请输入旧密码').fill('Demo1234!');
    await page.getByPlaceholder('请输入新密码').fill('NewPass!9');
  });
  await shot('qr-callback', '#/login/qr-callback?provider=wecom&code=demo-code', async () => {
    await page.waitForSelector('text=需要绑定账号');
  });
  await shot('activate', '#/activate?token=valid-demo-token', async () => {
    await page.waitForSelector('text=激活账号');
  });

  await browser.close();
  console.log('SCREENSHOTS: PASS (8 张)');
} finally {
  preview.kill('SIGTERM');
}

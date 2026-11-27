#!/usr/bin/env node
/**
 * 变异自证：证明测试真能抓住回归，而不是只会变绿。
 * A 相：全量测试通过。
 * B1 相：给 tokenStore.setToken 加一行 localStorage 写入 -> AC4 测试必须变红。
 * B2 相：去掉 TOTP 粘贴后的自动提交 -> AC2 测试必须变红。
 * 每相变异后恢复文件并核对 SHA256 与变异前一致。
 * C 相：全量测试再次通过。
 * 任一预期不成立即退出非零并打印 MUTATION CHECK: FAIL。
 */
const { execSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function runVitest(args) {
  const r = spawnSync('npx', ['vitest', 'run', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 300000,
  });
  const out = (r.stdout || '') + (r.stderr || '');
  const m = out.match(/Tests\s+(\d+) passed/);
  return { code: r.status, passed: m ? Number(m[1]) : 0, out };
}

function fail(msg) {
  console.error(`MUTATION CHECK: FAIL - ${msg}`);
  process.exit(1);
}

const tokenStore = join(ROOT, 'src/lib/tokenStore.ts');
const totpPage = join(ROOT, 'src/pages/TotpPage.tsx');
const tokenStoreSha = sha256(tokenStore);
const totpPageSha = sha256(totpPage);

// A 相
console.log('=== A 相：全量测试 ===');
const a = runVitest([]);
console.log(`A 相：exit=${a.code}，通过 ${a.passed} 项`);
if (a.code !== 0 || a.passed !== 16) fail(`A 相应全过 16 项，实得 exit=${a.code} passed=${a.passed}`);

// B1 相：令牌写进 localStorage，AC4 必须变红
console.log('=== B1 相：tokenStore 写入 localStorage，AC4 应变红 ===');
let src = readFileSync(tokenStore, 'utf8');
writeFileSync(
  tokenStore,
  src.replace(
    'export function setToken(token: string): void {\n  accessToken = token;',
    "export function setToken(token: string): void {\n  accessToken = token;\n  localStorage.setItem('access_token', token); // MUTATION B1",
  ),
);
const b1 = runVitest(['tests/test_ac4_no_token_in_storage.test.tsx']);
console.log(`B1 相：exit=${b1.code}（预期非 0）`);
writeFileSync(tokenStore, src);
if (sha256(tokenStore) !== tokenStoreSha) fail('B1 相恢复后 tokenStore SHA 不一致');
if (b1.code === 0) fail('B1 相 AC4 测试未变红：令牌写存储未被抓住');

// B2 相：粘贴后不自动提交，AC2 必须变红
console.log('=== B2 相：TOTP 粘贴后不自动提交，AC2 应变红 ===');
src = readFileSync(totpPage, 'utf8');
writeFileSync(
  totpPage,
  src.replace(
    '    if (text.length === 6) {\n      void submitCode(text);',
    '    if (text.length === 6) {\n      // MUTATION B2: 不自动提交',
  ),
);
const b2 = runVitest(['tests/test_ac2_totp_paste.test.tsx']);
console.log(`B2 相：exit=${b2.code}（预期非 0）`);
writeFileSync(totpPage, src);
if (sha256(totpPage) !== totpPageSha) fail('B2 相恢复后 TotpPage SHA 不一致');
if (b2.code === 0) fail('B2 相 AC2 测试未变红：粘贴不提交未被抓住');

// C 相
console.log('=== C 相：全量测试（恢复后）===');
const c = runVitest([]);
console.log(`C 相：exit=${c.code}，通过 ${c.passed} 项`);
if (c.code !== 0 || c.passed !== 16) fail(`C 相应全过 16 项，实得 exit=${c.code} passed=${c.passed}`);

console.log('MUTATION CHECK: PASS');
console.log(`tokenStore SHA256（变异前后一致）: ${tokenStoreSha}`);
console.log(`TotpPage SHA256（变异前后一致）: ${totpPageSha}`);

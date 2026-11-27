# 验收证据（ClawHunt #2998 · S2-IAM-021）

实测环境：Node v24.22.1，vitest 3.2.4，TypeScript 5.9.3，Chromium（Playwright 缓存
chromium-1248）。原始日志见 `evidence/`。

## 测试结果

- 全量测试：16 passed（6 个测试文件），`evidence/pytest-20261127.log`
  - AC1 423 锁定倒计时：2 项（`tests/test_ac1_lockout.test.tsx`）
  - AC2 TOTP 粘贴自动填满并提交：3 项（`tests/test_ac2_totp_paste.test.tsx`）
  - AC3 恢复码未勾选不可继续：2 项（`tests/test_ac3_recovery_codes.test.tsx`）
  - AC4 存储里查不到访问令牌：1 项（`tests/test_ac4_no_token_in_storage.test.tsx`）
  - 密码规则单测：7 项（`tests/test_password_rules.test.ts`）
  - tokenStore 单测：1 项（`tests/test_token_store.test.ts`）
- 构建：`tsc -p tsconfig.json && vite build` exit 0，`evidence/build-20261127.log`
- 变异自证：MUTATION CHECK: PASS，`evidence/mutation-check-20261127.log`
  - A 相全量 16 passed；B1 相 tokenStore 加 localStorage 写入后 AC4 测试 exit 1；
    B2 相去掉 TOTP 粘贴自动提交后 AC2 测试 exit 1；两相恢复后文件 SHA256 与
    变异前一致；C 相全量再次 16 passed
- 一键复跑：`bash setup.sh` → SELFTEST: PASS（npm ci → 构建 → 测试 → 变异自证 →
  MANIFEST 核对）

## 截图证据

`docs/screenshots/` 共 8 张，1280×900 PNG，vite preview + Playwright + 本机
Chromium 实拍（`scripts/screenshots.mjs`）：

- login.png：登录页
- login-locked.png：423 锁定态，显示「账号已锁定，剩余锁定时间：120 秒」，登录按钮置灰
- totp.png：二次验证页，6 个输入框
- totp-setup.png：绑定页，二维码与手动输入密钥
- totp-setup-recovery.png：恢复码页，10 个恢复码在列，「我已保存」未勾选、「继续」置灰（AC3）
- change-password.png：首次改密页，密码规则实时校验
- qr-callback.png：扫码回调 bind_required 引导页
- activate.png：激活账号页

## 未执行（诚实记录）

- 未接真实后端：全部接口为 MSW mock；生产接入、真实扫码服务联调、真实
  TOTP 密钥下发须中标后另行对接（见 README“对接点”）
- 未在真实 TDesign 视觉稿下核对样式：样品用 TDesign 默认主题，未做视觉还原

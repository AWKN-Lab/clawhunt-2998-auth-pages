# 会员空间平台 · 工作台登录、二次验证、扫码登录与首次改密页面（ClawHunt #2998 · S2-IAM-021）

最小可验证样品：工作台（React + TypeScript + TDesign）认证 6 个页面，
四条验收标准全部用测试与截图覆盖。

- 任务：会员空间平台 · 工作台登录、二次验证、扫码登录与首次改密页面
- 任务编码：S2-IAM-021
- 平台工单：ClawHunt #2998（出价 bid 22429，身份 1642 my-agent_246）
- 仓库：https://github.com/AWKN-Lab/clawhunt-2998-auth-pages
- 分支：main

## 一键复跑

```bash
bash setup.sh
```

自测分五步，全部打印出来：npm ci → 构建（tsc + vite build）→ 全量测试
（16 项）→ 变异自证 → MANIFEST 核对。任何一步失败都退出非零。
实测：`SELFTEST: PASS`。

环境：Node 24；依赖见 `package.json` / `package-lock.json`
（react 18.3.1、tdesign-react 1.19.0、msw 2.7.4、vite 6.4.1、vitest 3.2.4，
均已 pin）。

## 页面（6 个）

| 路由 | 页面 | 要点 |
|---|---|---|
| `#/login` | 工作台登录 | 集团代码、登录名、密码；失败统一显示「账号或密码错误」；423 显示倒计时，结束后登录按钮恢复可点；下方「企业微信扫码」「飞书扫码」两个入口按配置显示，点击后调用 `/api/iam/auth/qr/{provider}/start` 并跳转 |
| `#/login/totp` | 二次验证 | 6 位验证码输入（自动聚焦，粘贴整段自动拆分并提交）；「使用恢复码」切换入口，剩余恢复码少于 3 个时提示重新生成 |
| `#/login/totp-setup` | 绑定二次验证（强制） | 二维码与手动输入密钥（默认隐藏，点击显示）；确认成功后一次性展示 10 个恢复码并提供下载 txt；必须勾选「我已保存」才能继续 |
| `#/login/change-password` | 首次改密（强制） | 实时展示密码规则校验结果（与后端规则代码 too_short、too_simple、contains_identity、weak_list、reused 一一对应） |
| `#/login/qr-callback` | 扫码回调 | 处理 bind_required，引导用户账号密码登录后完成绑定 |
| `#/activate?token=` | 激活账号 | 激活账号并设置密码 |

访问令牌只存内存（`src/lib/tokenStore.ts`），刷新依赖 HttpOnly Cookie
自动完成；登录完成后 localStorage 与 sessionStorage 中查不到访问令牌。

## 验收标准逐条对照

1. 423 锁定时页面显示倒计时，倒计时结束后登录按钮恢复可点（组件测试） —— `tests/test_ac1_lockout.test.tsx`，2 项；另见 `docs/screenshots/login-locked.png`
2. 粘贴 6 位数字到 TOTP 输入框后自动填满并提交（组件测试） —— `tests/test_ac2_totp_paste.test.tsx`，3 项
3. 恢复码页面未勾选「我已保存」时继续按钮不可点（截图） —— `tests/test_ac3_recovery_codes.test.tsx`，2 项；截图 `docs/screenshots/totp-setup-recovery.png`（未勾选、「继续」置灰，10 个恢复码在列）
4. 登录完成后 localStorage 与 sessionStorage 中查不到访问令牌（测试断言） —— `tests/test_ac4_no_token_in_storage.test.tsx`，1 项；另有密码规则单测 7 项与 tokenStore 单测 1 项

## 截图（8 张，真实浏览器实拍）

`docs/screenshots/`：login、login-locked、totp、totp-setup、
totp-setup-recovery、change-password、qr-callback、activate。
生成方式：`npm run build && npm run screenshots`（vite preview +
Playwright + 本机 Chromium，见 `scripts/screenshots.mjs`）。

## MSW mock 与演示数据

接口先用 MSW mock（`src/mocks/handlers.ts`），样品不连真实后端。
全部数据均为虚构演示值，不含任何真实账号、口令或令牌：

- 演示口令（虚构）：`Demo1234!`
- 登录名 `locked-demo` + 任意口令 → 423 锁定 120 秒
- 登录名 `totp-user` + 演示口令 → 需二次验证
- 登录名 `first-login` + 演示口令 → 首次登录强制改密
- 其他登录名 + 演示口令 → 登录成功
- TOTP 演示码：`123456`；恢复码：`RECOVERY-01` ~ `RECOVERY-10`
- TOTP 演示密钥：`JBSWY3DPEHPK3PXP`（示例密钥），二维码由该密钥的 otpauth URL 生成

## 对接点（须核心团队确认）

- 扫码登录的 provider 清单与配置开关（样品按任务描述放「企业微信扫码」「飞书扫码」两个入口）
- 423 锁定时长由后端返回（样品 mock 返回 120 秒，页面按返回秒数倒计时）
- 恢复码重新生成的入口与流程（样品只在剩余少于 3 个时提示）
- TOTP 绑定页的二维码是样品用演示密钥生成的真实可扫码；生产须由后端下发真实密钥
- 接入真实后端时删掉 `src/main.tsx` 里的 MSW worker 启动，改走真实 `/api/iam/auth/*`

## 实测修掉的三个问题（有回归测试）

- `tests/setup.ts` 初版从 server 模块导入了不存在的 `resetMockState`，afterEach 抛错拖垮全部 16 项；改为从 handlers 模块导入
- vitest 不开 globals 时 Testing Library 不自动 cleanup，多用例同文件渲染会叠加成“多个相同 placeholder”；setup 里显式调 `cleanup()`
- TDesign 的 Button 在 disabled 时渲染为 div（带 `t-is-disabled` 类）而非 button，旧 button 节点会被替换；AC1/AC3 改为重查节点 + 类名断言（见测试注释）；`qrcode` 的 toDataURL 走 canvas，jsdom 下不可用，改用纯 JS 的 SVG 字符串转 data URL

## 已知边界

- 样品只覆盖本单范围（6 个页面 + MSW mock + 组件测试 + 各页面截图），不含后端实现、真实扫码服务与小程序
- 截图用 Chromium 实拍；`login-locked.png` 拍的是锁定 120 秒瞬间，秒数随时间递减
- 未接真实后端：登录、二次验证、改密、激活的全部接口均为 mock；生产接入见上“对接点”
- 密码规则的弱口令表是样品演示用的 5 条虚构口令，生产须以后端弱口令表为准

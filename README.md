# dsh-uumit-remote

简体中文 | [English](https://github.com/uumit-ai/dsh-uumit-remote/blob/main/README.en.md)

[DeepSeek Harness](https://www.npmjs.com/package/@deepseek-ai/dsh)（DSH）插件：不用安装 UUMit 客户端，在手机或其他电脑上，通过 [UUMit](https://uumit.com) 打开这台电脑上的 DSH。

装好插件后，点 DSH 侧栏底部设置按钮旁的手机图标，在 DSH 页面内弹出的面板里连接到 UUMit。之后打开应用网址（形如 `https://dsh--<你的电脑>.<UUMit 地址域名>/`），看到的就是和本机一样的 DSH：对话、终端、文件、设置都可以用，设置会写回这台电脑。点开「更多连接信息」可以修改谁能用，以及管理邀请与授权。

![DSH 里的 UUMit 远程访问面板](assets/screenshot-panel.png)

插件运行在 DSH 自己的进程里，直接连 UUMit 的通道，不下载、不启动任何其他程序，也不在本机开放端口。


## 要求

- `dsh web` 或 DSH 桌面版（DeepSeek Harness 最低支持 `0.2.1-rc.2`；已记录验证版本见 [COMPATIBILITY.md](COMPATIBILITY.md)。不设已验证上限，更新的 DSH 版本会尝试加载，缺少宿主能力时降级提示）。
- 桌面版装好后，点桌面窗口侧栏底部设置按钮旁的手机图标，远程看到的就是这个桌面客户端（同一批会话、文件和设置）。
- Node.js 22.19 及以上（与 DSH 相同）。
- 一个 UUMit 账号。

插件界面会跟随 DeepSeek Harness 的界面语言（设置 → 通用 → 语言）自动切换简体中文或英文；其他 DSH 语言回退到英文。独立兜底页按浏览器语言自动选择。

## 安装

Web 版：

```bash
dsh plugin --profile web add dsh-uumit-remote
```

装好后重启 `dsh web`。

之前带 scope 的 `@uumit-ai/dsh-uumit-remote` 仍会同步发布同一版本，已安装的用户可以继续更新。

DSH 桌面版：

- 在 App 左侧栏顶部打开 **插件**，搜索并安装或更新；
- 需要命令行时，先完全退出 App，再使用桌面 App 自带的 `dsh` 执行（不要用可能更旧的全局 CLI；Web 和桌面版 runtime 版本可能不同）：

```bash
dsh plugin --profile desktop add dsh-uumit-remote
```

桌面版会就地应用插件变更；如果提示需要重启（或安装结果显示失败），重启一次桌面版即可，入口和远程目录浏览会在重启后生效。

更新插件：面板出现新版本/不兼容提示时，点「打开插件页」由 DSH 插件管理页完成更新（失败会自动恢复旧版）；也可以按页面提示复制更新命令。同一台电脑同时运行 Web 和桌面版时，共享 `$DSH_HOME/uumit-remote`，但同一时刻只有一个活跃隧道；另一个实例面板里点「在此 DSH 连接」即可接管。详见 [COMPATIBILITY.md](COMPATIBILITY.md)。

DSH 用 pnpm 安装插件，pnpm 默认会跳过最近 24 小时内发布的版本。新版本发布后一天内，直接安装可能还会装到上一个版本；想马上用新版，可以写明版本号，例如 `dsh-uumit-remote@0.2.9`。

使用 npmmirror 等镜像源时，如果提示找不到这个版本，说明镜像还没同步到新版本，可以直连官方源安装：

```bash
dsh plugin --profile web add dsh-uumit-remote --registry=https://registry.npmjs.org/
```

卸载：

```bash
dsh plugin --profile web remove dsh-uumit-remote
```

首次安装后在本机打开 DSH 时，如果这台电脑还没有连接到 UUMit，会自动打开面板并展示两步首次使用引导；在 DSH 插件页从插件列表启用本插件时，也会通过插件自身的启用引导展示同样的步骤。看过引导、已连接、兼容性降级或经 UUMit 打开的远程页面不会再自动弹出。

插件会自动检查更新：本机页面会定时刷新状态，并通过 DSH 插件管理器的版本查询检查 npm 上的新版本（平台通过心跳下发更新提示时以平台为准）；检测到可用更新时侧栏底部的入口右上角会显示「new」小标签，需要更新或不兼容时显示提示圆点。点开面板后可直接点「立即更新」通过 DSH 插件管理器完成更新：新版已就地生效时提示刷新页面即可，需要重启 DSH 时面板会明确提示，无需再跳转到插件页；当前 DSH 不支持直接更新时会保留「打开插件页」和命令行兜底。点「暂不提醒」可隐藏该版本的更新提示。

插件是纯 JavaScript，没有运行时依赖，也不需要构建。浏览器端 `client.js` 直接写成 DSH 加载器要求的工厂格式，React 由 DSH 页面提供。

## 使用

1. 在本机打开 DSH，点侧栏底部设置按钮旁的手机图标（展开和收起时都是手机图标），管理面板会在 DSH 页面内弹出，不会另开窗口。入口没有出现时，可以打开 `<dsh web 地址>/uumit-remote/` 兜底页。
2. 面板默认展示二维码：用微信扫码关注「UUMit」服务号后自动完成注册 / 登录并连接这台电脑；也可以点「浏览器登录」，按网页提示核对 4 位确认码并点一次确认。
3. 确认后会自动生成唯一的 DeepSeek Harness 地址并绑定，不占用普通电脑绑定台数额度；默认只有你自己能打开。用微信扫码配对后，手机端请用同一微信登录 Harness Mobile。已有手机号账号但列表为空时，选择「使用微信找回我的电脑」，不要重复配对。
4. 展开「更多连接信息」可以修改「谁能用」，并在「我和我邀请的人」下生成邀请链接和二维码、撤销邀请或授权。
5. 点「去邀请」复制专属链接、邀请文案，或保存带二维码的 PNG 海报。好友通过链接注册并首次绑定 DSH 后，双方可按活动规则获得 UT。点弹窗右上角的「邀请记录」，可查看 DSH 注册和激活人数、累计奖励，以及账号全部渠道的注册邀请明细。人民币金额按平台当前兑换比例折算，仅供参考，UT 可抵扣模型调用费，不可提现。
6. 在任何地方打开面板里的「应用网址」即可使用。如果之后在 UUMit 网页更改了地址名，旧地址会立即失效，手机等浏览器需要用新地址重新登录一次。
7. 不用了可以在「更多连接信息」底部点「断开连接」，这台电脑会从你的 UUMit 设备中移除。

也可以让 DSH 里的 Agent 帮忙：插件注册了工具 `uumit_remote_access`（查看状态、发起连接、告诉你在哪里管理）。Agent 不能替你改「谁能用」。

## 常见问题

- **侧栏看不到「远程访问」？** 确认插件已启用；安装或更新后重启一次 DSH。Web 版也可以直接打开 `<dsh web 地址>/uumit-remote/` 兜底页。
- **Web 和桌面版能同时连接吗？** 两者共享本地状态，同一时间只有一个活跃隧道；在另一个实例的面板里点「在此 DSH 连接」即可接管。
- **还需要安装 UUMit 客户端吗？** 不需要。插件在 DSH 进程内连接 UUMit 通道，不下载其他程序，也不在本机开放端口。
- **谁能访问、怎么撤销？** 在「更多连接信息」里修改「谁能用」，并生成邀请链接和二维码，或撤销邀请与授权。选择「所有人」时，匿名访问者可按你的身份使用终端和文件，请确认理解风险。

## 配置

在 profile 的 `cordis.patch.yml` 里按 `id: uumit-remote` 覆盖（整条替换，没写的项回到默认）。

| 项 | 默认 | 说明 |
| --- | --- | --- |
| `apiBase` | `https://api.uumit.com` | 平台入口；环境变量 `UUMIT_API_BASE` 优先。非 https 只允许本机与内网地址 |
| `serviceName` | `dsh` | 登记的应用名 |
| `deviceName` | `主机名 · DSH` | 在 UUMit 上显示的电脑名；环境变量 `UUMIT_DEVICE_NAME` 也可以设置 |
| `autoConnect` | `true` | 已连接的电脑在 DSH 启动时自动上线；未连接时不会自动发起连接 |
| `home` | `$DSH_HOME/uumit-remote` | 本地状态目录；Web 与桌面版共享，由活跃宿主锁保证单一隧道 |

测试环境开关（只用于联调）：`UUMIT_TUNNEL_INSECURE_TLS=1` 不校验通道节点证书，`UUMIT_TUNNEL_CA_FILE` 指定节点 CA，`UUMIT_WEB_BASE` 指定网页入口。

## 安全

- 访问控制以 UUMit 网关的判定为准；插件再按同样的规则核对每个请求，缺失或异常一律拒绝。
- 远程浏览器拿不到 DSH 的登录凭据；插件在本机兑换一个只留在内存里的内部凭据，附在转发给 DSH 的请求上。撤销某个人后，他的下一次请求就会被拒绝。
- 管理面板只接受这台电脑上、已打开 DSH 的浏览器；经 UUMit 打开的远程页面访问不到它。
- 设备凭证保存在 `$DSH_HOME/uumit-remote/credentials.json`（仅本人可读写），日志与页面不会出现它。
- 远程访问者选目录时使用网页内浏览，不会在你的屏幕上弹出系统对话框；「在本机打开文件或应用」类功能对远程访问者隐藏。
- 「所有人」意味着匿名访问者能以你的身份使用终端与文件，只在清楚风险时选择。

安全问题请通过 GitHub 的 [安全通报](https://github.com/uumit-ai/dsh-uumit-remote/security/advisories/new) 私下报告，不要发公开 issue。

## 开发

```bash
npm test            # 单元与集成测试
npm run test:frps   # 对真 frps 0.71.0 的协议一致性用例
```

`test:frps` 需要 frps 0.71.0 可执行文件，用 `FRPS_BIN` 指定，或放在 `test/e2e/.tools/frps`；找不到时这些用例会跳过。

本机全链路联调（用临时 `DSH_HOME`，不影响你自己的 `~/.dsh`，也不连任何共享环境）：

```bash
# 1. 真 frps + 替身平台
QA_API_PORT=18990 node test/e2e/qa-stack.mjs > /tmp/qa-stack.log
# 2. 把插件装进临时 profile 并启动 dsh web
DSH_HOME=/tmp/dsh-qa dsh plugin --profile web add link:$(pwd)
DSH_HOME=/tmp/dsh-qa UUMIT_API_BASE=http://127.0.0.1:18990 UUMIT_TUNNEL_INSECURE_TLS=1 dsh web --host 127.0.0.1 --port 3191 --no-open > /tmp/dsh-qa-web.log
# 3. 验收：连接、经通道打开真 DSH、拦截、断开与配对码重连
node test/e2e/qa-flow.mjs /tmp/dsh-qa-web.log /tmp/qa-stack.log
```

目录：`client.js` 浏览器端（侧栏入口、页面内弹窗与管理面板），`src/frp/` frp 客户端子集，`src/control/` 平台接口与本地状态，`src/tunnel.js` 通道管理，`src/agent.js` 编排，`src/proxy/` 回环代理与身份门，`src/ui/` 本机管理接口与兜底页，`src/tool.js` Agent 工具。

## 许可证

[MIT](LICENSE)，另见 [NOTICE](NOTICE)。

相关链接：[插件介绍页](https://uumit.com/dsh-remote/) · [GitHub 仓库](https://github.com/uumit-ai/dsh-uumit-remote) · [兼容性说明](COMPATIBILITY.md) · [更新日志](CHANGELOG.md)

## Star 走势

[![UUMit DSH Remote Access 的 GitHub Star 走势图](https://api.star-history.com/svg?repos=uumit-ai/dsh-uumit-remote&type=Date)](https://star-history.com/#uumit-ai/dsh-uumit-remote&Date)

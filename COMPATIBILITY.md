# 兼容性说明

本文说明 `dsh-uumit-remote` 支持哪些 DeepSeek Harness（DSH）版本、在 DSH Web 与桌面版上的差异、兼容性检查和降级行为，以及更新与验证流程。

## 1. 兼容声明

`package.json` 顶层声明：

```json
"engines": {
  "node": "^22.19.0 || >=24.0.0",
  "dsh": ">=0.2.1-rc.2"
}
```

规则：

- `engines.dsh` 是**最低支持版本**，也是 DSH 宿主安装/启动时的硬门槛；低于 `0.2.1-rc.2` 的宿主要求升级 DSH。
- **不设置“已验证上限”**：DSH 仍处于 0.x beta，若把已测版本写成上界，兼容的新版本也会被直接挡住。高于已验证版本时先尝试加载，由插件启动时的能力探测决定正常运行还是降级提示。
- `engines.node` 同时覆盖 DSH Web/CLI 使用的 Node 与桌面版内置 Node。
- 本文的“已验证版本”是作者测试记录，不是 `engines.dsh` 的硬上界。

## 2. 已验证宿主版本

最后更新于 2026-12-31。下表记录插件 `0.2.9` 的本机验证，使用独立的 `DSH_HOME` 和未配对的测试配置。

| 宿主 | DSH runtime | 运行环境 | 状态 |
| --- | --- | --- | --- |
| `dsh web` / CLI | `0.2.2-rc.1` | Node 22.23.1，`web` profile | 安装、启动、本机认证、面板资源与状态接口通过 |
| `dsh web` / CLI | `0.3.0-rc.4`、`0.4.0-rc.1` | Node 24.14.1，`web` profile | 安装、启动、本机认证、面板资源与状态接口通过 |
| DSH Desktop App | `0.4.0-rc.2` | App 内置 runtime，`desktop` profile | 通过桌面版 CLI 从 `0.2.8` 升级，App 启动、本机认证、面板资源与状态接口通过 |
| DSH Desktop App | `0.3.0-rc.4` | App 内置 runtime，Node 24.22.3，`desktop` profile | 既有验证（新面板/更新检查/引导） |
| 历史记录 | `0.2.2-rc.2`、`0.3.0-rc.2` | 桌面版 | 既有发布记录 |

说明：

- Web/CLI 与桌面版是两条独立更新通道，版本可能不同（例如本机全局 `dsh` 是 `0.2.2-rc.1`，桌面 App 内置 runtime 是 `0.3.0-rc.4`）。同一个插件版本会分别在各自加载它的 runtime 上接受 `engines.dsh` 检查。
- 同一个 profile 内的 DSH 包版本一致；不要在版本不一致时用全局旧 CLI 去管理桌面版 `desktop` profile。

## 3. 运行时行为

### 3.1 版本低于下界

DSH 宿主在安装/更新和 profile 启动时拒绝，并给出 `engines.dsh` 要求。插件代码不会加载；按宿主提示升级插件或 DSH 即可。

### 3.2 高于已验证版本（未设上界）

DSH 会允许加载插件，插件启动时：

1. 识别宿主类型（`web` / `desktop`）与 DSH runtime 版本；
2. 探测启动所需能力（`webServer`、`connection` 认证方法、入口 URL 获取方式等）；
3. 能力齐全：正常运行；
4. 部分能力缺失：进入降级模式，不启动隧道，面板与 Agent 工具说明缺失能力并引导更新插件；
5. 宿主连插件加载协议本身都发生变化时，插件代码可能无法执行，此时依赖 DSH 插件管理页的问题提示与更新机制。

不因为“版本号未在已验证表里”就拒绝启动。

侧栏入口的落位：插件先在官方 `sidebar.footer.action` slot 注册入口（窄条态与兜底都靠它），展开态再借 DSH 外壳的 `[data-slot="settings.launcher"]` 出口把手机图标放进设置/头像那一行（与 `dsh-mobile-plugin` 同一套 DOM 锚定做法），并用 `MutationObserver` 在外壳重建该行时补挂。`data-slot` 属于外壳内部 DOM，不是公开插件契约；认不出这个出口（旧版 DSH 或外壳改版）时会自动退回官方 slot 行渲染，入口不会消失。

### 3.3 平台下发的兼容/更新提示

插件在心跳（`POST /status`）上报 `plugin_version`、`dsh_version`、`host_kind`（`web` / `desktop`）与 `node_version`，平台可按 `agent_address.dsh_plugin_compat` 返回 `dsh_plugin_update`：

- `update_available`：有兼容新版本，面板显示可选更新提示，支持“暂不提醒”；
- `update_required` / `unsupported`：插件暂停隧道并显示警告，需更新后恢复；
- 平台没有配置或旧平台不返回该字段：不提示，不影响正常使用。

插件更新优先在面板内直接完成：浏览器端调用 DSH 插件管理器的 `remote.pluginManager.updateBundle(PLUGIN_NAME, version, { requestId })`，监听 `plugin-manager/update-state` 展示检查/移除/安装/恢复步骤；结果按 `ChangeResult.application` 区分处理：`applied` 表示新版已就地生效（界面未自动更新时面板提供「刷新页面」），`restart-required` / `overridden` 提示重启 DSH 后生效，失败/恢复/取消会展示原因并保留重试。系统不强制刷新或重启用户页面。旧版 DSH 没有 `updateBundle` 时退回 `pluginNavigation.openBundle('dsh-uumit-remote')` 打开插件详情页，或显示按宿主类型区分的命令/指引。

除平台下发外，本机页面还会自动调用 DSH 插件管理器的版本清单（`remote.pluginManager.listVersions`）检查 npm 新版本：平台未配置更新提示时以该结果兜底，选中规则与 DSH 插件页一致（可安装、未弃用、非预发布、兼容当前 DSH）。侧栏入口会定时刷新状态；检测到有可用更新时入口右上角显示「new」小标签，需要更新或不兼容时显示提示圆点，可在面板中「暂不提醒」。

## 4. Web 与桌面版差异

| 项目 | DSH Web / CLI | DSH Desktop |
| --- | --- | --- |
| 安装 profile | `web` | 保留的 `desktop` |
| 运行 runtime | 启动 `dsh web` 的 CLI/runtime | App 内置 runtime |
| 页面入口 | 回环 `http(s)` 地址 | Electron 窗口 `dsh-app://app`（由主进程代转到本机 Host） |
| 认证 | DSH token / 启动凭据 | 桌面认证 + 启动凭据 |
| 目录选择器 | 网页内浏览 | 原生选择器会被补丁禁用，改用网页内浏览（DSH 0.4 起宿主已原生注册，插件不再接管） |
| 安装/更新入口 | `dsh plugin --profile web add ...` 或 Web 设置页 | App 左侧栏顶部「插件」页（或版本一致的桌面自带 CLI，先退出 App） |
| 本地状态 | 共享 `$DSH_HOME/uumit-remote/` | 共享 `$DSH_HOME/uumit-remote/` |

`dsh.client.platform: "web"` 只是浏览器端模块声明，桌面 App 同样渲染 Web 前端，所以两种宿主都会加载侧栏入口。

注意：在 UUMit 更改地址名（`/address` 页的改名操作）后，旧地址会立即失效、旧的主人会话也会失效。手机等浏览器需要打开新地址并重新登录一次 UUMit 授权页；旧书签或旧地址页无法继续使用。

## 5. 共享状态与单活跃隧道

`$DSH_HOME/uumit-remote/` 不按 Web/桌面拆分，与官方共享 `DSH_HOME` 一致。为了避免两个实例同时用同一个 `tunnel_token` 抢同一个公网地址：

- 活跃宿主记录保存在 `active-host.json`（只含实例标识、宿主类型、PID、origin、插件/DSH 版本与时间，不含秘密）；
- 自动连接不抢占：发现另一活跃实例时保持空闲，面板提示“当前由 DSH 桌面版 / Web 版连接”；
- 手动点“在此 DSH 连接”或刷新（`POST /api/reconnect`）会接管活跃锁，原实例在下次检查时停止隧道并显示被接管提示；
- 持有者停止、断开或进程退出后释放；过期记录（PID 不存在或心跳超时）可自动回收；
- 非活跃实例不上报服务可达性，避免平台状态抖动。

## 6. 安装与更新

Web：

```bash
dsh plugin --profile web add dsh-uumit-remote
```

桌面版：

- 优先使用 App 左侧栏顶部 **插件** 页安装/更新；
- 需要 CLI 时使用桌面 App 自带的那份 `dsh`（不是可能更旧的全局 CLI），并先完全退出 App；
- 桌面版就地应用插件变更，提示重启时重启一次。

DSH 使用 pnpm，默认跳过发布不足 24 小时的版本：平台提示里会给出剩余等待时间；需要立即安装时可指定精确版本并确认 registry。插件包本身没有运行时依赖和构建步骤。

## 7. 测试与发布验证

当前仓库验证：

```bash
cd A2A-Skills/dsh-uumit-remote
npm test
node scripts/check-compat.mjs
```

测试覆盖：

- `engines.dsh` 顶层声明、下界拒绝旧版本、不阻挡未来版本、Node 范围；
- 宿主识别、能力探测、降级判定、更新信息规范化；
- 0.2/0.3 认证与入口 URL 路径、桌面 `dsh-app://app` 页面判断；
- 共享状态单活跃隧道、自动连接不抢占、手动接管与过期锁回收；
- 平台更新提示（`update_available` / `update_required` / 隧道暂停）；
- DSH 插件管理器版本查询兜底、面板内一键 `updateBundle` 更新与结果归一化、两步首次使用引导、入口更新「new」标签/提示圆点与更新指纹/暂不提醒；
- 侧栏入口落位：`settings.launcher` 出口锚定、与 `dsh-mobile-plugin` 分组共存、认不出出口时回退官方 slot 行；
- 打包白名单包含图标与截图文件、中文描述与插件清单校验。

发布前矩阵（按声明线路挑代表版本，不逐 rc 回归）：

| 层级 | 覆盖 | 触发 |
| --- | --- | --- |
| L0 | manifest/SemVer/打包白名单/纯函数单测 | 每次 PR/发布 |
| L1 Web | 0.2 线代表版本（如 `0.2.2-rc.1`）与 0.3 线代表版本（如 `0.3.0-rc.4`）：临时 `DSH_HOME` 安装 tarball、启动、确认无 `skippedBundles`、面板接口正常 | 每次插件发布 |
| L1 Desktop | 真实 App（当前支持线路各一）：App 内安装/更新、侧栏入口、`dsh-app://app`、桌面认证、目录选择器、远程面板 | 每次发布至少检查；触及客户端/patch/认证/picker/manifest 时必跑 |
| L2 DSH 新版本 | 新 rc/桌面版：先验证再决定是否放宽兼容说明与发布插件新版 | DSH 发版后 |

验证通过后更新 `CHANGELOG.md` 和本文“已验证宿主版本”；对确认不可用的旧插件版本可用 `npm deprecate` 写清升级指引。

## 8. 排查

| 现象 | 原因与处理 |
| --- | --- |
| 安装/更新报 `incompatible-version` | 当前 DSH 低于插件下界或目标插件版本要求更高 DSH；安装与当前 DSH 兼容的插件版本 |
| 插件角标变红、面板显示“不兼容/能力不完整” | 插件已降级；查看缺失能力与版本，按提示更新插件；配对和配置不会丢失 |
| 面板显示“当前由 DSH 桌面版/Web 版连接” | 同一台电脑另一个 DSH 实例持有活跃隧道；点“在此 DSH 连接”接管，或去另一实例断开 |
| 提示新版本但暂时装不上 | pnpm 最小发布年龄未到；等待提示时间，或按精确版本/registry 指引安装 |
| 侧栏入口不出现 | 确认页面是本机回环或桌面 `dsh-app://app`；打开 `<dsh 地址>/uumit-remote/` 兜底页；查看 DSH 插件管理页问题与插件日志 |

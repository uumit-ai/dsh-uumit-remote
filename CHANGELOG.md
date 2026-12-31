# Changelog

## 0.2.9

- 签到和邀请奖励按平台当前汇率显示人民币参考价值，同时保留实际 UT 数量。汇率不可用时只显示 UT。UT 可抵扣模型调用费用，不能提现。
- 当天签到并收到 UT 后，面板会播放一次轻量到账动画。重复签到或奖励为零时不会播放，开启「减少动态效果」时改用静态提示。
- 在邀请弹窗右上角点「邀请记录」，可以查看 DSH 渠道的注册人数、激活人数和累计奖励，并分页查看所有渠道的邀请明细。
- 微信扫码连接成功后，面板会提醒你用同一个微信账号登录 Harness Mobile 查找这台电脑。

## 0.2.8

（npm 上相对 0.2.7 的改动集中在面板能力，模型广场与签到为首次随包发布。）

- 新增「模型广场」：在面板内浏览、搜索与筛选 UUMit 上架的模型，一键导入本机 DSH（只向协议、地址与凭据引用一致的供应商追加模型，不覆盖已有配置），展示导入状态与按设备复用的凭据，并提供「充值积分」入口；未开放或需要实名认证时给出明确引导。
- 新增「每日签到」：面板内查看签到状态、领取奖励与失败重试，绑定电脑客户端后当日奖励翻倍，可打开签到日历。
- 侧栏入口改为手机与电脑双图标并共用一个状态圆点，展开与收起态落位一致。
- 已连接首屏支持自定义域名：新增「修改域名」入口，本机校验命名规则与占用情况，确认后前往 UUMit 网页核对新地址；改名后旧地址立即失效，面板同步展示新地址。
- 改名权限按账号能力展示：未绑定电脑客户端时给出下载与绑定引导，支持「已安装？重新检查绑定」；建议名只随本机管理页返回，不写入设备配置、平台上报或 Agent 工具输出。
- 新增扫码下载 Harness Mobile：已连接首屏提供 App 下载二维码，可放大、打开下载页或复制链接；地址卡片已有下载按钮时不再重复展示独立推广条。
- 地址卡片新增二维码快捷入口，可保存用于远程访问的地址二维码。
- 邀请分享改为 DSH 专属链接：链接保留渠道与分享 ID 归因，创建邀请时同时返回可保存的二维码；新增「邀请奖励规则」说明，区分 DSH 首次绑定奖励与普通邀请的领奖条件与限制。
- 邀请弹窗优化：邀请信息在本机缓存，重复打开不再重复请求，撤销与新建后同步刷新。
- 「我和我邀请的人」移除手机号查找与直接授权入口，保留已有授权的展示、撤销与邀请链接复制。
- 扫码连接提示精简为一句话，并突出二维码有效期。
- 适配 DSH 0.4：宿主已原生注册目录选择器时不再重复接管，避免占用两份 picker 服务；识别 npm 全局安装的软链接入口，正确读取宿主 runtime 版本。
- 修复面板埋点漏报并补齐模型广场转化归因：模型页事件补充商品与渠道维度，新增充值积分入口、模型页离开与首次使用激活的采集；设置页早于本机状态返回时改为按会话排队补发。
- 发布包新增 `assets/app-download.svg` 与签到插画，独立兜底页与面板共用同一份下载插画；插件简介改为跨设备远程控制说明。

## 0.2.7

- 配对二维码改为微信服务号带参二维码：用微信扫码关注 UUMit 服务号即自动识别 / 注册账号并批准配对；服务号不可用时自动回退为网页确认二维码，浏览器登录入口保留。
- 补齐全流程生命周期埋点：插件启动（含 `first_run` 首次启动标记）、侧栏入口点击、面板打开与状态变化（未绑定/等待确认/已连接）、面板停留时长与关闭、配对页刷新/浏览器登录点击、发起配对、二维码展示、配对批准/拒绝/过期、隧道上线、DSH 服务登记结果与重试点击、连接成功引导曝光/点击、下载失败提示/重试点击；配对前无设备凭证时匿名上报，配对后补齐设备与用户归属。
- 服务端补充配对请求产品事件：`pair_requested`、确认页查看 `pair_request_viewed`、拒绝 `pair_request_denied`，与配对成功 `device_paired` 组成完整配对漏斗。
- 面板新增 DSH 服务登记失败提示与「重新登记」重试入口，明确展示登记失败原因。
- 连接成功后展示单行轻量提示横条（状态 + 短网址 + 关闭），打开与复制地址沿用下方已连接卡片，移除重复按钮。
- 使用分析改为默认固定开启：移除面板授权勾选、关闭开关与 `/api/usage` 接口，埋点始终按匿名/设备身份上报。
- 修复 README 残留的合并冲突标记，Star 走势改用 Markdown 图片链接。
- 更新推广文案与按钮文案；推广条关闭仅在当前面板生效，下次进入面板仍会重新展示。
- 下载弹窗增加下载失败后的「重试下载」与更明显的网页下载回退提示；下载流事件补传面板会话 ID 便于会话级关联。

## 0.2.6

- 面板内新增 UUMit 电脑客户端下载：自动推荐当前系统、支持手动选择平台，使用品牌平台图标并展示两列布局；下载完成或取消时给出界面提示。
- 已连接首屏与未绑定/扫码确认页重新设计：统一浅蓝卡片风格，优化二维码/确认码布局与操作卡片；面板宽度调整为 760px，页脚仅显示插件版本号。
- 客户端下载推广条适配主题配色，并在有应用地址时用箭头指向地址；下载弹窗隐藏 Docker 等未提供平台与版本号行。
- 移除面板刷新按钮；更多连接信息收至页面底部，并新增低调的「断开连接」入口。
- 扫码确认文案不再限定微信/小程序，统一为手机扫码确认并支持微信或其他 App。
- 新增客户端推广漏斗埋点：复用平台连接器事件通道，记录推广曝光、打开下载弹窗、下载点击、下载完成/取消、关闭与网页回退，失败不影响界面操作。

## 0.2.5

- 邀请分享改为弹窗：支持生成带二维码的邀请海报（1080 × 1140 PNG）、保存海报、复制邀请链接与邀请文案；邀请链接只保留邀请码。
- 邀请海报接入 UUMit 网页端运营底图库（插件本地同源代理，底图不可用时回退内置渐变样式）。
- 地址卡片下方新增客户端下载推广条，可在当前面板关闭，重新打开面板后再次显示。
- 邀请分享奖励文案调整为「好友完成注册，双方都可以获得奖励！」。
- 目录选择器接管改为仅在插件启用期间动态切换：插件行禁用时恢复宿主默认目录选择器，修复禁用插件后新建工作区入口消失；插件启用时仍强制使用网页内浏览目录。

## 0.2.4

- README 中英文语言切换链接改为 GitHub 仓库绝对地址，避免在 npm 等页面无法解析。
- README 补充常见问题与相关链接。

## 0.2.3

- 修复 DSH 0.3 下启用插件后新建工作区按钮消失的问题：适配目录选择器新架构，在浏览器端桥接工作区目录流槽位，并避免与内置 browse surface 重复加载。

## 0.2.2

- 插件界面支持简体中文和英文，跟随 DeepSeek Harness 的界面语言（设置 → 通用 → 语言）自动切换；独立兜底页按浏览器语言选择。
- 插件列表页的标题、描述和详情文档通过 `locale/*.json` 按语言展示。
- Agent 工具 `uumit_remote_access` 的提示文案和 403 提示页按宿主或浏览器语言本地化。
- README 底部增加 GitHub Star 走势图。

## 0.2.1

- 「更多操作」里的「邀请分享」改为复制个人 UUMit 注册邀请文案：通过桌面客户端邀请接口获取带个人邀请码的注册链接，文案包含 DSH 远程访问插件说明；奖励生效时补充好友可得 UT 说明。
- 页脚增加 GitHub 仓库链接。
- 移除 README 中的 Beta/预览版说明。

## 0.2.0

- Panel footer's platform link now points to `https://uumit.com/dsh-remote/` and opens in a new tab.
- Restore the two-step first-use onboarding card in the panel (matching the QR pairing flow) and add bundle-owned onboarding through DSH's `plugins.bundle.activation` slot when the plugin is enabled from the Plugins page.
- Automatically check for plugin updates: poll status while the local page is open and fall back to DSH Plugin Manager's version check (`remote.pluginManager.listVersions`) when the platform does not send an update notice. Show a small “可更新” / “需更新” tag at the top-right of the sidebar footer entry when an update is available or required; the update check refreshes immediately when the DSH plugin-manager service becomes available.
- Fix hot-reloaded plugin styles: refresh the injected `<style>` content when the client bundle changes, so new badge styles take effect without a page reload.
- Point desktop update guidance to the **Plugins** entry at the top of the left sidebar instead of Settings → Plugins.
- Remove the secondary “知道了” button from the plugin activation guide so users are not accidentally dismissed from it; keep only “开始连接”.
- Redesign the connected panel: a device card with refresh, app URL copy/open actions and collapsible connection details; four quick action cards (manage address, invite/share, manage devices, help); a blue information-style disconnect prompt; and footer links to the plugin landing page (“关于插件”) and the official website.
- Declare the package-level `icon` (`./assets/icon-180.png`) and include it in the npm `files` whitelist, so DSH plugin pages display the UUMit icon instead of the default artwork.
- Use the concise Chinese plugin description on DSH plugin cards and npm.
- Compact the update notice into a single slim banner with inline actions, and remove the redundant multi-line version/host/instruction stack.
- Remove the “复制诊断信息” buttons from the update and compatibility banners to reduce clutter; the diagnostics helper remains available internally.

## 0.1.0

- Stable release of `dsh-uumit-remote` / `@uumit-ai/dsh-uumit-remote`, same functionality as `0.1.0-beta.9`.
- DSH only offers updates to versions without a prerelease suffix by default; publishing `0.1.0` lets the in-app update check find this release without enabling "Show prereleases".

## 0.1.0-beta.9

- Switch the canonical npm package name to the unscoped `dsh-uumit-remote`; `@uumit-ai/dsh-uumit-remote` stays published as a compatibility package with the same version.
- Install commands drop the `@beta` suffix: each release now updates both `beta` and `latest`, so a plain install gets the newest release.
- Fix the compatibility package's update-command normalization when the platform sends the scoped package command.
- Add a plugin-market icon (`assets/icon-180.png`).

## 0.1.0-beta.8

- Publish the same release under the unscoped npm package `dsh-uumit-remote` as well, so searching for the plugin in DSH without the `@uumit-ai/` prefix also finds it; update notices keep the package name you installed.
- Declare DSH compatibility at the top-level `engines.dsh` with a lower bound only (`>=0.2.1-rc.2`): older hosts are rejected, while newer DSH versions are tried instead of being blocked by an untested upper bound.
- Add a safe startup shell and runtime capability probing. Missing host APIs now enter a degraded mode that keeps the management page and reports what is missing instead of crashing or doing nothing.
- Report plugin version, DSH runtime version, host kind (`web` / `desktop`) and Node version to UUMit, and show platform-provided update/compatibility notices in the panel.
- Update action opens DSH's plugin detail page through `pluginNavigation.openBundle`, with a copyable command or desktop instructions as fallback; reminders can be dismissed per version/host.
- Keep `$DSH_HOME/uumit-remote` shared between Web and Desktop, but allow only one active tunnel: auto-connect does not take over, manual reconnect can, and stale owners are reclaimed.
- Add per-host installation/update guidance and `COMPATIBILITY.md`.
- Register cleanup with Cordis `ctx.effect`: disabling, updating or removing the plugin now stops its tunnel and releases the active-host lock instead of leaving old instances running.
- On the first local load after installation, when this computer is not paired yet and the guide has not been seen, automatically open the panel with a three-step onboarding card. It does not auto-open when already paired, degraded, or on remote pages.

## 0.1.0-beta.7

- Fix the in-page management panel on DeepSeek Harness 0.3: DSH 0.3's `connection.admit()` reads `connection.authentication`, which Cordis only allows from a context that injected it. The plugin now obtains the connection through an optional `connection.authentication` child context (falling back to DSH 0.2's `connection.requestRejection()` when absent), so `ownerRejection` works on both versions.

## 0.1.0-beta.6

- Support DeepSeek Harness 0.3.0-rc.2. DSH 0.3 removed `connection.authenticatedUrl()` and `connection.requestRejection()` from its connection service, which broke remote pages (all proxied requests returned 503) and the in-page management panel (all API calls returned 403). The plugin now obtains the token entry URL through the `webserver/entry-url` event and checks the local owner through `connection.admit()`, while keeping fallbacks for DSH 0.2.x.
- Register the local management route as `auth: 'anonymous'` on DSH 0.3, whose web server requires authentication on routes by default; the plugin still enforces its own local-owner check.

## 0.1.0-beta.5

- Installing from the DSH desktop app no longer fails with a bogus "failed to import": the in-page directory picker now waits behind an `inject` gate the plugin opens once the desktop's own picker has actually unregistered. The previous `!!js` condition probed the live `directoryPicker` service while the same patch was disabling it, so the entry was skipped when created and looked enabled (but unloaded) to the installer's activation check, which rolled the whole install back.

## 0.1.0-beta.4

- Support the DSH desktop app. The browser half now treats the desktop client's `dsh-app://app` window as a local page, so the **Remote access** entry appears there instead of only on loopback `http(s)` pages.
- Install from the desktop app no longer fails: the in-page directory picker is skipped while the desktop app already has its native picker registered (a live enable), and is applied on the next start. Previously the duplicate `directoryPicker` service made the whole install fail.

## 0.1.0-beta.3

- License changed from Apache-2.0 to MIT.

## 0.1.0-beta.2

- The overseas web app is `https://m.uumit.ai` (not `uumit.io`); `uumit.io` saved values are mapped to it.
- URLs handed out by the platform (such as the pairing confirmation page) are normalised the same way, so a link on `uumit.com` opens `m.uumit.com` instead of the marketing site.

## 0.1.0-beta.1

- Fix the Web3.0 links in the management panel: the production website for the mainland edition is `https://m.uumit.com`, not `https://uumit.com`. Saved values on `uumit.com` or `www.uumit.com` are mapped to `m.uumit.com` automatically.

## 0.1.0-beta.0

First public preview.

- Connect a `dsh web` instance to UUMit from inside DSH: browser confirmation with a connection code, or an 8-character pairing code.
- Built-in tunnel client (a subset of the frp protocol, with a WSS fallback on port 443); no extra program is downloaded or started.
- Remote access to the full DSH web UI through the app's own URL, with an identity gate that re-checks every request.
- Who can use it: only me, me and people I invite (invite links, grants by phone number, revocation), everyone (with confirmation), or off.
- Management panel inside the DSH page, opened from the sidebar footer; fallback page at `/uumit-remote/`.
- Agent tool `uumit_remote_access` to check status and start connecting.
- Old path-style links (`<address>/s/dsh/`) redirect to the app's own URL.

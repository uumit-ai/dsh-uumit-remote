// UUMit 远程访问 · DSH 浏览器端（dsh.client）。手写的加载器工厂格式，不需要构建：
// 外层 window.__ModuleLoader__.load({ id, factory })，react / react-dom 由 DSH 页面经 require 提供。
// 入口注册到侧栏底部 sidebar.footer.action，展开态再借外壳的 data-slot 出口落到设置/头像那一行
// （认不出出口时退回 sidebar.footer.action 原位置）；点击在 DSH 页面内弹出管理面板，不另开窗口。
// 管理面板是原生 DOM（mountManager），独立兜底页 /uumit-remote/ 复用同一份代码。
window.__ModuleLoader__.load({
  id: 'dsh-uumit-remote',
  factory: (require) => {
    'use strict'
    var module = { exports: {} }

    var API = '/uumit-remote/api'
    var STYLE_ID = 'uumit-remote-style'
    var LOCALE_NS = 'uumitRemote'

    // 插件自己的中英文文案；DSH 页面内优先使用宿主 ctx.locale（可跟随设置实时切换），
    // 独立兜底页与旧宿主则回退到浏览器语言。其他 DSH 语言按 en 回退。
    var I18N = {
      zh: {
        'entry.label': '远程访问',
        'entry.title.base': 'UUMit 远程访问',
        'entry.title.online': 'UUMit 远程访问（在线）',
        'entry.title.update': 'UUMit 远程访问（有可用更新）',
        'entry.title.needUpdate': 'UUMit 远程访问（需要更新）',
        'entry.badge.update': '可更新',
        'entry.badge.bad': '需更新',
        'entry.badge.new': 'new',
        'panel.title': 'UUMit 远程访问',
        'panel.subtitle': '在手机或其他电脑上打开这个 DeepSeek Harness',
        'panel.close': '关闭',
        'activation.title': 'UUMit 远程访问已启用',
        'activation.subtitle': '两步开启这台电脑的远程访问',
        'activation.close': '关闭',
        'activation.pill': '首次使用',
        'activation.heading': '两步开启远程访问',
        'activation.start': '开始连接',
        'guide.pill': '首次使用',
        'guide.title': '两步开启远程访问',
        'guide.dismiss': '知道了',
        'guide.step1.title': '扫码连接',
        'guide.step1.body': '：用微信扫码关注 UUMit 服务号即可自动连接；也可以点「浏览器登录」。',
        'guide.step2.title': '打开应用网址',
        'guide.step2.body': '：复制网址，在手机或其他电脑上打开这个 DSH。',
        'tier.private.name': '仅自己',
        'tier.private.desc': '只有你登录 UUMit 后能打开',
        'tier.granted.name': '我和我邀请的人',
        'tier.granted.desc': '你和接受邀请、被你授权的人能打开',
        'tier.public.name': '所有人',
        'tier.public.desc': '任何拿到网址的人都能打开，并以你的身份完整操作这个 DSH（终端、文件、设置）',
        'tier.disabled.name': '关闭',
        'tier.disabled.desc': '谁都打不开',
        'tier.aria': '谁能用',
        'tier.title': '谁能用',
        'tier.subtitle': '设置谁可以通过这个链接打开你的 DSH',
        'tier.publicConfirm.title': '让所有人都能打开？',
        'tier.publicConfirm.body': '任何拿到网址的人都能以你的身份使用这个 DSH，包括终端、文件和设置。只在你清楚风险时选择。',
        'tier.publicConfirm.ok': '仍然选择所有人',
        'tunnel.online': '在线',
        'tunnel.connecting': '正在连接',
        'tunnel.offline': '暂时离线',
        'tunnel.revoked': '已被移除',
        'tunnel.stopped': '未开启',
        'tunnelReason.network_unavailable': '连不上 UUMit 通道，请检查网络',
        'tunnelReason.wrong_node': '正在切换通道节点',
        'tunnelReason.rejected': '通道拒绝了这台电脑，稍后自动重试',
        'tunnelReason.disconnected': '连接中断，正在重连',
        'tunnelReason.device_revoked': '这台电脑已在 UUMit 上被移除',
        'error.NETWORK_UNAVAILABLE': '连不上 UUMit，请检查网络后重试。',
        'error.FEATURE_REQUIRED': '平台还没有开放在电脑上管理，请到 UUMit 网页管理。',
        'error.VERIFICATION_REQUIRED': '需要先完成实名认证才能这样设置。',
        'error.VISIBILITY_NOT_ALLOWED': '这个应用不允许设为这个范围。',
        'error.SERVICE_NOT_PUBLISHED': '应用已在 UUMit 上被删除或停用。',
        'error.SERVICE_NOT_REGISTERED': '应用还没有登记到 UUMit。',
        'error.DEVICE_REVOKED': '这台电脑已在 UUMit 上被移除，需要重新连接。',
        'error.PAIRING_DENIED': '你在网页上选择了「不是我」，本次连接已取消。',
        'error.PAIRING_EXPIRED': '确认请求已过期，请重新连接。',
        'error.PAIR_CODE_INVALID': '配对码无效或已过期，请在网页重新生成。',
        'error.PAIR_CODE_FORMAT': '配对码是 8 位字母或数字。',
        'error.RATE_LIMITED': '操作太频繁，请稍后再试。',
        'error.LOCAL_OWNER_REQUIRED': '只能在这台电脑上、已打开 DSH 的浏览器里操作。',
        'error.VALIDATION_FAILED': '输入内容不正确，请检查后重试。',
        'error.CONFIRMATION_REQUIRED': '请先确认这个操作。',
        'error.PLUGIN_UNAVAILABLE': '插件与当前 DSH 不兼容，相关操作已暂停。',
        'error.PAIR_RESULT_UNKNOWN': '结果不确定，请到 UUMit 网页「我的设备」确认这台电脑是否已连接。',
        'error.generic': '操作没有成功，请稍后再试。',
        'error.http': '请求失败（{status}）',
        'common.cancel': '取消',
        'common.confirm': '确定',
        'common.copied': '已复制',
        'common.copy': '复制',
        'common.none': '暂无',
        'common.refresh': '刷新',
        'common.unknown': '未知',
        'common.readingStatus': '正在读取状态…',
        'common.readStatusFailed': '无法读取状态，请稍后重试。',
        'notice.toInvitePage': '到网页邀请页',
        'notice.toWebManage': '到网页管理',
        'notice.toVerification': '去实名认证',
        'pair.title': '扫码连接这台电脑',
        'pair.subtitle': '用微信扫码关注 UUMit 服务号即可连接',
        'pair.notConnected': '等待连接',
        'pair.generating': '正在生成二维码…',
        'pair.regenerate': '重新生成二维码',
        'pair.qrAlt': '扫码连接二维码',
        'pair.qrGenerating': '二维码生成中',
        'pair.waiting': '等待扫码',
        'pair.codeLabel': '电脑上的确认码',
        'pair.codeHint': '浏览器登录确认时，手机上显示的确认码应和这里一致',
        'pair.browserLogin': '浏览器登录',
        'pair.refreshQr': '刷新二维码',
        'pair.expires': '二维码在 {time} 前有效，过期会自动换一个。',
        'status.paused': '已暂停',
        'status.pausedDesc': '地址已在 UUMit 上暂停',
        'status.registering': '正在登记',
        'status.limitReached': '地址的应用数量已满，请到网页删除不用的应用',
        'status.featureUnavailable': '平台暂未开放登记这类应用',
        'status.registeringDesc': '正在把 DSH 登记到 UUMit',
        'status.closed': '已关闭',
        'status.closedDesc': '应用在 UUMit 上已关闭',
        'status.rejected': '被拒绝',
        'status.rejectedDesc': '通道拒绝了这个应用：{reason}',
        'status.registerFailed': '登记应用失败',
        'status.registerFailedDesc': 'DSH 应用还没有登记到 UUMit，请重试或到 UUMit 网页管理。',
        'status.retryRegister': '重新登记',
        'status.onlineDesc': '手机或其他电脑现在可以打开',
        'hero.desc.online': '可在任意设备上访问此电脑',
        'connectedGuide.pill': '连接成功',
        'connectedGuide.dismiss': '知道了',
        'device.thisComputer': '这台电脑',
        'address.open': '打开',
        'address.openInBrowser': '在浏览器中打开',
        'address.legacyWarning': '这是旧路径形式的网址，DSH 需要独立网址才能完整使用，请到 UUMit 网页为这个应用开启独立网址。',
        'address.uumitAddress': 'UUMit 地址',
        'address.copyAddress': '复制地址',
        'address.disconnect': '断开连接',
        'address.disconnectConfirmTitle': '断开连接？',
        'address.disconnectConfirmBody': '断开后，这台电脑会从你的 UUMit 设备中移除，之后需要重新连接才能远程使用。',
        'address.disconnectConfirmOk': '断开',
        'address.connection': '连接方式',
        'address.transportWss': '经 443 端口（网络限制时自动切换）',
        'address.transportDirect': '加密直连',
        'address.appName': '应用名',
        'address.moreInfo': '更多连接信息',
        'actions.title': '更多操作',
        'actions.invite': '邀请分享',
        'actions.inviteDesc': '把插件分享给好友',
        'actions.manageAddress': '管理地址',
        'actions.manageAddressDesc': '查看与管理我的地址',
        'actions.manageDevices': '管理设备',
        'actions.manageDevicesDesc': '查看与管理设备',
        'actions.help': '使用帮助',
        'actions.helpDesc': '常见问题与教程',
        'sharing.title': '邀请与授权',
        'sharing.reading': '正在读取…',
        'sharing.webGrants': '到网页管理邀请与授权',
        'sharing.daysAria': '有效天数',
        'sharing.usesAria': '可用次数',
        'sharing.inviteLink': '邀请链接',
        'sharing.validPrefix': '有效',
        'sharing.validMiddle': '天，可用',
        'sharing.validSuffix': '次',
        'sharing.generate': '生成邀请链接',
        'sharing.inviteNotice': '把这个链接发给对方，对方登录 UUMit 后接受即可：',
        'sharing.scopeApp': '本应用',
        'sharing.scopeAddress': '整个地址',
        'sharing.inviteMeta': '{scope} · 已用 {used}/{max} · {date} 到期',
        'sharing.revoke': '撤销',
        'sharing.revokeOnWeb': '到网页撤销',
        'sharing.revokeGrant': '撤销授权',
        'sharing.revokeGrantTitle': '撤销授权？',
        'sharing.revokeGrantBody': '对方的下一次访问就会被拒绝。',
        'sharing.revokeGrantOk': '撤销',
        'sharing.byPhone': '按手机号授权',
        'sharing.phonePlaceholder': '对方手机号',
        'sharing.phoneAria': '手机号',
        'sharing.search': '查找',
        'sharing.grantUse': '授权使用',
        'sharing.selfAccount': '这是你自己的账号。',
        'sharing.notFound': '没有找到这个手机号的 UUMit 账号，可以改用邀请链接。',
        'sharing.grantScopeSuffix': ' · 整个地址',
        'sharing.subtitle': '把这个应用分给指定的人：发邀请链接，或按手机号直接授权。',
        'sharing.activeInvites': '有效的邀请',
        'sharing.grantedPeople': '已授权的人',
        'update.openPlugin': '打开插件页',
        'update.openPluginWarn': '请点击 DSH 左侧栏顶部的「插件」，找到 UUMit 远程访问并更新。',
        'compat.incompatible': '当前 DSH 与远程访问插件不兼容',
        'compat.incomplete': '远程访问插件能力不完整',
        'compat.detailVersion': '当前 DSH {dsh} 不在插件声明的支持范围内（要求 {required}）。',
        'compat.detailMissing': '当前 DSH 缺少插件需要的接口：{missing}。',
        'compat.detailReason': '兼容检查未通过：{reason}。',
        'compat.detailFallback': '插件与当前 DSH 版本不兼容。',
        'compat.paused': '远程访问已暂停，已保存的配对和设置不会丢失。请更新插件后重试。',
        'update.titleAvailable': '远程访问插件有新版本',
        'update.titleRequired': '请更新远程访问插件',
        'update.titleUnsupported': '远程访问插件已停止支持当前版本',
        'update.waitHours': '约 {hours} 小时后可更新',
        'update.cliPrefix': '命令行更新 ',
        'update.desktopSuffix': '在左侧栏顶部「插件」更新',
        'update.changelog': '更新日志',
        'update.dismiss': '暂不提醒',
        'update.copyCommand': '复制命令',
        'update.now': '立即更新',
        'update.running': '正在更新…',
        'update.step.checking': '正在检查新版本…',
        'update.step.removing': '正在移除旧版本…',
        'update.step.installing': '正在安装新版本…',
        'update.step.restoring': '正在恢复旧版本…',
        'update.doneApplied': '已更新到 {version}，新版本已生效',
        'update.doneAppliedDetail': '如果界面没有自动更新，请刷新页面。',
        'update.refreshPage': '刷新页面',
        'update.doneRestart': '已安装 {version}，重启 DSH 后生效',
        'update.doneRestartDetail': '请完全退出并重新打开 DSH（Web 版重启 dsh web 后刷新页面）；当前页面还可以继续使用。',
        'update.cancelled': '已取消更新',
        'update.failedKeep': '无法更新到 {version}',
        'update.failedRestored': '无法更新到 {target}，已恢复到 {version}',
        'update.failedBroken': '无法更新到 {target}，旧版本 {version} 也未恢复，请到插件页重新安装',
        'update.pendingBuilds': '新版需要确认运行构建脚本，请点击「打开插件页」完成更新',
        'elsewhere.title': '当前由 {host} 连接',
        'elsewhere.body': '同一台电脑的远程访问通道已由 {host}{detail} 使用。为避免同一个网址指向不确定的 DSH，当前实例保持空闲。',
        'elsewhere.detail': '（插件 {version}{dsh}）',
        'elsewhere.detailDsh': '，DSH {dsh}',
        'elsewhere.connect': '在此 DSH 连接',
        'footer.about': '关于插件',
        'footer.site': '官网',
        'footer.github': 'GitHub',
        'host.desktop': 'DSH 桌面版',
        'host.web': 'DSH Web 版',
        'host.current': '当前 DSH',
        'unavailable': '当前 DSH 环境无法运行远程访问插件，请更新插件后重试。',
        'share.noLink': '没有拿到邀请链接，请稍后再试。',
        'share.qrMissing': '邀请链接已拿到，但海报二维码没有生成。请重启 DSH 或重新加载插件后重试。',
        'share.noClipboard': '当前环境不支持自动复制，请打开 UUMit 邀请页。',
        'share.copied': '已经复制邀请链接，快发送给您的好友吧',
        'share.copyFailed': '复制失败，请打开 UUMit 邀请页重试。',
        'share.title': '邀请分享',
        'share.subtitle': '保存带二维码的海报发给好友，或直接复制邀请链接',
        'share.close': '关闭分享弹窗',
        'share.generating': '正在生成海报…',
        'share.posterFailed': '海报生成失败，请稍后重试',
        'share.retry': '重试',
        'share.posterAlt': '邀请海报',
        'share.posterStyles': '海报样式',
        'share.posterFormat': '1080 × 1140 PNG',
        'share.inviteLink': '邀请链接',
        'share.rewardLine': '好友完成注册，双方都可以获得奖励！',
        'share.rewardNote': '奖励以当前活动规则为准，链接已带你的邀请码',
        'share.savePoster': '保存海报',
        'share.savedPoster': '已保存',
        'share.posterSaved': '邀请海报已保存',
        'share.copyLink': '复制邀请链接',
        'share.linkCopied': '邀请链接已复制',
        'share.copyText': '复制邀请文案（含插件介绍）',
        'share.textCopied': '邀请文案已复制',
        'share.posterBrandTag': 'AI 能力网络',
        'share.posterInviteFrom': '来自 DSH 远程访问的邀请',
        'share.posterHeadline': '加入 UUMit',
        'share.posterHeadlineHighlight': '开启你的AI时代赚钱之旅',
        'share.posterCodeLabel': '邀请码',
        'promo.client': '下载 UUMit 电脑客户端：管理多台电脑、自定义专属网址，还能发布本机应用到公网',
        'promo.cta': '下载客户端',
        'promo.close': '关闭推广',
        'download.title': '下载 UUMit 电脑客户端',
        'download.subtitle': '装在你想远程使用的电脑上，出门也能用上面的 Agent 和应用。',
        'download.recommended': '推荐给你的电脑',
        'download.downloadFor': '下载 {name} 版',
        'download.others': '其他版本',
        'download.download': '下载',
        'download.loading': '正在读取下载地址…',
        'download.loadFailed': '下载地址暂时读不到，请稍后重试。',
        'download.noneYet': '安装包正在准备中，稍后再试。',
        'download.pickBelow': '没有识别到你的系统，请在下方选择。',
        'download.sourceNote': '安装包来自 UUMit 官方下载地址',
        'download.retry': '重试',
        'download.fallback': '到网页下载',
        'download.close': '关闭下载弹窗',
        'download.toast.done': '{name} 安装包下载完成',
        'download.toast.failed': '下载未完成或已取消，请重试',
        'download.failedBody': '可以直接重试，或改用网页下载。',
        'download.retryDownload': '重试下载',
        'download.platform.macos.name': 'macOS（Apple 芯片）',
        'download.platform.macos.desc': 'M1 及之后的 Mac',
        'download.platform.macos_intel.name': 'macOS（Intel 芯片）',
        'download.platform.macos_intel.desc': '2020 年及更早的 Intel 芯片 Mac',
        'download.platform.windows.name': 'Windows',
        'download.platform.windows.desc': 'Windows 10 / 11，64 位',
        'download.platform.linux.name': 'Linux（x64）',
        'download.platform.linux.desc': '常见的 Intel / AMD 服务器与电脑',
        'download.platform.linux_arm64.name': 'Linux（ARM）',
        'download.platform.linux_arm64.desc': '树莓派 4 / 5 与 ARM 服务器',
        'download.platform.docker.name': 'Docker',
        'download.platform.docker.desc': '用容器方式运行，适合 NAS 与服务器',
        'invite.head': '邀请你加入 UUMit，一起用 DeepSeek Harness 远程访问插件，在手机或其他电脑上打开电脑里的 DSH。',
        'invite.withReward': '用我的专属链接注册并连上电脑，可得 {amount} UT：{url}',
        'invite.plain': '用我的专属链接注册：{url}',
        'standalone.title': 'UUMit 远程访问',
        'standalone.pageTitle': 'UUMit 远程访问 · DeepSeek Harness',
        'standalone.subtitle': '在手机或其他电脑上打开这个 DeepSeek Harness。平时请点 DSH 侧栏底部设置按钮旁的手机图标。',
      },
      en: {
        'entry.label': 'Remote access',
        'entry.title.base': 'UUMit Remote Access',
        'entry.title.online': 'UUMit Remote Access (Online)',
        'entry.title.update': 'UUMit Remote Access (Update available)',
        'entry.title.needUpdate': 'UUMit Remote Access (Update required)',
        'entry.badge.update': 'Update',
        'entry.badge.bad': 'Update',
        'entry.badge.new': 'new',
        'panel.title': 'UUMit Remote Access',
        'panel.subtitle': 'Open this DeepSeek Harness from your phone or another computer',
        'panel.close': 'Close',
        'activation.title': 'UUMit Remote Access is enabled',
        'activation.subtitle': 'Turn on remote access for this computer in two steps',
        'activation.close': 'Close',
        'activation.pill': 'First use',
        'activation.heading': 'Turn on remote access in two steps',
        'activation.start': 'Start connecting',
        'guide.pill': 'First use',
        'guide.title': 'Turn on remote access in two steps',
        'guide.dismiss': 'Got it',
        'guide.step1.title': 'Connect by QR code',
        'guide.step1.body': ': Scan the QR code with WeChat and follow the UUMit service account to connect. You can also click "Browser login".',
        'guide.step2.title': 'Open the app URL',
        'guide.step2.body': ': Copy the URL and open this DSH on your phone or another computer.',
        'tier.private.name': 'Only me',
        'tier.private.desc': 'Only you can open it after signing in to UUMit',
        'tier.granted.name': 'Me and people I invited',
        'tier.granted.desc': 'You and people you invited or authorized can open it',
        'tier.public.name': 'Everyone',
        'tier.public.desc': 'Anyone with the URL can open it and fully operate this DSH as you (terminal, files, settings)',
        'tier.disabled.name': 'Off',
        'tier.disabled.desc': 'No one can open it',
        'tier.aria': 'Who can use it',
        'tier.title': 'Who can use it',
        'tier.subtitle': 'Choose who can open your DSH through this link',
        'tier.publicConfirm.title': 'Let everyone open it?',
        'tier.publicConfirm.body': 'Anyone with the URL can use this DSH as you, including terminal, files and settings. Choose this only if you understand the risk.',
        'tier.publicConfirm.ok': 'Choose Everyone',
        'tunnel.online': 'Online',
        'tunnel.connecting': 'Connecting',
        'tunnel.offline': 'Temporarily offline',
        'tunnel.revoked': 'Removed',
        'tunnel.stopped': 'Off',
        'tunnelReason.network_unavailable': 'Cannot reach the UUMit tunnel. Check your network.',
        'tunnelReason.wrong_node': 'Switching tunnel node',
        'tunnelReason.rejected': 'The tunnel rejected this computer; retrying automatically later',
        'tunnelReason.disconnected': 'Connection lost; reconnecting',
        'tunnelReason.device_revoked': 'This computer was removed from UUMit',
        'error.NETWORK_UNAVAILABLE': 'Cannot reach UUMit. Check your network and try again.',
        'error.FEATURE_REQUIRED': 'Managing this from the computer is not available yet. Manage it on the UUMit website.',
        'error.VERIFICATION_REQUIRED': 'Complete identity verification before changing this setting.',
        'error.VISIBILITY_NOT_ALLOWED': 'This app cannot be set to this visibility.',
        'error.SERVICE_NOT_PUBLISHED': 'This app was deleted or disabled on UUMit.',
        'error.SERVICE_NOT_REGISTERED': 'The app has not been registered on UUMit yet.',
        'error.DEVICE_REVOKED': 'This computer was removed from UUMit. Reconnect to continue.',
        'error.PAIRING_DENIED': 'You selected "Not me" on the web page. This connection was cancelled.',
        'error.PAIRING_EXPIRED': 'The confirmation request expired. Try connecting again.',
        'error.PAIR_CODE_INVALID': 'The pairing code is invalid or expired. Generate a new one on the website.',
        'error.PAIR_CODE_FORMAT': 'The pairing code has 8 letters or numbers.',
        'error.RATE_LIMITED': 'Too many requests. Try again later.',
        'error.LOCAL_OWNER_REQUIRED': 'This action can only be performed in a browser on this computer with DSH open.',
        'error.VALIDATION_FAILED': 'Some input is invalid. Check it and try again.',
        'error.CONFIRMATION_REQUIRED': 'Confirm this change first.',
        'error.PLUGIN_UNAVAILABLE': 'The plugin is not compatible with this DSH version, so this action is paused.',
        'error.PAIR_RESULT_UNKNOWN': 'The result is uncertain. Check My devices on the UUMit website to see whether this computer is connected.',
        'error.generic': 'The action did not succeed. Try again later.',
        'error.http': 'Request failed ({status})',
        'common.cancel': 'Cancel',
        'common.confirm': 'OK',
        'common.copied': 'Copied',
        'common.copy': 'Copy',
        'common.none': 'None',
        'common.refresh': 'Refresh',
        'common.unknown': 'Unknown',
        'common.readingStatus': 'Reading status…',
        'common.readStatusFailed': 'Unable to read status. Try again later.',
        'notice.toInvitePage': 'Open invite page',
        'notice.toWebManage': 'Manage on website',
        'notice.toVerification': 'Verify identity',
        'pair.title': 'Connect this computer by QR code',
        'pair.subtitle': 'Scan with WeChat and follow the UUMit service account to connect',
        'pair.notConnected': 'Waiting to connect',
        'pair.generating': 'Generating QR code…',
        'pair.regenerate': 'Regenerate QR code',
        'pair.qrAlt': 'Connect QR code',
        'pair.qrGenerating': 'Generating QR code',
        'pair.waiting': 'Waiting for scan',
        'pair.codeLabel': 'Confirmation code on this computer',
        'pair.codeHint': 'When you use Browser login, the code shown on your phone should match this one',
        'pair.browserLogin': 'Browser login',
        'pair.refreshQr': 'Refresh QR code',
        'pair.expires': 'The QR code is valid until {time}. A new one is generated automatically after it expires.',
        'status.paused': 'Paused',
        'status.pausedDesc': 'The address is paused on UUMit',
        'status.registering': 'Registering',
        'status.limitReached': 'The address has reached its app limit. Delete unused apps on the website.',
        'status.featureUnavailable': 'Registering this kind of app is not enabled on the platform yet',
        'status.registeringDesc': 'Registering DSH on UUMit',
        'status.closed': 'Off',
        'status.closedDesc': 'This app is turned off on UUMit',
        'status.rejected': 'Rejected',
        'status.rejectedDesc': 'The tunnel rejected this app: {reason}',
        'status.registerFailed': 'App registration failed',
        'status.registerFailedDesc': 'The DSH app has not been registered on UUMit yet. Retry or manage it on the UUMit website.',
        'status.retryRegister': 'Retry registration',
        'status.onlineDesc': 'Your phone or another computer can open it now',
        'hero.desc.online': 'Access this computer from any device',
        'connectedGuide.pill': 'Connected',
        'connectedGuide.dismiss': 'Got it',
        'device.thisComputer': 'This computer',
        'address.open': 'Open',
        'address.openInBrowser': 'Open in browser',
        'address.legacyWarning': 'This is an old path-style URL. DSH needs a dedicated URL to work fully; enable a dedicated URL for this app on the UUMit website.',
        'address.uumitAddress': 'UUMit address',
        'address.copyAddress': 'Copy address',
        'address.disconnect': 'Disconnect',
        'address.disconnectConfirmTitle': 'Disconnect?',
        'address.disconnectConfirmBody': 'After disconnecting, this computer is removed from your UUMit devices and must reconnect before remote access works again.',
        'address.disconnectConfirmOk': 'Disconnect',
        'address.connection': 'Connection',
        'address.transportWss': 'Via port 443 (switches automatically if the network is restricted)',
        'address.transportDirect': 'Encrypted direct connection',
        'address.appName': 'App name',
        'address.moreInfo': 'More connection info',
        'actions.title': 'More actions',
        'actions.invite': 'Invite & share',
        'actions.inviteDesc': 'Share the plugin with a friend',
        'actions.manageAddress': 'Manage address',
        'actions.manageAddressDesc': 'View and manage my addresses',
        'actions.manageDevices': 'Manage devices',
        'actions.manageDevicesDesc': 'View and manage devices',
        'actions.help': 'Help',
        'actions.helpDesc': 'FAQ and tutorials',
        'sharing.title': 'Invites & grants',
        'sharing.reading': 'Loading…',
        'sharing.webGrants': 'Manage invites and grants on the website',
        'sharing.daysAria': 'Valid days',
        'sharing.usesAria': 'Max uses',
        'sharing.inviteLink': 'Invite link',
        'sharing.validPrefix': 'Valid for',
        'sharing.validMiddle': 'days, usable',
        'sharing.validSuffix': 'times',
        'sharing.generate': 'Generate invite link',
        'sharing.inviteNotice': 'Send this link to the other person; they can accept it after signing in to UUMit:',
        'sharing.scopeApp': 'This app',
        'sharing.scopeAddress': 'Whole address',
        'sharing.inviteMeta': '{scope} · Used {used}/{max} · Expires {date}',
        'sharing.revoke': 'Revoke',
        'sharing.revokeOnWeb': 'Revoke on website',
        'sharing.revokeGrant': 'Revoke grant',
        'sharing.revokeGrantTitle': 'Revoke this grant?',
        'sharing.revokeGrantBody': 'The other person\'s next visit will be denied.',
        'sharing.revokeGrantOk': 'Revoke',
        'sharing.byPhone': 'Grant by phone number',
        'sharing.phonePlaceholder': 'Their phone number',
        'sharing.phoneAria': 'Phone number',
        'sharing.search': 'Search',
        'sharing.grantUse': 'Grant access',
        'sharing.selfAccount': 'This is your own account.',
        'sharing.notFound': 'No UUMit account found for this phone number. You can use an invite link instead.',
        'sharing.grantScopeSuffix': ' · Whole address',
        'sharing.subtitle': 'Share this app with specific people: send an invite link or grant access by phone number.',
        'sharing.activeInvites': 'Active invites',
        'sharing.grantedPeople': 'Granted people',
        'update.openPlugin': 'Open plugin page',
        'update.openPluginWarn': 'Click "Plugins" at the top of the DSH sidebar, find UUMit Remote Access and update it.',
        'compat.incompatible': 'This DSH is not compatible with the remote access plugin',
        'compat.incomplete': 'The remote access plugin is missing capabilities',
        'compat.detailVersion': 'This DSH {dsh} is outside the supported range declared by the plugin (requires {required}).',
        'compat.detailMissing': 'This DSH is missing interfaces the plugin needs: {missing}.',
        'compat.detailReason': 'Compatibility check failed: {reason}.',
        'compat.detailFallback': 'The plugin is not compatible with this DSH version.',
        'compat.paused': 'Remote access is paused. Saved pairing and settings are not lost. Update the plugin and try again.',
        'update.titleAvailable': 'A new version of the remote access plugin is available',
        'update.titleRequired': 'Update the remote access plugin',
        'update.titleUnsupported': 'The remote access plugin no longer supports this version',
        'update.waitHours': 'Available in about {hours} hours',
        'update.cliPrefix': 'Update via CLI ',
        'update.desktopSuffix': 'Update in Plugins at the top of the sidebar',
        'update.changelog': 'Changelog',
        'update.dismiss': 'Don\'t remind me',
        'update.copyCommand': 'Copy command',
        'update.now': 'Update now',
        'update.running': 'Updating…',
        'update.step.checking': 'Checking the new version…',
        'update.step.removing': 'Removing the old version…',
        'update.step.installing': 'Installing the new version…',
        'update.step.restoring': 'Restoring the old version…',
        'update.doneApplied': 'Updated to {version} — the new version is live',
        'update.doneAppliedDetail': 'If the interface did not update automatically, refresh the page.',
        'update.refreshPage': 'Refresh page',
        'update.doneRestart': '{version} installed; it takes effect after restarting DSH',
        'update.doneRestartDetail': 'Quit and reopen DSH completely (for Web, restart dsh web and refresh the page); you can keep using this page for now.',
        'update.cancelled': 'Update cancelled',
        'update.failedKeep': 'Could not update to {version}',
        'update.failedRestored': 'Could not update to {target}; restored {version}',
        'update.failedBroken': 'Could not update to {target}, and {version} was not restored; reinstall from the Plugins page',
        'update.pendingBuilds': 'The new version requires build-script approval; click "Open plugin page" to finish updating',
        'elsewhere.title': 'Currently connected by {host}',
        'elsewhere.body': 'The remote access tunnel on this computer is in use by {host}{detail}. To avoid the same URL pointing to an uncertain DSH, this instance stays idle.',
        'elsewhere.detail': ' (plugin {version}{dsh})',
        'elsewhere.detailDsh': ', DSH {dsh}',
        'elsewhere.connect': 'Connect from this DSH',
        'footer.about': 'About plugin',
        'footer.site': 'Website',
        'footer.github': 'GitHub',
        'host.desktop': 'DSH Desktop',
        'host.web': 'DSH Web',
        'host.current': 'Current DSH',
        'unavailable': 'This DSH environment cannot run the remote access plugin. Update the plugin and try again.',
        'share.noLink': 'No invite link was returned. Try again later.',
        'share.qrMissing': 'The invite link is ready, but the poster QR code is missing. Restart DSH or reload the plugin and try again.',
        'share.noClipboard': 'This environment does not support automatic copying. Open the UUMit invite page.',
        'share.copied': 'Invite link copied. Send it to your friend!',
        'share.copyFailed': 'Copy failed. Open the UUMit invite page and try again.',
        'share.title': 'Invite & share',
        'share.subtitle': 'Save a poster with a QR code for friends, or copy the invite link',
        'share.close': 'Close share dialog',
        'share.generating': 'Generating poster…',
        'share.posterFailed': 'Could not generate the poster. Please try again.',
        'share.retry': 'Try again',
        'share.posterAlt': 'Invite poster',
        'share.posterStyles': 'Poster style',
        'share.posterFormat': '1080 × 1140 PNG',
        'share.inviteLink': 'Invite link',
        'share.rewardLine': 'Both you and your friend get a reward once they complete sign-up!',
        'share.rewardNote': 'Rewards follow the current campaign rules; the link includes your invite code',
        'share.savePoster': 'Save poster',
        'share.savedPoster': 'Saved',
        'share.posterSaved': 'Invite poster saved',
        'share.copyLink': 'Copy invite link',
        'share.linkCopied': 'Invite link copied',
        'share.copyText': 'Copy invite message (with plugin intro)',
        'share.textCopied': 'Invite message copied',
        'share.posterBrandTag': 'AI Capability Network',
        'share.posterInviteFrom': 'An invitation from DSH Remote Access',
        'share.posterHeadline': 'Join UUMit',
        'share.posterHeadlineHighlight': 'Begin your AI-era earning journey',
        'share.posterCodeLabel': 'Invite code',
        'promo.client': 'Get the UUMit desktop app to manage multiple computers, customize your URL, and publish local apps to the web.',
        'promo.cta': 'Download app',
        'promo.close': 'Dismiss promotion',
        'download.title': 'Download the UUMit desktop app',
        'download.subtitle': 'Install it on the computer you want to use remotely, such as one that stays on at home or work.',
        'download.recommended': 'Recommended for your computer',
        'download.downloadFor': 'Download for {name}',
        'download.others': 'Other versions',
        'download.download': 'Download',
        'download.loading': 'Loading download links…',
        'download.loadFailed': 'Download links are unavailable right now. Please try again later.',
        'download.noneYet': 'Installers are being prepared. Please try again later.',
        'download.pickBelow': "We couldn't detect your system. Pick a version below.",
        'download.sourceNote': "Installers come from UUMit's official download host",
        'download.retry': 'Try again',
        'download.fallback': 'Open download page',
        'download.close': 'Close download dialog',
        'download.toast.done': '{name} installer download complete',
        'download.toast.failed': 'Download did not finish or was cancelled. Please try again.',
        'download.failedBody': 'Retry the download or use the download page instead.',
        'download.retryDownload': 'Retry download',
        'download.platform.macos.name': 'macOS (Apple silicon)',
        'download.platform.macos.desc': 'M1 and later Macs',
        'download.platform.macos_intel.name': 'macOS (Intel)',
        'download.platform.macos_intel.desc': 'Intel Macs from 2020 and earlier',
        'download.platform.windows.name': 'Windows',
        'download.platform.windows.desc': 'Windows 10 / 11, 64-bit',
        'download.platform.linux.name': 'Linux (x64)',
        'download.platform.linux.desc': 'Typical Intel / AMD servers and PCs',
        'download.platform.linux_arm64.name': 'Linux (ARM)',
        'download.platform.linux_arm64.desc': 'Raspberry Pi 4 / 5 and ARM servers',
        'download.platform.docker.name': 'Docker',
        'download.platform.docker.desc': 'Run as a container on a NAS or server',
        'invite.head': 'Join me on UUMit to use the DeepSeek Harness remote access plugin and open my computer\'s DSH from a phone or another computer.',
        'invite.withReward': 'Sign up with my invite link and connect your computer to get {amount} UT: {url}',
        'invite.plain': 'Sign up with my invite link: {url}',
        'standalone.title': 'UUMit Remote Access',
        'standalone.pageTitle': 'UUMit Remote Access · DeepSeek Harness',
        'standalone.subtitle': 'Open this DeepSeek Harness from your phone or another computer. Normally click the phone icon next to the settings button at the bottom of the DSH sidebar.',
      },
    }

    function normalizeLocale(raw) {
      var s = String(raw || '').toLowerCase()
      if (s === 'zh' || s.indexOf('zh-') === 0 || s.indexOf('zh_') === 0) return 'zh'
      return 'en'
    }

    function translate(locale, key, params) {
      var lang = normalizeLocale(locale)
      var table = I18N[lang] || I18N.en
      var value = table[key]
      if (value === undefined) value = I18N.en[key]
      if (value === undefined) value = I18N.zh[key]
      if (value === undefined) return key
      if (!params) return value
      return String(value).replace(/\{(\w+)\}/g, function (match, name) {
        return Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      })
    }

    function makeT(locale) {
      var lang = normalizeLocale(locale)
      return function (key, params) {
        return translate(lang, key, params)
      }
    }

    function detectBrowserLocale(nav) {
      var n = nav || (typeof navigator !== 'undefined' ? navigator : null)
      if (!n) return 'zh'
      var list = []
      if (n.languages && n.languages.length) {
        for (var i = 0; i < n.languages.length; i++) list.push(n.languages[i])
      } else if (n.language) {
        list.push(n.language)
      }
      for (var j = 0; j < list.length; j++) {
        var tag = String(list[j] || '').toLowerCase()
        if (tag === 'zh' || tag.indexOf('zh-') === 0 || tag.indexOf('zh_') === 0) return 'zh'
        if (tag === 'en' || tag.indexOf('en-') === 0) return 'en'
      }
      return list.length ? 'en' : 'zh'
    }

    function createStandaloneI18n(locale) {
      var lang = locale ? normalizeLocale(locale) : detectBrowserLocale()
      return {
        lang: function () { return lang },
        t: makeT(lang),
        htmlLang: lang === 'zh' ? 'zh-CN' : 'en',
        intlLocale: function () { return lang === 'zh' ? 'zh-CN' : 'en-US' },
        subscribe: function () { return function () {} },
      }
    }

    // DSH 页面内使用的语言桥：跟随宿主 ctx.locale（设置里的语言偏好、浏览器回退和即时切换）。
    function createDshI18n(localeService) {
      if (!localeService || typeof localeService.bind !== 'function') return createStandaloneI18n()
      var bound = localeService.bind(LOCALE_NS)
      function active() {
        try {
          var snap = typeof localeService.getLocale === 'function'
            ? localeService.getLocale()
            : typeof localeService.getSnapshot === 'function' ? localeService.getSnapshot() : null
          return normalizeLocale(snap && snap.active)
        } catch (e) {
          return 'en'
        }
      }
      return {
        lang: active,
        t: function (key, params) {
          var value = bound(key, params)
          if (value === key) return translate(active(), key, params)
          return value
        },
        intlLocale: function () { return active() === 'zh' ? 'zh-CN' : 'en-US' },
        subscribe: function (fn) {
          if (typeof localeService.subscribe === 'function') return localeService.subscribe(fn)
          return function () {}
        },
      }
    }

    // 兼容直接调用导出函数（旧版测试/调用方）时的默认语言；界面内总是显式传入 t。
    var defaultT = makeT('zh')

    function tOr(t, key, params) {
      return typeof t === 'function' ? t(key, params) : defaultT(key, params)
    }

    function i18nT(i18n, key, params) {
      if (i18n && typeof i18n.t === 'function') return i18n.t(key, params)
      return defaultT(key, params)
    }

    function i18nIntl(i18n) {
      if (i18n && typeof i18n.intlLocale === 'function') return i18n.intlLocale()
      return 'zh-CN'
    }

    var LIGHT = '--urm-line:#e6eaf0;--urm-card:#fbfcfe;--urm-surface:var(--dsw-alias-bg-layer-2,#fff);--urm-accent:#2563eb;--urm-accent-fill:#2563eb;--urm-accent-soft:#eff5ff;--urm-accent-line:#c7d9fd;--urm-title:#1e3a8a;--urm-ok:#16a34a;--urm-ok-soft:#e7f7ed;--urm-warn:#b45309;--urm-warn-soft:#fff6e5;--urm-bad:#dc2626;--urm-bad-fill:#dc2626;--urm-bad-soft:#fff5f5;--urm-bad-line:#fad4d4;--urm-hover:rgba(15,23,42,.04);--urm-radio-dot:#fff;--urm-dialog-bg:#fff;--urm-hero-bg-1:#f6faff;--urm-hero-bg-2:#fcfdff;--urm-hero-border:#edf3ff;--urm-hero-glow:rgba(59,130,246,.12);--urm-promo-bg-1:rgba(37,99,235,.10);--urm-promo-bg-2:rgba(37,99,235,.03)'
    var DARK = '--urm-line:rgba(255,255,255,.1);--urm-card:rgba(255,255,255,.03);--urm-accent:#60a5fa;--urm-accent-fill:#3b82f6;--urm-accent-soft:rgba(96,165,250,.12);--urm-accent-line:rgba(96,165,250,.45);--urm-title:#93c5fd;--urm-ok:#4ade80;--urm-ok-soft:rgba(74,222,128,.12);--urm-warn:#fbbf24;--urm-warn-soft:rgba(251,191,36,.1);--urm-bad:#f87171;--urm-bad-fill:#ef4444;--urm-bad-soft:rgba(248,113,113,.07);--urm-bad-line:rgba(248,113,113,.3);--urm-hover:rgba(255,255,255,.06);--urm-radio-dot:var(--dsw-alias-bg-layer-2,#1b1f27);--urm-dialog-bg:#1b1f27;--urm-hero-bg-1:rgba(59,130,246,.10);--urm-hero-bg-2:rgba(59,130,246,.03);--urm-hero-border:rgba(96,165,250,.18);--urm-hero-glow:rgba(59,130,246,.16);--urm-promo-bg-1:rgba(96,165,250,.16);--urm-promo-bg-2:rgba(96,165,250,.05)'

    var CSS = [
      // 颜色变量：文字沿用 DSH 的语义变量；品牌蓝、状态色是 UUMit 自己的，深色模式跟随 DSH 的 body[data-ds-dark-theme]
      '.urm,.urm-panel,.urm-standalone{--urm-fg:var(--dsw-alias-label-primary,#1f2328);--urm-muted:var(--dsw-alias-label-secondary,#667085);--urm-faint:var(--dsw-alias-label-tertiary,#98a2b3);' + LIGHT + '}',
      'body[data-ds-dark-theme] .urm,body[data-ds-dark-theme] .urm-panel,body[data-ds-dark-theme] .urm-standalone{' + DARK + '}',
      '.urm{color:var(--urm-fg);font-size:14px;line-height:22px;position:relative}',
      '.urm *{box-sizing:border-box}',
      '.urm p{margin:0}',
      '.urm .urm-muted{color:var(--urm-muted);font-size:13px;line-height:20px}',
      '.urm .urm-card{background:var(--urm-card);border:1px solid var(--urm-line);border-radius:16px;padding:20px 24px;margin-top:18px}',
      '.urm .urm-card:first-child{margin-top:0}',
      '.urm .urm-card h2{font-size:16px;font-weight:600;line-height:24px;margin:0}',
      '.urm .urm-card h2+.urm-muted{margin-top:2px}',
      '.urm h3{font-size:13px;font-weight:600;line-height:20px;margin:18px 0 8px}',
      '.urm .urm-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
      '.urm .urm-mt{margin-top:14px}',
      '.urm .urm-spread{display:flex;justify-content:space-between;align-items:center;gap:12px}',
      // 按钮：描边（刷新、复制）、品牌蓝实心、危险红实心
      '.urm .urm-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border:1px solid var(--urm-line);border-radius:10px;background-color:var(--urm-surface);color:var(--urm-fg);font:inherit;font-size:13px;font-weight:500;line-height:1;cursor:pointer;text-decoration:none;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,opacity 120ms ease}',
      '.urm .urm-btn:hover:not(:disabled){background-image:linear-gradient(var(--urm-hover),var(--urm-hover));border-color:var(--urm-accent-line)}',
      '.urm .urm-btn:focus-visible,.urm .urm-tier:focus-within{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-btn svg{flex:none}',
      '.urm .urm-btn .urm-ico-accent{color:var(--urm-accent)}',
      '.urm .urm-btn.urm-copied{color:var(--urm-ok)}',
      '.urm .urm-btn.urm-primary{background-color:var(--urm-accent-fill);border-color:transparent;color:#fff}',
      '.urm .urm-btn.urm-danger-fill{background-color:var(--urm-bad-fill);border-color:transparent;color:#fff}',
      '.urm .urm-btn.urm-primary:hover:not(:disabled),.urm .urm-btn.urm-danger-fill:hover:not(:disabled){background-image:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.1));border-color:transparent}',
      '.urm .urm-btn.urm-lg{height:40px;padding:0 24px;border-radius:999px;font-size:14px}',
      '.urm .urm-btn.urm-danger{color:var(--urm-bad)}',
      '.urm .urm-btn:disabled{opacity:.5;cursor:default}',
      '.urm .urm-link{color:inherit;text-decoration:none;word-break:break-all}',
      '.urm .urm-link:hover{color:var(--urm-accent);text-decoration:underline;text-underline-offset:3px}',
      // 状态胶囊与圆点
      '.urm .urm-pill{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:500;background:var(--urm-hover);color:var(--urm-muted)}',
      '.urm .urm-pill.ok{background:var(--urm-ok-soft);color:var(--urm-ok)}.urm .urm-pill.warn{background:var(--urm-warn-soft);color:var(--urm-warn)}.urm .urm-pill.bad{background:var(--urm-bad-soft);color:var(--urm-bad)}',
      '.urm .urm-dot{display:inline-block;flex:none;width:8px;height:8px;border-radius:50%;background:var(--urm-faint)}',
      '.urm .urm-dot.ok{background:var(--urm-ok)}.urm .urm-dot.warn{background:var(--urm-warn)}.urm .urm-dot.bad{background:var(--urm-bad)}',
      // 电脑信息：左侧图标块，右侧名称与地址、通道、应用网址
      '.urm .urm-device{display:grid;grid-template-columns:56px minmax(0,1fr);column-gap:20px;margin-top:14px}',
      '.urm .urm-device-flush{margin-top:0}',
      '.urm .urm-tile{width:56px;height:56px;border-radius:14px;background:var(--urm-accent-soft);color:var(--urm-accent);display:flex;align-items:center;justify-content:center}',
      '.urm .urm-cap{color:var(--urm-muted);font-size:13px;line-height:20px}',
      '.urm .urm-name{font-size:16px;font-weight:600;line-height:24px;margin-top:2px;word-break:break-all}',
      // 已连接首屏：抽象设备插画 + 状态、名称、访问说明、网址与打开按钮
      '.urm .urm-hero{position:relative;display:flex;align-items:center;gap:20px;padding:22px 26px;border:1px solid var(--urm-hero-border);border-radius:18px;background:linear-gradient(135deg,var(--urm-hero-bg-1),var(--urm-hero-bg-2));overflow:hidden}',
      '.urm .urm-hero::after{content:"";position:absolute;right:-46px;top:-76px;width:230px;height:230px;border-radius:50%;background:radial-gradient(circle,rgba(96,165,250,.09),rgba(96,165,250,0) 68%);pointer-events:none}',
      'body[data-ds-dark-theme] .urm .urm-hero::after{background:radial-gradient(circle,rgba(59,130,246,.10),rgba(59,130,246,0) 68%)}',
      '.urm .urm-hero-art{flex:none;display:flex;align-items:center;justify-content:center;width:160px;height:120px;border-radius:16px;background:radial-gradient(circle at 50% 55%,var(--urm-hero-glow),transparent 70%)}',
      '.urm .urm-hero-ill{display:block;width:100%;height:100%;object-fit:contain}',
      '.urm .urm-hero-main{flex:1;min-width:0;position:relative;z-index:1}',
      '.urm .urm-hero-status{display:flex;align-items:center;gap:7px;min-width:0;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-hero-status>b{font-weight:600;color:var(--urm-fg)}',
      '.urm .urm-hero-status>b.ok{color:var(--urm-ok)}.urm .urm-hero-status>b.warn{color:var(--urm-warn)}.urm .urm-hero-status>b.bad{color:var(--urm-bad)}',
      '.urm .urm-hero-title{margin-top:4px;font-size:21px;font-weight:700;line-height:29px;letter-spacing:-.01em;color:var(--urm-fg);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-hero-desc{margin-top:2px;font-size:13.5px;line-height:20px;color:var(--urm-muted);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-hero-url-row{display:flex;align-items:center;gap:4px;margin-top:10px;min-width:0}',
      '.urm .urm-hero-url{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 13px/20px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--urm-muted);text-decoration:none}',
      '.urm .urm-hero-url:hover{color:var(--urm-accent);text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-hero-copy{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-hero-copy:hover{background:var(--urm-surface);color:var(--urm-fg)}',
      '.urm .urm-hero-copy.urm-copied{width:auto;padding:0 8px;gap:4px;background:var(--urm-ok-soft);color:var(--urm-ok);font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap}',
      '.urm .urm-hero-copy.urm-copied:hover{background:var(--urm-ok-soft);color:var(--urm-ok)}',
      '.urm .urm-hero-open{flex:none;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:46px;min-width:112px;padding:0 24px;border:none;border-radius:12px;background:var(--urm-accent-fill);color:#fff;font:inherit;font-size:14px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;white-space:nowrap;box-shadow:0 8px 20px rgba(37,99,235,.22);transition:filter 120ms ease,transform 80ms ease,opacity 120ms ease}',
      '.urm .urm-hero-open:hover:not(:disabled){filter:brightness(.94)}',
      '.urm .urm-hero-open:active:not(:disabled){transform:translateY(1px)}',
      '.urm .urm-hero-open:disabled,.urm .urm-hero-open.is-disabled{opacity:.45;cursor:default;box-shadow:none;pointer-events:none}',
      '.urm .urm-hero-open:focus-visible,.urm .urm-hero-copy:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-btn.urm-icon-btn{width:32px;padding:0}',
      '.urm .urm-hint{margin-top:8px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-hint.warn{color:var(--urm-warn)}',
      '.urm .urm-more{margin-top:14px}',
      '.urm .urm-more>summary{display:inline-flex;align-items:center;gap:6px;list-style:none;cursor:pointer;user-select:none;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-more>summary::-webkit-details-marker{display:none}',
      '.urm .urm-more>summary::before{content:"";width:5px;height:5px;margin:0 2px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform 120ms ease}',
      '.urm .urm-more[open]>summary::before{transform:rotate(45deg)}',
      '.urm .urm-more>summary:hover{color:var(--urm-fg)}',
      '.urm .urm-more.urm-more-secondary{margin-top:12px}',
      '.urm .urm-more-secondary>summary{font-size:12px;line-height:18px;color:var(--urm-faint)}',
      '.urm .urm-more-secondary>summary:hover{color:var(--urm-muted)}',
      '.urm .urm-more-body{margin-top:8px;padding:2px 4px 2px 12px;border-radius:12px;background:var(--urm-hover)}',
      '.urm .urm-more-disconnect{display:flex;justify-content:flex-end;margin-top:10px;padding-top:9px;border-top:1px solid var(--urm-line)}',
      '.urm .urm-more-disconnect button{appearance:none;border:none;border-radius:4px;background:transparent;padding:0;font:inherit;font-size:12px;line-height:18px;color:var(--urm-faint);cursor:pointer}',
      '.urm .urm-more-disconnect button:hover:not(:disabled){color:var(--urm-bad);text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-more-disconnect button:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-more-disconnect button:disabled{opacity:.5;cursor:default}',
      '.urm .more-sub{margin-top:14px;padding-top:12px;border-top:1px solid var(--urm-line)}',
      '.urm .more-sub>h3:first-child{margin-top:0}',
      '.urm .more-sub .urm-tiers{margin-top:10px}', 
      '.urm .urm-mini-row{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:center;column-gap:8px;min-height:36px;font-size:12.5px}',
      '.urm .urm-mini-row>span:first-child{color:var(--urm-muted)}',
      '.urm .urm-mini-row .urm-link{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal}',
      '.urm .urm-mini-row .urm-btn{height:28px;width:28px;padding:0;background-color:transparent;border-color:transparent}',
      '.urm .urm-promo{position:relative;display:flex;align-items:center;gap:8px;margin-top:14px;padding:9px 8px 9px 12px;border:1px solid var(--urm-line);border-radius:14px;background:linear-gradient(90deg,var(--urm-promo-bg-1),var(--urm-promo-bg-2) 78%);color:var(--urm-fg);transition:border-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-promo-arrow{position:absolute;left:25%;bottom:calc(100% + 1px);width:40px;height:53px;pointer-events:none;user-select:none;filter:drop-shadow(0 2px 4px rgba(37,99,235,.14))}',
      '.urm .urm-promo:hover{border-color:var(--urm-accent-line);box-shadow:0 2px 10px rgba(37,99,235,.07)}',
      '.urm .urm-promo-link{flex:1;min-width:0;display:flex;align-items:center;gap:10px;color:var(--urm-fg);text-decoration:none}',
      '.urm .urm-promo-link:focus-visible,.urm .urm-promo-close:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-promo-close{flex:none;width:26px;height:26px;padding:0;border:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-promo-close:hover{background:var(--urm-hover);color:var(--urm-fg)}',
      '.urm .urm-promo-icon{flex:none;width:30px;height:30px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:var(--urm-surface);border:1px solid var(--urm-accent-line);color:var(--urm-accent)}',
      '.urm .urm-promo-text{flex:1;min-width:0;font-size:12.5px;line-height:18px;color:var(--urm-fg)}',
      '.urm .urm-promo-cta{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 10px;border:1px solid var(--urm-accent-line);border-radius:999px;background:var(--urm-surface);font-size:12.5px;font-weight:600;color:var(--urm-accent);white-space:nowrap;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}',
      '.urm .urm-promo:hover .urm-promo-cta{background:var(--urm-accent-fill);border-color:transparent;color:#fff}',
      '@media (max-width:520px){.urm .urm-promo{align-items:flex-start}.urm .urm-promo-link{flex-wrap:wrap}.urm .urm-promo-cta{margin-left:40px}}',
      '@media (max-width:640px){.urm .urm-promo-arrow{display:none}}',
      '.urm .urm-actions-section{margin-top:20px}',
      '.urm .urm-section-title{margin:0 0 10px;font-size:16px;font-weight:600;line-height:24px;color:var(--urm-fg)}',
      '.urm .urm-actions-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}',
      '.urm .urm-action-card{display:flex;align-items:center;gap:5px;min-width:0;width:100%;padding:12px 2px 12px 8px;border:1px solid var(--urm-line);border-radius:14px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-action-card:hover{border-color:var(--urm-accent-line);background-color:var(--urm-card);box-shadow:0 2px 8px rgba(15,23,42,.04)}',
      '.urm .urm-action-card:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-action-card:disabled,.urm .urm-action-card.is-disabled{opacity:.5;cursor:default;pointer-events:none}',
      '.urm .urm-action-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;color:var(--urm-accent)}',
      '.urm .urm-action-text{flex:1;display:flex;flex-direction:column;min-width:0;gap:2px}',
      '.urm .urm-action-text b{font-size:13.5px;font-weight:600;line-height:20px;color:var(--urm-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-action-text span{font-size:12px;line-height:18px;color:var(--urm-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-action-chevron{flex:none;display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;color:var(--urm-faint)}',
      // 选项卡片（保留样式）
      '.urm .urm-tiers{display:grid;gap:10px;margin-top:14px}',
      '.urm .urm-tier{position:relative;display:flex;gap:14px;align-items:center;border:1px solid var(--urm-line);border-radius:14px;padding:12px 16px;background:var(--urm-surface);cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}',
      '.urm .urm-tier:hover{border-color:var(--urm-accent-line)}',
      '.urm .urm-tier.on{background:var(--urm-accent-soft);border-color:var(--urm-accent-line)}',
      '.urm .urm-tier input{position:absolute;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}',
      '.urm .urm-radio{flex:none;width:18px;height:18px;border-radius:50%;border:1.5px solid var(--urm-faint);background:var(--urm-surface);transition:border 120ms ease}',
      '.urm .urm-tier.on .urm-radio{border:5px solid var(--urm-accent);background:var(--urm-radio-dot)}',
      '.urm .urm-tier-text{min-width:0}',
      '.urm .urm-tier b{display:block;font-size:14px;font-weight:500;line-height:22px}',
      '.urm .urm-tier small{display:block;margin-top:1px;color:var(--urm-muted);font-size:12.5px;line-height:18px}',
      '.urm .urm-tier[data-disabled]{cursor:default;opacity:.6}',
      // 未绑定/配对首屏：与已连接页一致的浅蓝卡片，左侧二维码、右侧确认码
      '.urm .urm-pair-panel{position:relative;border:1px solid var(--urm-hero-border);border-radius:18px;padding:22px 24px;background:linear-gradient(135deg,var(--urm-hero-bg-1),var(--urm-hero-bg-2));overflow:hidden}',
      '.urm .urm-pair-panel::after{content:"";position:absolute;right:-60px;top:-90px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(96,165,250,.09),rgba(96,165,250,0) 68%);pointer-events:none}',
      'body[data-ds-dark-theme] .urm .urm-pair-panel::after{background:radial-gradient(circle,rgba(59,130,246,.10),rgba(59,130,246,0) 68%)}',
      '.urm .urm-pair-layout{position:relative;z-index:1;display:grid;grid-template-columns:184px minmax(0,1fr);gap:26px;align-items:center}',
      '.urm .urm-pair-side{display:flex;flex-direction:column;align-items:center;gap:10px;min-width:0}',
      '.urm .qr-frame{width:184px;height:184px;padding:10px;border:1px solid var(--urm-line);border-radius:16px;background:#fff;box-shadow:0 10px 24px rgba(37,99,235,.10)}',
      '.urm .qr-frame img{width:100%;height:100%;display:block;border-radius:8px}',
      '.urm .qr-empty{display:flex;align-items:center;justify-content:center;text-align:center;height:100%}',
      '.urm .urm-pair-actions{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}',
      '.urm .urm-pair-action{height:30px;padding:0 12px;border-radius:999px;font-size:12.5px}',
      '.urm .urm-btn.urm-icon-btn.urm-pair-action{width:30px;padding:0}',
      '.urm .urm-pair-main{min-width:0}',
      '.urm .urm-pair-head{display:flex;align-items:center;gap:8px}',
      '.urm .urm-pair-pill{display:inline-flex;align-items:center;gap:7px;height:24px;padding:0 10px;border-radius:999px;background:var(--urm-accent-soft);color:var(--urm-accent);font-size:12px;font-weight:600;line-height:1}',
      '.urm .urm-pair-pill .urm-dot{width:6px;height:6px;background:var(--urm-accent);animation:urm-pair-pulse 1.8s ease-in-out infinite}',
      '@keyframes urm-pair-pulse{0%,100%{opacity:1}50%{opacity:.35}}',
      '@media (prefers-reduced-motion:reduce){.urm .urm-pair-pill .urm-dot{animation:none}}',
      '.urm .urm-pair-title{margin:8px 0 0;font-size:21px;font-weight:700;line-height:29px;letter-spacing:-.01em;color:var(--urm-fg)}',
      '.urm .urm-pair-sub{margin:2px 0 0;font-size:13.5px;line-height:20px;color:var(--urm-muted)}',
      '.urm .urm-pair-code-wrap{margin-top:16px}',
      '.urm .urm-code-label{margin:0 0 8px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-code-boxes{display:flex;gap:8px}',
      '.urm .urm-code-box{display:inline-flex;align-items:center;justify-content:center;width:44px;height:46px;border:1px solid var(--urm-accent-line);border-radius:10px;background:var(--urm-surface);color:var(--urm-title);font:700 22px/1 var(--dsw-font-mono,ui-monospace,Menlo,monospace);box-shadow:0 1px 2px rgba(37,99,235,.05)}',
      '.urm .urm-pair-code-wrap .urm-hint{margin:8px 0 0}',
      '.urm .urm-pair-foot{position:relative;z-index:1;margin-top:16px;padding-top:11px;border-top:1px solid var(--urm-line);font-size:12px;line-height:18px;color:var(--urm-faint)}',
      '.urm .urm-pair-empty-layout{position:relative;z-index:1;display:flex;align-items:center;gap:24px}',
      '.urm .urm-pair-empty-art{flex:none;width:158px;height:118px;display:flex;align-items:center;justify-content:center;border-radius:16px;background:radial-gradient(circle at 50% 55%,var(--urm-hero-glow),transparent 70%)}',
      '.urm .urm-pair-empty-ill{display:block;width:100%;height:100%;object-fit:contain}',
      '.urm .urm-pair-empty-main{flex:1;min-width:0}',
      '.urm .urm-pair-loading{display:flex;align-items:center;gap:8px;margin-top:14px;font-size:13px;color:var(--urm-muted)}',
      '@media (max-width:640px){.urm .urm-pair-layout{grid-template-columns:1fr;justify-items:center;text-align:center;gap:16px}.urm .urm-pair-head{justify-content:center}.urm .urm-pair-code-wrap{display:flex;flex-direction:column;align-items:center}.urm .urm-code-boxes{justify-content:center}.urm .urm-pair-foot{text-align:center}.urm .urm-pair-empty-layout{flex-wrap:wrap;justify-content:center;text-align:center}.urm .urm-pair-empty-main{flex:1 1 100%}}',
      '.urm input[type=text],.urm input[type=tel],.urm input[type=number]{height:32px;font:inherit;font-size:13px;color:var(--urm-fg);background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:10px;padding:0 10px;outline:none}',
      '.urm input[type=text]:focus,.urm input[type=tel]:focus,.urm input[type=number]:focus{border-color:var(--urm-accent)}',
      '.urm input[type=number]{width:4.5em}',
      '.urm .urm-list{list-style:none;padding:0;margin:0;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-list li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--urm-line);align-items:center;flex-wrap:wrap;font-size:13px}',
      '.urm .urm-list li:first-child{border-top:none}',
      '.urm .urm-notice{border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:13px;line-height:20px;background:var(--urm-accent-soft);color:var(--urm-fg);word-break:break-all}',
      '.urm .urm-card .urm-notice{margin:14px 0 0}',
      // 连接成功提示条：单行横条，状态 + 地址 + 轻量操作
      '.urm .urm-connected-bar{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;padding:8px 10px 8px 14px;margin:0 0 14px;border:1px solid var(--urm-accent-line);border-radius:12px;background:var(--urm-accent-soft);font-size:13px;line-height:20px}',
      '.urm .urm-connected-bar-main{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 220px}',
      '.urm .urm-connected-bar-status{display:inline-flex;align-items:center;gap:5px;flex:none;color:var(--urm-ok);font-weight:600;white-space:nowrap}',
      '.urm .urm-connected-bar-url{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:500 12.5px/20px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--urm-muted)}',
      '.urm .urm-connected-bar-close:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-connected-bar-close{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;margin-left:2px;border:none;border-radius:50%;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-connected-bar-close:hover{background:var(--urm-surface);color:var(--urm-fg)}',
      '.urm .urm-download-notice{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}',
      '.urm .urm-download-notice .urm-row{margin-top:0}',
      '.urm .urm-notice.bad{background:var(--urm-bad-soft);color:var(--urm-bad)}.urm .urm-notice.warn{background:var(--urm-warn-soft);color:var(--urm-warn)}.urm .urm-notice.ok{background:var(--urm-ok-soft);color:var(--urm-ok)}',
      '.urm .urm-foot{display:flex;align-items:center;justify-content:space-between;gap:10px 24px;flex-wrap:wrap;margin:20px -36px 0;padding:14px 36px 0;border-top:1px solid var(--urm-line);color:var(--urm-muted);font-size:12px;line-height:18px}',
      '.urm .urm-foot-meta{white-space:normal;word-break:break-word}',
      '.urm .urm-foot-links{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px}',
      '.urm .urm-foot-link{display:inline-flex;align-items:center;gap:4px;color:var(--urm-accent);text-decoration:none;white-space:nowrap}',
      '.urm .urm-foot-link:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-banner{border:1px solid var(--urm-line);border-radius:14px;padding:14px 16px;margin:0 0 16px;background:var(--urm-surface);font-size:13px;line-height:20px;word-break:break-word}',
      '.urm .urm-banner.info{border-color:var(--urm-accent-line);background:var(--urm-accent-soft)}',
      '.urm .urm-banner.warn{border-color:var(--urm-warn);background:var(--urm-warn-soft)}',
      '.urm .urm-banner.bad{border-color:var(--urm-bad-line);background:var(--urm-bad-soft)}',
      '.urm .urm-banner h2{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;line-height:22px;margin:0 0 4px}',
      '.urm .urm-banner p{margin:0 0 6px}',
      '.urm .urm-banner .urm-muted{color:var(--urm-muted);font-size:12.5px;line-height:18px}',
      '.urm .urm-banner .urm-row{margin-top:10px}',
      '.urm .urm-banner code{font-family:var(--dsw-font-mono,ui-monospace,Menlo,monospace);font-size:12px}',
      '.urm .urm-banner .urm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}',
      '.urm .urm-update-banner{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;padding:10px 12px;margin:0 0 12px;border-radius:12px}',
      '.urm .urm-update-main{display:flex;align-items:flex-start;gap:8px;flex:1 1 320px;min-width:0}',
      '.urm .urm-update-icon{flex:none;display:inline-flex;margin-top:1px;color:var(--urm-accent)}',
      '.urm .urm-update-banner.bad .urm-update-icon{color:var(--urm-bad)}',
      '.urm .urm-update-copy{min-width:0}',
      '.urm .urm-update-title{font-size:13px;font-weight:600;line-height:19px;color:var(--urm-fg)}',
      '.urm .urm-update-meta{margin-top:1px;font-size:12px;line-height:17px;color:var(--urm-muted);word-break:break-word}',
      '.urm .urm-update-meta code{font-family:var(--dsw-font-mono,ui-monospace,Menlo,monospace);font-size:11.5px}',
      '.urm .urm-update-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}',
      '.urm .urm-update-actions .urm-btn{height:28px;padding:0 10px;border-radius:8px;font-size:12px;gap:4px}',
      '.urm .urm-update-actions .urm-btn svg{width:13px;height:13px}',
      '.urm .urm-guide{border-color:var(--urm-accent-line);background:var(--urm-accent-soft)}',
      '.urm .urm-guide h2{margin-top:6px}',
      '.urm .urm-guide-steps{margin:10px 0 0;padding-left:20px;color:var(--urm-fg);font-size:13px;line-height:22px}',
      '.urm .urm-guide-steps li+li{margin-top:4px}',
      '.urm .urm-guide-steps b{font-weight:600}',
      '.urm .urm-guide .urm-pill{height:24px;padding:0 10px;font-size:12px;background:var(--urm-surface);color:var(--urm-accent)}',
      '.urm .urm-confirm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.25));border-radius:16px;z-index:2}',
      '.urm .urm-confirm-box{background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:16px;box-shadow:var(--dsw-shadow-lv3,0 8px 24px rgba(0,0,0,.18));padding:20px 22px;max-width:380px;margin:16px}',
      '.urm .urm-confirm-box h2{font-size:16px;font-weight:600;margin:0 0 6px}',
      '.urm .urm-confirm-box .urm-row{justify-content:flex-end}',
      '.urm [hidden]{display:none!important}',
      // DSH 全局把圆角画成超椭圆（corner-shape），圆点、单选圈、胶囊按钮要和 DSH 自己的圆形控件一样改回正圆
      '.urm .urm-radio,.urm .urm-dot,.urm .urm-pill,.urm .urm-btn.urm-lg,.urm-trigger,.urm-trigger .urm-badge,.urm-close{corner-shape:round}',
      '@media (max-width:520px){.urm .urm-device{grid-template-columns:44px minmax(0,1fr);column-gap:14px}.urm .urm-tile{width:44px;height:44px;border-radius:12px}.urm .urm-card{padding:16px}}',
      // 侧栏入口与弹窗外壳（与参考插件和官方设置弹窗同一套几何与变量）
      '.urm-trigger{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:36px;border:none;border-radius:999px;padding:0;background:transparent;color:var(--dsw-alias-label-secondary,#656d76);cursor:pointer;transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease}',
      '.urm-trigger[data-wide=wide]{flex:1 1 auto;justify-content:flex-start;width:auto;min-width:0;border-radius:999px;gap:8px;padding:0 10px;color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger .urm-trigger-icons{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:none}',
      '.urm-trigger .urm-trigger-icons svg{flex:none}',
      '.urm-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger:active{background:var(--dsw-alias-interactive-bg-active,rgba(0,0,0,.08))}',
      '.urm-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2,#fff),0 0 0 4px var(--dsw-alias-brand-primary,#0969da)}',
      '.urm-trigger .urm-badge{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-success-primary,#1a7f37);box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa)}',
      '.urm-trigger .urm-badge.warn{background:var(--dsw-alias-state-warn-primary,#d97706)}',
      '.urm-trigger .urm-badge.update,.urm-trigger .urm-badge.bad{top:-2px;right:-4px;width:auto;height:16px;padding:0 5px;display:inline-flex;align-items:center;border-radius:999px;background:var(--dsw-alias-state-error-primary,#dc2626);color:#fff;font-size:10px;font-weight:600;line-height:16px;white-space:nowrap;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa);pointer-events:none}',
      '.urm-trigger[data-wide=wide] .urm-badge{left:39px;right:auto;top:8px}',
      '.urm-trigger[data-wide=wide] .urm-badge.update,.urm-trigger[data-wide=wide] .urm-badge.bad{left:auto;right:4px;top:3px;width:auto;height:16px;padding:0 5px;font-size:10px;line-height:16px;box-shadow:none}',
      '.urm-trigger .urm-label{font-size:14px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      // 展开态落到设置/头像那一行时的紧凑图标按钮（与 dsh-mobile-plugin 的底栏图标同尺寸）
      // 与 dsh-mobile-plugin 的 .dshm_footerGroup 同款外框，让同排两个入口视觉成组
      '.urm-footer-host{flex:none;display:inline-flex;align-items:center;gap:2px;padding:1px 2px;border:1px solid var(--dsw-alias-settings-card-stroke,rgba(0,0,0,.1));border-radius:var(--dsw-radius-md,10px)}',
      '.urm-trigger[data-wide=footer]{width:48px;height:28px;border-radius:var(--dsw-radius-sm,8px)}',
      '.urm-trigger[data-wide=footer] .urm-badge{top:1px;right:-2px;width:6px;height:6px;padding:0;min-width:0;box-shadow:none}',
      '.urm-trigger[data-wide=footer] .urm-badge.update{top:-5px;right:-4px;width:auto;height:13px;padding:0 4px;display:inline-flex;align-items:center;border-radius:999px;font-size:9px;font-weight:700;line-height:13px;letter-spacing:.01em;box-shadow:none}',
      '.urm-trigger[data-wide=footer] .urm-badge.bad{top:2px;right:0;width:6px;height:6px;padding:0;font-size:0;line-height:0}',
      '.urm-overlay{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center}',
      '.urm-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.3));backdrop-filter:var(--dsw-mask-blur,none)}',
      '.urm-panel{position:relative;z-index:1;display:flex;flex-direction:column;width:760px;max-width:calc(100vw - 48px);max-height:calc(100vh - 48px);border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:var(--dsw-shadow-lv3,0 16px 40px rgba(15,23,42,.18));color:var(--urm-fg)}',
      '.urm-head{display:flex;align-items:flex-start;gap:12px;padding:30px 36px 20px}',
      '.urm-titles{flex:1;min-width:0}',
      '.urm-head h1,.urm-standalone h1{margin:0;font-size:26px;font-weight:700;line-height:34px;letter-spacing:-.01em;color:var(--urm-fg)}',
      '.urm-head p,.urm-standalone .sub{margin:4px 0 0;color:var(--urm-muted);font-size:14px;line-height:22px;font-weight:400}',
      '.urm-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:none;border-radius:50%;padding:0;background:transparent;color:var(--urm-muted);cursor:pointer}',
      '.urm-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--urm-fg)}',
      '.urm-body{overflow:auto;padding:0 36px 28px}',
      '.urm-standalone{max-width:760px;margin:40px auto;padding:32px 32px 24px;border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px rgba(15,23,42,.06);color:var(--urm-fg)}',
      '.urm-standalone .sub{margin-bottom:22px}',
      '@media (max-width:720px){.urm .urm-actions-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media (max-width:520px){.urm-head{padding:20px 18px 14px}.urm-body{padding:0 18px 18px}.urm-standalone{margin:0;border-radius:0;padding:24px 16px}.urm .urm-actions-grid{grid-template-columns:1fr}.urm .urm-foot{flex-direction:column;align-items:flex-start;margin:20px -18px 0;padding:14px 18px 0}}',
      '.urm-standalone .urm-foot{margin:20px 0 0;padding:14px 0 0}',
      // 邀请分享海报弹窗
      '.urm-share-overlay{z-index:1001}',
      '.urm.urm-share-box{width:700px;outline:none;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;padding:22px 24px 24px;border-radius:20px;background:var(--urm-dialog-bg,#fff);border:1px solid var(--urm-line);box-shadow:var(--dsw-shadow-lv3,0 24px 64px rgba(15,23,42,.28));color:var(--urm-fg);box-sizing:border-box}',
      '.urm .urm-share-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}',
      '.urm .urm-share-head h2{margin:0;font-size:17px;font-weight:600;line-height:24px;letter-spacing:-.01em;color:var(--urm-fg)}',
      '.urm .urm-share-head p{margin:3px 0 0;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-share-close{flex:none;width:30px;height:30px;margin:-2px -4px 0 0;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:50%;background:transparent;color:var(--urm-muted);cursor:pointer}',
      '.urm .urm-share-close:hover{background:var(--urm-hover);color:var(--urm-fg)}',
      '.urm .urm-share-grid{display:grid;grid-template-columns:250px minmax(0,1fr);gap:22px;align-items:start}',
      '.urm .urm-share-poster{min-width:0}',
      '.urm .urm-poster-frame{width:100%;border-radius:16px;overflow:hidden;background:#0b0d11;line-height:0;box-shadow:0 18px 42px rgba(15,23,42,.26),0 0 0 1px rgba(15,23,42,.06)}',
      '.urm .urm-poster-frame canvas{display:block;width:100%;height:auto}',
      '.urm .urm-share-styles{margin-top:13px}',
      '.urm .urm-share-styles-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px}',
      '.urm .urm-share-styles-title{font-size:12px;font-weight:600;line-height:17px;color:var(--urm-fg)}',
      '.urm .urm-share-styles-meta{font-size:10.5px;line-height:15px;color:var(--urm-faint);font-variant-numeric:tabular-nums}',
      '.urm .urm-share-style-row{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 4px;margin:-2px -2px 0}',
      '.urm .urm-share-style{position:relative;flex:none;width:43px;height:64px;padding:0;border:1.5px solid var(--urm-line);border-radius:9px;overflow:hidden;background:var(--urm-surface);cursor:pointer;transition:border-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-share-style:hover{border-color:var(--urm-accent-line)}',
      '.urm .urm-share-style[aria-pressed=true]{border-color:var(--urm-accent);box-shadow:0 0 0 2px var(--urm-accent-soft)}',
      '.urm .urm-share-style img{display:block;width:100%;height:100%;object-fit:cover}',
      '.urm .urm-share-style-check{position:absolute;right:2px;top:2px;width:15px;height:15px;border-radius:50%;background:var(--urm-accent-fill);color:#fff;display:none;align-items:center;justify-content:center}',
      '.urm .urm-share-style[aria-pressed=true] .urm-share-style-check{display:inline-flex}',
      '.urm .urm-share-side{display:flex;flex-direction:column;gap:14px;min-width:0}',
      '.urm .urm-share-reward{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:12px;background:rgba(255,105,0,.07);border:1px solid rgba(255,105,0,.20)}',
      'body[data-ds-dark-theme] .urm .urm-share-reward{background:rgba(255,138,61,.10);border-color:rgba(255,138,61,.24)}',
      '.urm .urm-share-reward-icon{flex:none;width:28px;height:28px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(135deg,#ff9a52,#ff6900);box-shadow:0 4px 10px rgba(255,105,0,.24)}',
      '.urm .urm-share-reward-title{font-size:12.5px;font-weight:600;line-height:19px;color:var(--urm-fg)}',
      '.urm .urm-share-reward-title em{font-style:normal;color:#c2410c;font-variant-numeric:tabular-nums}',
      'body[data-ds-dark-theme] .urm .urm-share-reward-title em{color:#fdba74}',
      '.urm .urm-share-reward-sub{margin-top:2px;font-size:11.5px;line-height:17px;color:var(--urm-muted)}',
      '.urm .urm-share-field-label{display:block;margin-bottom:6px;font-size:12px;font-weight:600;line-height:17px;color:var(--urm-fg)}',
      '.urm .urm-share-linkbox{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px 8px 11px;border:1px solid var(--urm-line);border-radius:11px;background:var(--urm-surface)}',
      '.urm .urm-share-linkbox svg{flex:none;color:var(--urm-faint)}',
      '.urm .urm-share-link{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 12px/19px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--urm-fg);text-decoration:none}',
      '.urm .urm-share-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px}',
      '.urm .urm-share-btn{height:40px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--urm-line);border-radius:11px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,transform 80ms ease,filter 120ms ease}',
      '.urm .urm-share-btn:hover:not(:disabled){border-color:var(--urm-accent-line);background-image:linear-gradient(var(--urm-hover),var(--urm-hover))}',
      '.urm .urm-share-btn:active:not(:disabled){transform:translateY(1px)}',
      '.urm .urm-share-btn.primary{background:var(--urm-accent-fill);border-color:transparent;color:#fff;box-shadow:0 6px 14px rgba(37,99,235,.18)}',
      'body[data-ds-dark-theme] .urm .urm-share-btn.primary{box-shadow:0 6px 14px rgba(59,130,246,.22)}',
      '.urm .urm-share-btn.primary:hover:not(:disabled){background-image:none;filter:brightness(.94);border-color:transparent}',
      '.urm .urm-share-btn.ok{color:var(--urm-ok);border-color:rgba(22,163,74,.34)}',
      '.urm .urm-share-btn.primary.ok{color:#fff}',
      '.urm .urm-share-btn:disabled{opacity:.55;cursor:default}',
      '.urm .urm-share-textbtn{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;padding:1px 0;border:none;background:transparent;color:var(--urm-accent);font:inherit;font-size:12px;font-weight:500;line-height:18px;cursor:pointer;text-align:left}',
      '.urm .urm-share-textbtn:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-share-textbtn.ok{color:var(--urm-ok)}',
      '.urm .urm-share-notice{position:fixed;left:50%;bottom:28px;z-index:1002;max-width:calc(100vw - 40px);padding:8px 14px;border-radius:999px;background:rgba(15,23,42,.92);color:#fff;font-size:12.5px;line-height:18px;font-weight:500;box-shadow:0 10px 24px rgba(15,23,42,.25);opacity:0;pointer-events:none;transform:translate(-50%,8px);transition:opacity 180ms ease,transform 180ms ease;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-share-notice.show{opacity:1;transform:translate(-50%,0)}',
      '.urm .urm-share-notice.bad{background:var(--urm-bad-fill,#dc2626)}',
      '.urm .urm-share-loading{display:grid;grid-template-columns:250px minmax(0,1fr);gap:22px;align-items:start}',
      '.urm .urm-share-skeleton{border-radius:16px;background:var(--urm-hover);border:1px solid var(--urm-line);min-height:264px}',
      '.urm .urm-share-loading-side{display:flex;flex-direction:column;gap:12px}',
      '.urm .urm-share-loading-line{height:14px;border-radius:7px;background:var(--urm-hover)}',
      '.urm .urm-share-loading-line.w60{width:60%}',
      '.urm .urm-share-loading-line.w80{width:80%}',
      '.urm .urm-share-loading-status{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:12.5px;color:var(--urm-muted)}',
      '.urm .urm-share-spinner{width:14px;height:14px;border:2px solid var(--urm-line);border-top-color:var(--urm-accent);border-radius:50%;animation:urm-share-spin .8s linear infinite}',
      '@keyframes urm-share-spin{to{transform:rotate(360deg)}}',
      '.urm .urm-share-error{padding:20px 16px;border:1px dashed var(--urm-line);border-radius:14px;text-align:center;font-size:13px;line-height:20px;color:var(--urm-muted)}',
      '.urm .urm-share-error p{margin:0 0 10px;color:var(--urm-fg)}',
      '.urm .urm-share-error .urm-row{justify-content:center}',
      '.urm .urm-share-box :focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-share-close,.urm .urm-share-style-check{corner-shape:round}',
      // 下载客户端弹窗
      '.urm.urm-share-box.urm-download-box{width:600px}',
      '.urm .urm-download-section{margin-top:16px}',
      '.urm .urm-download-section:first-child{margin-top:0}',
      '.urm .urm-download-section h3{margin:0 0 8px;font-size:12.5px;font-weight:600;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-download-rec{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid var(--urm-accent-line);border-radius:14px;background:var(--urm-accent-soft)}',
      '.urm .urm-download-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--urm-surface);color:var(--urm-accent)}',
      '.urm .urm-download-item-text{flex:1;min-width:0;text-align:left}',
      '.urm .urm-download-item-text b{display:block;font-size:13.5px;font-weight:600;line-height:20px;color:var(--urm-fg)}',
      '.urm .urm-download-item-text span{display:block;margin-top:1px;font-size:12px;line-height:17px;color:var(--urm-muted)}',
      '.urm .urm-download-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '.urm .urm-download-item{display:flex;align-items:flex-start;gap:8px;padding:10px 10px 10px 12px;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-download-item .urm-download-icon{width:26px;height:26px;border-radius:8px;background:var(--urm-hover);color:var(--urm-muted)}',
      '.urm .urm-download-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}',
      '.urm .urm-download-item-top{display:flex;align-items:center;gap:6px;min-width:0}',
      '.urm .urm-download-item-title{flex:1;min-width:0;font-size:13px;font-weight:600;line-height:20px;color:var(--urm-fg);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-download-item-desc{display:block;font-size:11.5px;line-height:16px;color:var(--urm-muted);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-download-item.is-recommended{border-color:var(--urm-accent-line)}',
      '.urm .urm-download-btn{flex:none;height:34px;padding:0 14px;border-radius:999px;font-size:12.5px}',
      '.urm .urm-download-item .urm-download-btn{height:28px;padding:0 9px;gap:3px;font-size:12px}',
      '.urm .urm-download-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;padding-top:12px;border-top:1px solid var(--urm-line);font-size:12px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-download-fallback{color:var(--urm-accent);text-decoration:none;font-weight:500;white-space:nowrap}',
      '.urm .urm-download-fallback:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-download-box .urm-share-error{margin-top:4px}',
      '@media (max-width:640px){.urm.urm-share-box{padding:18px}.urm .urm-share-grid,.urm .urm-share-loading{grid-template-columns:1fr;gap:16px}.urm .urm-share-poster{max-width:240px;width:100%;margin:0 auto}}',
      '@media (max-width:520px){.urm .urm-download-rec{flex-wrap:wrap}.urm .urm-download-rec .urm-download-btn{margin-left:52px}.urm .urm-download-foot{flex-wrap:wrap}}',
      '@media (max-width:480px){.urm .urm-download-list{grid-template-columns:1fr}}',
      '@media (max-width:640px){.urm .urm-hero{flex-wrap:wrap;gap:14px;padding:18px}.urm .urm-hero-art{width:104px;height:86px}.urm .urm-hero-open{width:100%}}',
    ].join('\n')

    function ensureStyle() {
      if (typeof document === 'undefined') return
      var existing = document.getElementById(STYLE_ID)
      if (existing) {
        // 热更新时旧样式标签可能还在，内容有变化就刷新，避免沿用旧 CSS
        if (existing.textContent !== CSS) existing.textContent = CSS
        return
      }
      var tag = document.createElement('style')
      tag.id = STYLE_ID
      // 加载器卸载插件时会移除带自己 data-plugin 的样式
      tag.dataset.plugin = 'dsh-uumit-remote'
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    var TUNNEL_TONE = {
      online: 'ok',
      connecting: 'warn',
      offline: 'warn',
      revoked: 'bad',
      stopped: '',
    }
    var TIER_ORDER = ['private', 'granted', 'public', 'disabled']

    function el(tag, attrs) {
      var node = document.createElement(tag)
      var a = attrs || {}
      Object.keys(a).forEach(function (k) {
        var v = a[k]
        if (v === undefined || v === null || v === false) return
        if (k === 'text') node.textContent = v
        else if (k === 'class') node.className = v
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v)
        else if (v === true) node.setAttribute(k, '')
        else node.setAttribute(k, v)
      })
      for (var i = 2; i < arguments.length; i++) {
        var c = arguments[i]
        if (c === null || c === undefined || c === false) continue
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)
      }
      return node
    }

    var SVG_NS = 'http://www.w3.org/2000/svg'
    var ICONS = {
      refresh: ['M20 11a8 8 0 0 0-14.6-4.5', 'M5 3.5v4h4', 'M4 13a8 8 0 0 0 14.6 4.5', 'M19 20.5v-4h-4'],
      copy: ['M9.5 9h9a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 8 19.5v-9A1.5 1.5 0 0 1 9.5 9Z', 'M16 9V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8'],
      laptop: ['M5.5 5h13A1.5 1.5 0 0 1 20 6.5V15H4V6.5A1.5 1.5 0 0 1 5.5 5Z', 'M2.5 18.5h19'],
      globe: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M3 12h18', 'M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9', 'M12 3c-2.4 2.6-3.6 5.6-3.6 9s1.2 6.4 3.6 9'],
      external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10'],
      warning: ['M12 3.5 21 20H3L12 3.5Z', 'M12 9.5v5.5', 'M12 17.8h.01'],
      update: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M4.5 19.5h15'],
      edit: ['M4 20h4L18.5 9.5a2.121 2.121 0 0 0-3-3L5 17v3Z', 'M13.5 6.5l4 4'],
      users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
      help: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.2-1.7 2.7', 'M12 17.2h.01'],
      info: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M12 11v5', 'M12 7.5h.01'],
      close: ['M6 6l12 12', 'M18 6 6 18'],
      download: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M4.5 19.5h15'],
      monitor: ['M4 5h16a1 1 0 0 1 1 1v10H3V6a1 1 0 0 1 1-1Z', 'M8 20h8', 'M12 16v4'],
      terminal: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z', 'M7 9l3 3-3 3', 'M12.5 15H17'],
      cpu: ['M6 6h12v12H6z', 'M9 9h6v6H9z', 'M9 3v3', 'M15 3v3', 'M9 18v3', 'M15 18v3', 'M3 9h3', 'M3 15h3', 'M18 9h3', 'M18 15h3'],
      box: ['M12 3l9 4.5v9L12 21l-9-4.5v-9L12 3Z', 'M3 7.5l9 4.5 9-4.5', 'M12 12v9'],
      chevron: ['M9 6l6 6-6 6'],
      link: ['M9.5 14.5l5-5', 'M11.5 7.5l1.8-1.8a3.5 3.5 0 0 1 5 5l-1.8 1.8', 'M12.5 16.5l-1.8 1.8a3.5 3.5 0 0 1-5-5l1.8-1.8'],
      text: ['M5 7h14', 'M5 12h14', 'M5 17h8'],
      gift: ['M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9Z', 'M3 5.5h18V9H3z', 'M12 5.5V20', 'M12 5.5C10.5 2.5 6.5 3.2 8.2 5.5', 'M12 5.5c1.5-3 5.5-2.3 3.8 0'],
      check: ['M5 12.5l4.2 4.2L19 7'],
    }

    // 平台品牌图标：来自 Iconify MDI（Pictogrammers Free License），使用填充路径渲染
    var FILLED_ICONS = {
      apple: ['M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47c-1.34.03-1.77-.79-3.29-.79c-1.53 0-2 .77-3.27.82c-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51c1.28-.02 2.5.87 3.29.87c.78 0 2.26-1.07 3.81-.91c.65.03 2.47.26 3.64 1.98c-.09.06-2.17 1.28-2.15 3.81c.03 3.02 2.65 4.03 2.68 4.04c-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5c.13 1.17-.34 2.35-1.04 3.19c-.69.85-1.83 1.51-2.95 1.42c-.15-1.15.41-2.35 1.05-3.11'],
      windows: ['M3 12V6.75l6-1.32v6.48zm17-9v8.75l-10 .15V5.21zM3 13l6 .09v6.81l-6-1.15zm17 .25V22l-10-1.91V13.1z'],
      linux: ['M14.62 8.35c-.42.28-1.75 1.04-1.95 1.19c-.39.31-.75.29-1.14-.01c-.2-.16-1.53-.92-1.95-1.19c-.48-.31-.45-.7.08-.92c1.64-.69 3.28-.64 4.91.03c.49.21.51.6.05.9m7.22 7.28c-.93-2.09-2.2-3.99-3.84-5.66a4.3 4.3 0 0 1-1.06-1.88c-.1-.33-.17-.67-.24-1.01c-.2-.88-.29-1.78-.7-2.61c-.73-1.58-2-2.4-3.84-2.47c-1.81.05-3.16.81-3.95 2.4c-.21.43-.36.88-.46 1.34c-.17.76-.32 1.55-.5 2.32c-.15.65-.45 1.21-.96 1.71c-1.61 1.57-2.9 3.37-3.88 5.35c-.14.29-.28.58-.37.88c-.19.66.29 1.12.99.96c.44-.09.88-.18 1.3-.31c.41-.15.57-.05.67.35c.65 2.15 2.07 3.66 4.24 4.5c4.12 1.56 8.93-.66 9.97-4.58c.07-.27.17-.37.47-.27c.46.14.93.24 1.4.35c.49.09.85-.16.92-.64c.03-.26-.06-.49-.16-.73'],
      docker: ['M21.81 10.25c-.06-.04-.56-.43-1.64-.43c-.28 0-.56.03-.84.08c-.21-1.4-1.38-2.11-1.43-2.14l-.29-.17l-.18.27c-.24.36-.43.77-.51 1.19c-.2.8-.08 1.56.33 2.21c-.49.28-1.29.35-1.46.35H2.62c-.34 0-.62.28-.62.63c0 1.15.18 2.3.58 3.38c.45 1.19 1.13 2.07 2 2.61c.98.6 2.59.94 4.42.94c.79 0 1.61-.07 2.42-.22c1.12-.2 2.2-.59 3.19-1.16A8.3 8.3 0 0 0 16.78 16c1.05-1.17 1.67-2.5 2.12-3.65h.19c1.14 0 1.85-.46 2.24-.85c.26-.24.45-.53.59-.87l.08-.24zm-17.96.99h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H3.85c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.43 0h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H6.28c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.47 0h1.75c.1 0 .17-.07.17-.16V9.5c0-.08-.06-.16-.17-.16H8.75c-.08 0-.15.07-.15.16v1.58c0 .09.06.16.15.16m2.44 0h1.77c.08 0 .15-.07.15-.16V9.5c0-.08-.06-.16-.15-.16h-1.77c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16M6.28 9h1.76c.08 0 .16-.09.16-.18V7.25c0-.09-.07-.16-.16-.16H6.28c-.09 0-.16.06-.16.16v1.57c.01.09.07.18.16.18m2.47 0h1.75c.1 0 .17-.09.17-.18V7.25c0-.09-.06-.16-.17-.16H8.75c-.08 0-.15.06-.15.16v1.57c0 .09.06.18.15.18m2.44 0h1.77c.08 0 .15-.09.15-.18V7.25c0-.09-.07-.16-.15-.16h-1.77c-.08 0-.15.06-.15.16v1.57c0 .09.07.18.15.18m0-2.28h1.77c.08 0 .15-.07.15-.16V5c0-.1-.07-.17-.15-.17h-1.77c-.08 0-.15.06-.15.17v1.56c0 .08.07.16.15.16m2.46 4.52h1.76c.09 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16h-1.76c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16'],
    }

    function icon(name, size, cls) {
      var svg = document.createElementNS(SVG_NS, 'svg')
      var filled = Object.prototype.hasOwnProperty.call(FILLED_ICONS, name)
      var paths = filled ? FILLED_ICONS[name] : ICONS[name] || []
      var attrs = filled
        ? { width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }
        : { width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
      Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, String(attrs[k])) })
      if (cls) svg.setAttribute('class', cls)
      paths.forEach(function (d) {
        var path = document.createElementNS(SVG_NS, 'path')
        path.setAttribute('d', d)
        svg.appendChild(path)
      })
      return svg
    }

    /** 连接码：优先 user_code（与客户端、网页一致），只保留字母数字；没有时退回 confirm_code。 */
    function pairingCode(p) {
      var raw = String((p && (p.user_code || p.confirm_code)) || '')
      return raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
    }

    var PLUGIN_NAME = 'dsh-uumit-remote'
    // 面板底部链接：关于插件（落地页）与官网
    var PLATFORM_LANDING_URL = 'https://uumit.com/dsh-remote/'
    var SITE_HOME_URL = 'https://uumit.com/'
    var GITHUB_URL = 'https://github.com/uumit-ai/dsh-uumit-remote'
    var UPDATE_DISMISS_KEY = 'uumit-remote.update-dismissed'
    var ONBOARDING_KEY = 'uumit-remote.onboarding-v2'
    var CONNECTED_GUIDE_KEY = 'uumit-remote.connected-guide-v1'
    var STATUS_POLL_MS = 30000
    var DOWNLOAD_FALLBACK_URL = 'https://uumit.com/download/'
    var DOWNLOAD_PLATFORMS = ['macos', 'macos_intel', 'windows', 'linux', 'linux_arm64', 'docker']
    var DOWNLOAD_PLATFORM_ICONS = {
      macos: 'apple',
      macos_intel: 'apple',
      windows: 'windows',
      linux: 'linux',
      linux_arm64: 'linux',
      docker: 'docker',
    }
    var VERSION_CHECK_TTL_MS = 6 * 60 * 60 * 1000
    var VERSION_CHECK_RETRY_MS = 30 * 60 * 1000
    // 首次使用引导的两步说明（面板引导卡片与插件启用引导共用）
    var GUIDE_STEPS = [
      ['guide.step1.title', 'guide.step1.body'],
      ['guide.step2.title', 'guide.step2.body'],
    ]
    var memoryPrefs = {}
    function readPref(key) {
      try {
        if (window.localStorage) {
          var stored = window.localStorage.getItem(key)
          if (stored !== null && stored !== undefined && String(stored) !== '') return String(stored)
        }
      } catch (e) {}
      try {
        var m = new RegExp('(?:^|; )' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)').exec(document.cookie || '')
        if (m && m[1]) return decodeURIComponent(m[1])
      } catch (e) {}
      return memoryPrefs[key] || ''
    }

    function writePref(key, value) {
      memoryPrefs[key] = String(value)
      try {
        if (window.localStorage) {
          window.localStorage.setItem(key, String(value))
          return
        }
      } catch (e) {}
      try {
        document.cookie = key + '=' + encodeURIComponent(String(value)) + '; path=/; max-age=2592000; SameSite=Strict'
      } catch (e) {}
    }

    function readDismiss() {
      return readPref(UPDATE_DISMISS_KEY)
    }

    function writeDismiss(value) {
      writePref(UPDATE_DISMISS_KEY, value)
    }

    function hasSeenOnboarding() {
      return readPref(ONBOARDING_KEY) === '1'
    }

    function markOnboardingSeen() {
      writePref(ONBOARDING_KEY, '1')
    }

    function shouldAutoOpenOnboarding(status) {
      if (!status || status.state !== 'unpaired') return false
      if (status.compat && status.compat.level && status.compat.level !== 'ok') return false
      return !hasSeenOnboarding()
    }

    function hasSeenConnectedGuide() {
      return readPref(CONNECTED_GUIDE_KEY) === '1'
    }

    function markConnectedGuideSeen() {
      writePref(CONNECTED_GUIDE_KEY, '1')
    }

    function updateFingerprint(s) {
      var u = s && s.update
      if (!u) return ''
      return [s.host_kind || '', s.dsh_version || '', s.plugin_version || '', u.state || '', u.target_version || u.latest || ''].join('|')
    }

    /**
     * 把 DSH 插件管理器的版本列表转成面板/角标使用的更新信息。
     * 选版本规则与 DSH 插件页一致：只提示可安装、未被弃用、非预发布的稳定版本。
     */
    function pluginUpdateFromVersionList(list, currentVersion) {
      if (!list || list.status !== 'listed' || !Array.isArray(list.versions)) return null
      var candidate = null
      for (var i = 0; i < list.versions.length; i++) {
        var v = list.versions[i]
        if (!v || !v.bundle || v.incompatible != null || v.deprecated != null || v.prerelease) continue
        candidate = v
        break
      }
      if (!candidate || !candidate.version) return null
      return {
        state: 'update_available',
        current: list.installed || currentVersion || null,
        latest: candidate.version,
        latest_compatible: candidate.version,
        min_supported: null,
        target_version: candidate.version,
        host_kind: null,
        message: null,
        changelog_url: null,
        command: null,
        published_at: typeof candidate.publishedAt === 'string' ? candidate.publishedAt : null,
        wait_seconds: 0,
      }
    }

    /**
     * 把 DSH 插件管理器 updateBundle 的应答收敛成面板要展示的结果：
     * applied=新版已就地生效；restart=已装好但需重启；error/restored/broken/cancelled=失败。
     * 形状对齐 @deepseek-ai/dsh-plugin-manager 的 PluginUpdateResult，旧宿主缺字段时按失败处理。
     */
    function normalizeUpdateOutcome(answer, target) {
      var version = target || ''
      function reasonOf(error) {
        if (!error) return ''
        var value = error.diagnostic || error.message || error.code || ''
        return String(value || '').trim()
      }
      if (!answer || answer.ok !== true) {
        return { kind: 'error', version: version, reason: reasonOf(answer && answer.error) }
      }
      var value = answer.value && typeof answer.value === 'object' ? answer.value : {}
      var result = value.result && typeof value.result === 'object' ? value.result : {}
      var to = value.to || version
      var from = value.from || ''
      var application = result.application || ''
      if (application === 'applied') return { kind: 'applied', version: to }
      if (application === 'restart-required' || application === 'overridden') {
        return { kind: 'restart', version: to, restartReason: result.restartReason || '' }
      }
      if (application === 'cancelled') return { kind: 'cancelled', version: from || version }
      var reason = reasonOf(result.error)
      var pendingBuilds = Array.isArray(result.pendingBuilds) ? result.pendingBuilds : []
      var restore = value.restore && typeof value.restore === 'object' ? value.restore : null
      if (value.step === 'install' && restore) {
        var restored = restore.application !== 'failed' && restore.application !== 'cancelled'
        if (restored) return { kind: 'restored', version: restore.version || from, target: to, reason: reason }
        return { kind: 'broken', version: from, target: to, reason: reason }
      }
      return { kind: 'error', version: from || version, target: to, reason: reason, pendingBuilds: pendingBuilds }
    }

    // 平台下发的更新/兼容提示优先；平台未配置时用 DSH 插件管理器自带版本检查兜底。
    function mergeStatusUpdate(status, localUpdate) {
      if (!status) return status
      var platform = status.update
      if (platform && (platform.state === 'update_required' || platform.state === 'unsupported' || platform.state === 'update_available')) return status
      if (localUpdate && localUpdate.state === 'update_available') {
        var merged = {}
        for (var k in status) if (Object.prototype.hasOwnProperty.call(status, k)) merged[k] = status[k]
        merged.update = localUpdate
        return merged
      }
      return status
    }

    function entryPresentation(status, localUpdate, t) {
      var s = mergeStatusUpdate(status, localUpdate)
      var c = s && s.compat
      if (c && c.level && c.level !== 'ok') return { tone: 'bad', title: tOr(t, 'entry.title.needUpdate') }
      if (s && s.update && (s.update.state === 'update_required' || s.update.state === 'unsupported')) return { tone: 'bad', title: tOr(t, 'entry.title.needUpdate') }
      if (s && s.update && s.update.state === 'update_available') {
        if (readDismiss() !== updateFingerprint(s)) return { tone: 'update', title: tOr(t, 'entry.title.update') }
      } else if (s && s.state === 'paired' && s.tunnel && s.tunnel.state === 'online' && s.service && s.service.tier !== 'disabled') {
        return { tone: 'ok', title: tOr(t, 'entry.title.online') }
      }
      return { tone: '', title: tOr(t, 'entry.title.base') }
    }

    function badgeLabel(tone, t) {
      if (tone === 'update') return tOr(t, 'entry.badge.update')
      if (tone === 'bad') return tOr(t, 'entry.badge.bad')
      return ''
    }

    /** 自动检查更新：优先问 DSH 插件管理器的远程版本清单，带内存缓存与失败退避。 */
    function createUpdateProbe() {
      var fetcher = null
      var updateRunner = null
      var cached = null
      var lastChecked = 0
      var inflight = null
      var listeners = []
      var progressListeners = []
      function notify() {
        listeners.slice().forEach(function (fn) {
          try { fn() } catch (e) {}
        })
      }
      function notifyProgress(progress) {
        progressListeners.slice().forEach(function (fn) {
          try { fn(progress) } catch (e) {}
        })
      }
      function run() {
        if (!fetcher) return Promise.resolve(null)
        var p
        try {
          p = fetcher()
        } catch (e) {
          p = null
        }
        return Promise.resolve(p).then(function (answer) {
          if (!answer || !answer.ok) return null
          return pluginUpdateFromVersionList(answer.value)
        }, function () { return null })
      }
      return {
        setFetcher: function (fn) {
          fetcher = fn
          cached = null
          lastChecked = 0
          inflight = null
          notify()
        },
        subscribe: function (fn) {
          listeners.push(fn)
          return function () {
            var i = listeners.indexOf(fn)
            if (i >= 0) listeners.splice(i, 1)
          }
        },
        subscribeUpdateProgress: function (fn) {
          if (typeof fn !== 'function') return function () {}
          progressListeners.push(fn)
          return function () {
            var i = progressListeners.indexOf(fn)
            if (i >= 0) progressListeners.splice(i, 1)
          }
        },
        notifyUpdateProgress: notifyProgress,
        setUpdateRunner: function (fn) {
          updateRunner = typeof fn === 'function' ? fn : null
          notify()
        },
        canUpdate: function () {
          return typeof updateRunner === 'function'
        },
        applyUpdate: function (version, requestId) {
          if (typeof updateRunner !== 'function') return Promise.reject(new Error('update_unavailable'))
          var options = {}
          if (requestId) options.requestId = requestId
          return Promise.resolve().then(function () { return updateRunner(version, options) })
        },
        invalidate: function () {
          cached = null
          lastChecked = 0
          inflight = null
        },
        check: function () {
          if (!fetcher) return Promise.resolve(null)
          if (inflight) return inflight
          var now = Date.now()
          if (lastChecked && now - lastChecked < (cached ? VERSION_CHECK_TTL_MS : VERSION_CHECK_RETRY_MS)) return Promise.resolve(cached)
          inflight = run().then(function (u) {
            cached = u
            lastChecked = Date.now()
            inflight = null
            return u
          }, function () {
            cached = null
            lastChecked = Date.now()
            inflight = null
            return null
          })
          return inflight
        },
      }
    }

    function diagnosticsText(s) {
      var c = s.compat || {}
      var u = s.update || {}
      var lines = [
        'plugin=' + (s.plugin_version || ''),
        'host=' + (s.host_kind || c.host_kind || 'unknown'),
        'dsh=' + (s.dsh_version || c.dsh_version || 'unknown'),
        'node=' + (s.node_version || c.node_version || 'unknown'),
        'compat=' + (c.level || 'unknown') + (c.reason ? ' / ' + c.reason : ''),
        'missing=' + ((c.missing || []).join(', ') || '-'),
        'update=' + (u.state || 'unknown') + (u.target_version ? ' -> ' + u.target_version : ''),
      ]
      if (s.last_error && s.last_error.error_code) lines.push('last_error=' + s.last_error.error_code)
      return lines.join('\n')
    }

    function hostLabel(kind, t) {
      return kind === 'desktop' ? tOr(t, 'host.desktop') : kind === 'web' ? tOr(t, 'host.web') : tOr(t, 'host.current')
    }

    function updateInstruction(s) {
      var u = s.update || {}
      if (u.command) return String(u.command).split('@uumit-ai/dsh-uumit-remote').join(PLUGIN_NAME)
      if ((s.host_kind || '') === 'desktop') return ''
      var target = u.target_version || u.latest || ''
      return 'dsh plugin --profile web add ' + PLUGIN_NAME + (target ? '@' + target : '@beta')
    }

    function errorText(err, t) {
      if (!err) return ''
      var code = err.error_code
      if (code && String(code).indexOf('HTTP_') === 0) return tOr(t, 'error.http', { status: String(code).slice(5) })
      if (code) {
        var key = 'error.' + code
        var localized = tOr(t, key)
        if (localized !== key) return localized
      }
      return err.message || tOr(t, 'error.generic')
    }

    function pageLocale() {
      try {
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return document.documentElement.lang
      } catch (e) {}
      try {
        if (typeof navigator !== 'undefined') return navigator.language || (navigator.languages && navigator.languages[0]) || ''
      } catch (e) {}
      return ''
    }

    function api(method, path, body, operation) {
      var opts = { method: method, headers: { accept: 'application/json' }, credentials: 'same-origin' }
      if (operation && operation.keepalive) opts.keepalive = true
      if (operation && operation.session) {
        opts.headers['x-uumit-journey'] = 'dsh.' + operation.session + '.' + operation.id
        opts.headers['x-trace-id'] = operation.trace
      }
      var lang = pageLocale()
      if (lang) opts.headers['x-uumit-locale'] = String(lang)
      if (method === 'POST') {
        opts.headers['content-type'] = 'application/json'
        opts.headers['x-uumit-remote-ui'] = '1'
        opts.body = JSON.stringify(body || {})
      }
      return fetch(API + path, opts).then(function (r) {
        return r.json().catch(function () {
          return { ok: false, error: { error_code: 'HTTP_' + r.status, message: 'HTTP ' + r.status } }
        })
      }, function () {
        return { ok: false, error: { error_code: 'NETWORK_UNAVAILABLE', message: '' } }
      })
    }

    // 会话由本机插件生成，绑定前匿名；解绑后丢弃未发送的事件。
    function panelJourney(entry, panelEntry) {
      var enabled = false, device = '', session = '', page = '', view = '', seq = 0
      var queue = [], timer = null, generation = 0, busy = false, failures = 0
      var click = null, pairing = null, tunnel = '', service = '', statusError = false
      function usable() {
        return typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function'
      }
      function clear() {
        generation++
        enabled = busy = statusError = false
        session = page = view = tunnel = service = ''
        seq = failures = 0
        click = pairing = null
        queue = []
        clearTimeout(timer)
        timer = null
      }
      function allowed() {
        return enabled && usable()
      }
      function attach(status) {
        device = status && status.device ? String(status.device.device_id || '') : ''
        var usage = status && status.usage
        var next = usage && usage.session_id || ''
        if (next === session) {
          if (!next) entry = null
          return
        }
        clear()
        enabled = !!next && usable()
        session = next
        if (!enabled) entry = null
      }
      function fresh(action) {
        if (!allowed() || !session) return null
        if (!view) view = crypto.randomUUID()
        return { session: session, view: view, page: page, action: action, id: crypto.randomUUID(), trace: crypto.randomUUID() }
      }
      function schedule() {
        if (timer || busy || !queue.length || !allowed()) return
        timer = setTimeout(flush, failures ? 30000 : 1000)
      }
      function flush() {
        clearTimeout(timer)
        timer = null
        if (busy || !queue.length || !allowed()) return
        var epoch = generation
        // 按事件发生时的归属分批。同一面板在配对后重试匿名批次也不能使用新凭证。
        var owner = queue[0].owner, count = 1
        while (count < 20 && count < queue.length && queue[count].owner === owner) count++
        var batch = queue.splice(0, count)
        var events = batch.map(function (row) { return row.item })
        busy = true
        api('POST', '/client-events', { journey: true, device_id: owner, events: events }, { keepalive: true }).then(function (res) {
          if (generation !== epoch) return
          busy = false
          if (!res.ok && res.error && res.error.error_code === 'NETWORK_UNAVAILABLE' && ++failures <= 2) {
            queue = batch.concat(queue).slice(0, 100)
          } else failures = 0
          schedule()
        })
      }
      function emit(op, stage, result, reason, details) {
        if (!op || !allowed() || op.session !== session || !op.page) return
        var item = {
          event: stage === 'visible' ? 'dsh.page_view' : stage === 'click' || stage === 'focus' ? 'dsh.action' : 'dsh.result',
          event_id: crypto.randomUUID(), session_id: session, occurred_at: new Date().toISOString(), page: op.page,
          properties: {
            consent: true, page_view_id: op.view, action_id: op.id, trace_id: op.trace,
            action: op.action, stage: stage, result: result, reason: reason || 'none', sequence: ++seq,
            entry: panelEntry(), platform: details && details.platform,
            duration_ms: details && details.duration_ms, method: details && details.method,
          },
        }
        queue.push({ owner: device, item: item })
        if (queue.length > 100) queue.shift()
        schedule()
      }
      function show(name) {
        if (!allowed() || !name || page === name) return
        page = name
        view = crypto.randomUUID()
        if (entry) {
          // 首次安装自动展开和主动点击分开；当前面板里刚同意时不回填之前的入口。
          emit(fresh(entry), 'click', 'requested')
          entry = null
        }
        emit(fresh('panel'), 'visible', 'shown')
      }
      function bind(node) {
        // 每个表单字段在本次挂载首次获得焦点时记录一次，不访问输入值。
        node.addEventListener('focusin', function (event) {
          if (!allowed() || !event.target || !event.target.getAttribute) return
          var field = event.target.getAttribute('data-j-field')
          if (!field) return
          event.target.removeAttribute('data-j-field')
          emit(fresh(field), 'focus', 'shown')
        })
        node.addEventListener('click', function (event) {
          if (!allowed() || !event.target || !event.target.closest) return
          var target = event.target.closest('[data-j-id]')
          if (!target || !node.contains(target)) return
          var current = fresh(target.getAttribute('data-j-id'))
          if (!current) return
          click = current
          emit(current, 'click', 'requested', 'none', { platform: target.getAttribute('data-j-platform') })
          if (current.action === 'pair_open' || current.action === 'pair_refresh' || current.action === 'pair_start') pairing = current
          // 点击处理器需要在本次事件分派内取快照；网络回调不得使用后来的点击。
          setTimeout(function () { if (click === current) click = null }, 0)
        }, true)
      }
      function response(op, r) {
        var code = r.error && r.error.error_code
        var reason = ({
          NETWORK_UNAVAILABLE: 'network', VALIDATION_FAILED: 'invalid', PAIR_CODE_INVALID: 'invalid',
          PAIR_CODE_EXPIRED: 'expired', FEATURE_REQUIRED: 'feature', VERIFICATION_REQUIRED: 'verification',
          RATE_LIMITED: 'rate_limited', FORBIDDEN: 'rejected', LOCAL_OWNER_REQUIRED: 'rejected',
          SERVICE_NOT_REGISTERED: 'unavailable', ALREADY_PAIRED: 'conflict',
        })[code]
        var result = r.ok ? 'success' : 'failed'
        if (r.ok && op && op.action === 'member_search' && r.data) {
          result = r.data.is_self ? 'self' : r.data.found && r.data.person ? 'found' : 'empty'
        }
        emit(op, 'response', result, r.ok ? 'none' : reason || 'other')
      }
      function observe(s) {
        if (!allowed() || !s) return
        if (statusError) {
          emit(fresh('status'), 'response', 'success')
          statusError = false
        }
        if (s.state === 'pairing' && !pairing) {
          pairing = fresh('pair_complete')
          emit(pairing, 'device', 'pending')
        }
        if (s.state === 'unpaired' && pairing && s.last_error) {
          var expired = s.last_error.error_code === 'PAIRING_EXPIRED'
          var denied = s.last_error.error_code === 'PAIRING_DENIED'
          emit(pairing, 'device', expired ? 'timeout' : 'failed', expired ? 'expired' : denied ? 'rejected' : 'other')
          pairing = null
        }
        if (s.state !== 'paired') return
        if (pairing) {
          emit(pairing, 'device', 'success')
          pairing = null
        }
        var nextTunnel = s.tunnel && s.tunnel.state
        if (nextTunnel && nextTunnel !== tunnel) {
          tunnel = nextTunnel
          var transport = ['connecting', 'online', 'offline'].indexOf(tunnel) >= 0 ? tunnel : tunnel === 'stopped' ? 'disabled' : 'unknown'
          var cause = { network_unavailable: 'network', revoked: 'rejected', server_unavailable: 'unavailable' }[s.tunnel.reason]
          emit(fresh('tunnel'), 'transport', transport, cause || 'none')
        }
        var nextService = !s.service ? 'unavailable' : s.paused ? 'paused' : s.service.tier === 'disabled' ? 'disabled' : s.service.status === 'active' ? 'active' : 'pending'
        if (service !== nextService) {
          service = nextService
          emit(fresh('service'), 'access', service)
        }
      }
      return {
        allowed: allowed, bind: bind, attach: attach,
        flush: flush, clear: clear, show: show, emit: emit, observe: observe, response: response,
        confirmed: function (op, answer) {
          emit(op, 'confirmation', answer ? 'success' : 'cancelled')
          if (answer && op && op.session === session) {
            click = op
            setTimeout(function () { if (click === op) click = null }, 0)
          }
        },
        operation: function (fallback) { return allowed() ? click || fresh(fallback) : null },
        statusFailed: function (r) {
          if (allowed() && !statusError) { statusError = true; response(fresh('status'), r) }
        },
      }
    }

    /** 生成邀请好友注册 UUMit 的分享文案；链接需由平台返回（带个人邀请码与分享归因）。 */
    function shareInviteText(invite, t) {
      var url = invite && invite.invite_url ? String(invite.invite_url) : ''
      if (!url) return ''
      var reward = invite && invite.reward
      var amount = reward && reward.enabled ? Number(reward.invitee_amount_ut || 0) : 0
      var head = tOr(t, 'invite.head')
      if (amount > 0) {
        return head + tOr(t, 'invite.withReward', { amount: reward.invitee_amount_ut, url: url })
      }
      return head + tOr(t, 'invite.plain', { url: url })
    }

    // --- 邀请分享海报：Canvas 绘制，版式对齐 Web3.0 InvitePosterDialog（1080×1140） ---
    var POSTER_WIDTH = 1080
    var POSTER_HEIGHT = 1140
    var POSTER_PADDING = 96
    var POSTER_CONTENT_WIDTH = POSTER_WIDTH - POSTER_PADDING * 2
    var POSTER_FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif'
    var POSTER_QR_SIZE = 320
    var POSTER_QR_PADDING = 16
    var POSTER_QR_BOX_X = POSTER_WIDTH - POSTER_PADDING - (POSTER_QR_SIZE + POSTER_QR_PADDING * 2)
    var POSTER_QR_BOX_Y = POSTER_HEIGHT - POSTER_PADDING - (POSTER_QR_SIZE + POSTER_QR_PADDING * 2)
    var POSTER_COLORS = {
      bgTop: '#0B0D11',
      bgBottom: '#17110D',
      brand: '#FF6900',
      warm: '#FFB27A',
      white: '#FFFFFF',
      divider: 'rgba(255,255,255,0.08)',
    }

    function posterRoundedRect(ctx, x, y, width, height, radius) {
      var r = Math.min(radius, width / 2, height / 2)
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + width - r, y)
      ctx.quadraticCurveTo(x + width, y, x + width, y + r)
      ctx.lineTo(x + width, y + height - r)
      ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
      ctx.lineTo(x + r, y + height)
      ctx.quadraticCurveTo(x, y + height, x, y + height - r)
      ctx.lineTo(x, y + r)
      ctx.quadraticCurveTo(x, y, x + r, y)
      ctx.closePath()
    }

    function posterFitFont(ctx, text, maxWidth, startSize, minSize, weight) {
      var size = startSize
      var w = weight || '700'
      ctx.font = w + ' ' + size + 'px ' + POSTER_FONT
      while (size > minSize && ctx.measureText(text).width > maxWidth) {
        size -= 2
        ctx.font = w + ' ' + size + 'px ' + POSTER_FONT
      }
      return size
    }

    function posterPaintBackground(ctx, image, background) {
      if (image) {
        // 等比裁切铺满
        var scale = Math.max(POSTER_WIDTH / image.width, POSTER_HEIGHT / image.height)
        var drawWidth = image.width * scale
        var drawHeight = image.height * scale
        ctx.drawImage(image, (POSTER_WIDTH - drawWidth) / 2, (POSTER_HEIGHT - drawHeight) / 2, drawWidth, drawHeight)
      } else {
        var gradient = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT)
        gradient.addColorStop(0, POSTER_COLORS.bgTop)
        gradient.addColorStop(1, POSTER_COLORS.bgBottom)
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
        var glow = ctx.createRadialGradient(920, 220, 0, 920, 220, 360)
        glow.addColorStop(0, 'rgba(255,105,0,0.20)')
        glow.addColorStop(1, 'rgba(255,105,0,0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, POSTER_WIDTH, 700)
      }
      var scrim = background && typeof background.scrim === 'number' ? background.scrim : 0
      if (scrim > 0) {
        ctx.fillStyle = 'rgba(0,0,0,' + scrim + ')'
        ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
      }
    }

    /** 文字区柔光：深色底图压暗、浅色底图提亮，不出现卡片边界。 */
    function posterPaintTextGlow(ctx, background) {
      var light = !!(background && background.glow === 'light')
      var rgb = light ? '255,255,255' : '0,0,0'
      var strength = 0.62
      var side = ctx.createLinearGradient(0, 0, POSTER_WIDTH * 0.62, POSTER_HEIGHT * 0.7)
      side.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
      side.addColorStop(0.42, 'rgba(' + rgb + ',' + (strength * 0.5) + ')')
      side.addColorStop(1, 'rgba(' + rgb + ',0)')
      ctx.fillStyle = side
      ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
      var spot = ctx.createRadialGradient(360, 860, 0, 360, 860, 420)
      spot.addColorStop(0, 'rgba(' + rgb + ',' + (strength * 0.85) + ')')
      spot.addColorStop(1, 'rgba(' + rgb + ',0)')
      ctx.fillStyle = spot
      ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
    }

    function posterDrawQr(ctx, qr, x, y, size) {
      var sizeN = qr.size
      var cell = Math.floor(size / sizeN)
      if (cell < 1) return
      var offset = (size - cell * sizeN) / 2
      ctx.fillStyle = '#0B1116'
      for (var row = 0; row < sizeN; row += 1) {
        var line = qr.rows[row]
        for (var col = 0; col < sizeN; col += 1) {
          if (line.charAt(col) === '1') ctx.fillRect(x + offset + col * cell, y + offset + row * cell, cell, cell)
        }
      }
    }

    /**
     * 把邀请海报画到 canvas 上。
     * @param {HTMLCanvasElement} canvas
     * @param {{invite: object, qr: {size: number, rows: string[]}, background: object|null, backgroundImage: HTMLImageElement|null, labels: object, useConfigCopy: boolean}} options
     */
    function paintSharePoster(canvas, options) {
      var ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas_unavailable')
      canvas.width = POSTER_WIDTH
      canvas.height = POSTER_HEIGHT
      var background = options.background || null
      var labels = options.labels || {}
      var invite = options.invite || {}
      var code = String(invite.code || '').trim().toUpperCase()

      posterPaintBackground(ctx, options.backgroundImage || null, background)
      posterPaintTextGlow(ctx, background)

      var textColor = (background && background.text_color) || POSTER_COLORS.white
      var subColor = (background && background.sub_color) || POSTER_COLORS.warm
      var accentColor = (background && background.accent_color) || POSTER_COLORS.brand

      // 品牌栏
      ctx.fillStyle = POSTER_COLORS.brand
      ctx.beginPath()
      ctx.arc(POSTER_PADDING + 17, 111, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = textColor
      ctx.font = '700 52px ' + POSTER_FONT
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText('UUMit', POSTER_PADDING + 52, 113)
      ctx.globalAlpha = 0.66
      ctx.font = '400 28px ' + POSTER_FONT
      ctx.textAlign = 'right'
      ctx.fillText(labels.brandTag || '', POSTER_WIDTH - POSTER_PADDING, 113)
      ctx.globalAlpha = 1
      ctx.fillStyle = POSTER_COLORS.divider
      ctx.fillRect(POSTER_PADDING, 190, POSTER_CONTENT_WIDTH, 2)

      // 邀请来源与主标题
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      if (labels.inviteFrom) {
        ctx.fillStyle = subColor
        posterFitFont(ctx, labels.inviteFrom, POSTER_CONTENT_WIDTH, 46, 28, '400')
        ctx.fillText(labels.inviteFrom, POSTER_PADDING, 300)
      }
      var hasConfigCopy = options.useConfigCopy && background
      var line1 = hasConfigCopy ? (background.line1 || labels.headline) : labels.headline
      var line2 = hasConfigCopy ? (background.line2 || '') : labels.headlineHighlight
      var sub = hasConfigCopy ? (background.sub || '') : ''
      ctx.fillStyle = textColor
      var size1 = posterFitFont(ctx, line1 || '', POSTER_CONTENT_WIDTH, 98, 46, '700')
      ctx.fillText(line1 || '', POSTER_PADDING, 420)
      if (line2) {
        var size2 = posterFitFont(ctx, line2, POSTER_CONTENT_WIDTH, 98, 46, '700')
        ctx.fillText(line2, POSTER_PADDING, 420 + Math.max(size1, size2) * 1.16)
      }
      if (sub) {
        ctx.fillStyle = subColor
        posterFitFont(ctx, sub, POSTER_CONTENT_WIDTH, 54, 32, '600')
        ctx.fillText(sub, POSTER_PADDING, 660)
      }

      // 邀请码卡片（二维码左侧）
      var codeBoxW = Math.min(400, POSTER_QR_BOX_X - POSTER_PADDING - 32)
      var codeBoxH = 132
      var codeBoxX = POSTER_QR_BOX_X - 32 - codeBoxW
      var codeBoxY = POSTER_QR_BOX_Y + (POSTER_QR_SIZE + POSTER_QR_PADDING * 2 - codeBoxH) / 2
      ctx.fillStyle = 'rgba(0,0,0,0.34)'
      posterRoundedRect(ctx, codeBoxX, codeBoxY, codeBoxW, codeBoxH, 18)
      ctx.fill()
      ctx.textAlign = 'left'
      ctx.globalAlpha = 0.72
      ctx.fillStyle = textColor
      ctx.font = '400 26px ' + POSTER_FONT
      ctx.fillText(labels.codeLabel || '', codeBoxX + 24, codeBoxY + 44)
      ctx.globalAlpha = 1
      ctx.fillStyle = accentColor
      var codeSize = posterFitFont(ctx, code, codeBoxW - 48, 46, 22, '800')
      ctx.font = '800 ' + codeSize + 'px ' + POSTER_FONT
      ctx.fillText(code, codeBoxX + 24, codeBoxY + 100)

      // 二维码白卡
      if (options.qr && options.qr.size && Array.isArray(options.qr.rows)) {
        ctx.fillStyle = POSTER_COLORS.white
        posterRoundedRect(ctx, POSTER_QR_BOX_X, POSTER_QR_BOX_Y, POSTER_QR_SIZE + POSTER_QR_PADDING * 2, POSTER_QR_SIZE + POSTER_QR_PADDING * 2, 16)
        ctx.fill()
        posterDrawQr(ctx, options.qr, POSTER_QR_BOX_X + POSTER_QR_PADDING, POSTER_QR_BOX_Y + POSTER_QR_PADDING, POSTER_QR_SIZE)
      }

      // 底部品牌
      ctx.textAlign = 'left'
      ctx.fillStyle = textColor
      ctx.globalAlpha = 0.5
      ctx.font = '400 24px ' + POSTER_FONT
      ctx.fillText(labels.footer || '', POSTER_PADDING, 1102)
      ctx.globalAlpha = 1
    }

    /**
     * 把管理界面挂到 root 下（全部数据经 textContent 写入，不拼接 HTML）。
     * @param {HTMLElement} root
     * @param {{onStatus?: (s: object) => void}} [opts]
     * @returns {() => void} 卸载：停止轮询并清空
     */
    function mountManager(root, opts) {
      ensureStyle()
      var o = opts || {}
      var i18n = o.i18n || createStandaloneI18n()
      function t(key, params) { return i18nT(i18n, key, params) }
      var state = { status: null, localUpdate: null, management: null, managementError: null, busy: false, message: null, lookup: null, invite: null, moreOpen: false, dismissed: readDismiss(), pairAutoTried: false, pairPaused: false, pairTrying: false, guide: !!o.guide, connectedGuide: !hasSeenConnectedGuide(), panelOpenedAt: Date.now(), panelClosedSent: false, guideShownTracked: false, updateRun: null, updateOutcome: null }
      var pollTimer = null
      var disposed = false
      var lastRendered = ''
      var share = null
      var download = null
      var shareTitleSeq = 0
      var promoDismissed = false
      var promoImpressionSent = false
      var toastNode = null
      var toastTimer = null
      var downloadWatches = []
      var journey = panelJourney(o.entry, panelEntry)
      var wrap = el('div', { class: 'urm' })
      journey.bind(wrap)
      var view = el('div')
      var foot = el('div', { class: 'urm-foot' })
      wrap.appendChild(view)
      wrap.appendChild(foot)
      root.appendChild(wrap)
      var offLocale = typeof i18n.subscribe === 'function'
        ? i18n.subscribe(function () { render(true) })
        : null

      function panelEntry() {
        try {
          var path = window.location && window.location.pathname ? String(window.location.pathname) : ''
          return path.indexOf('/uumit-remote') === 0 ? 'standalone' : 'panel'
        } catch (e) {
          return 'panel'
        }
      }

      // 页面打开和状态切换统一在实际渲染时记录；卸载与 pagehide 共用一个关闭回执。
      function trackPanelClosed(reason) {
        if (state.panelClosedSent || !journey.allowed()) return
        state.panelClosedSent = true
        journey.emit(journey.operation('panel_close'), 'dialog', 'closed', 'none', {
          duration_ms: Math.max(0, Date.now() - state.panelOpenedAt), method: reason,
        })
        journey.flush()
      }

      function showToast(message, kind) {
        if (!toastNode) {
          toastNode = el('div', { class: 'urm-share-notice', role: 'status', 'aria-live': 'polite' })
          wrap.appendChild(toastNode)
        }
        toastNode.textContent = message
        toastNode.className = 'urm-share-notice show' + (kind === 'bad' ? ' bad' : '')
        clearTimeout(toastTimer)
        toastTimer = setTimeout(function () {
          if (toastNode) toastNode.className = 'urm-share-notice'
        }, 2600)
      }

      function makeDownloadToken() {
        if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') return 'dl-' + crypto.randomUUID()
        return 'dl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12)
      }

      function stopDownloadWatch(state) {
        if (!state) return
        state.stopped = true
        if (state.timer) clearTimeout(state.timer)
        var index = downloadWatches.indexOf(state)
        if (index >= 0) downloadWatches.splice(index, 1)
      }

      // 下载由浏览器原生接管，本机宿主记录下载流状态；这里轮询状态并在结束/失败时给用户提示
      function watchDownload(platform, token, recommended) {
        var op = journey.operation('download_other')
        var state = { timer: null, stopped: false, startedAt: Date.now(), seen: false }
        downloadWatches.push(state)
        function poll() {
          if (state.stopped || disposed) return
          api('GET', '/client-download/status?token=' + encodeURIComponent(token)).then(function (r) {
            if (state.stopped || disposed) return
            var status = r && r.ok && r.data ? r.data.status : 'unknown'
            if (status === 'completed') {
              journey.emit(op, 'stream', 'success', 'none', { platform: platform, duration_ms: Date.now() - state.startedAt })
              stopDownloadWatch(state)
              if (download && download.lastToken === token) {
                download.notice = null
                renderDownloadNotice()
              }
              showToast(t('download.toast.done', { name: downloadPlatformName(platform) }))
              return
            }
            if (status === 'failed') {
              journey.emit(op, 'stream', 'failed', 'other', { platform: platform, duration_ms: Date.now() - state.startedAt })
              stopDownloadWatch(state)
              setDownloadFailure(platform, token, recommended)
              showToast(t('download.toast.failed'), 'bad')
              return
            }
            if (status === 'downloading') state.seen = true
            var elapsed = Date.now() - state.startedAt
            if ((!state.seen && elapsed > 5000) || elapsed > 10 * 60 * 1000) {
              journey.emit(op, 'stream', r && !r.ok ? 'timeout' : 'unknown', r && !r.ok ? 'network' : 'unavailable', { platform: platform, duration_ms: elapsed })
              stopDownloadWatch(state)
              return
            }
            state.timer = setTimeout(poll, 600)
          }, function () {
            if (state.stopped || disposed) return
            if (Date.now() - state.startedAt > 10000) {
              journey.emit(op, 'stream', 'timeout', 'network', { platform: platform, duration_ms: Date.now() - state.startedAt })
              stopDownloadWatch(state)
              return
            }
            state.timer = setTimeout(poll, 1000)
          })
        }
        state.timer = setTimeout(poll, 400)
      }

      function webLink(path, text) {
        var base = state.status && state.status.web_base
        if (!base) return null
        return el('a', { 'data-j-id': 'manage_web', class: 'urm-link', href: base + path, target: '_blank', rel: 'noopener', text: text })
      }

      function act(method, path, body, after) {
        if (state.busy) return
        var op = journey.operation({
          '/pair/start': 'pair_start', '/pair/cancel': 'pair_cancel', '/reconnect': 'reconnect',
          '/unpair': 'unpair', '/exposure': 'exposure_' + (body && body.tier),
          '/invites': 'invite_create', '/invites/revoke': 'invite_revoke', '/members/lookup': 'member_search',
          '/grants': 'grant_create', '/grants/revoke': 'grant_revoke',
        }[path] || 'management')
        if (path === '/unpair') journey.flush()
        state.busy = true
        state.message = null
        render(true)
        return api(method, path, body, op).then(function (r) {
          journey.response(op, r)
          state.busy = false
          if (!r.ok) state.message = { kind: 'bad', text: errorText(r.error, t), error: r.error }
          if (r.ok && after) after(r.data)
          return refresh(true)
        })
      }

      function confirmDialog(title, body, okText, danger) {
        var op = journey.operation('confirm')
        return new Promise(function (resolve) {
          var done = function (yes) {
            journey.confirmed(op, yes)
            layer.remove()
            resolve(yes)
          }
          var layer = el('div', { class: 'urm-confirm', role: 'dialog', 'aria-modal': 'true' },
            el('div', { class: 'urm-confirm-box' },
              el('h2', { text: title }),
              el('p', { class: 'urm-muted', text: body }),
              el('div', { class: 'urm-row urm-mt' },
                el('button', { 'data-j-id': 'cancel', type: 'button', class: 'urm-btn', text: t('common.cancel'), onclick: function () { done(false) } }),
                el('button', { type: 'button', 'data-j-id': 'confirm', class: 'urm-btn ' + (danger ? 'urm-danger-fill' : 'urm-primary'), text: okText || t('common.confirm'), onclick: function () { done(true) } }))))
          wrap.appendChild(layer)
        })
      }

      function clipboard(text, done, fail) {
        var op = journey.operation('copy_link')
        function rejected(reason) {
          journey.emit(op, 'clipboard', 'failed', reason)
          if (fail) fail(reason)
        }
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return rejected('unsupported')
        try {
          navigator.clipboard.writeText(text).then(function () {
            journey.emit(op, 'clipboard', 'success')
            done()
          }, function () { rejected('rejected') })
        } catch (e) { rejected('rejected') }
      }

      function copy(text, btn, label) {
        clipboard(text, function () {
          var span = btn && btn.querySelector('span')
          if (!span) {
            state.message = { kind: 'ok', text: t('common.copied') }
            render(true)
            return
          }
          span.textContent = t('common.copied')
          setTimeout(function () { span.textContent = label || t('common.copy') }, 1500)
        })
      }

      function copyButton(text, label) {
        var btn = el('button', { 'data-j-id': label ? 'copy_link' : 'invite_copy', type: 'button', class: 'urm-btn' }, icon('copy', 15), el('span', { text: label || t('common.copy') }))
        btn.addEventListener('click', function () { copy(text, btn, label) })
        return btn
      }

      function card(cls) {
        var node = el('div', { class: 'urm-card' + (cls ? ' ' + cls : '') })
        for (var i = 1; i < arguments.length; i++) {
          var c = arguments[i]
          if (c) node.appendChild(c)
        }
        return node
      }

      function iconButton(name, label, onclick) {
        return el('button', { type: 'button', 'data-j-id': 'copy_address', class: 'urm-btn urm-icon-btn', title: label, 'aria-label': label, onclick: onclick }, icon(name, 15))
      }

      function iconCopy(text, label) {
        var btn = iconButton('copy', label, function () {
          clipboard(text, function () {
            btn.title = t('common.copied')
            btn.classList.add('urm-copied')
            setTimeout(function () { btn.title = label; btn.classList.remove('urm-copied') }, 1500)
          })
        })
        return btn
      }

      function noticeView() {
        var m = state.message
        var s = state.status
        var nodes = []
        if (m) {
          var extra = null
          if (m.error && m.error.error_code === 'FEATURE_REQUIRED') {
            var feature = m.error.data && m.error.data.feature_required
            extra = feature === 'feature_flag.agent_address_desktop_invite'
              ? webLink('/invite', t('notice.toInvitePage'))
              : webLink('/address/services', t('notice.toWebManage'))
          }
          if (m.error && m.error.error_code === 'VERIFICATION_REQUIRED') extra = webLink('/settings/verification', t('notice.toVerification'))
          nodes.push(el('div', { class: 'urm-notice ' + (m.kind || '') }, m.text, extra ? ' ' : null, extra))
        }
        if (s && s.revoked && s.state === 'unpaired') nodes.push(el('div', { class: 'urm-notice bad', text: t('error.DEVICE_REVOKED') }))
        else if (s && s.last_error && !m && s.state !== 'paired') nodes.push(el('div', { class: 'urm-notice warn', text: errorText(s.last_error, t) }))
        return nodes
      }

      function onboardingCard() {
        if (!state.guide) return null
        var steps = el('ol', { class: 'urm-guide-steps' })
        GUIDE_STEPS.forEach(function (step) {
          steps.appendChild(el('li', null, el('b', { text: t(step[0]) }), t(step[1])))
        })
        return card('urm-guide',
          el('span', { class: 'urm-pill', text: t('guide.pill') }),
          el('h2', { text: t('guide.title') }),
          steps,
          el('div', { class: 'urm-row urm-mt' },
            el('button', { 'data-j-id': 'guide_dismiss', type: 'button', class: 'urm-btn', text: t('guide.dismiss'), onclick: function () { state.guide = false; render(true) } })))
      }

      function registerIssueBanner(s) {
        if (!s || s.state !== 'paired' || s.service) return null
        var desc = s.issue === 'limit_reached' ? t('status.limitReached')
          : s.issue === 'feature_unavailable' ? t('status.featureUnavailable')
            : t('status.registerFailedDesc')
        return el('div', { class: 'urm-banner warn urm-register-banner' },
          el('h2', null, icon('warning', 16), t('status.registerFailed')),
          el('p', { text: desc }),
          el('div', { class: 'urm-actions' },
            el('button', {
              type: 'button',
              class: 'urm-btn urm-primary',
              disabled: state.busy,
              'data-j-id': 'service_retry', text: t('status.retryRegister'),
              onclick: function () {
                act('POST', '/retry-register')
              },
            })))
      }

      function connectedGuideCard(s) {
        if (!state.connectedGuide) return null
        if (!s || s.state !== 'paired' || !s.service || s.service.tier === 'disabled') return null
        if (!s.tunnel || s.tunnel.state !== 'online' || !s.service.entry_url) return null
        if (!state.guideShownTracked) {
          state.guideShownTracked = true
          journey.emit(journey.operation('connected_guide'), 'dialog', 'shown')
        }
        return el('div', { class: 'urm-connected-bar' },
          el('span', { class: 'urm-connected-bar-main' },
            el('span', { class: 'urm-connected-bar-status' }, icon('check', 14), el('span', { text: t('connectedGuide.pill') })),
            el('span', { class: 'urm-connected-bar-url', title: s.service.entry_url, text: shortURL(s.service.entry_url) })),
          el('button', {
            type: 'button',
            class: 'urm-connected-bar-close',
            'data-j-id': 'connected_dismiss',
            'aria-label': t('connectedGuide.dismiss'),
            title: t('connectedGuide.dismiss'),
            onclick: function () {
              state.connectedGuide = false
              markConnectedGuideSeen()
              render(true)
            },
          }, icon('close', 14)))
      }

      function unpairedView() {
        return el('div', { class: 'urm-pair-panel urm-pair-panel-empty' },
          el('div', { class: 'urm-pair-empty-layout' },
            el('div', { class: 'urm-pair-empty-art' },
              el('img', { class: 'urm-pair-empty-ill', src: '/uumit-remote/hero-device.png', alt: '', draggable: 'false' })),
            el('div', { class: 'urm-pair-empty-main' },
              el('div', { class: 'urm-pair-head' },
                el('span', { class: 'urm-pair-pill' }, el('span', { class: 'urm-dot' }), t('pair.notConnected'))),
              el('h2', { class: 'urm-pair-title', text: t('pair.title') }),
              el('p', { class: 'urm-pair-sub', text: t('pair.subtitle') }),
              state.pairTrying
                ? el('div', { class: 'urm-pair-loading' }, el('span', { class: 'urm-share-spinner' }), el('span', { text: t('pair.generating') }))
                : el('div', { class: 'urm-row urm-mt' },
                    el('button', {
                      'data-j-id': 'pair_start', type: 'button',
                      class: 'urm-btn urm-primary',
                      disabled: state.busy || updateBlocking(state.status),
                      text: t('pair.regenerate'),
                      onclick: function () {
                        state.pairPaused = false
                        state.pairAutoTried = true
                        act('POST', '/pair/start')
                      },
                    })))))
      }

      function pairingCodeBoxes(code) {
        var chars = String(code || '').replace(/\s+/g, '').toUpperCase().split('')
        var boxes = el('div', {
          class: 'urm-code-boxes',
          role: 'text',
          'aria-label': t('pair.codeLabel') + ' ' + (chars.join('') || '—'),
        })
        for (var i = 0; i < 4; i++) {
          boxes.appendChild(el('span', { class: 'urm-code-box', text: chars[i] || '—' }))
        }
        return boxes
      }

      function pairingView(p) {
        var expires = new Date(p.expires_at)
        var code = String(p.confirm_code || '').toUpperCase()
        var qr = el('div', { class: 'qr-frame' },
          p.qr_data_url
            ? el('img', { src: p.qr_data_url, alt: t('pair.qrAlt') })
            : el('div', { class: 'qr-empty' }, el('span', { class: 'urm-muted', text: t('pair.qrGenerating') })))
        var actions = el('div', { class: 'urm-pair-actions' },
          el('a', {
            'data-j-id': 'pair_open', class: 'urm-btn urm-pair-action',
            href: p.verification_url,
            target: '_blank',
            rel: 'noopener',
          }, icon('external', 14), el('span', { text: t('pair.browserLogin') })),
          el('button', {
            'data-j-id': 'pair_refresh', type: 'button',
            class: 'urm-btn urm-icon-btn urm-pair-action',
            title: t('pair.refreshQr'),
            'aria-label': t('pair.refreshQr'),
            onclick: function () {
              act('POST', '/pair/start')
            },
          }, icon('refresh', 15)))
        return el('div', { class: 'urm-pair-panel' },
          el('div', { class: 'urm-pair-layout' },
            el('div', { class: 'urm-pair-side' }, qr, actions),
            el('div', { class: 'urm-pair-main' },
              el('div', { class: 'urm-pair-head' },
                el('span', { class: 'urm-pair-pill' }, el('span', { class: 'urm-dot' }), t('pair.waiting'))),
              el('h2', { class: 'urm-pair-title', text: t('pair.title') }),
              el('p', { class: 'urm-pair-sub', text: t('pair.subtitle') }),
              el('div', { class: 'urm-pair-code-wrap' },
                el('div', { class: 'urm-code-label', text: t('pair.codeLabel') }),
                pairingCodeBoxes(code),
                el('p', { class: 'urm-hint', text: t('pair.codeHint') })))),
          el('div', { class: 'urm-pair-foot' },
            el('span', { text: t('pair.expires', { time: expires.toLocaleTimeString(i18nIntl(i18n)) }) })))
      }

      // 显示用：去掉协议与末尾斜杠，过长时保留开头和域名结尾，中间省略；复制、打开仍用完整网址
      function shortURL(url) {
        var host = String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
        return host.length > 56 ? host.slice(0, 30) + '…' + host.slice(-22) : host
      }

      // 把「电脑已连接」和「通道状态」合成一个对外状态：颜色、短词、补充说明
      function connectionStatus(s) {
        var tunnel = s.tunnel || {}
        var svc = s.service
        if (s.paused) return ['warn', t('status.paused'), t('status.pausedDesc')]
        if (!svc) {
          if (s.issue === 'limit_reached') return ['warn', t('status.registering'), t('status.limitReached')]
          if (s.issue === 'feature_unavailable') return ['warn', t('status.registering'), t('status.featureUnavailable')]
          if (s.issue === 'register_failed') return ['bad', t('status.registerFailed'), t('status.registerFailedDesc')]
          return ['warn', t('status.registering'), t('status.registeringDesc')]
        }
        if (svc.tier === 'disabled') return ['', t('status.closed'), t('status.closedDesc')]
        var proxy = s.device ? (tunnel.proxies || {})[s.device.handle + '--' + svc.name] : null
        if (proxy && proxy.state === 'rejected') return ['bad', t('status.rejected'), t('status.rejectedDesc', { reason: proxy.reason })]
        var state = tunnel.state || 'stopped'
        if (state === 'online') return ['ok', t('tunnel.online'), t('status.onlineDesc')]
        var tone = TUNNEL_TONE[state] !== undefined ? TUNNEL_TONE[state] : ''
        var label = t('tunnel.' + state)
        if (label === 'tunnel.' + state) label = t('tunnel.stopped')
        return [tone, label, tunnel.reason ? t('tunnelReason.' + tunnel.reason) : '']
      }

      function actionCard(iconName, title, desc, href, action) {
        var attrs = {
          'data-j-id': { users: 'share_open', edit: 'manage_address', laptop: 'manage_devices', help: 'help' }[iconName],
          class: 'urm-action-card' + (action || href ? '' : ' is-disabled'),
          title: action || href ? title : undefined,
          'aria-disabled': action || href ? undefined : 'true',
        }
        if (action) {
          attrs.type = 'button'
          attrs.disabled = state.busy
          attrs.onclick = action
        } else {
          attrs.href = href || undefined
          attrs.target = href ? '_blank' : undefined
          attrs.rel = href ? 'noopener' : undefined
        }
        return el(action ? 'button' : href ? 'a' : 'div', attrs,
          el('span', { class: 'urm-action-icon' }, icon(iconName, 22)),
          el('span', { class: 'urm-action-text' }, el('b', { text: title }), el('span', { text: desc })),
          el('span', { class: 'urm-action-chevron' }, icon('chevron', 12)))
      }

      // --- 邀请分享弹窗 ---

      function shareBackgroundUrl(id) {
        return API + '/share-poster/background/' + encodeURIComponent(id)
      }

      function shareFindBackground(list, id) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]
        return null
      }

      function shareLabels() {
        var brandTag = t('share.posterBrandTag')
        return {
          brandTag: brandTag,
          inviteFrom: t('share.posterInviteFrom'),
          headline: t('share.posterHeadline'),
          headlineHighlight: t('share.posterHeadlineHighlight'),
          codeLabel: t('share.posterCodeLabel'),
          footer: 'UUMit · ' + brandTag,
        }
      }

      function shareUseConfigCopy() {
        try {
          if (i18n && typeof i18n.lang === 'function') return String(i18n.lang()).toLowerCase().indexOf('zh') === 0
          if (i18n && typeof i18n.intlLocale === 'function') return String(i18n.intlLocale()).toLowerCase().indexOf('zh') === 0
        } catch (e) {}
        return true
      }

      function shareNotice(text, kind) {
        if (!share || !share.notice) return
        share.notice.textContent = text
        share.notice.className = 'urm-share-notice show' + (kind === 'bad' ? ' bad' : '')
        clearTimeout(share.noticeTimer)
        share.noticeTimer = setTimeout(function () {
          if (share && share.notice) share.notice.className = 'urm-share-notice'
        }, 2200)
      }

      function shareButton(iconName, label, cls, onclick) {
        var span = el('span', { text: label })
        var btn = el('button', { type: 'button', 'data-j-id': iconName === 'download' ? 'share_save' : 'share_copy_link', class: 'urm-share-btn' + (cls ? ' ' + cls : ''), onclick: onclick }, icon(iconName, 15), span)
        btn._labelSpan = span
        btn._labelText = label
        return btn
      }

      function shareTextButton(iconName, label, onclick) {
        var span = el('span', { text: label })
        var btn = el('button', { type: 'button', 'data-j-id': 'share_copy_text', class: 'urm-share-textbtn', onclick: onclick }, icon(iconName, 14), span)
        btn._labelSpan = span
        btn._labelText = label
        return btn
      }

      function shareFlashButton(btn, text) {
        if (!btn || !btn._labelSpan) return
        btn._labelSpan.textContent = text
        btn.classList.add('ok')
        clearTimeout(btn._flashTimer)
        btn._flashTimer = setTimeout(function () {
          if (btn._labelSpan) btn._labelSpan.textContent = btn._labelText
          btn.classList.remove('ok')
        }, 1600)
      }

      function shareLoadingView() {
        return el('div', { class: 'urm-share-loading' },
          el('div', { class: 'urm-share-skeleton' }),
          el('div', { class: 'urm-share-loading-side' },
            el('div', { class: 'urm-share-loading-line w80' }),
            el('div', { class: 'urm-share-loading-line w60' }),
            el('div', { class: 'urm-share-loading-status' },
              el('span', { class: 'urm-share-spinner' }),
              el('span', { text: t('share.generating') }))))
      }

      function shareLoadBackground(shareState, id, callback) {
        if (!id) { callback(null); return }
        var entry = shareState.bgImages[id]
        if (entry) {
          if (entry.image) { callback(entry.image); return }
          if (entry.failed) { callback(null); return }
          entry.waiters.push(callback)
          return
        }
        entry = { image: null, failed: false, waiters: [callback] }
        shareState.bgImages[id] = entry
        function settle(image, failed) {
          entry.image = image
          entry.failed = failed
          var list = entry.waiters
          entry.waiters = []
          for (var i = 0; i < list.length; i++) {
            try { list[i](image) } catch (e) {}
          }
        }
        try {
          var img = new Image()
          img.onload = function () { settle(img, false) }
          img.onerror = function () { settle(null, true) }
          img.src = shareBackgroundUrl(id)
        } catch (e) {
          settle(null, true)
        }
      }

      function sharePaint(shareState) {
        if (!shareState || !shareState.canvas || !shareState.invite) return
        var token = ++shareState.paintToken
        var selected = shareState.selectedId ? shareFindBackground(shareState.backgrounds, shareState.selectedId) : null
        function draw(image) {
          if (share !== shareState || shareState.paintToken !== token) return
          try {
            paintSharePoster(shareState.canvas, {
              invite: shareState.invite,
              qr: shareState.invite.qr,
              background: selected,
              backgroundImage: image,
              labels: shareLabels(),
              useConfigCopy: shareUseConfigCopy(),
            })
          } catch (e) {}
        }
        if (selected && selected.id) {
          // 先用内置渐变占位，底图加载完成后再重绘
          draw(null)
          shareLoadBackground(shareState, selected.id, draw)
        } else {
          draw(null)
        }
        if (!shareState.fontsHooked && document.fonts && document.fonts.ready) {
          shareState.fontsHooked = true
          try {
            document.fonts.ready.then(function () {
              if (share === shareState && shareState.canvas) sharePaint(shareState)
            }, function () {})
          } catch (e) {}
        }
      }

      function shareSelectBackground(shareState, id) {
        if (!shareState || shareState.selectedId === id) return
        shareState.selectedId = id
        var row = shareState.body.querySelector('.urm-share-style-row')
        if (row) {
          var buttons = row.querySelectorAll('.urm-share-style')
          for (var i = 0; i < buttons.length; i++) {
            buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-background-id') === id ? 'true' : 'false')
          }
        }
        sharePaint(shareState)
      }

      function shareCopyText(text, btn, noticeKey) {
        var value = String(text || '')
        if (!value) {
          journey.emit(journey.operation('share_copy_link'), 'clipboard', 'failed', 'unavailable')
          shareNotice(t('share.noLink'), 'bad')
          return
        }
        clipboard(value, function () {
          shareNotice(t(noticeKey), 'ok')
          shareFlashButton(btn, t('common.copied'))
        }, function (reason) {
          shareNotice(t(reason === 'unsupported' ? 'share.noClipboard' : 'share.copyFailed'), 'bad')
        })
      }

      function shareTriggerDownload(url, filename, revoke) {
        var link = document.createElement('a')
        link.href = url
        link.download = filename
        link.rel = 'noopener'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        if (revoke) {
          setTimeout(function () {
            try { URL.revokeObjectURL(url) } catch (e) {}
          }, 4000)
        }
      }

      function shareSavePoster(shareState, btn) {
        var op = journey.operation('share_save')
        if (!shareState || !shareState.canvas) return
        var canvas = shareState.canvas
        var code = String((shareState.invite && shareState.invite.code) || 'poster').trim().toUpperCase() || 'POSTER'
        var filename = 'uumit-invite-' + code + '.png'
        function done() {
          if (share !== shareState) return
          // 浏览器已收到保存请求，无法由页面确认文件是否已落盘。
          journey.emit(op, 'poster', 'requested')
          shareNotice(t('share.posterSaved'), 'ok')
          shareFlashButton(btn, t('share.savedPoster'))
        }
        function byDataUrl() {
          try {
            var dataUrl = canvas.toDataURL('image/png')
            if (!dataUrl || dataUrl.indexOf('data:image/') !== 0) throw new Error('poster data url unavailable')
            shareTriggerDownload(dataUrl, filename, false)
            done()
          } catch (e) {
            journey.emit(op, 'poster', 'failed', 'unsupported')
            shareNotice(t('share.posterFailed'), 'bad')
          }
        }
        try {
          if (typeof canvas.toBlob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            canvas.toBlob(function (blob) {
              if (!blob) { byDataUrl(); return }
              var url = URL.createObjectURL(blob)
              shareTriggerDownload(url, filename, true)
              done()
            }, 'image/png')
          } else {
            byDataUrl()
          }
        } catch (e) {
          byDataUrl()
        }
      }

      function shareErrorView(shareState, message, error, inviteUrl) {
        var node = el('div', { class: 'urm-share-error' }, el('p', { text: message }))
        var actions = el('div', { class: 'urm-row' })
        if (inviteUrl) {
          actions.appendChild(el('button', { 'data-j-id': 'share_copy_link', type: 'button', class: 'urm-btn', text: t('share.copyLink'), onclick: function () {
            shareCopyText(inviteUrl, null, 'share.linkCopied')
          } }))
        }
        actions.appendChild(el('button', { 'data-j-id': 'share_retry', type: 'button', class: 'urm-btn', text: t('share.retry'), onclick: function () { shareLoad(shareState) } }))
        var extra = null
        if (error && error.error_code === 'FEATURE_REQUIRED') {
          var feature = error.data && error.data.feature_required
          extra = webLink(feature === 'feature_flag.agent_address_desktop_invite' ? '/invite' : '/address/services',
            feature === 'feature_flag.agent_address_desktop_invite' ? t('notice.toInvitePage') : t('notice.toWebManage'))
        } else if (error && error.error_code === 'VERIFICATION_REQUIRED') {
          extra = webLink('/settings/verification', t('notice.toVerification'))
        }
        if (extra) actions.appendChild(extra)
        node.appendChild(actions)
        shareState.body.replaceChildren(node)
      }

      function shareReadyView(shareState) {
        var invite = shareState.invite
        var inviteUrl = String(invite.invite_url || '')
        var canvas = document.createElement('canvas')
        canvas.width = POSTER_WIDTH
        canvas.height = POSTER_HEIGHT
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', t('share.posterAlt'))
        shareState.canvas = canvas
        shareState.paintToken = 0

        var posterCol = el('div', { class: 'urm-share-poster' },
          el('div', { class: 'urm-poster-frame' }, canvas))

        if (shareState.backgrounds.length > 1) {
          var styleRow = el('div', { class: 'urm-share-style-row', role: 'group', 'aria-label': t('share.posterStyles') })
          for (var i = 0; i < shareState.backgrounds.length; i++) {
            ;(function (bg) {
              var btn = el('button', {
                type: 'button',
                'data-j-id': 'share_background', class: 'urm-share-style',
                'aria-label': t('share.posterStyles') + '：' + (bg.tag || bg.id),
                'aria-pressed': bg.id === shareState.selectedId ? 'true' : 'false',
                title: bg.tag || bg.id,
                'data-background-id': bg.id,
                onclick: function () { shareSelectBackground(shareState, bg.id) },
              },
                el('img', { src: shareBackgroundUrl(bg.id), alt: '', loading: 'lazy' }),
                el('span', { class: 'urm-share-style-check' }, icon('check', 10)))
              styleRow.appendChild(btn)
            })(shareState.backgrounds[i])
          }
          posterCol.appendChild(el('div', { class: 'urm-share-styles' },
            el('div', { class: 'urm-share-styles-top' },
              el('span', { class: 'urm-share-styles-title', text: t('share.posterStyles') }),
              el('span', { class: 'urm-share-styles-meta', text: t('share.posterFormat') })),
            styleRow))
        }

        var side = el('div', { class: 'urm-share-side' })
        var reward = invite.reward
        var amount = reward && reward.enabled ? Number(reward.invitee_amount_ut || 0) : 0
        if (isFinite(amount) && amount > 0) {
          var amountText = String(reward.invitee_amount_ut)
          var rewardLine = t('share.rewardLine', { amount: amountText })
          var rewardTitle = el('div', { class: 'urm-share-reward-title' })
          var at = rewardLine.indexOf(amountText)
          if (at >= 0) {
            rewardTitle.appendChild(document.createTextNode(rewardLine.slice(0, at)))
            rewardTitle.appendChild(el('em', { text: amountText }))
            rewardTitle.appendChild(document.createTextNode(rewardLine.slice(at + amountText.length)))
          } else {
            rewardTitle.textContent = rewardLine
          }
          side.appendChild(el('div', { class: 'urm-share-reward' },
            el('span', { class: 'urm-share-reward-icon' }, icon('gift', 15)),
            el('div', null,
              rewardTitle,
              el('div', { class: 'urm-share-reward-sub', text: t('share.rewardNote') }))))
        }
        side.appendChild(el('div', null,
          el('span', { class: 'urm-share-field-label', text: t('share.inviteLink') }),
          el('div', { class: 'urm-share-linkbox', title: inviteUrl },
            icon('link', 15),
            el('span', { class: 'urm-share-link', text: inviteUrl }))))
        var saveBtn = shareButton('download', t('share.savePoster'), 'primary', function () { shareSavePoster(shareState, saveBtn) })
        var copyLinkBtn = shareButton('copy', t('share.copyLink'), '', function () { shareCopyText(inviteUrl, copyLinkBtn, 'share.linkCopied') })
        side.appendChild(el('div', { class: 'urm-share-actions' }, saveBtn, copyLinkBtn))
        var copyTextBtn = shareTextButton('text', t('share.copyText'), function () {
          shareCopyText(shareInviteText(invite, t), copyTextBtn, 'share.textCopied')
        })
        side.appendChild(copyTextBtn)

        shareState.body.replaceChildren(el('div', { class: 'urm-share-grid' }, posterCol, side))
        sharePaint(shareState)
      }

      function shareLoad(shareState) {
        shareState.invite = null
        shareState.canvas = null
        shareState.paintToken += 1
        shareState.bgImages = {}
        shareState.body.replaceChildren(shareLoadingView())
        var op = journey.operation('share_load')
        var invitePromise = api('GET', '/share-invite', null, op)
        // 底图库不可用时不等满上游超时：2 秒后先渲染内置渐变海报
        var bgPromise = new Promise(function (resolve) {
          var settled = false
          var timer = setTimeout(function () {
            if (settled) return
            settled = true
            resolve({ ok: false, data: null })
          }, 2000)
          api('GET', '/share-poster/backgrounds').then(function (r) {
            if (settled) return
            settled = true
            clearTimeout(timer)
            resolve(r)
          }, function () {
            if (settled) return
            settled = true
            clearTimeout(timer)
            resolve({ ok: false, data: null })
          })
        })
        Promise.all([invitePromise, bgPromise]).then(function (results) {
          if (share !== shareState) return
          var inviteRes = results[0]
          journey.response(op, inviteRes)
          var bgRes = results[1]
          if (!inviteRes.ok) {
            shareErrorView(shareState, errorText(inviteRes.error, t), inviteRes.error)
            return
          }
          var invite = inviteRes.data
          var inviteUrl = invite && invite.invite_url ? String(invite.invite_url) : ''
          if (!inviteUrl) {
            journey.emit(op, 'poster', 'failed', 'unavailable')
            shareErrorView(shareState, t('share.noLink'), null)
            return
          }
          if (!invite.qr || !invite.qr.size || !Array.isArray(invite.qr.rows) || invite.qr.rows.length !== invite.qr.size) {
            journey.emit(op, 'poster', 'failed', 'unsupported')
            // 插件后端还是旧版本时不会返回二维码矩阵；此时仍允许复制邀请链接
            shareErrorView(shareState, t('share.qrMissing'), null, inviteUrl)
            return
          }
          var rawList = bgRes && bgRes.ok && bgRes.data && Array.isArray(bgRes.data.backgrounds) ? bgRes.data.backgrounds : []
          shareState.invite = invite
          shareState.backgrounds = rawList.filter(function (b) { return b && typeof b.id === 'string' && b.id })
          var wanted = bgRes && bgRes.ok && bgRes.data && typeof bgRes.data.default_id === 'string' ? bgRes.data.default_id : ''
          shareState.selectedId = shareFindBackground(shareState.backgrounds, wanted) ? wanted : (shareState.backgrounds[0] ? shareState.backgrounds[0].id : '')
          shareReadyView(shareState)
          journey.emit(op, 'poster', 'shown')
        }, function () {
          if (share === shareState) {
            journey.emit(op, 'poster', 'failed', 'other')
            shareErrorView(shareState, t('share.posterFailed'), null)
          }
        })
      }

      function openShare() {
        if (share) return
        shareTitleSeq += 1
        var titleId = 'urm-share-title-' + shareTitleSeq
        var closeBtn = el('button', { 'data-j-id': 'share_close', type: 'button', class: 'urm-share-close', 'aria-label': t('share.close'), onclick: function () { closeShare() } }, icon('close', 16))
        var body = el('div')
        var notice = el('div', { class: 'urm-share-notice', role: 'status', 'aria-live': 'polite' })
        var box = el('div', { class: 'urm urm-share-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
          el('div', { class: 'urm-share-head' },
            el('div', null,
              el('h2', { id: titleId, text: t('share.title') }),
              el('p', { text: t('share.subtitle') })),
            closeBtn),
          body,
          notice)
        var mask = el('div', { class: 'urm-mask', 'aria-hidden': 'true' })
        var layer = el('div', { class: 'urm-overlay urm-share-overlay', role: 'presentation' }, mask, box)
        var shareState = {
          layer: layer,
          body: body,
          notice: notice,
          closeBtn: closeBtn,
          canvas: null,
          invite: null,
          backgrounds: [],
          selectedId: '',
          bgImages: {},
          paintToken: 0,
          fontsHooked: false,
          noticeTimer: null,
          keyHandler: null,
        }
        share = shareState
        mask.addEventListener('click', closeShare)
        shareState.keyHandler = function (e) {
          if (e.key === 'Escape' && share === shareState) {
            if (typeof e.stopPropagation === 'function') e.stopPropagation()
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
            if (typeof e.preventDefault === 'function') e.preventDefault()
            closeShare()
          }
        }
        try { window.addEventListener('keydown', shareState.keyHandler, true) } catch (e) {}
        document.body.appendChild(layer)
        journey.bind(layer)
        journey.show('share')
        try { box.focus({ preventScroll: true }) } catch (e) { try { box.focus() } catch (e2) {} }
        shareLoad(shareState)
      }

      function closeShare() {
        if (!share) return
        var shareState = share
        share = null
        if (!disposed) {
          journey.emit(journey.operation('share_close'), 'dialog', 'closed')
          journey.show(state.status && state.status.state)
        }
        clearTimeout(shareState.noticeTimer)
        if (shareState.keyHandler) {
          try { window.removeEventListener('keydown', shareState.keyHandler, true) } catch (e) {}
        }
        if (shareState.layer && shareState.layer.parentNode) shareState.layer.parentNode.removeChild(shareState.layer)
      }

      // --- 下载客户端弹窗 ---

      function downloadFileHref(platform) {
        return API + '/client-download/file?platform=' + encodeURIComponent(platform)
      }

      function downloadFileHrefWithToken(platform, token) {
        return downloadFileHref(platform) + '&token=' + encodeURIComponent(token)
      }

      function renderDownloadNotice() {
        if (!download || !download.noticeBox) return
        var box = download.noticeBox
        var notice = download.notice
        box.replaceChildren()
        if (!notice) return
        box.appendChild(el('div', { class: 'urm-notice urm-download-notice' },
          el('span', { text: t('download.failedBody') }),
          el('div', { class: 'urm-row urm-mt' },
            el('button', {
              type: 'button',
              class: 'urm-btn urm-primary',
              'data-j-id': 'download_repeat', 'data-j-platform': notice.platform, text: t('download.retryDownload'),
              onclick: function () { retryDownload(notice.platform, notice.recommended) },
            }),
            downloadFallbackLink())))
      }

      function setDownloadFailure(platform, token, recommended) {
        if (!download) return
        if (download.lastToken && download.lastToken !== token) return
        download.notice = { platform: platform, token: token, recommended: recommended === true }
        journey.emit(journey.operation('download_failure'), 'dialog', 'shown', 'none', { platform: platform })
        renderDownloadNotice()
      }

      function retryDownload(platform, recommended) {
        var token = makeDownloadToken()
        var link = el('a', {
          href: downloadFileHrefWithToken(platform, token),
          download: true,
          rel: 'noopener',
        })
        try {
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
        } catch (e) {}
        if (download) {
          download.notice = null
          download.lastToken = token
          renderDownloadNotice()
        }
        watchDownload(platform, token, recommended === true)
      }

      function downloadPlatformName(key) {
        return t('download.platform.' + key + '.name')
      }

      function downloadPlatformDesc(key) {
        return t('download.platform.' + key + '.desc')
      }

      function downloadFallbackLink() {
        return el('a', {
          'data-j-id': 'download_fallback', class: 'urm-download-fallback',
          href: DOWNLOAD_FALLBACK_URL,
          target: '_blank',
          rel: 'noopener',
          text: t('download.fallback'),
        })
      }

      function downloadAction(platform, recommended) {
        var anchor = el('a', {
          'data-j-platform': platform, 'data-j-id': recommended ? 'download_recommended' : 'download_other', class: 'urm-btn ' + (recommended ? 'urm-primary ' : '') + 'urm-download-btn',
          href: downloadFileHref(platform),
          download: true,
          rel: 'noopener',
          title: t('download.downloadFor', { name: downloadPlatformName(platform) }),
          onclick: function (e) {
            if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return
            var token = makeDownloadToken()
            anchor.setAttribute('href', downloadFileHrefWithToken(platform, token))
            if (download) {
              download.lastToken = token
              download.notice = null
              renderDownloadNotice()
            }
            watchDownload(platform, token, recommended === true)
          },
        }, icon('download', 14), el('span', { text: recommended ? t('download.downloadFor', { name: downloadPlatformName(platform) }) : t('download.download') }))
        return anchor
      }

      function downloadInfoRow(platform, opts) {
        return el('div', { class: 'urm-download-item' + (opts && opts.recommended ? ' is-recommended' : '') },
          el('span', { class: 'urm-download-icon' }, icon(DOWNLOAD_PLATFORM_ICONS[platform] || 'laptop', 18)),
          el('div', { class: 'urm-download-item-main' },
            el('div', { class: 'urm-download-item-top' },
              el('b', { class: 'urm-download-item-title', title: downloadPlatformName(platform), text: downloadPlatformName(platform) }),
              downloadAction(platform, false)),
            el('span', { class: 'urm-download-item-desc', title: downloadPlatformDesc(platform), text: downloadPlatformDesc(platform) })))
      }

      function downloadRenderBody(container, state) {
        container.replaceChildren()
        if (state && state.data) {
          var data = state.data
          var urls = data.urls && typeof data.urls === 'object' ? data.urls : {}
          var hasAny = DOWNLOAD_PLATFORMS.some(function (k) { return !!urls[k] })
          if (!hasAny) {
            container.appendChild(el('div', { class: 'urm-share-error' },
              el('p', { text: t('download.noneYet') }),
              el('div', { class: 'urm-row' }, downloadFallbackLink())))
            return
          }
          var recommended = data.recommended && urls[data.recommended] ? data.recommended : null
          var recBody = recommended
            ? el('div', { class: 'urm-download-rec' },
                el('span', { class: 'urm-download-icon' }, icon(DOWNLOAD_PLATFORM_ICONS[recommended] || 'laptop', 22)),
                el('span', { class: 'urm-download-item-text' },
                  el('b', { text: downloadPlatformName(recommended) }),
                  el('span', { text: downloadPlatformDesc(recommended) })),
                downloadAction(recommended, true))
            : el('p', { class: 'urm-muted', text: t('download.pickBelow') })
          container.appendChild(el('section', { class: 'urm-download-section' },
            el('h3', { text: t('download.recommended') }),
            recBody))
          // 推荐平台已单独展示，其余平台按两列排布，降低弹窗整体高度
          var otherPlatforms = DOWNLOAD_PLATFORMS.filter(function (key) { return !!urls[key] && key !== recommended })
          if (otherPlatforms.length) {
            var list = el('div', { class: 'urm-download-list' })
            otherPlatforms.forEach(function (key) {
              list.appendChild(downloadInfoRow(key, { recommended: false }))
            })
            container.appendChild(el('section', { class: 'urm-download-section' },
              el('h3', { text: t('download.others') }),
              list))
          }
          container.appendChild(el('div', { class: 'urm-download-foot' },
            el('span', { text: t('download.sourceNote') }),
            downloadFallbackLink()))
          return
        }
        if (state && state.error) {
          container.appendChild(el('div', { class: 'urm-share-error' },
            el('p', { text: t('download.loadFailed') }),
            el('div', { class: 'urm-row' },
              el('button', { 'data-j-id': 'download_retry', type: 'button', class: 'urm-btn', text: t('download.retry'), onclick: function () {
                downloadLoad()
              } }),
              downloadFallbackLink())))
          return
        }
        container.appendChild(el('div', { class: 'urm-share-loading-status' },
          el('span', { class: 'urm-share-spinner' }),
          el('span', { text: t('download.loading') })))
      }

      function downloadLoad() {
        var current = download
        if (!current) return
        current.loadSeq += 1
        var seq = current.loadSeq
        current.data = null
        current.error = null
        downloadRenderBody(current.body, { loading: true })
        var op = journey.operation('download_load')
        api('GET', '/client-download', null, op).then(function (r) {
          if (download !== current || seq !== current.loadSeq) return
          journey.response(op, r)
          if (!r.ok || !r.data) {
            current.error = r.error || { error_code: 'DOWNLOAD_UNAVAILABLE' }
            downloadRenderBody(current.body, { error: current.error })
            return
          }
          current.data = r.data
          downloadRenderBody(current.body, { data: current.data })
        }, function () {
          if (download !== current || seq !== current.loadSeq) return
          current.error = { error_code: 'NETWORK_UNAVAILABLE' }
          downloadRenderBody(current.body, { error: current.error })
        })
      }

      function openDownload() {
        if (download) return
        var titleId = 'urm-download-title'
        var closeBtn = el('button', { 'data-j-id': 'download_close', type: 'button', class: 'urm-share-close', 'aria-label': t('download.close'), onclick: function () { closeDownload('button') } }, icon('close', 16))
        var body = el('div')
        var noticeBox = el('div')
        var box = el('div', { class: 'urm urm-share-box urm-download-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
          el('div', { class: 'urm-share-head' },
            el('div', null,
              el('h2', { id: titleId, text: t('download.title') }),
              el('p', { text: t('download.subtitle') })),
            closeBtn),
          noticeBox,
          body)
        var mask = el('div', { class: 'urm-mask', 'aria-hidden': 'true' })
        var layer = el('div', { class: 'urm-overlay urm-share-overlay', role: 'presentation' }, mask, box)
        var state = { layer: layer, body: body, noticeBox: noticeBox, notice: null, lastToken: '', closeBtn: closeBtn, loadSeq: 0, keyHandler: null }
        download = state
        mask.addEventListener('click', function () { closeDownload('mask') })
        state.keyHandler = function (e) {
          if (e.key === 'Escape' && download === state) {
            if (typeof e.stopPropagation === 'function') e.stopPropagation()
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
            if (typeof e.preventDefault === 'function') e.preventDefault()
            closeDownload('escape')
          }
        }
        try { window.addEventListener('keydown', state.keyHandler, true) } catch (e) {}
        document.body.appendChild(layer)
        journey.bind(layer)
        journey.show('download')
        try { box.focus({ preventScroll: true }) } catch (e) { try { box.focus() } catch (e2) {} }
        downloadLoad()
      }

      function closeDownload(reason) {
        if (!download) return
        var state = download
        download = null
        if (!disposed) {
          journey.emit(journey.operation('download_close'), 'dialog', 'closed', 'none', { method: reason })
          journey.show('paired')
        }
        state.loadSeq += 1
        if (state.keyHandler) {
          try { window.removeEventListener('keydown', state.keyHandler, true) } catch (e) {}
        }
        if (state.layer && state.layer.parentNode) state.layer.parentNode.removeChild(state.layer)
      }

      // 已连接首屏插画：随插件本地打包，不依赖外部资源
      function heroIllustration() {
        return el('img', { class: 'urm-hero-ill', src: '/uumit-remote/hero-device.png', alt: '', draggable: 'false' })
      }

      function heroCopyButton(url) {
        var btn = el('button', { type: 'button', 'data-j-id': 'copy_address', class: 'urm-hero-copy', title: t('address.copyAddress'), 'aria-label': t('address.copyAddress') }, icon('copy', 15))
        var timer = null
        function reset() {
          btn.classList.remove('urm-copied')
          btn.replaceChildren(icon('copy', 15))
          btn.title = t('address.copyAddress')
          btn.setAttribute('aria-label', t('address.copyAddress'))
        }
        btn.addEventListener('click', function () {
          clipboard(url, function () {
            clearTimeout(timer)
            btn.classList.add('urm-copied')
            btn.replaceChildren(icon('check', 14), el('span', { text: t('common.copied') }))
            btn.title = t('common.copied')
            btn.setAttribute('aria-label', t('common.copied'))
            timer = setTimeout(reset, 1600)
          })
        })
        return btn
      }

      function heroDesc(s, st) {
        var svc = s.service
        var tunnel = s.tunnel || {}
        if (svc && svc.tier === 'disabled') return t('status.closedDesc')
        if (svc && tunnel.state === 'online') return t('hero.desc.online')
        return st && st[2] ? st[2] : ''
      }

      function addressSection(s) {
        var d = s.device || {}
        var svc = s.service
        var st = connectionStatus(s)
        var desc = heroDesc(s, st)
        var main = el('div', { class: 'urm-hero-main' },
          el('div', { class: 'urm-hero-status' },
            el('span', { class: 'urm-dot ' + st[0] }),
            el('b', { class: st[0], text: st[1] })),
          el('div', { class: 'urm-hero-title', title: d.device_name || '', text: d.device_name || t('device.thisComputer') }),
          desc ? el('div', { class: 'urm-hero-desc', title: desc, text: desc }) : null)
        if (svc && svc.entry_url) {
          main.appendChild(el('div', { class: 'urm-hero-url-row' },
            el('a', { 'data-j-id': 'open_remote', class: 'urm-hero-url', href: svc.entry_url, target: '_blank', rel: 'noopener', title: svc.entry_url, text: shortURL(svc.entry_url) }),
            heroCopyButton(svc.entry_url)))
          if (!svc.full_access) main.appendChild(el('p', { class: 'urm-hint warn', text: t('address.legacyWarning') }))
        }
        var canOpen = !!(svc && svc.entry_url && svc.tier !== 'disabled')
        var openBtn = canOpen
          ? el('a', {
              'data-j-id': 'open_remote', class: 'urm-hero-open',
              href: svc.entry_url,
              target: '_blank',
              rel: 'noopener',
              title: t('address.openInBrowser'),
            }, icon('external', 15), el('span', { text: t('address.open') }))
          : el('button', { type: 'button', class: 'urm-hero-open', disabled: true },
              icon('external', 15), el('span', { text: t('address.open') }))
        return el('div', { class: 'urm-hero' },
          el('div', { class: 'urm-hero-art' }, heroIllustration()),
          main,
          openBtn)
      }

      // 次要连接信息与分享设置统一收进「更多连接信息」，放在操作入口之后
      function moreInfoSection(s) {
        var d = s.device || {}
        var svc = s.service
        var tunnel = s.tunnel || {}
        var moreBody = el('div', { class: 'urm-more-body' },
          el('div', { class: 'urm-mini-row' }, el('span', { text: t('address.uumitAddress') }),
            d.address ? el('a', { 'data-j-id': 'open_device', class: 'urm-link', href: d.address, target: '_blank', rel: 'noopener', title: d.address, text: shortURL(d.address) }) : el('span', { text: '—' }),
            d.address ? iconCopy(d.address, t('address.copyAddress')) : el('span')),
          el('div', { class: 'urm-mini-row' }, el('span', { text: t('address.connection') }),
            el('span', { text: tunnel.state === 'online' ? (tunnel.transport === 'wss' ? t('address.transportWss') : t('address.transportDirect')) : '—' }), el('span')),
          el('div', { class: 'urm-mini-row' }, el('span', { text: t('address.appName') }), el('span', { text: svc ? svc.name : '—' }), el('span')))
        if (svc) {
          var tierNode = tierBlock(s)
          if (tierNode) moreBody.appendChild(tierNode)
          var stockNode = sharingBlock(s)
          if (stockNode) moreBody.appendChild(stockNode)
        }
        moreBody.appendChild(el('div', { class: 'urm-more-disconnect' },
          el('button', {
            type: 'button',
            disabled: state.busy,
            'data-j-id': 'unpair', text: t('address.disconnect'),
            onclick: function () {
              confirmDialog(t('address.disconnectConfirmTitle'), t('address.disconnectConfirmBody'), t('address.disconnectConfirmOk'), true).then(function (yes) {
                if (yes) act('POST', '/unpair')
              })
            },
          })))
        var more = el('details', { class: 'urm-more urm-more-secondary', open: state.moreOpen },
          el('summary', { 'data-j-id': 'details', text: t('address.moreInfo') }),
          moreBody)
        more.addEventListener('toggle', function () {
          state.moreOpen = more.open
          if (more.open && s.service && s.service.tier === 'granted' && !state.management && !state.managementError) {
            loadManagement().then(function () { render(true) })
          }
        })
        return more
      }

      function promoBanner(s) {
        if (promoDismissed) return null
        if (!promoImpressionSent) {
          promoImpressionSent = true
          journey.emit(journey.operation('promo_view'), 'dialog', 'shown')
        }
        var link = el('a', {
          'data-j-id': 'download_open', class: 'urm-promo-link',
          href: DOWNLOAD_FALLBACK_URL,
          title: t('promo.client'),
          onclick: function (e) {
            if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return
            if (e && typeof e.preventDefault === 'function') e.preventDefault()
            openDownload()
          },
        },
          el('span', { class: 'urm-promo-icon' }, icon('download', 15)),
          el('span', { class: 'urm-promo-text', text: t('promo.client') }),
          el('span', { class: 'urm-promo-cta' }, el('span', { text: t('promo.cta') }), icon('download', 13)))
        var close = el('button', {
          type: 'button',
          'data-j-id': 'promo_dismiss', class: 'urm-promo-close',
          'aria-label': t('promo.close'),
          title: t('promo.close'),
          onclick: function () {
            promoDismissed = true
            render(true)
          },
        }, icon('close', 14))
        // 有地址时用箭头从推广条指向上方应用地址
        var arrow = s && s.service && s.service.entry_url
          ? el('img', { class: 'urm-promo-arrow', src: '/uumit-remote/promo-arrow.png', alt: '', 'aria-hidden': 'true', draggable: 'false' })
          : null
        return el('div', { class: 'urm-promo' }, arrow, link, close)
      }

      function moreActionsSection(s) {
        var base = s && s.web_base ? String(s.web_base).replace(/\/+$/, '') : ''
        return el('div', { class: 'urm-actions-section' },
          el('h2', { class: 'urm-section-title', text: t('actions.title') }),
          el('div', { class: 'urm-actions-grid' },
            actionCard('users', t('actions.invite'), t('actions.inviteDesc'), '', function () { openShare() }),
            actionCard('edit', t('actions.manageAddress'), t('actions.manageAddressDesc'), base ? base + '/address' : ''),
            actionCard('laptop', t('actions.manageDevices'), t('actions.manageDevicesDesc'), base ? base + '/address/devices' : ''),
            actionCard('help', t('actions.help'), t('actions.helpDesc'), PLATFORM_LANDING_URL)))
      }

      function tierBlock(s) {
        var svc = s.service
        if (!svc) return null
        var list = el('div', { class: 'urm-tiers', role: 'radiogroup', 'aria-label': t('tier.aria') })
        TIER_ORDER.forEach(function (tier) {
          var on = svc.tier === tier
          var input = el('input', { 'data-j-id': 'exposure_' + tier, type: 'radio', name: 'urm-tier', value: tier, checked: on, disabled: state.busy })
          var label = el('label', { class: 'urm-tier' + (on ? ' on' : ''), 'data-disabled': state.busy && !on },
            input, el('span', { class: 'urm-radio', 'aria-hidden': 'true' }),
            el('span', { class: 'urm-tier-text' }, el('b', { text: t('tier.' + tier + '.name') }), el('small', { text: t('tier.' + tier + '.desc') })))
          input.addEventListener('change', function () {
            if (tier === 'public') {
              confirmDialog(t('tier.publicConfirm.title'), t('tier.publicConfirm.body'), t('tier.publicConfirm.ok'), true).then(function (yes) {
                if (yes) act('POST', '/exposure', { tier: 'public', confirm: true })
                else render(true)
              })
              return
            }
            act('POST', '/exposure', { tier: tier })
          })
          list.appendChild(label)
        })
        return el('div', { class: 'more-sub' },
          el('h3', { text: t('tier.title') }),
          el('p', { class: 'urm-muted', text: t('tier.subtitle') }),
          list)
      }

      function sharingBlock(s) {
        var svc = s.service
        if (!svc || svc.tier !== 'granted') return null
        var m = state.management
        if (state.managementError) {
          var link = state.managementError.error_code === 'FEATURE_REQUIRED' ? webLink('/address/grants', t('sharing.webGrants')) : null
          return el('div', { class: 'more-sub' },
            el('h3', { text: t('sharing.title') }),
            el('p', { class: 'urm-muted' }, errorText(state.managementError, t), link ? ' ' : null, link))
        }
        if (!m) {
          return el('div', { class: 'more-sub' },
            el('h3', { text: t('sharing.title') }),
            el('p', { class: 'urm-muted', text: t('sharing.reading') }))
        }
        var defs = m.invite_defaults || { expires_in_days: 7, max_expires_in_days: 30, max_uses: 1, max_uses_cap: 10 }
        var days = el('input', { 'data-j-field': 'invite_days', type: 'number', min: '1', max: String(defs.max_expires_in_days), value: String(defs.expires_in_days), 'aria-label': t('sharing.daysAria') })
        var uses = el('input', { 'data-j-field': 'invite_uses', type: 'number', min: '1', max: String(defs.max_uses_cap), value: String(defs.max_uses), 'aria-label': t('sharing.usesAria') })
        var inviteBox = el('div', null,
          el('h3', { text: t('sharing.inviteLink') }),
          el('div', { class: 'urm-row' }, t('sharing.validPrefix'), days, t('sharing.validMiddle'), uses, t('sharing.validSuffix'),
            el('button', { 'data-j-id': 'invite_create', type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: t('sharing.generate'), onclick: function () {
              act('POST', '/invites', { expires_in_days: Number(days.value), max_uses: Number(uses.value) }, function (data) { state.invite = data })
            } })))
        if (state.invite && state.invite.invite_url) {
          inviteBox.appendChild(el('div', { class: 'urm-notice urm-mt' }, t('sharing.inviteNotice'),
            el('div', { class: 'urm-row urm-mt' }, el('span', { class: 'urm-link', text: state.invite.invite_url }), copyButton(state.invite.invite_url))))
        }
        var invites = el('ul', { class: 'urm-list' })
        ;(m.invites || []).filter(function (i) { return i.status === 'active' || i.status === 'pending' }).forEach(function (i) {
          invites.appendChild(el('li', null,
            el('span', null, t('sharing.inviteMeta', {
              scope: i.service_name ? t('sharing.scopeApp') : t('sharing.scopeAddress'),
              used: i.used_count,
              max: i.max_uses,
              date: new Date(i.expires_at).toLocaleDateString(i18nIntl(i18n)),
            })),
            i.service_name ? el('button', { 'data-j-id': 'invite_revoke', class: 'urm-btn urm-danger', text: t('sharing.revoke'), onclick: function () { act('POST', '/invites/revoke', { invite_id: i.invite_id }) } }) : el('span', { class: 'urm-muted', text: t('sharing.revokeOnWeb') })))
        })
        var grants = el('ul', { class: 'urm-list' })
        ;(m.grants || []).filter(function (g) { return g.status === 'active' }).forEach(function (g) {
          var p = g.grantee || {}
          grants.appendChild(el('li', null,
            el('span', null, (p.nickname || p.masked_phone || g.grantee_user_id) + (g.service_name ? '' : t('sharing.grantScopeSuffix'))),
            g.service_name ? el('button', { 'data-j-id': 'grant_revoke', class: 'urm-btn urm-danger', text: t('sharing.revokeGrant'), onclick: function () {
              confirmDialog(t('sharing.revokeGrantTitle'), t('sharing.revokeGrantBody'), t('sharing.revokeGrantOk'), true).then(function (yes) { if (yes) act('POST', '/grants/revoke', { grant_id: g.grant_id }) })
            } }) : el('span', { class: 'urm-muted', text: t('sharing.revokeOnWeb') })))
        })
        var byPhone = null
        if (m.features && m.features.grant_by_contact) {
          var phone = el('input', { 'data-j-field': 'member_contact', type: 'tel', placeholder: t('sharing.phonePlaceholder'), 'aria-label': t('sharing.phoneAria') })
          var found = state.lookup
          byPhone = el('div', null, el('h3', { text: t('sharing.byPhone') }),
            el('div', { class: 'urm-row' }, phone, el('button', { 'data-j-id': 'member_search', class: 'urm-btn', text: t('sharing.search'), onclick: function () {
              act('POST', '/members/lookup', { phone: phone.value }, function (data) { state.lookup = data })
            } })),
            found ? (found.found && !found.is_self && found.person
              ? el('div', { class: 'urm-row urm-mt' }, (found.person.nickname || '') + ' ' + (found.person.masked_phone || ''),
                el('button', { 'data-j-id': 'grant_create', class: 'urm-btn urm-primary', text: t('sharing.grantUse'), onclick: function () {
                  act('POST', '/grants', { user_id: found.person.user_id }, function () { state.lookup = null })
                } }))
              : el('p', { class: 'urm-muted urm-mt', text: found.is_self ? t('sharing.selfAccount') : t('sharing.notFound') })) : null)
        }
        return el('div', { class: 'more-sub' },
          el('h3', { text: t('sharing.title') }),
          el('p', { class: 'urm-muted', text: t('sharing.subtitle') }),
          inviteBox,
          el('h3', { text: t('sharing.activeInvites') }), invites.childNodes.length ? invites : el('p', { class: 'urm-muted', text: t('common.none') }),
          byPhone,
          el('h3', { text: t('sharing.grantedPeople') }), grants.childNodes.length ? grants : el('p', { class: 'urm-muted', text: t('common.none') }))
      }

      function updateBlocking(s) {
        var u = s && s.update
        return !!(u && (u.state === 'update_required' || u.state === 'unsupported'))
      }

      function openPlugin() {
        if (typeof o.openPluginPage === 'function') {
          try {
            if (o.openPluginPage()) return
          } catch (e) {}
        }
        state.message = { kind: 'warn', text: t('update.openPluginWarn') }
        render(true)
      }

      function updateTarget(u) {
        return (u && (u.target_version || u.latest_compatible || u.latest)) || ''
      }

      function canInlineUpdate(s) {
        if (typeof o.applyUpdate !== 'function') return false
        if (typeof o.canUpdate === 'function') {
          try {
            if (!o.canUpdate()) return false
          } catch (e) {
            return false
          }
        }
        var u = s && s.update
        return !!(u && u.state !== 'ok' && updateTarget(u))
      }

      function makeRequestId() {
        try {
          if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
        } catch (e) {}
        return 'uumit-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      }

      function updateStepText(step) {
        var key = 'update.step.' + (step || 'checking')
        var label = t(key)
        return label === key ? t('update.running') : label
      }

      function updateFailureText(outcome, target) {
        var kind = outcome && outcome.kind
        if (kind === 'cancelled') return t('update.cancelled')
        var reason = outcome && outcome.reason ? '：' + outcome.reason : ''
        if (kind === 'restored') return t('update.failedRestored', { target: outcome.target || target, version: outcome.version }) + reason
        if (kind === 'broken') return t('update.failedBroken', { target: outcome.target || target, version: outcome.version }) + reason
        if (outcome && outcome.pendingBuilds && outcome.pendingBuilds.length) return t('update.pendingBuilds') + reason
        return t('update.failedKeep', { version: (outcome && (outcome.target || outcome.version)) || target }) + reason
      }

      function runUpdate(version) {
        if (!version || (state.updateRun && state.updateRun.phase === 'running')) return
        var op = journey.operation('update_start')
        if (typeof o.applyUpdate !== 'function') {
          journey.emit(op, 'update', 'unavailable', 'unsupported')
          openPlugin()
          return
        }
        var requestId = makeRequestId()
        state.updateRun = { phase: 'running', target: version, requestId: requestId, step: 'checking' }
        state.updateOutcome = null
        state.message = null
        render(true)
        var offProgress = null
        if (typeof o.subscribeUpdateProgress === 'function') {
          try {
            offProgress = o.subscribeUpdateProgress(function (progress) {
              if (!progress || !state.updateRun || state.updateRun.requestId !== progress.requestId) return
              var step = progress.step || ''
              if (!step || state.updateRun.step === step) return
              state.updateRun.step = step
              render(true)
            })
          } catch (e) {
            offProgress = null
          }
        }
        var stopProgress = function () {
          if (typeof offProgress === 'function') {
            try { offProgress() } catch (e) {}
          }
          offProgress = null
        }
        Promise.resolve()
          .then(function () { return o.applyUpdate(version, requestId) })
          .then(function (answer) {
            stopProgress()
            if (disposed) return
            handleUpdateAnswer(answer, version, op)
          }, function (error) {
            stopProgress()
            if (disposed) return
            handleUpdateAnswer({ ok: false, error: { message: error && error.message ? error.message : String(error) } }, version, op)
          })
      }

      function handleUpdateAnswer(answer, version, op) {
        var outcome = normalizeUpdateOutcome(answer, version)
        journey.emit(op, 'update', outcome.kind === 'applied' ? 'success' : outcome.kind === 'restart' ? 'pending' : outcome.kind === 'cancelled' ? 'cancelled' : 'failed')
        if (typeof o.invalidateUpdate === 'function') {
          try { o.invalidateUpdate() } catch (e) {}
        }
        if (outcome.kind === 'applied') {
          state.updateRun = null
          state.updateOutcome = outcome
          state.localUpdate = null
          render(true)
          refreshLocalUpdate(true)
          return
        }
        if (outcome.kind === 'restart') {
          state.updateRun = null
          state.updateOutcome = outcome
          render(true)
          refreshLocalUpdate(true)
          return
        }
        state.updateRun = null
        state.updateOutcome = null
        state.message = { kind: outcome.kind === 'cancelled' ? 'warn' : 'bad', text: updateFailureText(outcome, version) }
        render(true)
        refreshLocalUpdate(true)
      }

      function updateOutcomeBanner(s) {
        var outcome = state.updateOutcome
        if (!outcome) return null
        if (outcome.kind === 'applied') {
          var actions = el('div', { class: 'urm-update-actions' },
            el('button', {
              type: 'button',
              class: 'urm-btn urm-primary',
              'data-j-id': 'update_close', text: t('update.refreshPage'),
              onclick: function () {
                try { window.location.reload() } catch (e) {}
              },
            }))
          return el('div', { class: 'urm-banner urm-update-banner info' },
            el('div', { class: 'urm-update-main' },
              el('span', { class: 'urm-update-icon' }, icon('update', 15)),
              el('div', { class: 'urm-update-copy' },
                el('div', { class: 'urm-update-title', text: t('update.doneApplied', { version: outcome.version || '' }) }),
                el('div', { class: 'urm-update-meta', text: t('update.doneAppliedDetail') }))),
            actions)
        }
        if (outcome.kind === 'restart') {
          return el('div', { class: 'urm-banner urm-update-banner warn' },
            el('div', { class: 'urm-update-main' },
              el('span', { class: 'urm-update-icon' }, icon('warning', 15)),
              el('div', { class: 'urm-update-copy' },
                el('div', { class: 'urm-update-title', text: t('update.doneRestart', { version: outcome.version || '' }) }),
                el('div', { class: 'urm-update-meta', text: t('update.doneRestartDetail') }))))
        }
        return null
      }

      function compatBanner(s) {
        var c = s && s.compat
        if (!c || !c.level || c.level === 'ok') return null
        var bad = c.level === 'unsupported' || s.state === 'unavailable'
        var detail = ''
        if (c.reason === 'dsh-version') {
          detail = t('compat.detailVersion', {
            dsh: c.dsh_version || t('common.unknown'),
            required: (c.requirements && c.requirements.engines_dsh) || t('common.unknown'),
          })
        } else if (c.missing && c.missing.length) {
          detail = t('compat.detailMissing', { missing: c.missing.join(', ') })
        } else if (c.reason) {
          detail = t('compat.detailReason', { reason: c.reason })
        }
        var node = el('div', { class: 'urm-banner ' + (bad ? 'bad' : 'warn') },
          el('h2', null, icon('warning', 16), bad ? t('compat.incompatible') : t('compat.incomplete')),
          el('p', { text: detail || t('compat.detailFallback') }),
          el('p', { class: 'urm-muted', text: t('compat.paused') }))
        var actions = el('div', { class: 'urm-actions' },
          el('button', { 'data-j-id': 'update_open', type: 'button', class: 'urm-btn urm-primary', text: t('update.openPlugin'), onclick: openPlugin }))
        node.appendChild(actions)
        return node
      }

      function updateBanner(s) {
        if (state.updateOutcome && (state.updateOutcome.kind === 'applied' || state.updateOutcome.kind === 'restart')) return null
        if (state.updateRun && state.updateRun.phase === 'running') {
          var runningTarget = state.updateRun.target || updateTarget(s && s.update)
          var runningMain = el('div', { class: 'urm-update-main' },
            el('span', { class: 'urm-update-icon' }, el('span', { class: 'urm-share-spinner' })),
            el('div', { class: 'urm-update-copy' },
              el('div', { class: 'urm-update-title', text: t('update.running') + (runningTarget ? ' · ' + runningTarget : '') }),
              el('div', { class: 'urm-update-meta', text: updateStepText(state.updateRun.step) })))
          var runningActions = el('div', { class: 'urm-update-actions' },
            el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: true, text: t('update.running') }))
          return el('div', { class: 'urm-banner urm-update-banner info' }, runningMain, runningActions)
        }
        var u = s && s.update
        if (!u || u.state === 'ok') return null
        var fp = updateFingerprint(s)
        var dismissible = u.state === 'update_available'
        if (dismissible && state.dismissed === fp) return null
        var tone = dismissible ? 'info' : 'bad'
        var titleBase = dismissible ? t('update.titleAvailable')
          : u.state === 'update_required' ? t('update.titleRequired')
            : t('update.titleUnsupported')
        var target = updateTarget(u)
        var inline = canInlineUpdate(s)
        var title = target ? titleBase + ' · ' + target : titleBase
        var hostKind = s.host_kind || u.host_kind || ''
        var dsh = s.dsh_version || (s.compat && s.compat.dsh_version) || ''
        var command = inline ? '' : updateInstruction(s)
        var metaParts = []
        if (hostKind) metaParts.push(hostLabel(hostKind, t))
        if (dsh) metaParts.push('DSH ' + dsh)
        if (u.message) metaParts.push(u.message)
        if (u.wait_seconds > 0) metaParts.push(t('update.waitHours', { hours: Math.ceil(u.wait_seconds / 3600) }))
        var meta = el('div', { class: 'urm-update-meta' })
        var summary = metaParts.join(' · ')
        if (command) {
          if (summary) meta.appendChild(el('span', { text: summary + ' · ' }))
          meta.appendChild(el('span', null, t('update.cliPrefix'), el('code', { text: command, title: command })))
        } else if (hostKind === 'desktop' && !inline) {
          meta.appendChild(el('span', { text: summary ? summary + ' · ' + t('update.desktopSuffix') : t('update.desktopSuffix') }))
        } else if (summary) {
          meta.appendChild(el('span', { text: summary }))
        }
        var main = el('div', { class: 'urm-update-main' },
          el('span', { class: 'urm-update-icon' }, icon('update', 15)),
          el('div', { class: 'urm-update-copy' },
            el('div', { class: 'urm-update-title', text: title }),
            meta))
        var actions = el('div', { class: 'urm-update-actions' })
        if (inline) {
          actions.appendChild(el('button', { 'data-j-id': 'update_start', type: 'button', class: 'urm-btn urm-primary', text: t('update.now'), onclick: function () { runUpdate(target) } }))
          actions.appendChild(el('button', { 'data-j-id': 'update_open', type: 'button', class: 'urm-btn', text: t('update.openPlugin'), onclick: openPlugin }))
        } else {
          actions.appendChild(el('button', { 'data-j-id': 'update_open', type: 'button', class: 'urm-btn urm-primary', text: t('update.openPlugin'), onclick: openPlugin }))
        }
        if (command) actions.appendChild(copyButton(command, t('update.copyCommand')))
        if (u.changelog_url) actions.appendChild(el('a', { 'data-j-id': 'update_notes', class: 'urm-btn', href: u.changelog_url, target: '_blank', rel: 'noopener' }, icon('external', 14), t('update.changelog')))
        if (dismissible) actions.appendChild(el('button', { 'data-j-id': 'update_dismiss', type: 'button', class: 'urm-btn', text: t('update.dismiss'), onclick: function () { writeDismiss(fp); state.dismissed = fp; render(true) } }))
        return el('div', { class: 'urm-banner urm-update-banner ' + tone }, main, actions)
      }

      function activeElsewhereBanner(s) {
        if (!s || !s.active_elsewhere) return null
        var other = s.active_elsewhere
        var label = hostLabel(other.host_kind, t)
        var detail = other.plugin_version ? t('elsewhere.detail', {
          version: other.plugin_version,
          dsh: other.dsh_version && other.dsh_version !== 'unknown' ? t('elsewhere.detailDsh', { dsh: other.dsh_version }) : '',
        }) : ''
        return el('div', { class: 'urm-banner warn' },
          el('h2', null, icon('warning', 16), t('elsewhere.title', { host: label })),
          el('p', { text: t('elsewhere.body', { host: label, detail: detail }) }),
          el('div', { class: 'urm-actions' },
            el('button', { 'data-j-id': 'reconnect', type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: t('elsewhere.connect'), onclick: function () { act('POST', '/reconnect') } })))
      }

      // 页脚：版本信息 + 平台落地页、官网、文档与隐私链接（新标签页打开）
      function footerLink(href, text, action) {
        return el('a', { 'data-j-id': action, class: 'urm-foot-link', href: href, target: '_blank', rel: 'noopener', title: href }, el('span', { text: text }), icon('external', 12))
      }

      function setFoot(text) {
        foot.replaceChildren(
          el('span', { class: 'urm-foot-meta', text: text }),
          el('span', { class: 'urm-foot-links' },
            footerLink(PLATFORM_LANDING_URL, t('footer.about'), 'footer_about'),
            footerLink(SITE_HOME_URL, t('footer.site'), 'footer_site'),
            footerLink(GITHUB_URL, t('footer.github'), 'footer_github')))
      }

      function footText(s) {
        // 左下角只保留简洁的插件版本号，宿主与 DSH 版本在更新/诊断场景再展示
        var version = String((s && s.plugin_version) || '').replace(/^v/i, '')
        return version ? 'v' + version : ''
      }

      // 轮询结果与上次相同就不重画；用户正在输入时推迟，避免清掉手机号、天数等输入
      function render(force) {
        if (disposed) return
        var key = JSON.stringify([state.status, state.localUpdate, state.management, state.managementError, state.busy, state.message, state.lookup, state.invite, state.dismissed, state.pairAutoTried, state.pairTrying, state.guide, state.updateRun, state.updateOutcome, i18nIntl(i18n)])
        if (!force && key === lastRendered) return
        var active = document.activeElement
        if (!force && active && wrap.contains(active) && active.tagName === 'INPUT' && active.type !== 'radio') return
        lastRendered = key
        var s = mergeStatusUpdate(state.status, state.localUpdate)
        view.replaceChildren()
        if (!s) {
          var loading = state.message
            ? el('div', { class: 'urm-notice ' + (state.message.kind || 'bad'), text: state.message.text || t('common.readStatusFailed') })
            : el('p', { class: 'urm-muted', text: t('common.readingStatus') })
          view.appendChild(card('', loading))
          return
        }
        noticeView().forEach(function (n) { view.appendChild(n) })
        var cb = compatBanner(s)
        if (cb) view.appendChild(cb)
        var ob = updateOutcomeBanner(s)
        if (ob) view.appendChild(ob)
        var ub = updateBanner(s)
        if (ub) view.appendChild(ub)
        if (s.compat && s.compat.level && s.compat.level !== 'ok') {
          journey.show('blocked')
          // 兼容性问题时不展示常规配对/管理操作，只保留原因与诊断
          setFoot(footText(s))
          return
        }
        journey.show(share ? 'share' : download ? 'download' : s.state)
        journey.observe(s)
        if (s.state === 'unavailable') {
          view.appendChild(card('', el('p', { class: 'urm-muted', text: t('unavailable') })))
        } else if (s.state === 'unpaired') {
          var gd = onboardingCard()
          if (gd) view.appendChild(gd)
          view.appendChild(unpairedView())
        }
        else if (s.state === 'pairing') view.appendChild(pairingView(s.pairing))
        else {
          var ab = activeElsewhereBanner(s)
          if (ab) view.appendChild(ab)
          var rib = registerIssueBanner(s)
          if (rib) view.appendChild(rib)
          var cg = connectedGuideCard(s)
          if (cg) view.appendChild(cg)
          view.appendChild(addressSection(s))
          var promo = promoBanner(s)
          if (promo) view.appendChild(promo)
          view.appendChild(moreActionsSection(s))
          view.appendChild(moreInfoSection(s))
        }
        setFoot(footText(s))
      }

      function loadManagement() {
        var s = state.status
        if (!s || s.state !== 'paired' || !s.service || s.service.tier !== 'granted') {
          state.management = null
          state.managementError = null
          return Promise.resolve()
        }
        var op = journey.operation('management')
        return api('GET', '/management', null, op).then(function (r) {
          journey.response(op, r)
          state.management = r.ok ? r.data : null
          state.managementError = r.ok ? null : r.error
        })
      }

      function refreshLocalUpdate(force) {
        if (typeof o.probeUpdate !== 'function') return
        Promise.resolve()
          .then(function () { return o.probeUpdate() })
          .then(function (u) {
            if (disposed) return
            var next = u || null
            if (JSON.stringify(state.localUpdate) === JSON.stringify(next)) return
            state.localUpdate = next
            render(force)
          }, function () {})
      }

      function refresh(force) {
        refreshLocalUpdate(force)
        return api('GET', '/status').then(function (r) {
          if (disposed) return
          if (!r.ok) {
            journey.statusFailed(r)
            state.message = { kind: 'bad', text: errorText(r.error, t), error: r.error }
            render(force)
            return
          }
          var prevTier = state.status && state.status.service && state.status.service.tier
          state.status = r.data
          journey.attach(r.data)
          if (o.onStatus) o.onStatus(r.data)
          var s = r.data
          var badCompat = s && s.compat && s.compat.level && s.compat.level !== 'ok'
          if (s && s.state === 'unpaired' && !state.pairAutoTried && !state.pairPaused && !badCompat && !updateBlocking(s)) {
            state.pairAutoTried = true
            state.pairTrying = true
            return api('POST', '/pair/start').then(function (started) {
              state.pairTrying = false
              if (!started.ok) {
                state.message = { kind: 'bad', text: errorText(started.error, t), error: started.error }
              }
              return refresh(true)
            })
          }
          var tier = s && s.service && s.service.tier
          var p = tier === 'granted' && (force || prevTier !== 'granted' || !state.management) ? loadManagement() : Promise.resolve()
          if (tier !== 'granted') {
            state.management = null
            state.managementError = null
          }
          return p.then(function () { render(force) })
        })
      }

      function schedule() {
        if (disposed) return
        clearTimeout(pollTimer)
        var s = state.status
        var fast = s && (s.state === 'pairing' || (s.tunnel && s.tunnel.state === 'connecting') || (s.state === 'paired' && !s.service))
        pollTimer = setTimeout(function () {
          if (document.visibilityState === 'visible') refresh(false).then(schedule)
          else schedule()
        }, fast ? 2000 : 10000)
      }

      var onPageHide = function () { trackPanelClosed('pagehide') }
      try {
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('pagehide', onPageHide)
      } catch (e) {}
      render(true)
      refresh(true).then(schedule)
      return function dispose() {
        disposed = true
        trackPanelClosed('unmount')
        try {
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('pagehide', onPageHide)
        } catch (e) {}
        journey.flush()
        journey.clear()
        clearTimeout(pollTimer)
        downloadWatches.slice().forEach(stopDownloadWatch)
        clearTimeout(toastTimer)
        closeShare()
        closeDownload()
        if (typeof offLocale === 'function') offLocale()
        wrap.remove()
      }
    }

    // --- DSH 页面内的入口与弹窗 ---

    // 本机页面：回环地址，或 DSH 桌面客户端的主窗口 dsh-app://app。
    // 桌面版把该协议下的请求由主进程带 DSH 凭据代转到本机 Host，等价于在本机打开；
    // 远程页面经 UUMit 域名（http/https）打开，二者都不匹配，所以不会注册入口。
    function isLocalPage(loc) {
      var h = String((loc && loc.hostname) || '').replace(/^\[|\]$/g, '')
      if (loc && loc.protocol === 'dsh-app:' && h === 'app') return true
      return h === 'localhost' || h === '::1' || /^127\.\d+\.\d+\.\d+$/.test(h)
    }

    // 手机 + 电脑图标（16 画布描边）：远程访问入口表示手机、电脑都能打开这台 DSH。
    var ICON_PATH = 'M6 1.73h4A1.87 1.87 0 0 1 11.87 3.6v8.8a1.87 1.87 0 0 1-1.87 1.87H6a1.87 1.87 0 0 1-1.87-1.87V3.6A1.87 1.87 0 0 1 6 1.73ZM6.93 2.93h2.14M7.33 12.93h1.34'
    var MONITOR_PATHS = [
      'M2.2 3.1h11.6a.9.9 0 0 1 .9.9v6.1a.9.9 0 0 1-.9.9H2.2a.9.9 0 0 1-.9-.9V4a.9.9 0 0 1 .9-.9Z',
      'M8 11v1.9',
      'M5.4 12.9h5.2',
    ]
    // 展开态落位借外壳设置那一行的 data-slot 出口（与 dsh-mobile-plugin 同一套做法）；
    // 外壳没给这一行留插件 slot，所以认不出出口时必须退回 sidebar.footer.action 自己那一行。
    var FOOTER_ANCHOR_SELECTOR = '[data-slot="settings.launcher"]'
    var FOOTER_SEAT_SELECTOR = '[data-slot="sidebar.settings"]'
    var FOOTER_HOST_MARK = 'data-uumit-remote-footer'
    var FOOTER_HOST_CLASS = 'urm-footer-host'
    // 同排可能已有 dsh-mobile-plugin 的手机/电脑图标分组，认它的记号把我们的图标排到分组后面。
    var MOBILE_FOOTER_GROUP_SELECTOR = '[data-dshm-footer-group]'

    function dropStaleFooterHosts(doc, keep) {
      if (!doc || typeof doc.querySelectorAll !== 'function') return
      var stale = null
      try {
        stale = doc.querySelectorAll('[' + FOOTER_HOST_MARK + ']')
      } catch (e) {
        return
      }
      for (var i = 0; i < stale.length; i++) {
        var node = stale[i]
        if (node && node !== keep && node.parentElement && typeof node.remove === 'function') node.remove()
      }
    }

    // 把入口宿主节点挂到侧栏底部设置那一行（紧跟 settings.launcher 出口，或其后的手机插件分组）。
    // 返回是否真落在该行里；认不出出口/座位时返回 false，由调用方退回官方 slot 行。
    function ensureFooterHost(doc, node) {
      if (!doc || !node || typeof doc.querySelector !== 'function') return false
      var outlet = doc.querySelector(FOOTER_ANCHOR_SELECTOR)
      if (!outlet) return false
      var row = outlet.parentElement
      if (!row || typeof row.insertBefore !== 'function') return false
      // 只认侧栏底部那个座位里的 launcher，避免设置弹窗或未来别处的同名出口把入口插错位置
      if (typeof outlet.closest === 'function' && outlet.closest(FOOTER_SEAT_SELECTOR) === null) return false
      if (node.parentElement === row) return true
      var next = outlet.nextSibling
      var mobileGroup = typeof row.querySelector === 'function' ? row.querySelector(MOBILE_FOOTER_GROUP_SELECTOR) : null
      if (mobileGroup && mobileGroup.parentElement === row) next = mobileGroup.nextSibling
      row.insertBefore(node, next)
      return true
    }
    // 供 DSH 插件页启用引导打开本插件的远程访问面板
    var entryOpeners = []
    var pendingOpenRequest = false

    function requestOpenRemotePanel() {
      for (var i = entryOpeners.length - 1; i >= 0; i--) {
        try {
          entryOpeners[i]()
          return true
        } catch (e) {}
      }
      pendingOpenRequest = true
      return false
    }

    function createActivationGuide(React, ReactDOM, i18n) {
      var h = React.createElement
      function CloseIcon() {
        return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
      }
      function guideSteps(t) {
        return h('ol', { className: 'urm-guide-steps' }, GUIDE_STEPS.map(function (step, i) {
          return h('li', { key: i }, h('b', null, t(step[0])), t(step[1]))
        }))
      }
      return function UumitActivationGuide(props) {
        var t = props && typeof props.t === 'function' ? props.t : i18n.t
        var packageName = props && props.packageName
        var dismiss = function (openPanel) {
          markOnboardingSeen()
          try {
            if (typeof props.onDismiss === 'function') props.onDismiss()
          } catch (e) {}
          if (openPanel) requestOpenRemotePanel()
        }
        React.useEffect(function () {
          var onKey = function (e) {
            if (e.key === 'Escape') dismiss(false)
          }
          window.addEventListener('keydown', onKey)
          return function () { window.removeEventListener('keydown', onKey) }
        }, [props.onDismiss])
        if (packageName && packageName !== PLUGIN_NAME) return null
        return ReactDOM.createPortal(
          h('div', { className: 'urm-overlay', role: 'presentation' },
            h('div', { className: 'urm-mask', 'aria-hidden': 'true', onClick: function () { dismiss(false) } }),
            h('div', { className: 'urm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('activation.title') },
              h('div', { className: 'urm-head' },
                h('div', { className: 'urm-titles' }, h('h1', null, t('activation.title')), h('p', null, t('activation.subtitle'))),
                h('button', { type: 'button', className: 'urm-close', 'aria-label': t('activation.close'), onClick: function () { dismiss(false) } }, h(CloseIcon))),
              h('div', { className: 'urm-body' },
                h('div', { className: 'urm' },
                  h('div', { className: 'urm-card urm-guide' },
                    h('span', { className: 'urm-pill' }, t('activation.pill')),
                    h('h2', null, t('activation.heading')),
                    guideSteps(t)),
                  h('div', { className: 'urm-row urm-mt' },
                    h('button', { type: 'button', className: 'urm-btn urm-primary', onClick: function () { dismiss(true) } }, t('activation.start'))))))),
          document.body)
      }
    }

    function createEntry(React, ReactDOM, hostCtx, probe, i18n) {
      var h = React.createElement
      var locale = i18n || createStandaloneI18n()
      var openPluginPage = function () {
        try {
          var nav = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('pluginNavigation') : null
          if (nav && typeof nav.openBundle === 'function') {
            nav.openBundle(PLUGIN_NAME)
            return true
          }
        } catch (e) {}
        return false
      }
      var probeUpdate = probe && typeof probe.check === 'function'
        ? function () { return probe.check() }
        : undefined
      var applyUpdate = probe && typeof probe.applyUpdate === 'function'
        ? function (version, requestId) { return probe.applyUpdate(version, requestId) }
        : undefined
      var canUpdate = probe && typeof probe.canUpdate === 'function'
        ? function () { return probe.canUpdate() }
        : undefined
      var subscribeUpdateProgress = probe && typeof probe.subscribeUpdateProgress === 'function'
        ? function (fn) { return probe.subscribeUpdateProgress(fn) }
        : undefined
      var invalidateUpdate = probe && typeof probe.invalidate === 'function'
        ? function () { return probe.invalidate() }
        : undefined

      function Icon(props) {
        return h('svg', { width: props.size, height: props.size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: ICON_PATH, stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }

      function MonitorIcon(props) {
        return h('svg', { width: props.size, height: props.size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          MONITOR_PATHS.map(function (d, i) {
            return h('path', { key: i, d: d, stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' })
          }))
      }

      function CloseIcon() {
        return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
      }

      function Panel(props) {
        var t = props && typeof props.t === 'function' ? props.t : locale.t
        var bodyRef = React.useRef(null)
        React.useEffect(function () {
          if (!bodyRef.current) return undefined
          return mountManager(bodyRef.current, {
            onStatus: props.onStatus,
            entry: props.entry,
            openPluginPage: props.openPluginPage,
            guide: props.guide,
            probeUpdate: props.probeUpdate,
            applyUpdate: props.applyUpdate,
            canUpdate: props.canUpdate,
            subscribeUpdateProgress: props.subscribeUpdateProgress,
            invalidateUpdate: props.invalidateUpdate,
            i18n: locale,
          })
        }, [])
        React.useEffect(function () {
          var onKey = function (e) {
            if (e.key === 'Escape') props.onClose()
          }
          window.addEventListener('keydown', onKey)
          return function () { window.removeEventListener('keydown', onKey) }
        }, [props.onClose])
        return h('div', { className: 'urm-overlay', role: 'presentation' },
          h('div', { className: 'urm-mask', 'aria-hidden': 'true', onClick: props.onClose }),
          h('div', { className: 'urm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('panel.title') },
            h('div', { className: 'urm-head' },
              h('div', { className: 'urm-titles' }, h('h1', null, t('panel.title')), h('p', null, t('panel.subtitle'))),
              h('button', { type: 'button', className: 'urm-close', 'aria-label': t('panel.close'), onClick: props.onClose }, h(CloseIcon))),
            h('div', { className: 'urm-body', ref: bodyRef })))
      }

      return function UumitRemoteEntry(props) {
        var wide = !!(props && props.wide)
        var t = props && typeof props.t === 'function' ? props.t : locale.t
        var s = React.useState(false)
        var open = s[0]
        var setOpen = s[1]
        var st = React.useState(null)
        var status = st[0]
        var setStatus = st[1]
        var lu = React.useState(null)
        var localUpdate = lu[0]
        var setLocalUpdate = lu[1]
        var g = React.useState(false)
        var guide = g[0]
        var setGuide = g[1]
        var tickState = React.useState(0)
        var setLocaleTick = tickState[1]
        var hostState = React.useState(null)
        var footerHost = hostState[0]
        var setFooterHost = hostState[1]
        var anchoredState = React.useState(true)
        var anchored = anchoredState[0]
        var setAnchored = anchoredState[1]
        var autoChecked = React.useRef(false)
        var journeyEntry = React.useRef(null)
        var statusRef = React.useRef(null)
        var close = React.useCallback(function () { setOpen(false) }, [])
        var onStatus = React.useCallback(function (next) {
          if (!next) return
          statusRef.current = next
          setStatus(next)
        }, [])
        React.useEffect(function () {
          if (typeof locale.subscribe !== 'function') return undefined
          return locale.subscribe(function () { setLocaleTick(function (n) { return n + 1 }) })
        }, [])
        React.useEffect(function () {
          // 自动轮询状态和版本更新（面板关闭时也生效），首次安装且未连接时自动打开引导面板
          var alive = true
          var statusTimer = null
          var openTimer = null
          var lastStatusAt = 0
          function applyStatus(next) {
            if (!alive || !next) return
            statusRef.current = next
            lastStatusAt = Date.now()
            setStatus(next)
          }
          function refreshStatus() {
            return api('GET', '/status').then(function (r) {
              if (!alive || !r.ok || !r.data) return
              applyStatus(r.data)
              if (autoChecked.current) return
              autoChecked.current = true
              if (!shouldAutoOpenOnboarding(r.data)) return
              markOnboardingSeen()
              openTimer = setTimeout(function () {
                if (!alive) return
                journeyEntry.current = null
                setGuide(true)
                setOpen(true)
              }, 350)
            }, function () {})
          }
          function refreshUpdate() {
            if (!probeUpdate) return
            probeUpdate().then(function (u) {
              if (!alive) return
              setLocalUpdate(u || null)
            }, function () {})
          }
          function schedule() {
            if (!alive) return
            clearTimeout(statusTimer)
            statusTimer = setTimeout(function () {
              if (typeof document === 'undefined' || document.visibilityState === 'visible') {
                refreshStatus().then(function () { refreshUpdate(); schedule() })
              } else {
                schedule()
              }
            }, STATUS_POLL_MS)
          }
          function onVisible() {
            if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return
            if (Date.now() - lastStatusAt < 10000) return
            refreshStatus().then(function () { refreshUpdate(); schedule() })
          }
          var unsubscribeProbe = probe && typeof probe.subscribe === 'function'
            ? probe.subscribe(function () { refreshUpdate() })
            : null
          refreshStatus()
          refreshUpdate()
          schedule()
          if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
          if (typeof window !== 'undefined') window.addEventListener('focus', onVisible)
          return function () {
            alive = false
            clearTimeout(statusTimer)
            if (openTimer) clearTimeout(openTimer)
            if (unsubscribeProbe) unsubscribeProbe()
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
            if (typeof window !== 'undefined') window.removeEventListener('focus', onVisible)
          }
        }, [])
        React.useEffect(function () {
          // 注册外部打开面板的入口：DSH 插件页启用引导里的「开始连接」会调用
          var opener = function () {
            journeyEntry.current = 'panel_guide'
            markOnboardingSeen()
            setGuide(false)
            setOpen(true)
          }
          entryOpeners.push(opener)
          if (pendingOpenRequest) {
            pendingOpenRequest = false
            opener()
          }
          return function () {
            var i = entryOpeners.indexOf(opener)
            if (i >= 0) entryOpeners.splice(i, 1)
          }
        }, [])
        // 展开态：把图标按钮落到设置/头像那一行（host 由 DOM 创建，按钮经 portal 渲染进去，
        // 保留 React 状态与事件）。外壳整棵重建这一行时节点会掉线，靠 MutationObserver 补回去。
        // 窄条或认不出出口时不插，退回官方 sidebar.footer.action 行渲染原入口。
        React.useEffect(function () {
          if (!wide || typeof document === 'undefined') {
            setFooterHost(null)
            setAnchored(false)
            return undefined
          }
          var doc = document
          var node = doc.createElement('span')
          node.className = FOOTER_HOST_CLASS
          node.setAttribute(FOOTER_HOST_MARK, '')
          try {
            dropStaleFooterHosts(doc, node)
          } catch (e) {}
          setFooterHost(node)
          var attached = false
          function check() {
            var ok = false
            try {
              ok = ensureFooterHost(doc, node)
            } catch (e) {
              ok = false
            }
            if (ok !== attached) {
              attached = ok
              setAnchored(ok)
            }
          }
          check()
          var Observer = typeof window !== 'undefined' ? window.MutationObserver : undefined
          var observer = null
          var frame = 0
          if (typeof Observer === 'function' && doc.body) {
            observer = new Observer(function () {
              if (frame !== 0) return
              var raf = typeof requestAnimationFrame === 'function'
                ? requestAnimationFrame
                : function (fn) { return setTimeout(fn, 16) }
              frame = raf(function () {
                frame = 0
                check()
              })
            })
            observer.observe(doc.body, { childList: true, subtree: true })
          }
          return function () {
            if (observer !== null) observer.disconnect()
            if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
            if (typeof node.remove === 'function' && node.parentElement) node.remove()
          }
        }, [wide])
        var openFromUser = function () {
          journeyEntry.current = 'panel_sidebar'
          var current = statusRef.current
          if (current && shouldAutoOpenOnboarding(current)) {
            markOnboardingSeen()
            setGuide(true)
          } else {
            setGuide(false)
          }
          setOpen(true)
        }
        var look = entryPresentation(status, localUpdate, t)
        var tone = look.tone
        var title = look.title
        var badgeText = badgeLabel(tone, t)
        var compact = wide && anchored
        var iconSize = compact ? 20 : (wide ? 16 : 17)
        var trigger = h('button', {
          type: 'button',
          className: 'urm-trigger',
          'data-wide': compact ? 'footer' : (wide ? 'wide' : 'rail'),
          title: title,
          'aria-label': title,
          'aria-expanded': open,
          onClick: openFromUser,
        }, h('span', { className: 'urm-trigger-icons' }, h(Icon, { size: iconSize }), h(MonitorIcon, { size: iconSize })), wide && !compact ? h('span', { className: 'urm-label' }, t('entry.label')) : null, tone ? h('span', { className: 'urm-badge' + (tone === 'ok' ? '' : ' ' + tone), 'aria-hidden': 'true' }, compact ? (tone === 'update' ? t('entry.badge.new') : null) : (badgeText || null)) : null)
        return h(React.Fragment, null,
          compact ? (footerHost ? ReactDOM.createPortal(trigger, footerHost) : null) : trigger,
          open ? ReactDOM.createPortal(h(Panel, {
            onClose: close,
            entry: journeyEntry.current,
            onStatus: onStatus,
            openPluginPage: openPluginPage,
            guide: guide,
            probeUpdate: probeUpdate,
            applyUpdate: applyUpdate,
            canUpdate: canUpdate,
            subscribeUpdateProgress: subscribeUpdateProgress,
            invalidateUpdate: invalidateUpdate,
          }), document.body) : null)
      }
    }

    // DSH 0.3 起目录选择器拆成「提供方工厂 + 工作区目录流槽位」两层：
    // ui-workspace 只有在 sidebar.workspaces.directoryFlow 被占用时才显示「添加工作区」。
    // 插件在补丁里禁用了 directory-picker-auto（避免远程访问者触发宿主原生目录框），
    // 因此需要在这里补回它浏览器半侧的目录流桥接，并固定使用网页内浏览工厂。
    var DIRECTORY_FLOW_SLOTS = [
      'conversation.hero.workspace.directoryFlow',
      'sidebar.workspaces.directoryFlow',
      'workspace.picker.directoryFlow',
    ]

    function dshSupportsDirectoryFlowFactories() {
      try {
        var boot = typeof window !== 'undefined' ? window.__DSH_BOOT__ : null
        var raw = boot && boot.release && boot.release.version
        var m = /^v?(\d+)\.(\d+)/.exec(String(raw || ''))
        if (!m) return false
        var major = Number(m[1])
        var minor = Number(m[2])
        return major > 0 || minor >= 3
      } catch (e) {
        return false
      }
    }

    function DirectoryFlowBridge(props) {
      var p = props || {}
      if (typeof p.renderFactorySlot !== 'function') return null
      return p.renderFactorySlot(p.surface || 'directory.browser.web', {
        open: p.open,
        busy: p.busy,
        onPicked: p.onPicked,
        onCancel: p.onCancel,
        onError: p.onError,
      }, { fallback: null })
    }

    function DirectoryFlowOutletBridge(props) {
      var p = props || {}
      if (typeof p.renderFactorySlot !== 'function') return null
      return p.renderFactorySlot('directory.browser', {
        open: p.open,
        busy: p.busy,
        onPicked: p.onPicked,
        onCancel: p.onCancel,
        onError: p.onError,
      }, { fallback: null })
    }

    function registerDirectoryFlowBridge(ctx) {
      var slots = ctx && ctx.slots
      if (!slots || typeof slots.registerFactory !== 'function' || typeof slots.register !== 'function' || typeof slots.inject !== 'function') return false
      try {
        slots.registerFactory({
          name: 'directory.browser',
          scope: 'root',
          inject: function () { return { surface: 'directory.browser.web' } },
        }, DirectoryFlowBridge)
      } catch (e) {
        return false
      }
      DIRECTORY_FLOW_SLOTS.forEach(function (name) {
        try {
          slots.inject(name, function () {
            try {
              return slots.register({ name: name }, DirectoryFlowOutletBridge)
            } catch (e) {
              return function () {}
            }
          })
        } catch (e) {}
      })
      return true
    }

    // 插件被禁用时恢复宿主目录选择器广播，保证当前页面动态挂载的 directory-picker-auto 浏览器端能选中正确工厂。
    function installDirectoryPickerRestore(ctx) {
      var restore = null
      try {
        restore = typeof window !== 'undefined' ? window.__UUMIT_DIRECTORY_PICKER_RESTORE__ : null
      } catch (e) {}
      if (!restore || typeof restore.kind !== 'string' || !restore.kind) return false
      var advert = { kind: restore.kind }
      var restoreNow = function () {
        try {
          if (typeof window !== 'undefined') window.__DSH_DIRECTORY_PICKER_BACKEND__ = advert
        } catch (e) {}
      }
      if (ctx && typeof ctx.effect === 'function') {
        try {
          ctx.effect(function () {
            return function () { restoreNow() }
          }, 'uumit-remote: restore directory picker advertisement')
          return true
        } catch (e) {}
      }
      try {
        if (ctx && typeof ctx.on === 'function') {
          ctx.on('dispose', restoreNow)
          return true
        }
      } catch (e) {}
      return false
    }

    // cordis 插件（浏览器端）：只在本机页面（回环地址或桌面客户端 dsh-app://app）显示入口；经 UUMit 打开的远程页面不显示
    module.exports.name = 'uumit-remote'
    module.exports.inject = ['slots', 'locale']
    module.exports.apply = function apply(ctx) {
      // 目录流槽位属于工作区基础能力，远程页面也必须占用，因此要在本机页面判断之前注册
      if (dshSupportsDirectoryFlowFactories()) {
        try {
          registerDirectoryFlowBridge(ctx)
        } catch (e) {}
        try {
          installDirectoryPickerRestore(ctx)
        } catch (e) {}
      }
      if (!isLocalPage(window.location)) return
      ensureStyle()
      var localeService = ctx && ctx.locale ? ctx.locale : null
      if (localeService && typeof localeService.register === 'function') {
        var register = function () { return localeService.register(LOCALE_NS, { zh: I18N.zh, en: I18N.en }) }
        if (typeof ctx.effect === 'function') {
          try {
            ctx.effect(register, 'uumit-remote: locale dictionaries')
          } catch (e) {
            register()
          }
        } else {
          register()
        }
      }
      var i18n = createDshI18n(localeService)
      var probe = createUpdateProbe()
      if (typeof ctx.inject === 'function') {
        try {
          // 可选依赖：旧版 DSH 没有插件管理器时，仍由平台心跳提示兜底
          ctx.inject(['remote', 'remote.pluginManager'], function (scope) {
            var pm = scope && scope.remote && scope.remote.pluginManager
            if (pm && typeof pm.listVersions === 'function') {
              probe.setFetcher(function () { return pm.listVersions(PLUGIN_NAME, {}) })
            }
            if (pm && typeof pm.updateBundle === 'function') {
              probe.setUpdateRunner(function (version, options) { return pm.updateBundle(PLUGIN_NAME, version, options) })
            }
            var remote = scope && scope.remote
            if (remote && typeof remote.$on === 'function') {
              try {
                var offProgress = remote.$on('plugin-manager/update-state', function (progress) { probe.notifyUpdateProgress(progress) })
                if (typeof offProgress === 'function') {
                  if (typeof ctx.effect === 'function') {
                    try { ctx.effect(function () { return offProgress }, 'uumit-remote: update progress') } catch (e) {}
                  } else if (typeof ctx.on === 'function') {
                    try { ctx.on('dispose', offProgress) } catch (e) {}
                  }
                }
              } catch (e) {}
            }
          })
        } catch (e) {}
      }
      var React = require('react')
      var ReactDOM = require('react-dom')
      var Entry = createEntry(React, ReactDOM, ctx, probe, i18n)
      var ActivationGuide = createActivationGuide(React, ReactDOM, i18n)
      var entrySpec = { name: 'sidebar.footer.action', id: 'uumit-remote' }
      var activationSpec = { name: 'plugins.bundle.activation', key: PLUGIN_NAME }
      if (localeService && typeof localeService.bind === 'function') {
        entrySpec.locale = LOCALE_NS
        activationSpec.locale = LOCALE_NS
      }
      ctx.slots.inject('sidebar.footer.action', function () {
        try {
          return ctx.slots.register(entrySpec, Entry)
        } catch (e) {
          return function () {}
        }
      })
      try {
        // DSH 插件页的启用引导：用户从插件列表开关启用本插件后展示两步引导
        ctx.slots.inject('plugins.bundle.activation', function () {
          try {
            return ctx.slots.register(activationSpec, ActivationGuide)
          } catch (e) {
            return function () {}
          }
        })
      } catch (e) {}
    }
    module.exports.mountManager = mountManager
    module.exports.isLocalPage = isLocalPage
    module.exports.ensureFooterHost = ensureFooterHost
    module.exports.dropStaleFooterHosts = dropStaleFooterHosts
    module.exports.FOOTER_ANCHOR_SELECTOR = FOOTER_ANCHOR_SELECTOR
    module.exports.FOOTER_SEAT_SELECTOR = FOOTER_SEAT_SELECTOR
    module.exports.FOOTER_HOST_MARK = FOOTER_HOST_MARK
    module.exports.pairingCode = pairingCode
    module.exports.updateFingerprint = updateFingerprint
    module.exports.pluginUpdateFromVersionList = pluginUpdateFromVersionList
    module.exports.normalizeUpdateOutcome = normalizeUpdateOutcome
    module.exports.mergeStatusUpdate = mergeStatusUpdate
    module.exports.entryPresentation = entryPresentation
    module.exports.badgeLabel = badgeLabel
    module.exports.createUpdateProbe = createUpdateProbe
    module.exports.diagnosticsText = diagnosticsText
    module.exports.shareInviteText = shareInviteText
    module.exports.updateInstruction = updateInstruction
    module.exports.readDismiss = readDismiss
    module.exports.writeDismiss = writeDismiss
    module.exports.hasSeenOnboarding = hasSeenOnboarding
    module.exports.markOnboardingSeen = markOnboardingSeen
    module.exports.shouldAutoOpenOnboarding = shouldAutoOpenOnboarding
    module.exports.hasSeenConnectedGuide = hasSeenConnectedGuide
    module.exports.markConnectedGuideSeen = markConnectedGuideSeen
    module.exports.LOCALE_NS = LOCALE_NS
    module.exports.I18N = I18N
    module.exports.makeT = makeT
    module.exports.translate = translate
    module.exports.detectBrowserLocale = detectBrowserLocale
    module.exports.createStandaloneI18n = createStandaloneI18n
    module.exports.createDshI18n = createDshI18n
    module.exports.dshSupportsDirectoryFlowFactories = dshSupportsDirectoryFlowFactories
    module.exports.registerDirectoryFlowBridge = registerDirectoryFlowBridge
    module.exports.DIRECTORY_FLOW_SLOTS = DIRECTORY_FLOW_SLOTS
    module.exports.installDirectoryPickerRestore = installDirectoryPickerRestore
    return module.exports
  },
})

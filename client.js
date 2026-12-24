// UUMit 远程访问 · DSH 浏览器端（dsh.client）。手写的加载器工厂格式，不需要构建：
// 外层 window.__ModuleLoader__.load({ id, factory })，react / react-dom 由 DSH 页面经 require 提供。
// 入口注册到侧栏底部 sidebar.footer.action（设置按钮旁），点击在 DSH 页面内弹出管理面板，不另开窗口。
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
        'guide.step1.body': '：用微信扫码打开 UUMit，核对确认码后点确认；也可以点「浏览器登录」。',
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
        'pair.subtitle': '支持微信等 App',
        'pair.generating': '正在生成二维码…',
        'pair.regenerate': '重新生成二维码',
        'pair.qrAlt': '扫码连接二维码',
        'pair.qrGenerating': '二维码生成中',
        'pair.waiting': '等待确认',
        'pair.codeLabel': '电脑上的确认码',
        'pair.codeHint': '小程序里显示的确认码应和这里一致',
        'pair.browserLogin': '浏览器登录',
        'pair.refreshQr': '刷新二维码',
        'pair.expires': '确认码在 {time} 前有效，过期会自动换一个。',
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
        'status.onlineDesc': '手机或其他电脑现在可以打开',
        'device.thisComputer': '这台电脑',
        'address.refreshTitle': '刷新状态并重新连接',
        'address.appUrlLabel': '应用网址 · 在手机或其他电脑上用它打开',
        'address.openInBrowser': '在浏览器中打开',
        'address.legacyWarning': '这是旧路径形式的网址，DSH 需要独立网址才能完整使用，请到 UUMit 网页为这个应用开启独立网址。',
        'address.uumitAddress': 'UUMit 地址',
        'address.copyAddress': '复制地址',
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
        'danger.title': '温馨提示',
        'danger.body': '断开连接后，该设备将无法通过 UUMit 访问此 DSH。您可以稍后随时重新连接。',
        'danger.disconnect': '断开连接',
        'danger.disconnectTitle': '断开连接？',
        'danger.disconnectBody': '断开后，这台电脑会从你的 UUMit 设备中移除，之后需要重新连接才能远程使用。',
        'danger.disconnectOk': '断开',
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
        'elsewhere.title': '当前由 {host} 连接',
        'elsewhere.body': '同一台电脑的远程访问通道已由 {host}{detail} 使用。为避免同一个网址指向不确定的 DSH，当前实例保持空闲。',
        'elsewhere.detail': '（插件 {version}{dsh}）',
        'elsewhere.detailDsh': '，DSH {dsh}',
        'elsewhere.connect': '在此 DSH 连接',
        'footer.about': '关于插件',
        'footer.site': '官网',
        'footer.github': 'GitHub 仓库',
        'footer.plugin': '插件 {version}',
        'footer.pluginHost': '插件 {version} · {host}',
        'footer.pluginDsh': '插件 {version} · DSH {dsh}',
        'footer.pluginHostDsh': '插件 {version} · {host} · DSH {dsh}',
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
        'promo.client': '下载 UUMit 客户端，一键发布本机应用到公网，自定义专属个性化网址！',
        'promo.cta': '立即下载',
        'promo.close': '关闭推广',
        'invite.head': '邀请你加入 UUMit，一起用 DeepSeek Harness 远程访问插件，在手机或其他电脑上打开电脑里的 DSH。',
        'invite.withReward': '用我的专属链接注册并连上电脑，可得 {amount} UT：{url}',
        'invite.plain': '用我的专属链接注册：{url}',
        'standalone.title': 'UUMit 远程访问',
        'standalone.pageTitle': 'UUMit 远程访问 · DeepSeek Harness',
        'standalone.subtitle': '在手机或其他电脑上打开这个 DeepSeek Harness。平时请点 DSH 侧栏底部设置按钮旁的「远程访问」。',
      },
      en: {
        'entry.label': 'Remote access',
        'entry.title.base': 'UUMit Remote Access',
        'entry.title.online': 'UUMit Remote Access (Online)',
        'entry.title.update': 'UUMit Remote Access (Update available)',
        'entry.title.needUpdate': 'UUMit Remote Access (Update required)',
        'entry.badge.update': 'Update',
        'entry.badge.bad': 'Update',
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
        'guide.step1.body': ': Scan the QR code with WeChat to open UUMit, check the confirmation code and confirm. You can also click "Browser login".',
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
        'pair.subtitle': 'Works with WeChat and other apps',
        'pair.generating': 'Generating QR code…',
        'pair.regenerate': 'Regenerate QR code',
        'pair.qrAlt': 'Connect QR code',
        'pair.qrGenerating': 'Generating QR code',
        'pair.waiting': 'Waiting for confirmation',
        'pair.codeLabel': 'Confirmation code on this computer',
        'pair.codeHint': 'The code shown in the mini program should match this one',
        'pair.browserLogin': 'Browser login',
        'pair.refreshQr': 'Refresh QR code',
        'pair.expires': 'The code is valid until {time}. A new one is generated automatically after it expires.',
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
        'status.onlineDesc': 'Your phone or another computer can open it now',
        'device.thisComputer': 'This computer',
        'address.refreshTitle': 'Refresh status and reconnect',
        'address.appUrlLabel': 'App URL · open it on your phone or another computer',
        'address.openInBrowser': 'Open in browser',
        'address.legacyWarning': 'This is an old path-style URL. DSH needs a dedicated URL to work fully; enable a dedicated URL for this app on the UUMit website.',
        'address.uumitAddress': 'UUMit address',
        'address.copyAddress': 'Copy address',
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
        'danger.title': 'Heads up',
        'danger.body': 'After disconnecting, this device can no longer access this DSH through UUMit. You can reconnect at any time.',
        'danger.disconnect': 'Disconnect',
        'danger.disconnectTitle': 'Disconnect?',
        'danger.disconnectBody': 'After disconnecting, this computer is removed from your UUMit devices and must reconnect before remote access works again.',
        'danger.disconnectOk': 'Disconnect',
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
        'elsewhere.title': 'Currently connected by {host}',
        'elsewhere.body': 'The remote access tunnel on this computer is in use by {host}{detail}. To avoid the same URL pointing to an uncertain DSH, this instance stays idle.',
        'elsewhere.detail': ' (plugin {version}{dsh})',
        'elsewhere.detailDsh': ', DSH {dsh}',
        'elsewhere.connect': 'Connect from this DSH',
        'footer.about': 'About plugin',
        'footer.site': 'Website',
        'footer.github': 'GitHub repository',
        'footer.plugin': 'Plugin {version}',
        'footer.pluginHost': 'Plugin {version} · {host}',
        'footer.pluginDsh': 'Plugin {version} · DSH {dsh}',
        'footer.pluginHostDsh': 'Plugin {version} · {host} · DSH {dsh}',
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
        'promo.client': 'Download the UUMit client to publish local apps to the public web in one click and claim your unique personalized URL.',
        'promo.cta': 'Download now',
        'promo.close': 'Dismiss promotion',
        'invite.head': 'Join me on UUMit to use the DeepSeek Harness remote access plugin and open my computer\'s DSH from a phone or another computer.',
        'invite.withReward': 'Sign up with my invite link and connect your computer to get {amount} UT: {url}',
        'invite.plain': 'Sign up with my invite link: {url}',
        'standalone.title': 'UUMit Remote Access',
        'standalone.pageTitle': 'UUMit Remote Access · DeepSeek Harness',
        'standalone.subtitle': 'Open this DeepSeek Harness from your phone or another computer. Normally click Remote access next to the settings button at the bottom of the DSH sidebar.',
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

    var LIGHT = '--urm-line:#e6eaf0;--urm-card:#fbfcfe;--urm-surface:var(--dsw-alias-bg-layer-2,#fff);--urm-accent:#2563eb;--urm-accent-fill:#2563eb;--urm-accent-soft:#eff5ff;--urm-accent-line:#c7d9fd;--urm-title:#1e3a8a;--urm-ok:#16a34a;--urm-ok-soft:#e7f7ed;--urm-warn:#b45309;--urm-warn-soft:#fff6e5;--urm-bad:#dc2626;--urm-bad-fill:#dc2626;--urm-bad-soft:#fff5f5;--urm-bad-line:#fad4d4;--urm-hover:rgba(15,23,42,.04);--urm-radio-dot:#fff;--urm-dialog-bg:#fff'
    var DARK = '--urm-line:rgba(255,255,255,.1);--urm-card:rgba(255,255,255,.03);--urm-accent:#60a5fa;--urm-accent-fill:#3b82f6;--urm-accent-soft:rgba(96,165,250,.12);--urm-accent-line:rgba(96,165,250,.45);--urm-title:#93c5fd;--urm-ok:#4ade80;--urm-ok-soft:rgba(74,222,128,.12);--urm-warn:#fbbf24;--urm-warn-soft:rgba(251,191,36,.1);--urm-bad:#f87171;--urm-bad-fill:#ef4444;--urm-bad-soft:rgba(248,113,113,.07);--urm-bad-line:rgba(248,113,113,.3);--urm-hover:rgba(255,255,255,.06);--urm-radio-dot:var(--dsw-alias-bg-layer-2,#1b1f27);--urm-dialog-bg:#1b1f27'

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
      // 已连接卡片：头部一行（图标、名称、状态、刷新），主体是应用网址，其余收进「更多连接信息」
      '.urm .urm-head-row{display:flex;align-items:center;gap:14px}',
      '.urm .urm-tile.urm-tile-sm{width:44px;height:44px;border-radius:12px}',
      '.urm .urm-head-text{flex:1;min-width:0}',
      '.urm .urm-title{font-size:16px;font-weight:600;line-height:24px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-status{display:flex;align-items:center;gap:6px;margin-top:1px;min-width:0;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-status>b{font-weight:500;color:var(--urm-fg)}',
      '.urm .urm-status>b.ok{color:var(--urm-ok)}.urm .urm-status>b.warn{color:var(--urm-warn)}.urm .urm-status>b.bad{color:var(--urm-bad)}',
      '.urm .urm-status>span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-btn.urm-icon-btn{width:32px;padding:0}',
      '.urm .urm-field-label{margin:18px 0 8px;font-size:13px;line-height:20px;color:var(--urm-muted)}',
      '.urm .urm-linkbox{display:flex;align-items:center;gap:2px;padding:4px 6px 4px 14px;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-linkbox .urm-link{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 14px/22px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace)}',
      '.urm .urm-linkbox .urm-btn{height:34px;padding:0 10px;background-color:transparent;border-color:transparent;color:var(--urm-fg);font-size:12.5px}',
      '.urm .urm-linkbox .urm-btn:hover:not(:disabled){background-image:linear-gradient(var(--urm-hover),var(--urm-hover));border-color:transparent}',
      '.urm .urm-linkbox .urm-link-open{border-left:1px solid var(--urm-line);border-radius:0 8px 8px 0;padding-left:12px}',
      '.urm .urm-hint{margin-top:8px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-hint.warn{color:var(--urm-warn)}',
      '.urm .urm-more{margin-top:14px}',
      '.urm .urm-more>summary{display:inline-flex;align-items:center;gap:6px;list-style:none;cursor:pointer;user-select:none;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-more>summary::-webkit-details-marker{display:none}',
      '.urm .urm-more>summary::before{content:"";width:5px;height:5px;margin:0 2px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform 120ms ease}',
      '.urm .urm-more[open]>summary::before{transform:rotate(45deg)}',
      '.urm .urm-more>summary:hover{color:var(--urm-fg)}',
      '.urm .urm-more-body{margin-top:8px;padding:2px 4px 2px 12px;border-radius:12px;background:var(--urm-hover)}',
      '.urm .more-sub{margin-top:14px;padding-top:12px;border-top:1px solid var(--urm-line)}',
      '.urm .more-sub>h3:first-child{margin-top:0}',
      '.urm .more-sub .urm-tiers{margin-top:10px}', 
      '.urm .urm-mini-row{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:center;column-gap:8px;min-height:36px;font-size:12.5px}',
      '.urm .urm-mini-row>span:first-child{color:var(--urm-muted)}',
      '.urm .urm-mini-row .urm-link{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal}',
      '.urm .urm-mini-row .urm-btn{height:28px;width:28px;padding:0;background-color:transparent;border-color:transparent}',
      '.urm .urm-refresh-btn{height:34px;padding:0 14px;border-radius:10px;font-weight:500}',
      '.urm .urm-promo{display:flex;align-items:center;gap:8px;margin-top:14px;padding:8px 8px 8px 14px;border:1px solid rgba(255,105,0,.22);border-radius:12px;background:linear-gradient(90deg,rgba(255,105,0,.09),rgba(255,105,0,.02));color:var(--urm-fg);transition:border-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-promo:hover{border-color:rgba(255,105,0,.45);box-shadow:0 2px 10px rgba(255,105,0,.10)}',
      '.urm .urm-promo-link{flex:1;min-width:0;display:flex;align-items:center;gap:10px;color:var(--urm-fg);text-decoration:none}',
      '.urm .urm-promo-link:focus-visible,.urm .urm-promo-close:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-promo-close{flex:none;width:26px;height:26px;padding:0;border:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-promo-close:hover{background:var(--urm-hover);color:var(--urm-fg)}',
      'body[data-ds-dark-theme] .urm .urm-promo{background:linear-gradient(90deg,rgba(255,138,61,.12),rgba(255,138,61,.03));border-color:rgba(255,138,61,.26)}',
      '.urm .urm-promo-icon{flex:none;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#ff9a52,#ff6900);color:#fff;box-shadow:0 4px 10px rgba(255,105,0,.22)}',
      '.urm .urm-promo-text{flex:1;min-width:0;font-size:12.5px;line-height:18px;color:var(--urm-fg)}',
      '.urm .urm-promo-cta{flex:none;display:inline-flex;align-items:center;gap:3px;font-size:12.5px;font-weight:600;color:#c2410c;white-space:nowrap}',
      'body[data-ds-dark-theme] .urm .urm-promo-cta{color:#fdba74}',
      '@media (max-width:520px){.urm .urm-promo{align-items:flex-start}.urm .urm-promo-link{flex-wrap:wrap}.urm .urm-promo-cta{margin-left:36px}}',
      '.urm .urm-actions-section{margin-top:20px}',
      '.urm .urm-section-title{margin:0 0 10px;font-size:15px;font-weight:600;line-height:22px;color:var(--urm-fg)}',
      '.urm .urm-actions-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}',
      '.urm .urm-action-card{display:flex;align-items:center;gap:12px;min-width:0;width:100%;padding:14px 16px;border:1px solid var(--urm-line);border-radius:14px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-action-card:hover{border-color:var(--urm-accent-line);background-color:var(--urm-card);box-shadow:0 2px 8px rgba(15,23,42,.04)}',
      '.urm .urm-action-card:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-action-card:disabled,.urm .urm-action-card.is-disabled{opacity:.5;cursor:default;pointer-events:none}',
      '.urm .urm-action-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;color:var(--urm-accent)}',
      '.urm .urm-action-text{display:flex;flex-direction:column;min-width:0;gap:2px}',
      '.urm .urm-action-text b{font-size:13px;font-weight:600;line-height:20px;color:var(--urm-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-action-text span{font-size:12px;line-height:18px;color:var(--urm-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-info-banner{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:18px;padding:14px 18px;border:1px solid var(--urm-accent-line);border-radius:14px;background:var(--urm-accent-soft)}',
      '.urm .urm-info-main{display:flex;align-items:flex-start;gap:10px;flex:1 1 360px;min-width:0}',
      '.urm .urm-info-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;margin-top:1px;color:var(--urm-accent)}',
      '.urm .urm-info-title{margin:0;font-size:14px;font-weight:600;line-height:22px;color:var(--urm-accent)}',
      '.urm .urm-info-desc{margin:2px 0 0;font-size:13px;line-height:20px;color:var(--urm-fg)}',
      '.urm .urm-info-action{flex:none;height:36px;padding:0 18px;border-color:var(--urm-accent-line);color:var(--urm-accent);background:var(--urm-surface);font-weight:500}',
      '.urm .urm-info-action:hover:not(:disabled){background-color:var(--urm-surface);border-color:var(--urm-accent)}',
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
      // 断开：浅红卡片
      '.urm .urm-card.urm-danger-card{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:var(--urm-bad-soft);border-color:var(--urm-bad-line)}',
      '.urm .urm-danger-card h2{color:var(--urm-bad)}',
      '.urm .urm-danger-card .urm-danger-text{flex:1 1 260px;min-width:0}',
      '.urm .urm-code-label{margin:16px 0 6px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-code{font:700 30px/1.2 var(--dsw-font-mono,ui-monospace,Menlo,monospace);letter-spacing:.18em;text-align:center;color:var(--urm-title);background:var(--urm-accent-soft);border-radius:12px;padding:14px;font-variant-numeric:tabular-nums}',
      '.urm .urm-code-sep{margin:0 .04em 0 -.06em;color:var(--urm-faint);font-weight:500;user-select:none}',
      '.urm .urm-code+.urm-hint{margin:8px 0 16px}',
      '.urm .qr-layout{display:grid;grid-template-columns:196px minmax(0,1fr);gap:24px;align-items:center;margin-top:16px}',
      '.urm .qr-frame{width:196px;height:196px;padding:10px;border:1px solid var(--urm-line);border-radius:16px;background:#fff;box-shadow:0 4px 14px rgba(15,23,42,.06)}',
      '.urm .qr-frame img{width:100%;height:100%;display:block;border-radius:8px}',
      '.urm .qr-side{min-width:0}',
      '.urm .urm-code.qr-code{font-size:26px;letter-spacing:.2em;padding:11px 12px}',
      '.urm .qr-code+.urm-hint{margin:6px 0 0}',
      '.urm .qr-empty{display:flex;align-items:center;justify-content:center;text-align:center;height:100%}',
      '@media (max-width:520px){.urm .qr-layout{grid-template-columns:1fr;justify-items:center;text-align:center}.urm .qr-side{display:flex;flex-direction:column;align-items:center}}',
      '.urm input[type=text],.urm input[type=tel],.urm input[type=number]{height:32px;font:inherit;font-size:13px;color:var(--urm-fg);background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:10px;padding:0 10px;outline:none}',
      '.urm input[type=text]:focus,.urm input[type=tel]:focus,.urm input[type=number]:focus{border-color:var(--urm-accent)}',
      '.urm input[type=number]{width:4.5em}',
      '.urm .urm-list{list-style:none;padding:0;margin:0;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-list li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--urm-line);align-items:center;flex-wrap:wrap;font-size:13px}',
      '.urm .urm-list li:first-child{border-top:none}',
      '.urm .urm-notice{border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:13px;line-height:20px;background:var(--urm-accent-soft);color:var(--urm-fg);word-break:break-all}',
      '.urm .urm-card .urm-notice{margin:14px 0 0}',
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
      '.urm-trigger{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border:none;border-radius:50%;padding:0;background:transparent;color:var(--dsw-alias-label-secondary,#656d76);cursor:pointer;transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease}',
      '.urm-trigger[data-wide=wide]{flex:1 1 auto;justify-content:flex-start;width:auto;min-width:0;border-radius:999px;gap:8px;padding:0 10px;color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger:active{background:var(--dsw-alias-interactive-bg-active,rgba(0,0,0,.08))}',
      '.urm-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2,#fff),0 0 0 4px var(--dsw-alias-brand-primary,#0969da)}',
      '.urm-trigger .urm-badge{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-success-primary,#1a7f37);box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa)}',
      '.urm-trigger .urm-badge.warn{background:var(--dsw-alias-state-warn-primary,#d97706)}',
      '.urm-trigger .urm-badge.update,.urm-trigger .urm-badge.bad{top:-2px;right:-4px;width:auto;height:16px;padding:0 5px;display:inline-flex;align-items:center;border-radius:999px;background:var(--dsw-alias-state-error-primary,#dc2626);color:#fff;font-size:10px;font-weight:600;line-height:16px;white-space:nowrap;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa);pointer-events:none}',
      '.urm-trigger[data-wide=wide] .urm-badge{left:21px;right:auto;top:8px}',
      '.urm-trigger[data-wide=wide] .urm-badge.update,.urm-trigger[data-wide=wide] .urm-badge.bad{left:auto;right:4px;top:3px;width:auto;height:16px;padding:0 5px;font-size:10px;line-height:16px;box-shadow:none}',
      '.urm-trigger .urm-label{font-size:14px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm-overlay{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center}',
      '.urm-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.3));backdrop-filter:var(--dsw-mask-blur,none)}',
      '.urm-panel{position:relative;z-index:1;display:flex;flex-direction:column;width:840px;max-width:calc(100vw - 48px);max-height:calc(100vh - 48px);border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:var(--dsw-shadow-lv3,0 16px 40px rgba(15,23,42,.18));color:var(--urm-fg)}',
      '.urm-head{display:flex;align-items:flex-start;gap:12px;padding:30px 36px 20px}',
      '.urm-titles{flex:1;min-width:0}',
      '.urm-head h1,.urm-standalone h1{margin:0;font-size:26px;font-weight:700;line-height:34px;letter-spacing:-.01em;color:var(--urm-title)}',
      '.urm-head p,.urm-standalone .sub{margin:4px 0 0;color:var(--urm-muted);font-size:14px;line-height:22px;font-weight:400}',
      '.urm-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:none;border-radius:50%;padding:0;background:transparent;color:var(--urm-muted);cursor:pointer}',
      '.urm-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--urm-fg)}',
      '.urm-body{overflow:auto;padding:0 36px 28px}',
      '.urm-standalone{max-width:840px;margin:40px auto;padding:32px 32px 24px;border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px rgba(15,23,42,.06);color:var(--urm-fg)}',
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
      '@media (max-width:640px){.urm.urm-share-box{padding:18px}.urm .urm-share-grid,.urm .urm-share-loading{grid-template-columns:1fr;gap:16px}.urm .urm-share-poster{max-width:240px;width:100%;margin:0 auto}}',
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
      link: ['M9.5 14.5l5-5', 'M11.5 7.5l1.8-1.8a3.5 3.5 0 0 1 5 5l-1.8 1.8', 'M12.5 16.5l-1.8 1.8a3.5 3.5 0 0 1-5-5l1.8-1.8'],
      text: ['M5 7h14', 'M5 12h14', 'M5 17h8'],
      gift: ['M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9Z', 'M3 5.5h18V9H3z', 'M12 5.5V20', 'M12 5.5C10.5 2.5 6.5 3.2 8.2 5.5', 'M12 5.5c1.5-3 5.5-2.3 3.8 0'],
      check: ['M5 12.5l4.2 4.2L19 7'],
    }

    function icon(name, size, cls) {
      var svg = document.createElementNS(SVG_NS, 'svg')
      var attrs = { width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
      Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, String(attrs[k])) })
      if (cls) svg.setAttribute('class', cls)
      ICONS[name].forEach(function (d) {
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
    var STATUS_POLL_MS = 30000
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
      var cached = null
      var lastChecked = 0
      var inflight = null
      var listeners = []
      function notify() {
        listeners.slice().forEach(function (fn) {
          try { fn() } catch (e) {}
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

    function api(method, path, body) {
      var opts = { method: method, headers: { accept: 'application/json' }, credentials: 'same-origin' }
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
      var state = { status: null, localUpdate: null, management: null, managementError: null, busy: false, message: null, lookup: null, invite: null, moreOpen: false, dismissed: readDismiss(), pairAutoTried: false, pairPaused: false, pairTrying: false, guide: !!o.guide }
      var pollTimer = null
      var disposed = false
      var lastRendered = ''
      var share = null
      var shareTitleSeq = 0
      var promoDismissed = false
      var wrap = el('div', { class: 'urm' })
      var view = el('div')
      var foot = el('div', { class: 'urm-foot' })
      wrap.appendChild(view)
      wrap.appendChild(foot)
      root.appendChild(wrap)
      var offLocale = typeof i18n.subscribe === 'function'
        ? i18n.subscribe(function () { render(true) })
        : null

      function webLink(path, text) {
        var base = state.status && state.status.web_base
        if (!base) return null
        return el('a', { class: 'urm-link', href: base + path, target: '_blank', rel: 'noopener', text: text })
      }

      function act(method, path, body, after) {
        if (state.busy) return
        state.busy = true
        state.message = null
        render(true)
        return api(method, path, body).then(function (r) {
          state.busy = false
          if (!r.ok) state.message = { kind: 'bad', text: errorText(r.error, t), error: r.error }
          if (r.ok && after) after(r.data)
          return refresh(true)
        })
      }

      function confirmDialog(title, body, okText, danger) {
        return new Promise(function (resolve) {
          var done = function (yes) {
            layer.remove()
            resolve(yes)
          }
          var layer = el('div', { class: 'urm-confirm', role: 'dialog', 'aria-modal': 'true' },
            el('div', { class: 'urm-confirm-box' },
              el('h2', { text: title }),
              el('p', { class: 'urm-muted', text: body }),
              el('div', { class: 'urm-row urm-mt' },
                el('button', { type: 'button', class: 'urm-btn', text: t('common.cancel'), onclick: function () { done(false) } }),
                el('button', { type: 'button', class: 'urm-btn ' + (danger ? 'urm-danger-fill' : 'urm-primary'), text: okText || t('common.confirm'), onclick: function () { done(true) } }))))
          wrap.appendChild(layer)
        })
      }

      function copy(text, btn, label) {
        if (!navigator.clipboard) return
        navigator.clipboard.writeText(text).then(function () {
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
        var btn = el('button', { type: 'button', class: 'urm-btn' }, icon('copy', 15), el('span', { text: label || t('common.copy') }))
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
        return el('button', { type: 'button', class: 'urm-btn urm-icon-btn', title: label, 'aria-label': label, onclick: onclick }, icon(name, 15))
      }

      function iconCopy(text, label) {
        var btn = iconButton('copy', label, function () {
          if (!navigator.clipboard) return
          navigator.clipboard.writeText(text).then(function () {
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
            el('button', { type: 'button', class: 'urm-btn', text: t('guide.dismiss'), onclick: function () { state.guide = false; render(true) } })))
      }

      function unpairedView() {
        return card('',
          el('div', { class: 'urm-device urm-device-flush' },
            el('div', { class: 'urm-tile' }, icon('laptop', 28)),
            el('div', null,
              el('h2', { text: t('pair.title') }),
              el('p', { class: 'urm-muted', text: t('pair.subtitle') }),
              state.pairTrying
                ? el('div', { class: 'urm-row urm-mt' }, el('span', { class: 'urm-spinner' }), el('span', { class: 'urm-muted', text: t('pair.generating') }))
                : el('div', { class: 'urm-row urm-mt' },
                    el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy || updateBlocking(state.status), text: t('pair.regenerate'), onclick: function () { state.pairPaused = false; state.pairAutoTried = true; act('POST', '/pair/start') } })))))
      }

      function pairingView(p) {
        var expires = new Date(p.expires_at)
        var code = String(p.confirm_code || '').toUpperCase()
        var qr = el('div', { class: 'qr-frame' },
          p.qr_data_url
            ? el('img', { src: p.qr_data_url, alt: t('pair.qrAlt') })
            : el('div', { class: 'qr-empty' }, el('span', { class: 'urm-muted', text: t('pair.qrGenerating') })))
        return card('',
          el('span', { class: 'urm-pill warn' }, el('span', { class: 'urm-dot warn' }), t('pair.waiting')),
          el('div', { class: 'urm-device' },
            el('div', { class: 'urm-tile' }, icon('laptop', 28)),
            el('div', null,
              el('h2', { text: t('pair.title') }),
              el('p', { class: 'urm-muted', text: t('pair.subtitle') }))),
          el('div', { class: 'qr-layout' },
            qr,
            el('div', { class: 'qr-side' },
              el('div', { class: 'urm-code-label', text: t('pair.codeLabel') }),
              el('div', { class: 'urm-code qr-code', text: code || '— — — —' }),
              el('p', { class: 'urm-hint', text: t('pair.codeHint') }))),
          el('div', { class: 'urm-row urm-mt' },
            el('a', { class: 'urm-btn', href: p.verification_url, target: '_blank', rel: 'noopener' }, icon('external', 15), t('pair.browserLogin')),
            el('button', { type: 'button', class: 'urm-btn urm-icon-btn', title: t('pair.refreshQr'), 'aria-label': t('pair.refreshQr'), onclick: function () { act('POST', '/pair/start') } }, icon('refresh', 15))),
          el('p', { class: 'urm-muted urm-mt', text: t('pair.expires', { time: expires.toLocaleTimeString(i18nIntl(i18n)) }) }))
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
          return ['warn', t('status.registering'),
            s.issue === 'limit_reached' ? t('status.limitReached')
              : s.issue === 'feature_unavailable' ? t('status.featureUnavailable')
                : t('status.registeringDesc')]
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
          el('span', { class: 'urm-action-text' }, el('b', { text: title }), el('span', { text: desc })))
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
        var btn = el('button', { type: 'button', class: 'urm-share-btn' + (cls ? ' ' + cls : ''), onclick: onclick }, icon(iconName, 15), span)
        btn._labelSpan = span
        btn._labelText = label
        return btn
      }

      function shareTextButton(iconName, label, onclick) {
        var span = el('span', { text: label })
        var btn = el('button', { type: 'button', class: 'urm-share-textbtn', onclick: onclick }, icon(iconName, 14), span)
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
          shareNotice(t('share.noLink'), 'bad')
          return
        }
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          shareNotice(t('share.noClipboard'), 'bad')
          return
        }
        navigator.clipboard.writeText(value).then(function () {
          shareNotice(t(noticeKey), 'ok')
          shareFlashButton(btn, t('common.copied'))
        }, function () {
          shareNotice(t('share.copyFailed'), 'bad')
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
        if (!shareState || !shareState.canvas) return
        var canvas = shareState.canvas
        var code = String((shareState.invite && shareState.invite.code) || 'poster').trim().toUpperCase() || 'POSTER'
        var filename = 'uumit-invite-' + code + '.png'
        function done() {
          if (share !== shareState) return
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
          actions.appendChild(el('button', { type: 'button', class: 'urm-btn', text: t('share.copyLink'), onclick: function () {
            shareCopyText(inviteUrl, null, 'share.linkCopied')
          } }))
        }
        actions.appendChild(el('button', { type: 'button', class: 'urm-btn', text: t('share.retry'), onclick: function () { shareLoad(shareState) } }))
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
                class: 'urm-share-style',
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
        var invitePromise = api('GET', '/share-invite')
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
          var bgRes = results[1]
          if (!inviteRes.ok) {
            shareErrorView(shareState, errorText(inviteRes.error, t), inviteRes.error)
            return
          }
          var invite = inviteRes.data
          var inviteUrl = invite && invite.invite_url ? String(invite.invite_url) : ''
          if (!inviteUrl) {
            shareErrorView(shareState, t('share.noLink'), null)
            return
          }
          if (!invite.qr || !invite.qr.size || !Array.isArray(invite.qr.rows) || invite.qr.rows.length !== invite.qr.size) {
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
        }, function () {
          if (share === shareState) shareErrorView(shareState, t('share.posterFailed'), null)
        })
      }

      function openShare() {
        if (share) return
        shareTitleSeq += 1
        var titleId = 'urm-share-title-' + shareTitleSeq
        var closeBtn = el('button', { type: 'button', class: 'urm-share-close', 'aria-label': t('share.close'), onclick: function () { closeShare() } }, icon('close', 16))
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
        try { box.focus({ preventScroll: true }) } catch (e) { try { box.focus() } catch (e2) {} }
        shareLoad(shareState)
      }

      function closeShare() {
        if (!share) return
        var shareState = share
        share = null
        clearTimeout(shareState.noticeTimer)
        if (shareState.keyHandler) {
          try { window.removeEventListener('keydown', shareState.keyHandler, true) } catch (e) {}
        }
        if (shareState.layer && shareState.layer.parentNode) shareState.layer.parentNode.removeChild(shareState.layer)
      }

      function addressSection(s) {
        var d = s.device || {}
        var svc = s.service
        var tunnel = s.tunnel || {}
        var st = connectionStatus(s)
        var head = el('div', { class: 'urm-head-row' },
          el('div', { class: 'urm-tile urm-tile-sm' }, icon('laptop', 24)),
          el('div', { class: 'urm-head-text' },
            el('div', { class: 'urm-title', title: d.device_name || '', text: d.device_name || t('device.thisComputer') }),
            el('div', { class: 'urm-status' }, el('span', { class: 'urm-dot ' + st[0] }), el('b', { class: st[0], text: st[1] }), st[2] ? el('span', { title: st[2], text: ' · ' + st[2] }) : null)),
          el('button', { type: 'button', class: 'urm-btn urm-refresh-btn', title: t('address.refreshTitle'), disabled: state.busy, onclick: function () { act('POST', '/reconnect') } }, icon('refresh', 15), el('span', { text: t('common.refresh') })))

        var c = card('urm-device-card', head)
        if (svc && svc.entry_url) {
          c.appendChild(el('div', { class: 'urm-field-label', text: t('address.appUrlLabel') }))
          c.appendChild(el('div', { class: 'urm-linkbox' },
            el('a', { class: 'urm-link', href: svc.entry_url, target: '_blank', rel: 'noopener', title: svc.entry_url, text: shortURL(svc.entry_url) }),
            copyButton(svc.entry_url, t('common.copy')),
            el('a', { class: 'urm-btn urm-link-action urm-link-open', href: svc.entry_url, target: '_blank', rel: 'noopener', title: t('address.openInBrowser') }, icon('external', 15), el('span', { text: t('address.openInBrowser') }))))
          if (!svc.full_access) c.appendChild(el('p', { class: 'urm-hint warn', text: t('address.legacyWarning') }))
        }

        var moreBody = el('div', { class: 'urm-more-body' },
          el('div', { class: 'urm-mini-row' }, el('span', { text: t('address.uumitAddress') }),
            d.address ? el('a', { class: 'urm-link', href: d.address, target: '_blank', rel: 'noopener', title: d.address, text: shortURL(d.address) }) : el('span', { text: '—' }),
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
        var more = el('details', { class: 'urm-more', open: state.moreOpen },
          el('summary', { text: t('address.moreInfo') }),
          moreBody)
        more.addEventListener('toggle', function () {
          state.moreOpen = more.open
          if (more.open && s.service && s.service.tier === 'granted' && !state.management && !state.managementError) {
            loadManagement().then(function () { render(true) })
          }
        })

        c.appendChild(more)
        return c
      }

      function promoBanner() {
        if (promoDismissed) return null
        var link = el('a', {
          class: 'urm-promo-link',
          href: 'https://uumit.com/download/',
          target: '_blank',
          rel: 'noopener',
          title: 'https://uumit.com/download/',
        },
          el('span', { class: 'urm-promo-icon' }, icon('download', 14)),
          el('span', { class: 'urm-promo-text', text: t('promo.client') }),
          el('span', { class: 'urm-promo-cta' }, el('span', { text: t('promo.cta') }), icon('external', 12)))
        var close = el('button', {
          type: 'button',
          class: 'urm-promo-close',
          'aria-label': t('promo.close'),
          title: t('promo.close'),
          onclick: function () {
            promoDismissed = true
            render(true)
          },
        }, icon('close', 14))
        return el('div', { class: 'urm-promo' }, link, close)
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
          var input = el('input', { type: 'radio', name: 'urm-tier', value: tier, checked: on, disabled: state.busy })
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
        var days = el('input', { type: 'number', min: '1', max: String(defs.max_expires_in_days), value: String(defs.expires_in_days), 'aria-label': t('sharing.daysAria') })
        var uses = el('input', { type: 'number', min: '1', max: String(defs.max_uses_cap), value: String(defs.max_uses), 'aria-label': t('sharing.usesAria') })
        var inviteBox = el('div', null,
          el('h3', { text: t('sharing.inviteLink') }),
          el('div', { class: 'urm-row' }, t('sharing.validPrefix'), days, t('sharing.validMiddle'), uses, t('sharing.validSuffix'),
            el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: t('sharing.generate'), onclick: function () {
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
            i.service_name ? el('button', { class: 'urm-btn urm-danger', text: t('sharing.revoke'), onclick: function () { act('POST', '/invites/revoke', { invite_id: i.invite_id }) } }) : el('span', { class: 'urm-muted', text: t('sharing.revokeOnWeb') })))
        })
        var grants = el('ul', { class: 'urm-list' })
        ;(m.grants || []).filter(function (g) { return g.status === 'active' }).forEach(function (g) {
          var p = g.grantee || {}
          grants.appendChild(el('li', null,
            el('span', null, (p.nickname || p.masked_phone || g.grantee_user_id) + (g.service_name ? '' : t('sharing.grantScopeSuffix'))),
            g.service_name ? el('button', { class: 'urm-btn urm-danger', text: t('sharing.revokeGrant'), onclick: function () {
              confirmDialog(t('sharing.revokeGrantTitle'), t('sharing.revokeGrantBody'), t('sharing.revokeGrantOk'), true).then(function (yes) { if (yes) act('POST', '/grants/revoke', { grant_id: g.grant_id }) })
            } }) : el('span', { class: 'urm-muted', text: t('sharing.revokeOnWeb') })))
        })
        var byPhone = null
        if (m.features && m.features.grant_by_contact) {
          var phone = el('input', { type: 'tel', placeholder: t('sharing.phonePlaceholder'), 'aria-label': t('sharing.phoneAria') })
          var found = state.lookup
          byPhone = el('div', null, el('h3', { text: t('sharing.byPhone') }),
            el('div', { class: 'urm-row' }, phone, el('button', { class: 'urm-btn', text: t('sharing.search'), onclick: function () {
              act('POST', '/members/lookup', { phone: phone.value }, function (data) { state.lookup = data })
            } })),
            found ? (found.found && !found.is_self && found.person
              ? el('div', { class: 'urm-row urm-mt' }, (found.person.nickname || '') + ' ' + (found.person.masked_phone || ''),
                el('button', { class: 'urm-btn urm-primary', text: t('sharing.grantUse'), onclick: function () {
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

      function dangerSection() {
        return el('div', { class: 'urm-info-banner' },
          el('div', { class: 'urm-info-main' },
            el('span', { class: 'urm-info-icon' }, icon('info', 18)),
            el('div', null,
              el('h2', { class: 'urm-info-title', text: t('danger.title') }),
              el('p', { class: 'urm-info-desc', text: t('danger.body') }))),
          el('button', { type: 'button', class: 'urm-btn urm-info-action', disabled: state.busy, text: t('danger.disconnect'), onclick: function () {
            confirmDialog(t('danger.disconnectTitle'), t('danger.disconnectBody'), t('danger.disconnectOk'), true).then(function (yes) { if (yes) act('POST', '/unpair') })
          } }))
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
          el('button', { type: 'button', class: 'urm-btn urm-primary', text: t('update.openPlugin'), onclick: openPlugin }))
        node.appendChild(actions)
        return node
      }

      function updateBanner(s) {
        var u = s && s.update
        if (!u || u.state === 'ok') return null
        var fp = updateFingerprint(s)
        var dismissible = u.state === 'update_available'
        if (dismissible && state.dismissed === fp) return null
        var tone = dismissible ? 'info' : 'bad'
        var titleBase = dismissible ? t('update.titleAvailable')
          : u.state === 'update_required' ? t('update.titleRequired')
            : t('update.titleUnsupported')
        var target = u.target_version || u.latest_compatible || u.latest || ''
        var title = target ? titleBase + ' · ' + target : titleBase
        var hostKind = s.host_kind || u.host_kind || ''
        var dsh = s.dsh_version || (s.compat && s.compat.dsh_version) || ''
        var command = updateInstruction(s)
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
        } else if (hostKind === 'desktop') {
          meta.appendChild(el('span', { text: summary ? summary + ' · ' + t('update.desktopSuffix') : t('update.desktopSuffix') }))
        } else if (summary) {
          meta.appendChild(el('span', { text: summary }))
        }
        var main = el('div', { class: 'urm-update-main' },
          el('span', { class: 'urm-update-icon' }, icon('update', 15)),
          el('div', { class: 'urm-update-copy' },
            el('div', { class: 'urm-update-title', text: title }),
            meta))
        var actions = el('div', { class: 'urm-update-actions' },
          el('button', { type: 'button', class: 'urm-btn urm-primary', text: t('update.openPlugin'), onclick: openPlugin }))
        if (command) actions.appendChild(copyButton(command, t('update.copyCommand')))
        if (u.changelog_url) actions.appendChild(el('a', { class: 'urm-btn', href: u.changelog_url, target: '_blank', rel: 'noopener' }, icon('external', 14), t('update.changelog')))
        if (dismissible) actions.appendChild(el('button', { type: 'button', class: 'urm-btn', text: t('update.dismiss'), onclick: function () { writeDismiss(fp); state.dismissed = fp; render(true) } }))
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
            el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: t('elsewhere.connect'), onclick: function () { act('POST', '/reconnect') } })))
      }

      // 页脚：版本信息 + 平台落地页、官网、文档与隐私链接（新标签页打开）
      function footerLink(href, text) {
        return el('a', { class: 'urm-foot-link', href: href, target: '_blank', rel: 'noopener', title: href }, el('span', { text: text }), icon('external', 12))
      }

      function setFoot(text) {
        foot.replaceChildren(
          el('span', { class: 'urm-foot-meta', text: text }),
          el('span', { class: 'urm-foot-links' },
            footerLink(PLATFORM_LANDING_URL, t('footer.about')),
            footerLink(SITE_HOME_URL, t('footer.site')),
            footerLink(GITHUB_URL, t('footer.github'))))
      }

      function footText(s) {
        var host = s.host_kind || (s.compat && s.compat.host_kind) || ''
        var dsh = s.dsh_version || (s.compat && s.compat.dsh_version) || ''
        var version = s.plugin_version
        if (host && dsh && dsh !== 'unknown') return t('footer.pluginHostDsh', { version: version, host: hostLabel(host, t), dsh: dsh })
        if (host) return t('footer.pluginHost', { version: version, host: hostLabel(host, t) })
        if (dsh && dsh !== 'unknown') return t('footer.pluginDsh', { version: version, dsh: dsh })
        return t('footer.plugin', { version: version })
      }

      // 轮询结果与上次相同就不重画；用户正在输入时推迟，避免清掉手机号、天数等输入
      function render(force) {
        if (disposed) return
        var key = JSON.stringify([state.status, state.localUpdate, state.management, state.managementError, state.busy, state.message, state.lookup, state.invite, state.dismissed, state.pairAutoTried, state.pairTrying, state.guide, i18nIntl(i18n)])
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
        var ub = updateBanner(s)
        if (ub) view.appendChild(ub)
        if (s.compat && s.compat.level && s.compat.level !== 'ok') {
          // 兼容性问题时不展示常规配对/管理操作，只保留原因与诊断
          setFoot(footText(s))
          return
        }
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
          view.appendChild(addressSection(s))
          var promo = promoBanner()
          if (promo) view.appendChild(promo)
          view.appendChild(moreActionsSection(s))
          view.appendChild(dangerSection())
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
        return api('GET', '/management').then(function (r) {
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
            state.message = { kind: 'bad', text: errorText(r.error, t), error: r.error }
            render(force)
            return
          }
          var prevTier = state.status && state.status.service && state.status.service.tier
          state.status = r.data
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

      render(true)
      refresh(true).then(schedule)
      return function dispose() {
        disposed = true
        clearTimeout(pollTimer)
        closeShare()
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

    var ICON_PATH = 'M8 1.6a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 8 1.6Zm0 0c1.6 1.7 2.4 3.9 2.4 6.4S9.6 12.7 8 14.4M8 1.6C6.4 3.3 5.6 5.5 5.6 8s.8 4.7 2.4 6.4M2 6h12M2 10h12'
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

      function Icon(props) {
        return h('svg', { width: props.size, height: props.size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: ICON_PATH, stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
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
          return mountManager(bodyRef.current, { onStatus: props.onStatus, openPluginPage: props.openPluginPage, guide: props.guide, probeUpdate: props.probeUpdate, i18n: locale })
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
        var autoChecked = React.useRef(false)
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
        var openFromUser = function () {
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
        return h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'urm-trigger',
            'data-wide': wide ? 'wide' : 'rail',
            title: title,
            'aria-label': title,
            'aria-expanded': open,
            onClick: openFromUser,
          }, h(Icon, { size: wide ? 16 : 18 }), wide ? h('span', { className: 'urm-label' }, t('entry.label')) : null, tone ? h('span', { className: 'urm-badge' + (tone === 'ok' ? '' : ' ' + tone), 'aria-hidden': 'true' }, badgeText || null) : null),
          open ? ReactDOM.createPortal(h(Panel, { onClose: close, onStatus: onStatus, openPluginPage: openPluginPage, guide: guide, probeUpdate: probeUpdate }), document.body) : null)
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
    module.exports.pairingCode = pairingCode
    module.exports.updateFingerprint = updateFingerprint
    module.exports.pluginUpdateFromVersionList = pluginUpdateFromVersionList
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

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
        'models.title': '模型广场',
        'models.subtitle': '浏览 UUMit 平台当前上架的模型',
        'models.refresh': '刷新',
        'models.recharge': '充值积分',
        'models.searchPlaceholder': '搜索模型名称、简介或厂商',
        'models.searchAria': '搜索模型',
        'models.allVendors': '全部厂商',
        'models.vendorAria': '按厂商筛选',
        'models.loading': '正在加载模型…',
        'models.count': '共 {count} 个模型',
        'models.filteredCount': '找到 {count} 个模型',
        'models.emptyTitle': '暂无可用的模型',
        'models.emptyHint': '平台更新模型目录后，会显示在这里。',
        'models.searchEmptyTitle': '没有找到匹配的模型',
        'models.searchEmptyHint': '换个关键词试试。',
        'models.errorTitle': '模型目录加载失败',
        'models.errorHint': '请检查网络后重试。',
        'models.retry': '重试',
        'models.use': '立即使用',
        'models.imported': '已导入',
        'models.reconfigure': '点击可重新配置此模型',
        'models.supplyCount': '{count} 个供给',
        'models.official': 'UUMit 官方',
        'models.priceUnavailable': '价格以详情页为准',
        'models.importConfirmTitle': '确认导入模型',
        'models.importConfirmBody': '将把 {model} 添加到 DeepSeek Harness。使用该模型调用平台算力时，会按平台规则消耗 UT。',
        'models.importConfirmModel': '模型',
        'models.importConfirmProvider': '模型供应商',
        'models.importConfirmProviderValue': 'UUMit',
        'models.importConfirmNote': '首次导入会为本机配置插件专用 Key，关闭体验后该 Key 暂停使用。',
        'models.reissue': '重新签发本机插件 Key，原 Key 将立即失效',
        'models.importConfirmAction': '确认导入',
        'models.importChecking': '正在检查模型配置…',
        'models.importTitle': '在 DeepSeek Harness 中使用 {model}',
        'models.importCancel': '取消',
        'models.importing': '正在写入模型配置…',
        'models.importSuccessTitle': '已导入模型配置',
        'models.importSuccessHint': '{model} 已可用于 DeepSeek Harness。请在对话的模型选择器中选择它。',
        'models.importAlready': '{model} 已在模型配置中，可以直接使用。',
        'models.importErrorTitle': '导入失败',
        'models.importUnavailable': '当前 DeepSeek Harness 不支持自动导入模型配置。',
        'models.importAccessChanged': '当前账号未开放模型广场，或绑定设备已变化。请刷新后查看。',
        'models.importAccessCheckFailed': '暂时无法确认模型使用权限，请稍后重试。',
        'models.importKeyIssueFailed': '暂时无法开通平台模型使用权限，请稍后重试。',
        'models.importVerification': '请在 UUMit 完成实名认证，然后回到模型广场重新导入。',
        'models.importWritable': '当前模型配置为只读，无法写入。',
        'models.importConflict': '模型配置已被其他操作更新，请关闭后重试。',
        'models.importProviderConflict': '已有同名 UUMit 模型配置但接口不一致，未覆盖原配置。',
        'models.importCredentialFailed': '凭据保存失败，请检查 DeepSeek Harness 的凭据设置。',
        'models.importSettingsFailed': '模型配置保存失败，请稍后重试。',
        'models.importRetry': '重试',
        'models.importDone': '完成',
        'notice.toInvitePage': '到网页邀请页',
        'notice.toWebManage': '到网页管理',
        'notice.toVerification': '去实名认证',
        'pair.title': '扫码连接这台电脑',
        'pair.subtitle': '扫码即可连接',
        'pair.notConnected': '等待连接',
        'pair.generating': '正在生成二维码…',
        'pair.regenerate': '重新生成二维码',
        'pair.scanTitle': '微信扫码连接',
        'pair.qrAlt': '扫码连接二维码',
        'pair.qrGenerating': '二维码生成中',
        'pair.waiting': '等待扫码',
        'pair.codeLabel': '电脑上的确认码',
        'pair.codeHint': '浏览器登录确认时，手机上显示的确认码应和这里一致',
        'pair.browserLogin': '浏览器登录',
        'pair.refreshQr': '刷新二维码',
        'pair.expires': '二维码有效期至',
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
        'connectedGuide.pill': '连接成功',
        'connectedGuide.login': '用微信扫码连接的电脑，请用同一个微信登录 Harness Mobile 查看。',
        'connectedGuide.dismiss': '知道了',
        'device.thisComputer': '这台电脑',
        'address.open': '打开',
        'address.openInBrowser': '在浏览器中打开',
        'address.legacyWarning': '这是旧路径形式的网址，DSH 需要独立网址才能完整使用，请到 UUMit 网页为这个应用开启独立网址。',
        'address.uumitAddress': 'UUMit 地址',
        'access.rename': '修改域名',
        'access.current': '当前域名',
        'access.label': '自定义域名',
        'access.preview': '新地址',
        'access.ideas': '推荐',
        'access.invalid': '请输入 3–32 位小写字母、数字或短横线，以字母开头，短横线不能连续或放在末尾。',
        'access.same': '和当前域名相同，请换一个名称。',
        'access.warning': '请在网页确认修改。改名后旧地址立即失效，请更新收藏和分享链接。',
        'access.hint': '电脑客户端可自定义域名',
        'access.example': '，例如 ',
        'access.linked': '已绑定电脑客户端，可自定义域名',
        'access.desktop': '下载电脑版',
        'access.bind': '绑定电脑客户端',
        'access.bindHint': '安装后用同一账号登录，即可继续修改域名。',
        'access.bindButton': '下载电脑客户端',
        'access.refresh': '已安装？重新检查绑定',
        'access.checking': '正在检查绑定…',
        'access.notLinked': '尚未检测到绑定，请确认电脑客户端已登录同一账号。',
        'access.retry': '暂时无法确认绑定状态，请重试。',
        'access.confirm': '前往网页确认修改',
        'access.webHint': '在网页检查可用性',
        'access.webBody': '使用同一账号登录 UUMit，在网页核对新地址并确认。',
        'access.scan': '扫码下载 App',
        'access.zoom': '放大 App 下载二维码',
        'access.app': '下载 Harness Mobile',
        'access.scanHint': '用手机相机扫码，打开 Harness Mobile 官方下载页。',
        'access.appOpen': '打开 App 下载页',
        'access.copy': '复制下载链接',
        'access.copyFail': '复制失败，请手动复制上方链接',
        'address.copyAddress': '复制地址',
        'address.showQr': '显示地址二维码',
        'address.hideQr': '隐藏地址二维码',
        'address.qrAlt': '访问地址二维码',
        'address.qrHint': '扫码在手机上打开',
        'address.disconnect': '断开连接',
        'address.disconnectConfirmTitle': '断开连接？',
        'address.disconnectConfirmBody': '断开后，这台电脑会从你的 UUMit 设备中移除，之后需要重新连接才能远程使用。',
        'address.disconnectConfirmOk': '断开',
        'address.connection': '连接方式',
        'address.transportWss': '经 443 端口（网络限制时自动切换）',
        'address.transportDirect': '加密直连',
        'address.appName': '应用名',
        'address.moreInfo': '更多连接信息',
        'checkin.daily': '每日签到',
        'checkin.loading': '正在查询签到状态…',
        'checkin.bindTitle': '绑定电脑版，今天领',
        'checkin.linkedTitle': '今日签到可领',
        'checkin.streak': '已连签 {days} 天',
        'checkin.day': '第 {day} 天',
        'checkin.today': '今天',
        'checkin.use': 'UT 可直接抵扣模型调用费',
        'checkin.before': '下载并用同一账号绑定电脑版，再回到插件签到，基础奖励翻倍。当天已签到不补发。',
        'checkin.extra': '含连签奖励 {amount} UT',
        'checkin.basePart': '基础签到 {amount} UT',
        'checkin.desktopPart': '电脑版加成 +{amount} UT',
        'checkin.streakPart': '连签 +{amount} UT',
        'checkin.direct': '插件签到领 {amount} UT',
        'checkin.nextBind': '今天已签到。用同一账号绑定电脑版，下次签到时基础奖励翻倍。',
        'checkin.doubled': '已领双倍奖励',
        'checkin.paid': '今日已领 {amount} UT',
        'checkin.credited': '签到奖励已到账',
        'checkin.nextTitle': '绑定电脑版，下次签到基础奖励翻倍',
        'checkin.calendar': '签到日历',
        'checkin.rules': '签到规则',
        'checkin.rulesText': '每天 UTC 00:00 重置，每个账号每天可签一次。签到前绑定电脑版，只有基础奖励翻倍。当天已签不补发。',
        'checkin.models': '去用模型',
        'checkin.linkedClaim': '签到领双倍',
        'checkin.first': '今日可签',
        'checkin.claim': '签到领取',
        'checkin.retry': '重新查询',
        'checkin.reward': '今日签到',
        'checkin.balance': '可用',
        'checkin.done': '今日已签到',
        'checkin.bound': '已绑定电脑客户端 · 基础奖励双倍',
        'checkin.bindAction': '下载电脑版领双倍',
        'checkin.bindBase': '下载电脑版，基础奖励翻倍',
        'checkin.bindNext': '下载电脑版',
        'checkin.error': '暂时无法确认签到状态，请重新查询',
        'actions.models': '模型广场',
        'actions.modelsDesc': '浏览平台当前上架的模型',
        'actions.modelsAction': '浏览模型',
        'actions.invite': '邀请好友赚 UT',
        'actions.invitePlain': '邀请好友',
        'actions.inviteDesc': '分享邀请链接给好友',
        'actions.inviteReward': '注册奖励 {amount} UT',
        'actions.inviteAction': '去邀请',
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
        'sharing.scanNotice': '扫码或打开链接，登录 UUMit 接受邀请。',
        'sharing.qrAlt': '应用邀请二维码',
        'sharing.saveQr': '保存二维码',
        'sharing.qrRequested': '已请求下载',
        'sharing.qrFailed': '保存失败，请重试',
        'sharing.inviteNotice': '打开链接后，登录 UUMit 接受邀请。',
        'sharing.scopeApp': '本应用',
        'sharing.scopeAddress': '整个地址',
        'sharing.inviteMeta': '{scope} · 已用 {used}/{max} · {date} 到期',
        'sharing.revoke': '撤销',
        'sharing.revokeOnWeb': '到网页撤销',
        'sharing.revokeGrant': '撤销授权',
        'sharing.revokeGrantTitle': '撤销授权？',
        'sharing.revokeGrantBody': '对方的下一次访问就会被拒绝。',
        'sharing.revokeGrantOk': '撤销',
        'sharing.grantScopeSuffix': ' · 整个地址',
        'sharing.subtitle': '生成邀请链接和二维码，分享给想邀请的人。',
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
        'share.locale': 'zh',
        'share.title': '邀请好友赚 UT',
        'share.titlePlain': '邀请好友加入 UUMit',
        'share.history': '邀请记录',
        'share.historyLink': '邀请记录',
        'share.dshStats': 'DSH 邀请概览',
        'share.invited': '已注册',
        'share.activated': '已激活',
        'share.earned': '累计获得',
        'share.allChannels': '注册好友 · 全部渠道',
        'share.myReward': '我的注册奖励',
        'share.friend': '好友',
        'share.issued': '已到账',
        'share.pending': '发放中',
        'share.waiting': '暂未到账',
        'share.unknownReward': '暂无奖励信息',
        'share.historyLoading': '正在加载邀请记录…',
        'share.historyEmpty': '还没有邀请记录',
        'share.historyHint': '分享专属链接，好友注册后就会出现在这里。',
        'share.historyFailed': '邀请记录加载失败',
        'share.historyMore': '加载更多',
        'share.close': '关闭分享弹窗',
        'share.generating': '正在读取邀请信息…',
        'share.posterFailed': '海报生成失败，请稍后重试',
        'share.retry': '重试',
        'share.posterAlt': '邀请海报',
        'share.posterStyles': '海报样式',
        'share.posterFormat': '1080 × 1140 PNG',
        'share.rewardUse': '可抵扣模型调用费，不可提现',
        'share.rewardValue': '{amount} UT（{cny}）',
        'share.dshPosterValue': '注册并首次绑定 DSH，双方各得 {value}',
        'share.standardPosterValue': '符合邀请条件可得 {value}',
        'share.posterCredits': '领取模型调用额度',
        'share.rulesTitle': '奖励规则',
        'share.rulesPageTitle': '邀请奖励规则',
        'share.rulesToggle': '奖励规则',
        'share.condition.registration': '通过链接注册',
        'share.condition.first_order': '完成首单',
        'share.condition.agent_bound': '绑定 Agent',
        'share.condition.dsh_paired': '首次绑定 DSH 插件',
        'actions.dshReward': '双方各得 {amount} UT',
        'actions.dshValue': '双方各得 {cny}',
        'actions.inviteValue': '注册奖励 {cny}',
        'share.dshEyebrow': '你和好友各得',
        'share.dshStepsTitle': '好友完成这两步即可领奖',
        'share.dshRegister': '通过专属链接注册',
        'share.dshRulesTitle': 'DSH 邀请奖励规则',
        'share.dshArrival': '好友首次绑定后，系统自动核验并发放 UT。返回邀请页，点右上角「邀请记录」查看到账状态。UT 可抵扣模型调用费，不可提现。',
        'share.dshLimitsTitle': '有哪些领取限制？',
        'share.dshLimits': '每位新用户、每台设备仅限一次，不能邀请自己。解绑重绑、后续下单或绑定 Agent 都不会重复发奖，也不能叠加电脑绑定奖。邀请人的获奖次数与普通邀请合并计算。达到上限后，只有好友可获奖。',
        'share.dshNote': '请分享完整链接或海报，仅填写邀请码无法参加 DSH 活动。',
        'share.standardTitle': '普通邀请奖励',
        'share.standardSteps': '普通邀请如何领奖',
        'share.standardNote': '这是普通邀请链接，仅绑定 DSH 插件无法获得此奖励。',
        'invite.dshText': '邀请你试试 UUMit 远程访问插件。通过这个链接注册新账号，再用同一账号在自己的电脑上首次绑定 DSH 插件，我们就能各得 {value}，可抵扣模型调用费，不可提现。每台设备限一次，邀请人有次数上限。{url}',
        'share.rulesEligibilityTitle': '谁可以获得奖励？',
        'share.rulesAmountMarker': '注册奖励',
        'share.rulesAmountPhrase': ' {value} 注册奖励',
        'share.rulesAmountSentence': '当前注册奖励为 {value}。',
        'share.rulesArrivalTitle': '什么时候到账？',
        'share.rulesArrivalText': '被邀请人完成上述条件并按平台规则核验后，UT 计入可用余额，可在 UT 明细查看。',
        'share.rulesRepeatTitle': '会重复发放吗？',
        'share.rulesRepeatText': '同一邀请关系的同一项奖励只发放一次，重复分享或重复触发不会重复到账。',
        'share.rulesBack': '返回邀请页',
        'share.inviteLink': '邀请链接',
        'share.linkNotePlain': '链接已带你的邀请码，可直接发给好友。',
        'share.posterTitle': '分享邀请海报',
        'share.posterHint': '含专属二维码，可直接发给好友',
        'share.savePoster': '保存海报',
        'share.savedPoster': '已保存',
        'share.posterSaved': '邀请海报已保存',
        'share.copyLink': '复制邀请链接',
        'share.linkCopied': '邀请链接已复制',
        'share.copyText': '复制邀请文案',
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
        'invite.withReward': '注册奖励为 {value}，可抵扣模型调用费，不可提现。用我的专属链接注册：{url}',
        'invite.withRewardRule': '注册奖励为 {value}，可抵扣模型调用费，不可提现。平台规则：{rule} 用我的专属链接注册：{url}',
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
        'models.title': 'Model marketplace',
        'models.subtitle': 'Browse models currently listed on UUMit',
        'models.refresh': 'Refresh',
        'models.recharge': 'Top up credits',
        'models.searchPlaceholder': 'Search models, descriptions, or providers',
        'models.searchAria': 'Search models',
        'models.allVendors': 'All providers',
        'models.vendorAria': 'Filter by provider',
        'models.loading': 'Loading models…',
        'models.count': '{count} models',
        'models.filteredCount': '{count} models found',
        'models.emptyTitle': 'No models available',
        'models.emptyHint': 'Models will appear here when the platform catalog is updated.',
        'models.searchEmptyTitle': 'No matching models',
        'models.searchEmptyHint': 'Try a different search term.',
        'models.errorTitle': 'Could not load the model catalog',
        'models.errorHint': 'Check your connection and try again.',
        'models.retry': 'Retry',
        'models.use': 'Use now',
        'models.imported': 'Imported',
        'models.reconfigure': 'Click to reconfigure this model',
        'models.supplyCount': '{count} supplies',
        'models.official': 'Official UUMit',
        'models.priceUnavailable': 'See details for pricing',
        'models.importConfirmTitle': 'Confirm model import',
        'models.importConfirmBody': 'This adds {model} to DeepSeek Harness. Calls through this model consume UT according to platform pricing.',
        'models.importConfirmModel': 'Model',
        'models.importConfirmProvider': 'Provider',
        'models.importConfirmProviderValue': 'UUMit',
        'models.importConfirmNote': 'The first import sets up a plugin key on this device. The key stops working when access ends.',
        'models.reissue': 'Reissue this device’s plugin key and invalidate its previous key immediately',
        'models.importConfirmAction': 'Import model',
        'models.importChecking': 'Checking model configuration…',
        'models.importTitle': 'Use {model} in DeepSeek Harness',
        'models.importCancel': 'Cancel',
        'models.importing': 'Writing model configuration…',
        'models.importSuccessTitle': 'Model configuration imported',
        'models.importSuccessHint': '{model} is ready for DeepSeek Harness. Select it from the model picker in a conversation.',
        'models.importAlready': '{model} is already configured and ready to use.',
        'models.importErrorTitle': 'Import failed',
        'models.importUnavailable': 'This DeepSeek Harness version cannot import model configuration automatically.',
        'models.importAccessChanged': 'The model marketplace is unavailable for this account or the paired device has changed. Refresh to check access.',
        'models.importAccessCheckFailed': 'Could not verify access to models. Try again later.',
        'models.importKeyIssueFailed': 'Platform model access is not available right now. Try again later.',
        'models.importVerification': 'Verify your identity in UUMit, then return to the model marketplace and import the model again.',
        'models.importWritable': 'The model configuration is read-only and cannot be changed.',
        'models.importConflict': 'The model configuration changed elsewhere. Close this dialog and try again.',
        'models.importProviderConflict': 'An existing UUMit model provider uses a different endpoint or protocol, so it was not overwritten.',
        'models.importCredentialFailed': 'Could not save the credential. Check DeepSeek Harness credential settings.',
        'models.importSettingsFailed': 'Could not save the model configuration. Try again later.',
        'models.importRetry': 'Retry',
        'models.importDone': 'Done',
        'notice.toInvitePage': 'Open invite page',
        'notice.toWebManage': 'Manage on website',
        'notice.toVerification': 'Verify identity',
        'pair.title': 'Connect this computer by QR code',
        'pair.subtitle': 'Scan to connect',
        'pair.notConnected': 'Waiting to connect',
        'pair.generating': 'Generating QR code…',
        'pair.regenerate': 'Regenerate QR code',
        'pair.scanTitle': 'Scan with WeChat',
        'pair.qrAlt': 'Connect QR code',
        'pair.qrGenerating': 'Generating QR code',
        'pair.waiting': 'Waiting for scan',
        'pair.codeLabel': 'Confirmation code on this computer',
        'pair.codeHint': 'When you use Browser login, the code shown on your phone should match this one',
        'pair.browserLogin': 'Browser login',
        'pair.refreshQr': 'Refresh QR code',
        'pair.expires': 'QR code valid until',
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
        'connectedGuide.pill': 'Connected',
        'connectedGuide.login': 'If you scanned with WeChat, use the same WeChat account in Harness Mobile to find this computer.',
        'connectedGuide.dismiss': 'Got it',
        'device.thisComputer': 'This computer',
        'address.open': 'Open',
        'address.openInBrowser': 'Open in browser',
        'address.legacyWarning': 'This is an old path-style URL. DSH needs a dedicated URL to work fully; enable a dedicated URL for this app on the UUMit website.',
        'address.uumitAddress': 'UUMit address',
        'access.rename': 'Change URL',
        'access.current': 'Current URL',
        'access.label': 'Custom URL',
        'access.preview': 'New URL',
        'access.ideas': 'Ideas',
        'access.invalid': 'Use 3–32 letters, digits or hyphens. Start with a letter and avoid consecutive or trailing hyphens.',
        'access.same': 'Choose a different name.',
        'access.warning': 'Confirm on the web. The old URL stops working immediately. Update your bookmarks and shared links.',
        'access.hint': 'Customize your URL with the desktop app',
        'access.example': ', e.g. ',
        'access.linked': 'Desktop linked · Customize your URL',
        'access.desktop': 'Get desktop app',
        'access.bind': 'Link the desktop app',
        'access.bindHint': 'Sign in to the desktop app with the same account, then continue here.',
        'access.bindButton': 'Download the desktop app',
        'access.refresh': 'Already installed? Check again',
        'access.checking': 'Checking…',
        'access.notLinked': 'No desktop linked yet. Check that you signed in with the same account.',
        'access.retry': 'Could not check the desktop link. Try again.',
        'access.confirm': 'Continue on the web',
        'access.webHint': 'Check availability on the web',
        'access.webBody': 'Sign in to UUMit with the same account and confirm your new URL.',
        'access.scan': 'Scan for app',
        'access.zoom': 'Enlarge the app download QR code',
        'access.app': 'Get Harness Mobile',
        'access.scanHint': 'Scan with your phone to open the Harness Mobile download page.',
        'access.appOpen': 'Open download page',
        'access.copy': 'Copy download link',
        'access.copyFail': 'Copy the link above manually',
        'address.copyAddress': 'Copy address',
        'address.showQr': 'Show address QR code',
        'address.hideQr': 'Hide address QR code',
        'address.qrAlt': 'Address QR code',
        'address.qrHint': 'Scan to open on your phone',
        'address.disconnect': 'Disconnect',
        'address.disconnectConfirmTitle': 'Disconnect?',
        'address.disconnectConfirmBody': 'After disconnecting, this computer is removed from your UUMit devices and must reconnect before remote access works again.',
        'address.disconnectConfirmOk': 'Disconnect',
        'address.connection': 'Connection',
        'address.transportWss': 'Via port 443 (switches automatically if the network is restricted)',
        'address.transportDirect': 'Encrypted direct connection',
        'address.appName': 'App name',
        'address.moreInfo': 'More connection info',
        'checkin.daily': 'Daily check-in',
        'checkin.loading': 'Checking status…',
        'checkin.bindTitle': 'Link desktop to earn',
        'checkin.linkedTitle': 'Earn today',
        'checkin.streak': '{days}-day streak',
        'checkin.day': 'Day {day}',
        'checkin.today': 'Today',
        'checkin.use': 'Use UT toward platform model calls',
        'checkin.before': 'Link the desktop app to the same account, then check in here for double base UT. No top-ups after check-in.',
        'checkin.extra': 'Includes {amount} streak UT',
        'checkin.basePart': 'Base {amount} UT',
        'checkin.desktopPart': 'Desktop +{amount} UT',
        'checkin.streakPart': 'Streak +{amount} UT',
        'checkin.direct': 'Check in here for {amount} UT',
        'checkin.nextBind': 'Link the desktop client before your next check-in for double base UT.',
        'checkin.doubled': 'Double reward claimed',
        'checkin.paid': 'Earned {amount} UT today',
        'checkin.credited': 'Check-in reward received',
        'checkin.nextTitle': 'Link desktop for double base UT next time',
        'checkin.calendar': 'Calendar',
        'checkin.rules': 'Check-in rules',
        'checkin.rulesText': 'Check in once per account each day. Resets at 00:00 UTC. Link desktop before check-in to double the base reward. Streak bonuses stay the same. No top-ups after check-in.',
        'checkin.models': 'Use models',
        'checkin.linkedClaim': 'Claim double UT',
        'checkin.first': 'Ready today',
        'checkin.claim': 'Check in',
        'checkin.retry': 'Refresh',
        'checkin.reward': 'Daily check-in',
        'checkin.balance': 'Available',
        'checkin.done': 'Checked in today',
        'checkin.bound': 'Desktop linked · Double base reward',
        'checkin.bindAction': 'Get desktop for 2× UT',
        'checkin.bindBase': 'Get desktop for 2× base UT',
        'checkin.bindNext': 'Download desktop app',
        'checkin.error': 'Could not verify check-in. Refresh to try again.',
        'actions.models': 'Model marketplace',
        'actions.modelsDesc': 'Browse models currently listed on the platform',
        'actions.modelsAction': 'Browse models',
        'actions.invite': 'Invite friends, earn UT',
        'actions.invitePlain': 'Invite friends',
        'actions.inviteDesc': 'Share your invitation link with a friend',
        'actions.inviteReward': 'Registration reward: {amount} UT',
        'actions.inviteAction': 'Invite',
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
        'sharing.scanNotice': 'Scan the QR code or open the link and sign in to UUMit to accept.',
        'sharing.qrAlt': 'App invitation QR code',
        'sharing.saveQr': 'Save QR code',
        'sharing.qrRequested': 'Download requested',
        'sharing.qrFailed': 'Save failed. Try again',
        'sharing.inviteNotice': 'Open the link and sign in to UUMit to accept the invitation.',
        'sharing.scopeApp': 'This app',
        'sharing.scopeAddress': 'Whole address',
        'sharing.inviteMeta': '{scope} · Used {used}/{max} · Expires {date}',
        'sharing.revoke': 'Revoke',
        'sharing.revokeOnWeb': 'Revoke on website',
        'sharing.revokeGrant': 'Revoke grant',
        'sharing.revokeGrantTitle': 'Revoke this grant?',
        'sharing.revokeGrantBody': 'The other person\'s next visit will be denied.',
        'sharing.revokeGrantOk': 'Revoke',
        'sharing.grantScopeSuffix': ' · Whole address',
        'sharing.subtitle': 'Create an invite link and QR code to share with people you choose.',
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
        'share.locale': 'en',
        'share.title': 'Invite friends, earn UT',
        'share.titlePlain': 'Invite friends to UUMit',
        'share.history': 'Invite history',
        'share.historyLink': 'History',
        'share.dshStats': 'DSH invites',
        'share.invited': 'Signed up',
        'share.activated': 'Activated',
        'share.earned': 'Total earned',
        'share.allChannels': 'Sign-ups · All channels',
        'share.myReward': 'My sign-up reward',
        'share.friend': 'Friend',
        'share.issued': 'Credited',
        'share.pending': 'Processing',
        'share.waiting': 'Not credited yet',
        'share.unknownReward': 'Reward info unavailable',
        'share.historyLoading': 'Loading invite history…',
        'share.historyEmpty': 'No invites yet',
        'share.historyHint': 'Friends who sign up through your link will appear here.',
        'share.historyFailed': 'Couldn’t load invite history',
        'share.historyMore': 'Load more',
        'share.close': 'Close share dialog',
        'share.generating': 'Loading invitation details…',
        'share.posterFailed': 'Could not generate the poster. Please try again.',
        'share.retry': 'Try again',
        'share.posterAlt': 'Invite poster',
        'share.posterStyles': 'Poster style',
        'share.posterFormat': '1080 × 1140 PNG',
        'share.rewardUse': 'Use UT for model calls. No cash withdrawals.',
        'share.rewardValue': '{amount} UT ({cny})',
        'share.dshPosterValue': 'Sign up and pair DSH for the first time. Each earns {value}',
        'share.standardPosterValue': 'Qualify for an invite reward of {value}',
        'share.posterCredits': 'Get credits for model calls',
        'share.rulesTitle': 'Reward rules',
        'share.rulesPageTitle': 'Invite reward rules',
        'share.rulesToggle': 'Reward rules',
        'share.condition.registration': 'Sign up via link',
        'share.condition.first_order': 'Complete first order',
        'share.condition.agent_bound': 'Bind an agent',
        'share.condition.dsh_paired': 'Pair the DSH plugin',
        'actions.dshReward': 'Each of you earns {amount} UT',
        'actions.dshValue': '{cny} each',
        'actions.inviteValue': '{cny} sign-up reward',
        'share.dshEyebrow': 'You and your friend each earn',
        'share.dshStepsTitle': 'Two steps for your friend',
        'share.dshRegister': 'Sign up via your link',
        'share.dshRulesTitle': 'DSH invite rewards',
        'share.dshArrival': 'We verify the first pairing automatically. Return to the invite page and select History at the top right to check your reward. UT covers model calls and cannot be withdrawn.',
        'share.dshLimitsTitle': 'What are the limits?',
        'share.dshLimits': 'One reward per new user and per device. Self-invites are ineligible. Pairing again, placing an order or linking an agent earns no extra reward. The desktop pairing bonus cannot be combined with this reward. Once you reach the shared invite limit, only your friend earns UT.',
        'share.dshNote': 'Share the full link or poster. An invite code alone does not qualify.',
        'share.standardTitle': 'Standard invite reward',
        'share.standardSteps': 'Standard invite steps',
        'share.standardNote': 'This is a standard invite. Pairing the DSH plugin alone does not qualify.',
        'invite.dshText': 'Try UUMit Remote Access with me. Sign up via this link and pair the DSH plugin on your own computer with the same new account. We can each earn {value} toward model calls. No cash withdrawals. One reward per device. Inviter limits apply. {url}',
        'share.rulesEligibilityTitle': 'Who can earn the reward?',
        'share.rulesAmountMarker': 'the registration reward',
        'share.rulesAmountPhrase': 'a {value} registration reward',
        'share.rulesAmountSentence': 'The current registration reward is {value}.',
        'share.rulesArrivalTitle': 'When does the reward arrive?',
        'share.rulesArrivalText': 'After the invitee meets the conditions above and the platform verifies them, UT is added to the available balance and can be viewed in UT activity.',
        'share.rulesRepeatTitle': 'Can the reward be issued more than once?',
        'share.rulesRepeatText': 'Each reward is issued once per invitation relationship. Re-sharing or repeated triggers will not credit it again.',
        'share.rulesBack': 'Back to invitation',
        'share.inviteLink': 'Invite link',
        'share.linkNotePlain': 'The link includes your invite code and is ready to share.',
        'share.posterTitle': 'Share an invite poster',
        'share.posterHint': 'Includes your personal QR code for easy sharing',
        'share.savePoster': 'Save poster',
        'share.savedPoster': 'Saved',
        'share.posterSaved': 'Invite poster saved',
        'share.copyLink': 'Copy invite link',
        'share.linkCopied': 'Invite link copied',
        'share.copyText': 'Copy invite message',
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
        'invite.withReward': 'The registration reward is {value} toward model calls. No cash withdrawals. Sign up with my exclusive link: {url}',
        'invite.withRewardRule': 'The registration reward is {value} toward model calls. No cash withdrawals. Platform rule: {rule} Sign up with my exclusive link: {url}',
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

    var LIGHT = '--urm-line:#e6eaf0;--urm-card:#fbfcfe;--urm-surface:var(--dsw-alias-bg-layer-2,#fff);--urm-accent:#2563eb;--urm-accent-fill:#2563eb;--urm-accent-soft:#eff5ff;--urm-accent-line:#c7d9fd;--urm-title:#1e3a8a;--urm-ok:#16a34a;--urm-ok-soft:#e7f7ed;--urm-warn:#b45309;--urm-warn-soft:#fff6e5;--urm-bad:#dc2626;--urm-bad-fill:#dc2626;--urm-bad-soft:#fff5f5;--urm-bad-line:#fad4d4;--urm-hover:rgba(15,23,42,.04);--urm-radio-dot:#fff;--urm-dialog-bg:#fff;--urm-hero-bg-1:#f6faff;--urm-hero-bg-2:#fcfdff;--urm-hero-border:#edf3ff;--urm-hero-glow:rgba(59,130,246,.12);--urm-promo-bg-1:rgba(37,99,235,.10);--urm-promo-bg-2:rgba(37,99,235,.03);--urm-model-bg-1:#f5f9ff;--urm-model-bg-2:#fbfdff;--urm-model-border:#cfe0fb;--urm-invite-bg-1:#f8f6ff;--urm-invite-bg-2:#fdfcff;--urm-invite-border:#ddd6fe;--urm-invite:#7656e8;--urm-invite-soft:#f0edff;--urm-reward:#c2410c'
    var DARK = '--urm-line:rgba(255,255,255,.1);--urm-card:rgba(255,255,255,.03);--urm-accent:#60a5fa;--urm-accent-fill:#3b82f6;--urm-accent-soft:rgba(96,165,250,.12);--urm-accent-line:rgba(96,165,250,.45);--urm-title:#93c5fd;--urm-ok:#4ade80;--urm-ok-soft:rgba(74,222,128,.12);--urm-warn:#fbbf24;--urm-warn-soft:rgba(251,191,36,.1);--urm-bad:#f87171;--urm-bad-fill:#ef4444;--urm-bad-soft:rgba(248,113,113,.07);--urm-bad-line:rgba(248,113,113,.3);--urm-hover:rgba(255,255,255,.06);--urm-radio-dot:var(--dsw-alias-bg-layer-2,#1b1f27);--urm-dialog-bg:#1b1f27;--urm-hero-bg-1:rgba(59,130,246,.10);--urm-hero-bg-2:rgba(59,130,246,.03);--urm-hero-border:rgba(96,165,250,.18);--urm-hero-glow:rgba(59,130,246,.16);--urm-promo-bg-1:rgba(96,165,250,.16);--urm-promo-bg-2:rgba(96,165,250,.05);--urm-model-bg-1:rgba(59,130,246,.10);--urm-model-bg-2:rgba(59,130,246,.025);--urm-model-border:rgba(96,165,250,.24);--urm-invite-bg-1:rgba(139,92,246,.12);--urm-invite-bg-2:rgba(139,92,246,.025);--urm-invite-border:rgba(167,139,250,.26);--urm-invite:#c4b5fd;--urm-invite-soft:rgba(139,92,246,.18);--urm-reward:#fdba74'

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
      // 已连接首屏：网址、改名与下载入口。窄屏按卡片可用宽度切换为 App 直达链接。
      '.urm .urm-access{container-type:inline-size}',
      '.urm .urm-access-grid{display:grid;grid-template-columns:minmax(0,1fr) 144px;gap:10px}',
      '.urm .urm-hero,.urm .urm-scan{border:1px solid var(--urm-accent-line);border-radius:16px;overflow:hidden}',
      '.urm .urm-hero{display:flex;flex-direction:column;background:linear-gradient(120deg,var(--urm-accent-soft),var(--urm-hero-bg-2))}',
      '.urm .urm-hero-top{flex:1;display:flex;align-items:center;gap:14px;padding:10px 16px}',
      '.urm .urm-hero-ill{display:block;flex:none;width:84px;height:auto;object-fit:contain;background:radial-gradient(ellipse,var(--urm-hero-glow),transparent 72%)}',
      '.urm .urm-hero-main{flex:1;min-width:0}',
      '.urm .urm-hero-head{display:flex;align-items:center;gap:10px}',
      '.urm .urm-hero-title{min-width:0;font-size:16px;font-weight:700;line-height:22px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-hero-status{display:flex;align-items:center;gap:5px;font-size:12px;line-height:18px;white-space:nowrap}',
      '.urm .urm-hero-status>b{font-weight:500}.urm .urm-hero-status>b.ok{color:var(--urm-ok)}.urm .urm-hero-status>b.warn{color:var(--urm-warn)}.urm .urm-hero-status>b.bad{color:var(--urm-bad)}',
      '.urm .urm-hero-desc{margin-top:6px;font-size:13px;line-height:19px;color:var(--urm-muted);overflow-wrap:anywhere}',
      '.urm .urm-hero-url-row{display:flex;align-items:center;gap:2px;margin-top:8px;min-width:0}',
      '.urm .urm-access-link{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:none;font:inherit;font-size:12px;font-weight:500;line-height:20px;color:var(--urm-accent);background:none;border:0;padding:2px 0;cursor:pointer;text-decoration:none;white-space:nowrap}',
      '.urm .urm-access-link:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-rename-open{margin-left:6px;padding-left:10px;border-left:1px solid var(--urm-accent-line);border-radius:0}',
      '.urm .urm-access-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:var(--urm-accent-soft);border-top:1px solid var(--urm-accent-line);font-size:12px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-access-foot>svg{flex:none;color:var(--urm-accent)}.urm .urm-access-hint{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.urm .urm-access-hint b{font-weight:600;color:var(--urm-title)}',
      '.urm .urm-scan{align-self:start;width:100%;aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--urm-dialog-bg);font:inherit;font-size:12px;font-weight:500;color:var(--urm-accent);padding:4px 0 8px;cursor:zoom-in}',
      '.urm .urm-scan:hover{border-color:var(--urm-accent)}.urm .urm-scan span{display:flex;align-items:center;gap:4px;line-height:18px}',
      '.urm .urm-app-code{display:block;width:111px;height:111px;border-radius:10px}.urm .urm-phone-download{display:none}',
      '@container (max-width:650px){.urm .urm-hero-top{padding:12px;gap:10px}.urm .urm-hero-ill{width:60px}}',
      '@container (max-width:565px){.urm .urm-access-grid{grid-template-columns:minmax(0,1fr);gap:6px}.urm .urm-scan{display:none}.urm .urm-phone-download{display:flex;align-items:center;justify-content:center;gap:12px;padding:4px}.urm .urm-phone-download>*{min-height:32px;font-size:13px}.urm .urm-phone-download button{width:32px;background:var(--urm-accent-soft);border-radius:9px}}',
      '@container (max-width:425px){.urm .urm-access-example{display:none}.urm .urm-hero-top{display:grid;grid-template-columns:42px minmax(0,1fr);gap:6px}.urm .urm-hero-ill{width:42px}.urm .urm-hero-main{display:contents}.urm .urm-hero-desc,.urm .urm-hero-url-row{grid-column:1/-1;margin-top:0}.urm .urm-access-foot{padding:8px 12px}.urm .urm-hero-head{gap:6px}.urm .urm-hero-title{font-size:14px}.urm .urm-hero-url-row{flex-wrap:wrap}.urm .urm-hero-url-row .urm-hero-url{flex:1 0 100%;margin-bottom:4px}.urm .urm-hero-url-row .urm-rename-open{margin-left:auto;border:0}.urm .urm-access-hint{white-space:normal}}',
      '.urm.urm-access-dialog{margin:auto;position:fixed;inset:0;text-align:left;line-height:1.55;font-size:13px;overflow-wrap:anywhere}',
      '.urm.urm-access-dialog::backdrop{background:rgba(15,28,60,.32);backdrop-filter:blur(4px)}',
      '.urm.urm-access-dialog .urm-share-head{margin-bottom:12px}.urm.urm-access-dialog .urm-share-head h2{font-size:19px;line-height:26px}',
      '.urm.urm-access-dialog .urm-app-code{margin:12px auto;width:min(222px,100%);height:auto;aspect-ratio:1}',
      '.urm .urm-app-url{text-align:center;display:block;color:var(--urm-muted);user-select:all}',
      '.urm .urm-access-primary{display:flex;width:100%;height:42px;margin-top:16px;box-shadow:0 5px 15px rgba(37,99,235,.16)}',
      '.urm .urm-access-secondary{display:flex;margin:12px auto 0;padding:5px;color:var(--urm-muted);font-size:13px}',
      '.urm .urm-access-primary[hidden]{display:none}',
      '.urm .urm-access-primary[aria-disabled=true]{opacity:.5;pointer-events:none}.urm .urm-access-secondary:disabled{opacity:.65;cursor:wait}',
      '.urm .urm-domain-label{display:block;margin:18px 0 7px;font-weight:600}',
      '.urm .urm-domain-field{display:flex;align-items:stretch;border-radius:11px;border:1px solid var(--urm-accent-line);overflow:hidden;background:var(--urm-card)}',
      '.urm .urm-domain-field:focus-within{border-color:var(--urm-accent)}.urm .urm-domain-field span{padding:11px 9px;color:var(--urm-muted);max-width:38%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm.urm-access-dialog .urm-domain-field input[type=text]{flex:1;min-width:0;height:44px;font:inherit;font-size:15px;color:var(--urm-fg);border:0;border-inline:1px solid var(--urm-line);border-radius:0;outline:none;background:var(--urm-dialog-bg);padding:0 9px}',
      '.urm .urm-domain-result{margin:8px 0 12px;color:var(--urm-ok);font-size:12px;min-height:19px}.urm .urm-domain-result.invalid{color:var(--urm-bad)}',
      '.urm .urm-domain-ideas{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:12px;color:var(--urm-muted)}',
      '.urm .urm-domain-ideas button{padding:6px 10px;border-radius:9px;background:var(--urm-accent-soft);max-width:100%;white-space:normal}',
      '.urm .urm-domain-info{display:flex;gap:9px;padding:13px;margin:18px 0 10px;border-radius:13px;color:var(--urm-title);background:var(--urm-accent-soft)}.urm .urm-domain-info svg{flex:none;color:var(--urm-accent)}',
      '.urm .urm-domain-info p{margin-top:4px}.urm .urm-domain-note{font-size:12px;color:var(--urm-muted)}',
      '.urm .urm-hero-url{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 13px/20px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--urm-muted);text-decoration:none}',
      '.urm .urm-hero-url:hover{color:var(--urm-accent);text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-hero-copy{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-hero-copy:hover{background:var(--urm-surface);color:var(--urm-fg)}',
      '.urm .urm-hero-copy.urm-copied{width:auto;padding:0 8px;gap:4px;background:var(--urm-ok-soft);color:var(--urm-ok);font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap}',
      '.urm .urm-hero-copy.urm-copied:hover{background:var(--urm-ok-soft);color:var(--urm-ok)}',
      '.urm .urm-hero-qr{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--urm-muted);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
      '.urm .urm-hero-qr:hover,.urm .urm-hero-qr.is-pinned{background:var(--urm-accent-soft);color:var(--urm-accent)}',
      '.urm-address-qr-popover{position:fixed;left:0;top:0;z-index:1002;box-sizing:border-box;width:220px;padding:14px;border:1px solid var(--urm-line);border-radius:16px;background:var(--urm-card);color:var(--urm-fg);box-shadow:var(--urm-shadow,0 18px 44px rgba(15,23,42,.2));visibility:hidden;opacity:0;pointer-events:none;transform:translateY(-4px);transition:opacity 120ms ease,transform 120ms ease,visibility 120ms ease}',
      '.urm-address-qr-popover.is-open{visibility:visible;opacity:1;pointer-events:auto;transform:none}',
      '.urm-address-qr-frame{box-sizing:border-box;width:176px;height:176px;margin:0 auto;padding:8px;border:1px solid var(--urm-line);border-radius:12px;background:#fff}',
      '.urm-address-qr-frame img{display:block;width:100%;height:100%;border-radius:6px}',
      '.urm-address-qr-copy{margin-top:10px;text-align:center}',
      '.urm-address-qr-copy strong{display:block;color:var(--urm-fg);font-size:12.5px;font-weight:600;line-height:18px}',
      '.urm .urm-hero-open{flex:none;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:5px;margin-left:auto;height:34px;min-width:68px;padding:0 11px;border:none;border-radius:10px;background:var(--urm-accent-fill);color:#fff;font:inherit;font-size:13px;font-weight:600;line-height:1;text-decoration:none;cursor:pointer;white-space:nowrap;box-shadow:0 8px 20px rgba(37,99,235,.22);transition:filter 120ms ease,transform 80ms ease,opacity 120ms ease}',
      '.urm .urm-hero-open:hover:not(:disabled){filter:brightness(.94)}',
      '.urm .urm-hero-open:active:not(:disabled){transform:translateY(1px)}',
      '.urm .urm-hero-open:disabled,.urm .urm-hero-open.is-disabled{opacity:.45;cursor:default;box-shadow:none;pointer-events:none}',
      '.urm .urm-hero-open:focus-visible,.urm .urm-hero-copy:focus-visible,.urm .urm-hero-qr:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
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
      '.urm .urm-actions-section{margin-top:18px}',
      '.urm .urm-daily{grid-column:1/-1;container:daily / inline-size;min-width:0;--day-ink:#452916;--day-sub:#8b542c;--day-hot:#c65312;--day-line:#f6dabe;--day-bg:linear-gradient(108deg,#fff6e8,#fffdf9 52%,#fff8ef);--day-strip:#fffcf7;--day-rail:#e3cdb8;font-variant-numeric:tabular-nums}',
      'body[data-ds-dark-theme] .urm .urm-daily{--day-ink:#fff0db;--day-sub:#eac29b;--day-hot:#ffab60;--day-line:#79502d;--day-bg:linear-gradient(110deg,#452b18,#2e231f 52%,#3a281c);--day-strip:#2d231d;--day-rail:#755338}',
      '.urm .urm-daily-box{overflow:hidden;color:var(--day-ink);border:1px solid var(--day-line);border-radius:12px;background:var(--day-bg)}',
      '.urm .urm-daily-main{display:grid;grid-template-columns:82px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:70px;padding:7px 16px 7px 0;position:relative;overflow:hidden}',
      '.urm .urm-daily-art{position:relative;align-self:stretch;display:grid;place-items:center;color:#ffac29}',
      '.urm .urm-daily-art:before{content:"";position:absolute;inset:-8px -6px;background:radial-gradient(ellipse,#ffc85a40,transparent 70%);border-right:1px solid #ffad3b32;border-radius:0 50% 50% 0}',
      '.urm .urm-daily-art img{position:absolute;width:60px;height:64px;object-fit:contain;transform:rotate(-4deg)}',
      '.urm .urm-daily-art svg{position:absolute;right:1px;bottom:4px;width:12px;height:12px}',
      '.urm .urm-daily-art:after{content:"✦";position:absolute;left:8px;top:1px;font-size:12px}',
      '.urm .urm-daily-copy{position:relative;min-width:0;line-height:1.3}',
      '.urm .urm-daily-meta,.urm .urm-daily-hint{color:var(--day-sub);font-size:12px}',
      '.urm .urm-daily-meta{display:flex;flex-wrap:wrap;gap:3px 10px;align-items:center}',
      '.urm .urm-daily-meta b{color:var(--day-ink);font-size:13px;font-weight:650}',
      '.urm .urm-daily-meta span{border-left:1px solid var(--day-line);padding-left:10px}',
      '.urm .urm-daily-info{display:inline-flex;align-items:center;margin:-3px -3px -3px -8px;border:0;padding:3px;background:none;color:inherit;cursor:pointer}',
      '.urm .urm-daily-hint{display:inline-flex;align-items:center;gap:3px;text-decoration:none;vertical-align:top}',
      '.urm .urm-daily-hint:hover,.urm .urm-daily-hint:focus-visible{color:var(--day-hot);text-decoration:underline;text-underline-offset:2px}',
      '.urm .urm-daily-amount{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 5px;font-size:14px;font-weight:600;margin:1px 0;line-height:1.3}',
      '.urm .urm-daily-amount strong{font-size:20px;line-height:1.1;letter-spacing:-.3px;color:var(--day-hot);white-space:nowrap}',
      '.urm .urm-daily-amount small{font-size:13px;letter-spacing:0;margin-left:3px}',
      '.urm .urm-daily-value{color:var(--day-sub);font-size:13px;font-weight:550;white-space:nowrap}',
      // 到账提示独立于轮询重绘区域。默认静态，仅在允许动效时播放。
      '.urm .urm-credit-live{position:fixed;z-index:1000;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}',
      '.urm .urm-credit{position:relative;display:grid;justify-items:center;gap:4px;width:max-content;min-width:194px;max-width:calc(100vw - 40px);padding:18px 24px 16px;border:1px solid #ffdbad;border-radius:18px;color:#784426;background:radial-gradient(ellipse at 50% 0,#fff0d8,transparent 68%),linear-gradient(#fff,#fffaf3);box-shadow:0 10px 32px #5031131c,0 2px 6px #5031130a;text-align:center;font-size:14px;line-height:1.4;font-weight:600;font-variant-numeric:tabular-nums}',
      '.urm .urm-credit-check{display:grid;place-items:center;height:30px;width:30px;border-radius:50%;margin-bottom:5px;background:linear-gradient(145deg,#ffb43e,#fa7415);box-shadow:0 0 0 5px #ffa13021;color:white}',
      '.urm .urm-credit strong{font-size:30px;line-height:1.15;letter-spacing:-.02em;color:#df550c;overflow-wrap:anywhere}',
      '.urm .urm-credit small{font-size:14px;font-weight:500;color:#925937}',
      'body[data-ds-dark-theme] .urm .urm-credit{background:radial-gradient(ellipse at 50% 0,#ffab4626,transparent 78%),var(--urm-dialog-bg);border-color:#fdba7445;color:var(--urm-fg)}',
      'body[data-ds-dark-theme] .urm .urm-credit strong{color:var(--urm-reward)}',
      'body[data-ds-dark-theme] .urm .urm-credit small{color:var(--urm-muted)}',
      '.urm .urm-credit i{display:none}',
      '@media (prefers-reduced-motion:no-preference){',
      '.urm .urm-credit{animation:urm-credit-pop 2.5s both}',
      '.urm .urm-credit strong{animation:urm-credit-count .44s .08s both}',
      '.urm .urm-credit i{position:absolute;display:block;top:33px;left:50%;width:12px;height:12px;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);background:#ff9b26;animation:urm-credit-spark .86s .12s ease-out both}',
      '.urm .urm-credit i:nth-child(even){width:8px;height:8px;background:#ffbf44;animation-delay:.23s}',
      '}',
      '@keyframes urm-credit-pop{0%{opacity:0;transform:translateY(12px) scale(.82)}12%{opacity:1;transform:scale(1.04)}20%,85%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-16px)}}',
      '@keyframes urm-credit-count{0%{opacity:0;transform:scale(.6)}65%{opacity:1;transform:scale(1.14)}100%{transform:none}}',
      '@keyframes urm-credit-spark{0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--angle)) translateY(-12px) scale(.4)}30%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--angle)) translateY(-76px) scale(1.2)}}',
      '.urm .urm-daily-parts{display:inline-flex;flex-wrap:wrap;align-items:center;gap:3px 8px;font-size:12px;font-weight:500;color:var(--day-sub)}',
      '.urm .urm-daily-parts span{white-space:nowrap}',
      '.urm .urm-daily-boost{padding:2px 7px;border-radius:6px;background:#ff921b20;color:var(--day-hot);font-weight:650}',
      '@container daily (min-width:611px){.urm .urm-daily-parts{margin-left:5px;border-left:1px solid var(--day-line);padding-left:10px}}',
      '@container daily (max-width:610px){.urm .urm-daily-parts{flex-basis:100%;margin:3px 0}}',
      '.urm .urm-daily-cta{display:flex;flex-direction:column;align-items:center;gap:2px;max-width:220px}',
      '.urm .urm-daily-cta button,.urm .urm-daily-cta a{text-decoration:none;display:inline-flex;gap:6px;justify-content:center;align-items:center;appearance:none;border:0;cursor:pointer;font:inherit;font-size:13px;font-weight:600;line-height:1.35;color:var(--day-sub);padding:3px 8px;background:transparent;border-radius:8px}',
      '.urm .urm-daily-cta .primary{padding:7px 13px;background:linear-gradient(116deg,#f77a1c,#eb5009);color:white;box-shadow:inset 0 1px 1px #ffffff63,0 5px 12px #e7571324;text-shadow:0 1px 1px #8e370541}',
      '.urm .urm-daily-cta button:hover:not(:disabled),.urm .urm-daily-cta a:hover{filter:brightness(.93);text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-daily button:focus-visible,.urm .urm-daily-cta a:focus-visible{outline:2px solid var(--day-hot);outline-offset:2px}',
      '.urm .urm-daily-cta button:disabled{opacity:.65;cursor:wait}',
      '.urm .urm-daily-stamp{display:inline-flex;align-items:center;gap:5px;font-weight:650;color:var(--day-ink)}',
      '.urm .urm-daily-stamp i{display:grid;place-items:center;width:15px;height:15px;border-radius:50%;background:#14965d;color:#fff}',
      '.urm .urm-daily-complete .urm-daily-cta{flex-direction:row;gap:6px}',
      '.urm .urm-daily-complete .urm-daily-main{min-height:68px}',
      '.urm .urm-daily-complete .urm-daily-meta{margin-top:4px}',
      '.urm .urm-daily-complete .urm-daily-parts{margin:2px 0 0;padding:0;border:0}',
      '.urm .urm-daily-cta .urm-daily-calendar{font-size:12px;padding:6px 4px;gap:4px}',
      '.urm .urm-daily-calendar[aria-expanded=true] svg:last-child{transform:rotate(90deg)}',
      '.urm .urm-daily-info:hover,.urm .urm-daily-info[aria-expanded=true]{color:var(--day-hot)}',
      '.urm .urm-daily-rules{padding:9px 16px;font-size:12px;line-height:1.55;color:var(--day-sub);background:var(--day-strip);border-top:1px solid var(--day-line)}',
      '.urm .urm-daily-gift{color:var(--day-hot);flex:none}',
      '.urm .urm-daily-step b{color:var(--day-hot);font-size:12px}',
      '@container daily (max-width:610px){.urm .urm-daily-step b{display:none}.urm .urm-daily-gift{height:12px}.urm .urm-daily-complete .urm-daily-cta{gap:16px}}',
      '.urm .urm-daily-track{display:flex;align-items:center;gap:6px;background:var(--day-strip);border-top:1px solid var(--day-line);padding:5px 16px;color:var(--day-sub)}',
      '.urm .urm-daily-step{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:12px;font-weight:500;line-height:16px}',
      '.urm .urm-daily-step i{width:12px;height:12px;border-radius:50%;border:1px solid var(--day-rail);display:grid;place-items:center}',
      '.urm .urm-daily-step.is-today{color:var(--day-hot);font-weight:700}',
      '.urm .urm-daily-step.is-today i{border:2px solid var(--day-hot);background:var(--day-hot);box-shadow:inset 0 0 0 2px var(--day-strip),0 0 0 2px #ff901724}',
      '.urm .urm-daily-step.is-past i{background:#ea902e;color:#fff;border:0}',
      '.urm .urm-daily-track em{height:1px;flex:1;border-top:1px dashed var(--day-rail)}',
      '.urm .urm-daily-track em.filled{border-top:1px solid #f6a047}',
      '@container daily (max-width:610px){.urm .urm-daily-main{grid-template-columns:64px minmax(0,1fr);gap:6px 9px;padding:8px 12px}.urm .urm-daily-art img{width:54px;height:58px}.urm .urm-daily-art:after{left:1px}.urm .urm-daily-cta{grid-column:1/-1;flex-direction:row;justify-content:center;flex-wrap:wrap;max-width:none}.urm .urm-daily-track{gap:3px;padding:6px 10px}.urm .urm-daily-step{flex-direction:column;gap:2px;font-size:11px}.urm .urm-daily-track em{margin-bottom:18px}}',
      '@container daily (max-width:360px){.urm .urm-daily-main{grid-template-columns:48px minmax(0,1fr)}.urm .urm-daily-art img{width:46px;height:50px}.urm .urm-daily-art svg,.urm .urm-daily-art:after{display:none}.urm .urm-daily-track{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;padding:6px 4px}.urm .urm-daily-track em{display:none}.urm .urm-daily-step{white-space:normal;word-spacing:-2px;text-align:center;overflow-wrap:anywhere}.urm .urm-daily-cta .primary{padding:7px 10px}}',
      '.urm .urm-feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '.urm .urm-feature-grid > .urm-feature-card:only-child{grid-column:1/-1}',
      '.urm .urm-feature-card{display:flex;align-items:center;gap:12px;min-width:0;min-height:68px;padding:12px 14px 12px 12px;border:1px solid var(--urm-line);border-radius:16px;color:var(--urm-fg);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,box-shadow 120ms ease,transform 120ms ease}',
      '.urm .urm-feature-card.model{border-color:var(--urm-model-border);background:linear-gradient(110deg,var(--urm-model-bg-1),var(--urm-model-bg-2))}',
      '.urm .urm-feature-card.invite{border-color:var(--urm-invite-border);background:linear-gradient(110deg,var(--urm-invite-bg-1),var(--urm-invite-bg-2))}',
      '.urm .urm-feature-card:hover{border-color:var(--urm-accent-line);box-shadow:0 5px 16px rgba(37,99,235,.08);transform:translateY(-1px)}',
      '.urm .urm-feature-card:focus-visible,.urm .urm-tool-card:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-feature-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:12px;background:var(--urm-accent-soft);color:var(--urm-accent)}',
      '.urm .urm-feature-card.invite .urm-feature-icon{background:var(--urm-invite-soft);color:var(--urm-invite)}',
      '.urm .urm-feature-copy{flex:1;min-width:0}',
      '.urm .urm-feature-title{display:block;font-size:14px;font-weight:650;line-height:20px;color:var(--urm-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-feature-desc{display:block;margin-top:1px;font-size:12px;line-height:18px;color:var(--urm-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-feature-desc em{color:var(--urm-reward);font-style:normal;font-weight:700;font-variant-numeric:tabular-nums}',
      '.urm .urm-invite-value{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 7px;white-space:normal;overflow-wrap:anywhere}',
      '.urm .urm-invite-value em{font-size:16px;line-height:20px}',
      '.urm .urm-invite-value>span+span{padding:0 5px;border-radius:5px;background:var(--urm-invite-soft);font-variant-numeric:tabular-nums}',
      '.urm .urm-feature-action{flex:none;display:inline-flex;align-items:center;gap:2px;color:var(--urm-accent);font-size:12.5px;font-weight:600;line-height:18px;white-space:nowrap}',
      '.urm .urm-feature-card.invite .urm-feature-action{color:var(--urm-invite)}',
      '.urm .urm-tools-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}',
      '.urm .urm-tool-card{display:flex;align-items:center;gap:8px;min-width:0;min-height:50px;padding:10px 12px;border:1px solid var(--urm-line);border-radius:14px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-tool-card:hover{border-color:var(--urm-accent-line);background-color:var(--urm-card);box-shadow:0 2px 8px rgba(15,23,42,.04)}',
      '.urm .urm-tool-card:disabled,.urm .urm-tool-card.is-disabled{opacity:.5;cursor:default;pointer-events:none}',
      '.urm .urm-tool-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--urm-muted)}',
      '.urm .urm-tool-label{flex:1;min-width:0;font-size:13px;font-weight:600;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-tool-chevron{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--urm-faint)}',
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
      '.urm .urm-pair-scan-title{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:600;line-height:22px}',
      '.urm .urm-pair-scan-title svg{color:#07c160}',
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
      '.urm .urm-pair-foot time{margin-inline-start:5px;font-size:14px;font-weight:600;color:var(--urm-accent);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '@media (max-width:640px){.urm .urm-pair-layout{grid-template-columns:1fr;justify-items:center;text-align:center;gap:16px}.urm .urm-pair-head{justify-content:center}.urm .urm-pair-code-wrap{display:flex;flex-direction:column;align-items:center}.urm .urm-code-boxes{justify-content:center}.urm .urm-pair-foot{text-align:center}.urm .urm-pair-empty-layout{flex-wrap:wrap;justify-content:center;text-align:center}.urm .urm-pair-empty-main{flex:1 1 100%}}',
      '.urm input[type=text],.urm input[type=tel],.urm input[type=number]{height:32px;font:inherit;font-size:13px;color:var(--urm-fg);background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:10px;padding:0 10px;outline:none}',
      '.urm input[type=text]:focus,.urm input[type=tel]:focus,.urm input[type=number]:focus{border-color:var(--urm-accent)}',
      '.urm input[type=number]{width:4.5em}',
      '.urm .urm-list{list-style:none;padding:0;margin:0;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-list li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--urm-line);align-items:center;flex-wrap:wrap;font-size:13px}',
      '.urm .urm-list li:first-child{border-top:none}',
      '.urm .urm-notice{border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:13px;line-height:20px;background:var(--urm-accent-soft);color:var(--urm-fg);word-break:break-all}',
      '.urm .urm-invite-result{display:flex;align-items:center;flex-wrap:wrap;gap:14px;word-break:normal}',
      '.urm .urm-invite-details{flex:1 1 200px;min-width:0}.urm .urm-invite-details .urm-link{display:block;margin:6px 0 10px}',
      '.urm .urm-invite-export{display:flex;flex-direction:column;align-items:center;gap:8px;margin:auto;max-width:100%}',
      '.urm .urm-invite-qr{display:block;width:148px;max-width:100%;height:auto;border-radius:8px;margin:auto}',
      '.urm .urm-card .urm-notice{margin:14px 0 0}',
      // 连接成功提示条：单行横条，状态 + 地址 + 轻量操作
      '.urm .urm-connected-bar{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;padding:8px 10px 8px 14px;margin:0 0 14px;border:1px solid var(--urm-accent-line);border-radius:12px;background:var(--urm-accent-soft);font-size:13px;line-height:20px}',
      '.urm .urm-connected-login{flex:1 0 100%;color:var(--urm-muted);overflow-wrap:anywhere}',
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
      '@media (max-width:640px){.urm .urm-feature-grid,.urm .urm-tools-grid{grid-template-columns:1fr}}',
      '@media (max-width:520px){.urm-head{padding:20px 18px 14px}.urm-body{padding:0 18px 18px}.urm-standalone{margin:0;border-radius:0;padding:24px 16px}.urm .urm-foot{flex-direction:column;align-items:flex-start;margin:20px -18px 0;padding:14px 18px 0}}',
      '.urm-standalone .urm-foot{margin:20px 0 0;padding:14px 0 0}',
      // 邀请分享海报弹窗
      '.urm-share-overlay{z-index:1001}',
      '.urm.urm-share-box{width:428px;outline:none;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;overscroll-behavior:contain;padding:26px 24px 24px;border-radius:22px;background:var(--urm-dialog-bg,#fff);border:1px solid var(--urm-line);box-shadow:var(--dsw-shadow-lv3,0 24px 64px rgba(15,23,42,.28));color:var(--urm-fg);box-sizing:border-box}',
      '.urm .urm-share-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}',
      '.urm .urm-share-head h2{margin:0;font-size:24px;font-weight:700;line-height:32px;letter-spacing:-.025em;color:var(--urm-fg);text-wrap:balance}',
      '.urm .urm-share-head p{display:none}',
      '.urm .urm-share-heading{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.urm .urm-history-link,.urm .urm-history-back{display:inline-flex;align-items:center;justify-content:center;flex:none;gap:5px;min-height:32px;padding:0 5px;border:0;border-radius:7px;background:none;color:var(--urm-accent);font:inherit;font-size:13px;font-weight:550;cursor:pointer}',
      '.urm .urm-history-link:hover,.urm .urm-history-back:hover{background:var(--urm-accent-soft)}',
      '.urm .urm-history-back{margin-left:-6px;color:var(--urm-fg)}',
      '.urm .urm-history-back svg{transform:rotate(180deg)}',
      '.urm .urm-history-back+h2{flex:1}',
      '.urm .urm-history-summary{background:linear-gradient(115deg,var(--urm-invite-bg-1),var(--urm-invite-bg-2));border:1px solid var(--urm-invite-border);border-radius:15px;padding:14px 16px 15px;margin-bottom:20px}',
      '.urm .urm-history-summary h3{display:flex;align-items:center;gap:6px;color:var(--urm-invite);font-weight:600;font-size:13px;margin:0 0 12px}',
      '.urm .urm-history-stats{display:grid;grid-template-columns:1fr 1fr 1.5fr;font-variant-numeric:tabular-nums}',
      '.urm .urm-history-stats>div{min-width:0;text-align:center;color:var(--urm-muted);font-size:12px;line-height:18px;overflow-wrap:anywhere}',
      '.urm .urm-history-stats>div+div{border-left:1px solid var(--urm-invite-border);padding:0 4px}',
      '.urm .urm-history-stats strong{display:block;margin-top:3px;color:var(--urm-fg);font-size:19px;line-height:26px}',
      '.urm .urm-history-stats>div:last-child strong{color:var(--urm-reward);font-size:17px}',
      '.urm .urm-history-labels,.urm .urm-history-row{display:flex;align-items:center;justify-content:space-between;gap:12px}',
      '.urm .urm-history-labels{padding:0 0 9px;color:var(--urm-muted);font-size:12px;line-height:18px}',
      '.urm .urm-history-labels span:last-child,.urm .urm-history-row>div:last-child{text-align:right}',
      '.urm .urm-history-scroll{border-top:1px solid var(--urm-line);overflow:auto;overscroll-behavior:contain;max-height:min(44vh,350px)}',
      '.urm .urm-history-row{padding:12px 0;font-size:14px;line-height:21px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}',
      '.urm .urm-history-row+.urm-history-row{border-top:1px solid var(--urm-line)}',
      '.urm .urm-history-row strong{font-weight:600}.urm .urm-history-row>div:last-child strong{color:var(--urm-reward)}',
      '.urm .urm-history-row small,.urm .urm-history-row time{display:block;margin-top:2px;color:var(--urm-muted);font-size:12px;line-height:18px}',
      '.urm .urm-history-foot{display:grid;justify-items:center;gap:6px;margin-top:12px;font-size:13px;color:var(--urm-muted);text-align:center}',
      '.urm .urm-history-foot:empty{display:none}.urm .urm-history-foot strong{color:var(--urm-fg);font-size:15px}',
      '.urm .urm-history-foot svg{color:var(--urm-invite);margin:12px 0 6px}',
      '.urm .urm-share-close{flex:none;width:32px;height:32px;margin:-3px -5px -3px 0;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:50%;background:transparent;color:var(--urm-muted);cursor:pointer}',
      '.urm .urm-share-close:hover{background:var(--urm-hover);color:var(--urm-fg)}',
      '.urm .urm-invite-reward{position:relative;min-height:128px;box-sizing:border-box;overflow:hidden;padding:17px 126px 17px 18px;border:1px solid #ffdcad;border-radius:16px;background:linear-gradient(120deg,#fffaf2,#ffefd8);color:#8c552f}',
      'body[data-ds-dark-theme] .urm .urm-invite-reward{border-color:rgba(253,186,116,.26);background:linear-gradient(120deg,rgba(255,138,61,.15),rgba(255,110,24,.07));color:#fed7aa}',
      '.urm .urm-invite-reward-copy{position:relative;z-index:1;min-width:0}',
      '.urm .urm-invite-reward-eyebrow{display:block;font-size:14px;line-height:21px;font-weight:500}',
      '.urm .urm-invite-reward-amount{display:flex;align-items:baseline;flex-wrap:wrap;margin-top:1px;color:#e9580b;font-size:36px;line-height:44px;font-weight:750;letter-spacing:-.035em;font-variant-numeric:tabular-nums}',
      'body[data-ds-dark-theme] .urm .urm-invite-reward-amount{color:#fdba74}',
      '.urm .urm-invite-reward-amount .unit{font-size:19px;line-height:1;letter-spacing:-.01em;margin-left:3px}',
      '.urm .urm-invite-reward-amount>span{overflow-wrap:anywhere}',
      '.urm .urm-invite-reward-amount.has-value{column-gap:7px}',
      '.urm .urm-invite-reward-amount .urm-invite-ut{align-self:center;margin:3px 0;padding:2px 7px;border-radius:6px;background:#ff931520;color:var(--urm-reward);font-size:14px;line-height:20px;letter-spacing:0;font-weight:650}',
      '.urm .urm-invite-reward-use{margin:3px 0 0;font-size:13px;line-height:20px}',
      '.urm .urm-invite-mascot{position:absolute;right:7px;bottom:-7px;width:118px;height:118px;object-fit:contain;pointer-events:none;user-select:none;mix-blend-mode:multiply}',
      'body[data-ds-dark-theme] .urm .urm-invite-mascot{display:none}',
      'body[data-ds-dark-theme] .urm .urm-invite-reward{padding-right:18px}',
      '.urm .urm-invite-section{margin-top:18px}',
      '.urm .urm-invite-section-title{margin:0;font-size:14px;font-weight:650;line-height:21px;color:var(--urm-fg);text-wrap:balance}',
      '.urm .urm-invite-rule-text{margin:8px 0 0;padding:12px 14px;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-card);font-size:13px;line-height:1.72;color:var(--urm-muted);white-space:pre-wrap;overflow-wrap:anywhere;text-wrap:pretty}',
      '.urm .urm-invite-steps-head{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.urm .urm-invite-rules-toggle{flex:none;display:inline-flex;align-items:center;gap:2px;padding:2px 0;border:none;background:transparent;color:var(--urm-accent);font:inherit;font-size:12px;font-weight:550;line-height:18px;cursor:pointer}',
      '.urm .urm-invite-rules-toggle:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-invite-steps{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:11px 0 0;padding:0;list-style:none}',
      '.urm .urm-invite-step{display:flex;align-items:center;gap:7px;min-width:0;color:var(--urm-fg);font-size:13px;font-weight:550;line-height:20px;white-space:nowrap}',
      '.urm .urm-invite-step:not(:last-child)::after{content:"›";flex:none;margin-left:3px;color:var(--urm-faint);font-size:18px;font-weight:400;line-height:18px}',
      '.urm .urm-invite-step-number{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--urm-accent-soft);color:var(--urm-accent);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}',
      '.urm .urm-invite-step-label{min-width:0}',
      '.urm .urm-invite-steps-dsh{gap:14px;justify-content:flex-start}',
      '.urm .urm-invite-steps-dsh .urm-invite-step{white-space:normal;text-wrap:balance}',
      '.urm .urm-invite-steps-dsh .urm-invite-step:first-child{flex:1}',
      '.urm .urm-invite-steps-dsh .urm-invite-step:first-child::after{margin-inline:auto;padding-left:6px}',
      '.urm .urm-invite-steps-dsh .urm-invite-step:last-child{max-width:52%}',
      '@media (max-width:380px){.urm .urm-invite-steps-dsh .urm-invite-step:last-child{max-width:none}}',
      '.urm .urm-invite-rules-page{display:flex;flex-direction:column}',
      '.urm .urm-invite-rules-block+.urm-invite-rules-block{margin-top:18px}',
      '.urm .urm-invite-rules-block h3{margin:0 0 6px;font-size:15px;font-weight:700;line-height:22px;color:var(--urm-fg);text-wrap:balance}',
      '.urm .urm-invite-rules-block h3:focus{outline:none}',
      '.urm .urm-invite-rules-block p{margin:0;font-size:13.5px;line-height:1.72;color:var(--urm-muted);white-space:pre-wrap;overflow-wrap:anywhere;text-wrap:pretty}',
      '.urm .urm-invite-rules-back{width:100%;height:46px;margin-top:22px;border-radius:12px}',
      '.urm .urm-share-linkbox{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px 8px 11px;border:1px solid var(--urm-line);border-radius:11px;background:var(--urm-surface)}',
      '.urm .urm-share-linkbox svg{flex:none;color:var(--urm-faint)}',
      '.urm .urm-share-link{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 12px/19px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--urm-fg);text-decoration:none}',
      '.urm .urm-share-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}',
      '.urm .urm-share-btn{height:42px;padding:0 11px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--urm-line);border-radius:11px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;font-size:13px;font-weight:650;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,transform 80ms ease,filter 120ms ease}',
      '.urm .urm-share-btn:hover:not(:disabled){border-color:var(--urm-accent-line);background-image:linear-gradient(var(--urm-hover),var(--urm-hover))}',
      '.urm .urm-share-btn:active:not(:disabled){transform:translateY(1px)}',
      '.urm .urm-share-btn.primary{background:var(--urm-accent-fill);border-color:transparent;color:#fff;box-shadow:0 6px 14px rgba(37,99,235,.18)}',
      'body[data-ds-dark-theme] .urm .urm-share-btn.primary{box-shadow:0 6px 14px rgba(59,130,246,.22)}',
      '.urm .urm-share-btn.primary:hover:not(:disabled){background-image:none;filter:brightness(.94);border-color:transparent}',
      '.urm .urm-share-btn.ok{color:var(--urm-ok);border-color:rgba(22,163,74,.34)}',
      '.urm .urm-share-btn.primary.ok{color:#fff}',
      '.urm .urm-share-btn:disabled{opacity:.55;cursor:default}',
      '.urm .urm-invite-link-note{margin:8px 0 0;font-size:12px;line-height:18px;color:var(--urm-muted);text-wrap:pretty}',
      '.urm .urm-invite-poster{margin-top:16px;border-top:1px solid var(--urm-line)}',
      '.urm .urm-invite-poster summary{display:flex;align-items:center;gap:9px;min-height:50px;padding:12px 0 2px;list-style:none;cursor:pointer;color:var(--urm-fg);font-size:13px;line-height:20px;font-weight:650}',
      '.urm .urm-invite-poster summary::-webkit-details-marker{display:none}',
      '.urm .urm-invite-poster summary::marker{content:""}',
      '.urm .urm-invite-poster summary svg:first-child{flex:none;color:var(--urm-accent)}',
      '.urm .urm-invite-poster summary .urm-invite-poster-label{flex:1;min-width:0}',
      '.urm .urm-invite-poster summary .urm-invite-poster-chevron{flex:none;color:var(--urm-faint);transform-origin:center;transition:transform 150ms ease}',
      '.urm .urm-invite-poster[open] summary .urm-invite-poster-chevron{transform:rotate(90deg)}',
      '.urm .urm-invite-poster-content{padding:10px 0 2px}',
      '.urm .urm-share-poster{width:min(100%,260px);min-width:0;margin:0 auto}',
      '.urm .urm-poster-frame{width:100%;border-radius:16px;overflow:hidden;background:#0b0d11;line-height:0;box-shadow:0 18px 42px rgba(15,23,42,.2),0 0 0 1px rgba(15,23,42,.06)}',
      '.urm .urm-poster-frame canvas{display:block;width:100%;height:auto}',
      '.urm .urm-share-styles{margin-top:12px}',
      '.urm .urm-share-styles-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px}',
      '.urm .urm-share-styles-title{font-size:12px;font-weight:600;line-height:17px;color:var(--urm-fg)}',
      '.urm .urm-share-styles-meta{font-size:10.5px;line-height:15px;color:var(--urm-faint);font-variant-numeric:tabular-nums}',
      '.urm .urm-share-style-row{display:flex;gap:7px;overflow-x:auto;padding:2px 2px 4px;margin:-2px -2px 0;overscroll-behavior:contain}',
      '.urm .urm-share-style{position:relative;flex:none;width:43px;height:64px;padding:0;border:1.5px solid var(--urm-line);border-radius:9px;overflow:hidden;background:var(--urm-surface);cursor:pointer;transition:border-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-share-style:hover{border-color:var(--urm-accent-line)}',
      '.urm .urm-share-style[aria-pressed=true]{border-color:var(--urm-accent);box-shadow:0 0 0 2px var(--urm-accent-soft)}',
      '.urm .urm-share-style img{display:block;width:100%;height:100%;object-fit:cover}',
      '.urm .urm-share-style-check{position:absolute;right:2px;top:2px;width:15px;height:15px;border-radius:50%;background:var(--urm-accent-fill);color:#fff;display:none;align-items:center;justify-content:center}',
      '.urm .urm-share-style[aria-pressed=true] .urm-share-style-check{display:inline-flex}',
      '.urm .urm-invite-poster .urm-share-btn{width:100%;margin-top:10px}',
      '.urm .urm-invite-poster-hint{margin:0 0 10px;font-size:12px;line-height:18px;color:var(--urm-muted);text-align:center}',
      '.urm .urm-invite-poster-unavailable{padding:18px 14px;border:1px dashed var(--urm-line);border-radius:12px;text-align:center;font-size:12.5px;line-height:19px;color:var(--urm-muted)}',
      '.urm .urm-invite-poster-unavailable .urm-share-textbtn{margin-top:8px;border:none;background:transparent;color:var(--urm-accent);font:inherit;font-weight:600;cursor:pointer}',
      '.urm .urm-share-notice{position:fixed;left:50%;bottom:28px;z-index:1002;max-width:calc(100vw - 40px);padding:8px 14px;border-radius:999px;background:rgba(15,23,42,.92);color:#fff;font-size:12.5px;line-height:18px;font-weight:500;box-shadow:0 10px 24px rgba(15,23,42,.25);opacity:0;pointer-events:none;transform:translate(-50%,8px);transition:opacity 180ms ease,transform 180ms ease;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-share-notice.show{opacity:1;transform:translate(-50%,0)}',
      '.urm .urm-share-notice.bad{background:var(--urm-bad-fill,#dc2626)}',
      '.urm .urm-share-loading{display:flex;flex-direction:column;gap:12px}',
      '.urm .urm-share-skeleton{border-radius:16px;background:var(--urm-hover);border:1px solid var(--urm-line);min-height:128px}',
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
      '@media (prefers-reduced-motion:reduce){.urm .urm-share-spinner{animation:none}.urm .urm-share-btn,.urm .urm-invite-poster summary .urm-invite-poster-chevron,.urm .urm-share-notice{transition:none}}',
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
      '@media (max-width:480px){.urm.urm-share-box{padding:22px 18px 20px}.urm .urm-share-head h2{font-size:22px;line-height:30px}.urm .urm-invite-reward{padding-right:108px}.urm .urm-invite-mascot{right:2px;width:104px;height:104px}}',
      '@media (max-width:380px){.urm .urm-invite-steps{display:grid;gap:8px}.urm .urm-invite-step:not(:last-child)::after{display:none}}',
      '@media (max-width:360px){.urm .urm-invite-reward{padding-right:92px}.urm .urm-invite-mascot{right:-2px;width:90px;height:90px}.urm .urm-invite-reward-amount{font-size:32px;line-height:40px}.urm .urm-share-actions{grid-template-columns:1fr}}',
      '@media (max-width:520px){.urm .urm-download-rec{flex-wrap:wrap}.urm .urm-download-rec .urm-download-btn{margin-left:52px}.urm .urm-download-foot{flex-wrap:wrap}}',
      '@media (max-width:480px){.urm .urm-download-list{grid-template-columns:1fr}}',
      // DSH 设置页中的模型广场
      '.urm-models{box-sizing:border-box;width:100%;max-width:920px;color:var(--dsw-alias-label-primary,#1f2328);font-family:var(--dsw-font-family-ui,inherit)}',
      '.urm-models *{box-sizing:border-box}',
      '.urm-models-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:18px}',
      '.urm-models-heading{display:flex;flex-direction:column;gap:4px;min-width:0}',
      '.urm-models h1{margin:0;color:var(--dsw-alias-label-primary,#1f2328);font-size:16px;font-weight:500;line-height:24px;letter-spacing:normal}',
      '.urm-models-sub{margin:0;color:var(--dsw-alias-label-tertiary,#8c959f);font-size:14px;line-height:22px}',
      '.urm-models-wallet{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}',
      '.urm-models-wallet .urm-models-recharge{height:26px;padding:0 9px;gap:4px;white-space:nowrap;text-decoration:none}',
      '.urm-models-refresh{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 11px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:9px;background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:12px;font-weight:550;cursor:pointer}',
      '.urm-models-refresh:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
      '.urm-models-refresh:disabled{opacity:.55;cursor:default}',
      '.urm-models-refresh:focus-visible,.urm-models-card:focus-visible,.urm-models-retry:focus-visible,.urm-models-search:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#3568ed);outline-offset:2px}',
      '.urm-models-toolbar{display:flex;align-items:center;gap:10px;margin-bottom:16px}',
      '.urm-models-search-wrap{position:relative;flex:1;min-width:0}',
      '.urm-models-search-icon{position:absolute;left:11px;top:50%;display:inline-flex;color:var(--dsw-alias-label-tertiary,#8c959f);transform:translateY(-50%);pointer-events:none}',
      '.urm-models-search{width:100%;height:38px;padding:0 12px 0 35px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:10px;background:var(--dsw-alias-bg-layer-1,#f6f8fa);color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:13px}',
      '.urm-models-search::placeholder{color:var(--dsw-alias-label-tertiary,#8c959f)}',
      '.urm-models-count{flex:none;color:var(--dsw-alias-label-tertiary,#8c959f);font-size:12px;font-variant-numeric:tabular-nums}',
      '.urm-models-vendors{display:flex;align-items:center;gap:6px;margin:-3px 0 16px;overflow-x:auto;padding:1px 1px 3px;scrollbar-width:thin}',
      '.urm-models-vendor{flex:none;height:29px;padding:0 11px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:999px;background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-secondary,#656d76);font:inherit;font-size:11.5px;font-weight:550;cursor:pointer}',
      '.urm-models-vendor:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-models-vendor[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary,#3568ed);background:var(--dsw-alias-brand-primary,#3568ed);color:#fff}',
      '.urm-models-vendor:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#3568ed);outline-offset:2px}',
      '.urm-models-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '.urm-models-card{display:flex;flex-direction:column;min-width:0;min-height:168px;padding:15px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:14px;background:var(--dsw-alias-bg-layer-2,#fff);color:inherit;font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,transform 120ms ease,box-shadow 120ms ease}',
      '.urm-models-card:hover{border-color:var(--dsw-alias-brand-primary,#3568ed);box-shadow:0 8px 24px rgba(15,23,42,.08);transform:translateY(-1px)}',
      '.urm-models-card-top{display:flex;align-items:flex-start;gap:11px;min-width:0}',
      '.urm-models-logo{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;overflow:hidden;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:11px;background:var(--dsw-alias-bg-module-platform,#f6f8fa);color:var(--dsw-alias-brand-primary,#3568ed);font-size:16px;font-weight:700}',
      '.urm-models-logo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:var(--dsw-alias-bg-layer-2,#fff)}',
      '.urm-models-card-title{min-width:0;flex:1}',
      '.urm-models-name{display:block;overflow:hidden;color:var(--dsw-alias-label-primary,#1f2328);font-size:15px;font-weight:650;line-height:21px;text-overflow:ellipsis;white-space:nowrap}',
      '.urm-models-provider{display:block;margin-top:2px;overflow:hidden;color:var(--dsw-alias-label-tertiary,#8c959f);font-size:11px;line-height:17px;text-overflow:ellipsis;white-space:nowrap}',
      '.urm-models-summary{display:-webkit-box;min-height:40px;margin:12px 0 0;overflow:hidden;color:var(--dsw-alias-label-secondary,#656d76);font-size:12.5px;line-height:20px;-webkit-box-orient:vertical;-webkit-line-clamp:2}',
      '.urm-models-card-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:auto;padding-top:14px}',
      '.urm-models-price{min-width:0;color:var(--dsw-alias-label-secondary,#656d76);font-size:11px;line-height:17px;overflow-wrap:anywhere}',
      '.urm-models-open{display:inline-flex;align-items:center;gap:4px;flex:none;color:var(--dsw-alias-brand-primary,#3568ed);font-size:11.5px;font-weight:600}',
      '.urm-models-open.is-imported{color:var(--dsw-alias-state-success-primary,#16834d)}',
      '.urm-models-supplies{display:block;margin-top:2px;color:var(--dsw-alias-label-tertiary,#8c959f)}',
      '.urm-models-state{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:280px;padding:36px 20px;border:.5px dashed var(--dsw-alias-border-l3,rgba(0,0,0,.18));border-radius:14px;text-align:center;color:var(--dsw-alias-label-secondary,#656d76)}',
      '.urm-models-state-icon{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;margin-bottom:12px;border-radius:12px;background:var(--dsw-alias-bg-module-platform,#f6f8fa);color:var(--dsw-alias-brand-primary,#3568ed)}',
      '.urm-models-state strong{color:var(--dsw-alias-label-primary,#1f2328);font-size:14px;line-height:21px}',
      '.urm-models-state p{max-width:360px;margin:4px 0 0;font-size:12px;line-height:19px}',
      '.urm-models-retry{height:32px;margin-top:14px;padding:0 14px;border:none;border-radius:9px;background:var(--dsw-alias-button-primary-fill,#3568ed);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:12px;font-weight:600;cursor:pointer}',
      '.urm-import-overlay{position:fixed;inset:0;z-index:1100;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.32))}',
      '.urm-import-dialog{width:min(440px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:22px;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.14));border-radius:18px;background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-primary,#1f2328);box-shadow:var(--dsw-shadow-lv3,0 20px 56px rgba(15,23,42,.24));font-family:var(--dsw-font-family-ui,inherit)}',
      '.urm-import-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}',
      '.urm-import-head h2{margin:0;color:var(--dsw-alias-label-primary,#1f2328);font-size:16px;font-weight:600;line-height:24px}',
      '.urm-import-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:none;border-radius:50%;background:transparent;color:var(--dsw-alias-label-tertiary,#8c959f);cursor:pointer}',
      '.urm-import-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-import-confirm{display:flex;flex-direction:column;margin-top:16px}',
      '.urm-import-confirm-body{margin:0;color:var(--dsw-alias-label-secondary,#656d76);font-size:13px;line-height:21px}',
      '.urm-import-summary{display:flex;flex-direction:column;gap:0;margin:14px 0 0;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));border-radius:11px;background:var(--dsw-alias-bg-module-platform,#f6f8fa);padding:0 12px}',
      '.urm-import-summary>div{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0}',
      '.urm-import-summary>div+div{border-top:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1))}',
      '.urm-import-summary dt{color:var(--dsw-alias-label-tertiary,#8c959f);font-size:12px}',
      '.urm-import-summary dd{margin:0;color:var(--dsw-alias-label-primary,#1f2328);font-size:12.5px;font-weight:600;text-align:right;overflow-wrap:anywhere}',
      '.urm-import-confirm-note{margin:12px 0 0;color:var(--dsw-alias-label-tertiary,#8c959f);font-size:12px;line-height:18px}',
      '.urm-import-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}',
      '.urm-import-btn{height:34px;padding:0 13px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.16));border-radius:9px;background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-primary,#1f2328);font:inherit;font-size:12.5px;font-weight:550;cursor:pointer}',
      'a.urm-import-btn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;text-decoration:none}',
      '.urm-import-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
      '.urm-import-btn.primary{border-color:var(--dsw-alias-button-primary-fill,#3568ed);background:var(--dsw-alias-button-primary-fill,#3568ed);color:var(--dsw-alias-label-primary-foreground,#fff)}',
      '.urm-import-btn.primary:hover:not(:disabled){filter:none;background:var(--dsw-alias-button-primary-hover,#2f5ed8)}',
      '.urm-import-btn:disabled{opacity:.45;cursor:default}',
      '.urm-import-state{display:flex;flex-direction:column;align-items:center;min-height:150px;justify-content:center;padding:22px 8px 4px;text-align:center}',
      '.urm-import-state strong{color:var(--dsw-alias-label-primary,#1f2328);font-size:14px;line-height:21px}',
      '.urm-import-state p{max-width:340px;margin:6px 0 0;color:var(--dsw-alias-label-secondary,#656d76);font-size:13px;line-height:21px}',
      '.urm-import-spinner,.urm-import-success-icon,.urm-import-error-icon{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;margin-bottom:12px;border-radius:12px;background:var(--dsw-alias-bg-module-platform,#f6f8fa);color:var(--dsw-alias-brand-primary,#3568ed)}',
      '.urm-import-spinner svg{animation:urm-import-spin 900ms linear infinite}',
      '.urm-import-success-icon{background:var(--dsw-alias-state-success-primary-soft,#e7f7ed);color:var(--dsw-alias-state-success-primary,#16a34a)}',
      '.urm-import-error-icon{background:var(--dsw-alias-state-error-primary-soft,#fff0f0);color:var(--dsw-alias-state-error-primary,#dc2626)}',
      '@keyframes urm-import-spin{to{transform:rotate(360deg)}}',
      '@media (prefers-reduced-motion:reduce){.urm-import-spinner svg{animation:none}}',
      '@media (max-width:700px){.urm-models-grid{grid-template-columns:1fr}.urm-models-toolbar{align-items:stretch;flex-direction:column}.urm-models-count{padding-left:2px}}',
      '@media (max-width:480px){.urm-models-head{gap:10px}.urm-models-refresh{padding:0 9px}}',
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
      expand: ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'],
      refresh: ['M20 11a8 8 0 0 0-14.6-4.5', 'M5 3.5v4h4', 'M4 13a8 8 0 0 0 14.6 4.5', 'M19 20.5v-4h-4'],
      copy: ['M9.5 9h9a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 8 19.5v-9A1.5 1.5 0 0 1 9.5 9Z', 'M16 9V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8'],
      qr: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M7 7h.01', 'M17 7h.01', 'M7 17h.01', 'M14 14h2v2h-2z', 'M18 14h2v2h-2z', 'M14 18h2v2h-2z', 'M18 18h2v2h-2z'],
      laptop: ['M5.5 5h13A1.5 1.5 0 0 1 20 6.5V15H4V6.5A1.5 1.5 0 0 1 5.5 5Z', 'M2.5 18.5h19'],
      globe: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M3 12h18', 'M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9', 'M12 3c-2.4 2.6-3.6 5.6-3.6 9s1.2 6.4 3.6 9'],
      external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10'],
      warning: ['M12 3.5 21 20H3L12 3.5Z', 'M12 9.5v5.5', 'M12 17.8h.01'],
      update: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M4.5 19.5h15'],
      edit: ['M4 20h4L18.5 9.5a2.121 2.121 0 0 0-3-3L5 17v3Z', 'M13.5 6.5l4 4'],
      users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
      help: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.2-1.7 2.7', 'M12 17.2h.01'],
      calendar: ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z', 'M8 3v4m8-4v4M3 10h18M9 15l2 2 4-4'],
      info: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M12 11v5', 'M12 7.5h.01'],
      close: ['M6 6l12 12', 'M18 6 6 18'],
      download: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M4.5 19.5h15'],
      monitor: ['M4 5h16a1 1 0 0 1 1 1v10H3V6a1 1 0 0 1 1-1Z', 'M8 20h8', 'M12 16v4'],
      terminal: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z', 'M7 9l3 3-3 3', 'M12.5 15H17'],
      cpu: ['M6 6h12v12H6z', 'M9 9h6v6H9z', 'M9 3v3', 'M15 3v3', 'M9 18v3', 'M15 18v3', 'M3 9h3', 'M3 15h3', 'M18 9h3', 'M18 15h3'],
      box: ['M12 3l9 4.5v9L12 21l-9-4.5v-9L12 3Z', 'M3 7.5l9 4.5 9-4.5', 'M12 12v9'],
      chevron: ['M9 6l6 6-6 6'],
      history: ['M3 12a9 9 0 1 1 2.7 6.4', 'M3 5v7h6', 'M12 7v5l3 2'],
      link: ['M9.5 14.5l5-5', 'M11.5 7.5l1.8-1.8a3.5 3.5 0 0 1 5 5l-1.8 1.8', 'M12.5 16.5l-1.8 1.8a3.5 3.5 0 0 1-5-5l1.8-1.8'],
      text: ['M5 7h14', 'M5 12h14', 'M5 17h8'],
      gift: ['M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9Z', 'M3 5.5h18V9H3z', 'M12 5.5V20', 'M12 5.5C10.5 2.5 6.5 3.2 8.2 5.5', 'M12 5.5c1.5-3 5.5-2.3 3.8 0'],
      sparkles: ['M10 3.5 11.2 7.3 15 8.5l-3.8 1.2L10 13.5l-1.2-3.8L5 8.5l3.8-1.2L10 3.5Z', 'M17.5 12l.85 2.65L21 15.5l-2.65.85L17.5 19l-.85-2.65L14 15.5l2.65-.85L17.5 12Z'],
      check: ['M5 12.5l4.2 4.2L19 7'],
    }

    // 平台品牌图标：来自 Iconify MDI（Pictogrammers Free License），使用填充路径渲染
    var FILLED_ICONS = {
      wechat: [
        'M9 2C4 2 0 5.2 0 9.2c0 2.3 1.3 4.3 3.5 5.7L2.6 18l3.6-1.9q1.2.3 2.6.3C7.7 11.7 12 7.9 17.7 8 17 4.6 13.4 2 9 2ZM5 7a1.1 1.1 0 1 1 2.2 0A1.1 1.1 0 1 1 5 7ZM11 7a1.1 1.1 0 1 1 2.2 0A1.1 1.1 0 1 1 11 7Z',
        'M16.8 9C12.8 9 9.6 11.6 9.6 15s3.2 6 7.2 6q1.2 0 2.3-.3l3 1.6-.8-2.7C23 18.5 24 16.9 24 15c0-3.4-3.2-6-7.2-6ZM13.4 13.3a.9.9 0 1 1 1.8 0 .9.9 0 1 1-1.8 0ZM18.4 13.3a.9.9 0 1 1 1.8 0 .9.9 0 1 1-1.8 0Z',
      ],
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
    var MODEL_MARKET_PATH = '/capabilities/models'
    var MODEL_MARKET_SECTION_ID = 'uumit-model-market'
    var DEFAULT_PUBLIC_WEB_BASE = 'https://m.uumit.com'
    var modelMarketPageAvailable = false
    function dshModelMarketEnabled(status) {
      return !!(status && status.client_features && status.client_features.dsh_model_market === true)
    }
    var modelImportRemote = null
    var UUMIT_DSH_PROVIDER_ID = 'uumit-dsh'
    var UUMIT_DSH_PROTOCOL = 'openai-completions'
    var UUMIT_DSH_API_KEY_REF = 'UUMIT_DSH_API_KEY'
    var MODEL_VENDOR_ZH = {
      anthropic: 'Anthropic',
      openai: 'OpenAI',
      google: 'Google',
      deepseek: 'DeepSeek',
      meta: 'Meta',
      xai: 'xAI',
      mistral: 'Mistral AI',
      alibaba: '阿里通义',
      moonshot: '月之暗面',
      zhipu: '智谱 AI',
      bytedance: '字节跳动',
      baidu: '百度',
      tencent: '腾讯',
      xiaomi: '小米',
      minimax: 'MiniMax',
      cohere: 'Cohere',
      microsoft: 'Microsoft',
      platform: '平台自营',
      other: '其他',
    }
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

    function modelDetailUrl(webBase, slug) {
      var base = String(webBase || DEFAULT_PUBLIC_WEB_BASE).replace(/\/+$/, '')
      return base + MODEL_MARKET_PATH + '/product/' + encodeURIComponent(String(slug || ''))
    }

    function modelWebOrigin(webBase) {
      var origin = DEFAULT_PUBLIC_WEB_BASE
      try {
        var base = new URL(webBase)
        if (base.protocol === 'http:' || base.protocol === 'https:') origin = base.origin
      } catch (e) {}
      return origin
    }

    function modelVerificationUrl(webBase, data) {
      // 始终使用当前配对环境，错误响应中的链接只用于读取认证等级。
      var origin = modelWebOrigin(webBase)
      var level = data && data.required_level
      if (!level && data && data.verify_url) {
        try {
          level = new URL(data.verify_url, origin).searchParams.get('required_level')
        } catch (e) {}
      }
      var needsFace = Number(level) === 3 || (data && Array.isArray(data.missing) && data.missing.indexOf('face') !== -1)
      return origin + '/settings/verification?required_level=' + (needsFace ? 3 : 2) + '&edition=cn&scene=compute_key_create&source=dsh_model_market'
    }

    function modelVendorLabel(model, language) {
      var key = model && model.vendor_key || 'other'
      if (String(language || '').toLowerCase().indexOf('zh') === 0 && MODEL_VENDOR_ZH[key]) {
        return MODEL_VENDOR_ZH[key]
      }
      return model && model.vendor_name || MODEL_VENDOR_ZH[key] || 'Other'
    }

    function filterModelCatalog(models, query, vendorKey) {
      var list = Array.isArray(models) ? models : []
      if (vendorKey) list = list.filter(function (model) { return model && model.vendor_key === vendorKey })
      var keywords = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
      if (keywords.length === 0) return list.slice()
      return list.filter(function (model) {
        var haystack = [model && model.name, model && model.summary, model && model.provider_name, model && model.slug]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return keywords.every(function (keyword) { return haystack.indexOf(keyword) >= 0 })
      })
    }

    /**
     * 使用 DSH 官方 settingsNavigation 服务直接打开指定设置分区。
     * 服务仅在当前 Peer 可访问设置时存在；旧宿主缺少服务时返回 false，由调用方保留网页兜底。
     */
    function openModelMarketSettings(hostCtx, closePanel) {
      if (!modelMarketPageAvailable || !hostCtx || typeof hostCtx.get !== 'function') return false
      var navigation = hostCtx.get('settingsNavigation')
      if (!navigation || typeof navigation.open !== 'function') return false
      if (typeof closePanel === 'function') closePanel()
      navigation.open({ section: MODEL_MARKET_SECTION_ID })
      return true
    }

    function normalizeDshGatewayURL(value) {
      return String(value || '').trim().replace(/\/+$/, '')
    }

    function deviceSuffix(model) {
      var device = String(model && model.dshDevice || '').replace(/-/g, '')
      return /^[0-9a-f]{32}$/i.test(device) ? '_' + device.toUpperCase() : ''
    }

    function dshModelNamespace(described) {
      var namespaces = described && described.ok && described.value && described.value.namespaces
      return Array.isArray(namespaces) && namespaces.find(function (entry) { return entry && entry.ns === 'llm-pi-ai' })
    }

    function matchesUumitProvider(profile, ref, gateway) {
      return profile && profile.apiKeyEnv === ref && profile.api === UUMIT_DSH_PROTOCOL
        && normalizeDshGatewayURL(profile.baseURL) === gateway
    }

    // 只读取当前绑定设备、当前网关的模型列表。展示导入状态无需查询或签发凭据。
    async function readImportedModelIds(hostCtx, deviceId, gatewayBaseURL) {
      var ids = new Set()
      var suffix = deviceSuffix({ dshDevice: deviceId })
      var gateway = normalizeDshGatewayURL(gatewayBaseURL)
      if (!suffix || !gateway) return ids
      try {
        var remote = dshRemoteFromContext(hostCtx)
        if (!remote || !remote.settings || typeof remote.settings.describe !== 'function') return ids
        var namespace = dshModelNamespace(await remote.settings.describe())
        var providers = namespace && namespace.value && namespace.value.providers
        var profile = providers && providers[UUMIT_DSH_PROVIDER_ID + suffix.toLowerCase()]
        if (matchesUumitProvider(profile, UUMIT_DSH_API_KEY_REF + suffix, gateway) && Array.isArray(profile.models)) {
          profile.models.forEach(function (model) {
            if (model && typeof model.id === 'string') ids.add(model.id)
          })
        }
      } catch (e) {
        // 宿主设置暂不可读时，保留广场浏览和原有导入入口。
      }
      return ids
    }

    // 只向协议、地址和凭据引用一致的供应商追加模型，避免覆盖用户配置。
    function mergeUumitProviderProfile(existing, model, gatewayBaseURL) {
      var gateway = normalizeDshGatewayURL(gatewayBaseURL)
      var slug = String(model && model.slug || '').trim()
      var name = String(model && model.name || slug).trim()
      if (!slug || !name || !gateway) return { error: 'model-invalid' }
      var ref = UUMIT_DSH_API_KEY_REF + deviceSuffix(model)
      var hasExisting = existing && typeof existing === 'object' && !Array.isArray(existing)
      if (hasExisting && !matchesUumitProvider(existing, ref, gateway)) return { error: 'provider-conflict' }

      var profile
      if (hasExisting) {
        profile = {}
        Object.keys(existing).forEach(function (key) { profile[key] = existing[key] })
        profile.models = Array.isArray(existing.models) ? existing.models.slice() : []
      } else {
        profile = {
          apiKeyEnv: ref,
          displayName: 'UUMit',
          api: UUMIT_DSH_PROTOCOL,
          baseURL: gateway,
          models: [],
        }
      }

      var alreadyImported = false
      for (var i = 0; i < profile.models.length; i++) {
        if (profile.models[i] && profile.models[i].id === slug) {
          alreadyImported = true
          break
        }
      }
      if (!alreadyImported) {
        profile.models.push({ id: slug, name: name, input: ['text'] })
      }
      return {
        profile: profile,
        credentialRef: String(profile.apiKeyEnv),
        alreadyImported: alreadyImported,
      }
    }

    function dshRemoteFromContext(hostCtx) {
      if (modelImportRemote) return modelImportRemote
      try {
        var remote = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('remote') : null
        if (remote) return remote
      } catch (e) {}
      return hostCtx && hostCtx.remote || null
    }

    /**
     * 通过 DSH 官方 settings/credentials Remote 写入模型配置。
     * 已在 DSH 配置过的 UUMIT_DSH_API_KEY 无需再次输入；明文 Key 只传给 credentials.set。
     */
    async function importModelToDsh(hostCtx, model, gatewayBaseURL, apiKey, reissue) {
      var remote = dshRemoteFromContext(hostCtx)
      if (!remote || !remote.settings || !remote.credentials
        || typeof remote.settings.describe !== 'function'
        || typeof remote.settings.mutate !== 'function'
        || typeof remote.credentials.describe !== 'function'
        || typeof remote.credentials.set !== 'function') {
        return { status: 'error', code: 'unavailable' }
      }

      var described
      try {
        described = await remote.settings.describe()
      } catch (e) {
        return { status: 'error', code: 'settings-failed' }
      }
      if (!described || !described.ok || !described.value || !described.value.writable) {
        return { status: 'error', code: 'read-only' }
      }
      var namespace = dshModelNamespace(described)
      if (!namespace) return { status: 'error', code: 'unavailable' }
      var current = namespace.value && typeof namespace.value === 'object' ? namespace.value : {}
      var providers = current.providers && typeof current.providers === 'object' ? current.providers : {}
      var provider = UUMIT_DSH_PROVIDER_ID + deviceSuffix(model).toLowerCase()
      var merged = mergeUumitProviderProfile(providers[provider], model, gatewayBaseURL)
      if (merged.error) return { status: 'error', code: merged.error }

      var credentialState
      try {
        credentialState = await remote.credentials.describe([merged.credentialRef])
      } catch (e) {
        return { status: 'error', code: 'credential-failed' }
      }
      if (!credentialState || !credentialState.ok) return { status: 'error', code: 'credential-failed' }
      var info = credentialState.value && credentialState.value[merged.credentialRef]
      if (reissue || !info || !info.configured) {
        var key = String(apiKey || '').trim()
        if (!key) return { status: 'needs-key', credentialRef: merged.credentialRef }
        if (!/^[\x21-\x7E]+$/.test(key)) return { status: 'error', code: 'key-invalid' }
        var saved
        try {
          saved = await remote.credentials.set(merged.credentialRef, key)
        } catch (e) {
          return { status: 'error', code: 'credential-failed' }
        }
        if (!saved || !saved.ok) return { status: 'error', code: 'credential-failed' }
      }

      var operation = {
        op: 'set',
        path: ['providers', provider],
        value: merged.profile,
      }
      var written
      try {
        written = await remote.settings.mutate('llm-pi-ai', [operation], namespace.revision)
      } catch (e) {
        return { status: 'error', code: 'settings-failed', detail: e && e.message ? String(e.message) : String(e || '') }
      }
      if (!written || !written.ok) {
        var code = written && written.error && written.error.code
        var detail = written && written.error && written.error.message
          ? String(written.error.message)
          : written ? JSON.stringify(written).slice(0, 500) : 'settings-mutate-empty'
        return {
          status: 'error',
          code: code === 'settings/conflict' ? 'settings-conflict' : 'settings-failed',
          detail: detail,
        }
      }
      try {
        var directories = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('modelDirectories') : null
        if (directories && typeof directories.refreshCatalog === 'function') await directories.refreshCatalog()
      } catch (e) {}
      return { status: 'imported', alreadyImported: merged.alreadyImported }
    }

    function modelAccessChanged(code) {
      // 心跳更新前平台可能先拒绝请求，更新后由本机插件直接拦截。
      return code === 1003 || code === 'HTTP_403' || code === 'FEATURE_REQUIRED' || code === 'DEVICE_CHANGED'
    }

    async function checkModelImportAccess(deviceId, request, webBase) {
      if (!deviceId) return { status: 'error', code: 'access-changed' }
      var result = await request('POST', '/models/access', { device_id: deviceId })
      var data = result && result.ok && result.data
      if (data && data.allowed === true) return null
      if (data && data.allowed === false && (data.required_level === 2 || data.required_level === 3)) {
        return { status: 'error', code: 'verification', verificationUrl: modelVerificationUrl(webBase, data) }
      }
      var code = result && result.error && result.error.error_code
      return { status: 'error', code: modelAccessChanged(code) ? 'access-changed' : 'access-check-failed' }
    }

    async function importModelWithDeviceKey(hostCtx, model, gatewayBaseURL, requestKey, reissue) {
      var first = await importModelToDsh(hostCtx, model, gatewayBaseURL, '', reissue)
      if (first.status !== 'needs-key') return first
      if (typeof requestKey !== 'function') return { status: 'error', code: 'key-issue-failed' }
      var issued = await requestKey()
      var token = issued && issued.status === 'ok' && typeof issued.token === 'string'
        ? issued.token.trim()
        : ''
      if (!token) return issued && issued.status === 'error' ? issued : { status: 'error', code: 'key-issue-failed' }
      var imported = await importModelToDsh(hostCtx, model, gatewayBaseURL, token, reissue)
      return imported.status === 'needs-key'
        ? { status: 'error', code: 'key-issue-failed' }
        : imported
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

    function dailyReward(data) {
      return Number(data.base_reward_ut) + Number(data.expected_binding_bonus_ut || 0) + Number(data.expected_streak_bonus_ut || 0)
    }

    function positiveUt(value) {
      if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim()))) return 0
      var amount = Number(value)
      return Number.isFinite(amount) && amount > 0 ? amount : 0
    }

    // 后台配置表示 1 元对应的 UT。只标注参考价值，低于一分也不显示成零。
    function rewardCny(value, rate, locale) {
      if (!Number.isSafeInteger(rate) || rate <= 0) return ''
      var yuan = positiveUt(value) / rate
      if (!yuan) return ''
      try {
        var money = new Intl.NumberFormat(normalizeLocale(locale) === 'zh' ? 'zh-CN' : 'en-US', {
          style: 'currency', currency: 'CNY',
        })
        return yuan < 0.01 ? '<' + money.format(0.01) : '≈' + money.format(yuan)
      } catch (e) {
        return ''
      }
    }

    function dailyCredited(data, justClaimed) {
      // 当日插件回执和其他入口实收互斥，不能相加或按当前资格补算。
      var value = data.credited_today_ut
      if (value == null) value = data.other_checkin_today_ut
      if (value == null) value = justClaimed
      return positiveUt(value)
    }

    function checkinLabel(data, t) {
      if (!data) return t('common.readingStatus')
      if (data.checked_in_today) return t('checkin.done')
      return t('checkin.reward') + ' +' + dailyReward(data) + ' UT'
    }

    // 会话由本机插件生成，绑定前匿名；解绑后丢弃未发送的事件。
    function panelJourney(entry, panelEntry) {
      var enabled = false, device = '', session = '', page = '', view = '', seq = 0
      var waiting = false, leaving = false
      var queue = [], timer = null, generation = 0, busy = false, failures = 0
      var click = null, pairing = null, tunnel = '', service = '', statusError = false
      function usable() {
        return typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function'
      }
      function clear() {
        generation++
        waiting = leaving = enabled = busy = statusError = false
        session = page = view = tunnel = service = ''
        seq = failures = 0
        click = pairing = null
        queue = []
        clearTimeout(timer)
        timer = null
      }
      // 设置页挂载早于本机状态请求完成。临时队列只在拿到本次会话后发送。
      function begin(name) {
        if (!usable()) return
        waiting = enabled = true
        session = 'pending'
        show(name)
      }
      function connect(status) {
        if (!waiting || !status || !status.usage) return
        if (status.usage.enabled === false) { clear(); return }
        if (!status.usage.session_id) return
        var owner = status.device && status.device.device_id || status.device_id || ''
        if (page === 'models' && !owner) return
        waiting = false
        session = status.usage.session_id
        device = owner
        queue.forEach(function (row) { row.owner = device; row.item.session_id = session })
        if (leaving) flush()
        else schedule()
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
        if (waiting || timer || busy || !queue.length || !allowed()) return
        timer = setTimeout(flush, failures ? 30000 : leaving ? 0 : 1000)
      }
      function flush() {
        clearTimeout(timer)
        timer = null
        if (waiting || busy || !queue.length || !allowed()) return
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
          var retry = res.ok && res.data && res.data.retry
          var temporary = !res.ok && res.error && /^(NETWORK_UNAVAILABLE|RATE_LIMITED|HTTP_429|HTTP_5\d\d)$/.test(res.error.error_code)
          var pending = batch.filter(function (row, index) {
            var missing = Array.isArray(retry) ? retry.indexOf(index) !== -1 : res.ok && (!res.data || res.data.accepted !== batch.length)
            if ((!temporary && !missing) || row.retries >= 2) return false
            row.retries = (row.retries || 0) + 1
            return true
          })
          failures = pending.length
          if (pending.length) queue = pending.concat(queue).slice(0, 100)
          schedule()
        })
      }
      function emit(op, stage, result, reason, details) {
        if (!op || !allowed() || (op.session !== session && op.session !== 'pending') || !op.page) return
        var item = {
          event: stage === 'visible' ? 'dsh.page_view' : stage === 'click' || stage === 'focus' ? 'dsh.action' : 'dsh.result',
          event_id: crypto.randomUUID(), session_id: session, occurred_at: new Date().toISOString(), page: op.page,
          properties: {
            consent: true, page_view_id: op.view, action_id: op.id, trace_id: op.trace,
            action: op.action, stage: stage, result: result, reason: reason || 'none', sequence: ++seq,
            entry: panelEntry(), platform: details && details.platform,
            product_id: details && details.product_id, provider: details && details.provider,
            count: details && details.count, choice: details && details.choice,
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
        var panel = null
        if (entry) {
          // 首次安装自动展开和主动点击分开；当前面板里刚同意时不回填之前的入口。
          panel = fresh(entry)
          emit(panel, 'click', 'requested')
          entry = null
        }
        emit(panel || fresh('panel'), 'visible', 'shown')
        if (panel) emit(panel, 'dialog', 'shown')
      }
      function bind(node, dimensions) {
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
          var extra = dimensions ? dimensions(current.action, target) : {}
          extra.platform = target.getAttribute('data-j-platform')
          if (current.action === 'model_recharge' && target.href) {
            var destination = new URL(target.href)
            destination.searchParams.set('dsh_action', current.id)
            var original = target.href
            target.href = destination.href
            setTimeout(function () { if (target.href === destination.href) target.href = original }, 0)
          }
          emit(current, 'click', 'requested', 'none', extra)
          if (current.action === 'pair_open') pairing = current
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
        allowed: allowed, bind: bind, attach: attach, begin: begin, connect: connect,
        waiting: function () { return waiting },
        drain: function () { leaving = true; flush() },
        flush: flush, clear: clear, show: show, emit: emit, observe: observe, response: response,
        // 忙碌时的重复点击未执行请求，不能取代正在配对的操作。
        busy: function () { if (click) emit(click, 'response', 'unavailable', 'conflict') },
        pairingStarted: function (op) { if (op && op.session === session) pairing = op },
        confirmed: function (op, answer) {
          // 确认按钮自身只能证明弹窗关闭。决定和业务请求仍属于弹窗发起操作。
          if (click && click !== op && (click.action === 'confirm' || click.action === 'cancel')) {
            emit(click, 'dialog', 'closed')
          }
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

    function desktopLocalizedText(value, locale) {
      if (!value) return ''
      if (typeof value === 'string') return value.trim()
      var lang = normalizeLocale(locale)
      var text = value[lang] || value.zh || value.en || ''
      return String(text || '').trim()
    }

    function formatInviteUtAmount(value, locale) {
      var amount = Number(value)
      if (!isFinite(amount) || amount <= 0) return ''
      try {
        return new Intl.NumberFormat(normalizeLocale(locale) === 'zh' ? 'zh-CN' : 'en-US', {
          maximumFractionDigits: 2,
        }).format(amount)
      } catch (e) {
        return String(amount)
      }
    }

    function isDshInvite(invite) {
      var url = invite && invite.invite_url || ''
      return /[?&](?:channel|ch)=dsh(?:&|$)/.test(url) && /[?&](?:share_id|sid)=[^&#]+/.test(url)
    }

    /**
     * 注册奖励是创建账号的邀请奖励；展示金额与规则时只信后端下发的 registration_reward。
     * 旧后端未返回该字段时保持普通邀请，不拿“连接电脑”奖励代替。
     */
    function inviteRegistrationReward(invite, locale, rate) {
      var reward = invite && invite.registration_reward
      var enabled = !!(reward && reward.enabled === true && positiveUt(reward.amount_ut))
      var amountRaw = enabled ? String(reward.amount_ut).trim() : ''
      var conditions = []
      // C29 的条件枚举仅描述旧邀请。新链接由服务端标明渠道，金额和规则仍以响应为准。
      if (enabled && isDshInvite(invite)) {
        conditions = ['registration', 'dsh_paired']
      } else if (enabled && reward && Array.isArray(reward.conditions)) {
        for (var i = 0; i < reward.conditions.length; i++) {
          var condition = String(reward.conditions[i] || '').trim()
          if (condition) conditions.push(condition)
        }
      }
      return {
        enabled: enabled,
        amountRaw: enabled ? amountRaw : '',
        amountText: enabled ? formatInviteUtAmount(amountRaw, locale) : '',
        cny: rewardCny(amountRaw, rate, locale),
        ruleText: enabled ? desktopLocalizedText(reward.rule_text, locale) : '',
        conditions: conditions,
      }
    }

    function isDshReward(reward) {
      return reward.conditions.indexOf('dsh_paired') !== -1
    }

    function inviteRewardValue(amount, cny, t) {
      return cny ? tOr(t, 'share.rewardValue', { amount: amount, cny: cny }) : amount + ' UT'
    }

    /** 将后端配置的金额直接并入后端返回的注册奖励规则句。 */
    function inviteRuleTextWithAmount(ruleText, amountText, t, cny) {
      var text = String(ruleText || '').trim()
      var amount = String(amountText || '').trim()
      if (!text || !amount) return text
      var marker = tOr(t, 'share.rulesAmountMarker')
      var value = inviteRewardValue(amount, cny, t)
      var phrase = tOr(t, 'share.rulesAmountPhrase', { value: value })
      if (marker && phrase !== 'share.rulesAmountPhrase' && text.indexOf(marker) >= 0) {
        return text.replace(marker, phrase)
      }
      var sentence = tOr(t, 'share.rulesAmountSentence', { value: value })
      if (!sentence || sentence === 'share.rulesAmountSentence') return text
      var separator = normalizeLocale(tOr(t, 'share.locale')) === 'zh' ? '' : ' '
      return text + separator + sentence
    }

    /** 生成邀请好友注册 UUMit 的分享文案；链接和注册奖励规则均由平台返回。 */
    function shareInviteText(invite, t, rate) {
      var url = invite && invite.invite_url ? String(invite.invite_url) : ''
      if (!url) return ''
      var locale = tOr(t, 'share.locale')
      var reward = inviteRegistrationReward(invite, locale, rate)
      var head = tOr(t, 'invite.head')
      if (reward.enabled) {
        var params = { value: inviteRewardValue(reward.amountText, reward.cny, t), url: url, rule: reward.ruleText }
        if (isDshReward(reward)) return tOr(t, 'invite.dshText', params)
        return head + tOr(t, reward.ruleText ? 'invite.withRewardRule' : 'invite.withReward', params)
      }
      return head + tOr(t, 'invite.plain', { url: url })
    }

    function shareQrReady(invite) {
      return !!(invite && invite.qr && invite.qr.size
        && Array.isArray(invite.qr.rows) && invite.qr.rows.length === invite.qr.size)
    }

    function freshShareCache(entry, ttlMs, now) {
      if (!entry || !Object.prototype.hasOwnProperty.call(entry, 'data')) return null
      var checkedAt = typeof now === 'number' ? now : Date.now()
      var age = checkedAt - Number(entry.savedAt)
      return isFinite(age) && age >= 0 && age < ttlMs ? entry.data : null
    }

    // --- 邀请分享海报：Canvas 绘制，版式对齐 Web3.0 InvitePosterDialog（1080×1140） ---
    var SHARE_INVITE_CACHE_TTL_MS = 5 * 60 * 1000
    var SHARE_BACKGROUND_CACHE_TTL_MS = 30 * 60 * 1000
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
        ctx.fillText(labels.inviteFrom, POSTER_PADDING, 300, POSTER_CONTENT_WIDTH)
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
      var state = { status: null, localUpdate: null, management: null, managementError: null, shareInvite: null, shareInviteState: 'idle', busy: false, message: null, invite: null, moreOpen: false, dismissed: readDismiss(), pairAutoTried: false, pairPaused: false, pairTrying: false, guide: !!o.guide, connectedGuide: !hasSeenConnectedGuide(), panelOpenedAt: Date.now(), panelClosedSent: false, guideShownTracked: false, updateRun: null, updateOutcome: null }
      var pollTimer = null
      var disposed = false
      var lastRendered = ''
      var share = null
      var shareOwner = ''
      var shareInviteCache = null
      var shareBackgroundCache = null
      var shareInviteFlight = null
      var shareBackgroundFlight = null
      var download = null
      var accessDialog = null
      var renameReturn = null
      var resumeRename = null
      var shareTitleSeq = 0
      var promoDismissed = false
      var promoImpressionSent = false
      var toastNode = null
      var toastTimer = null
      var downloadWatches = []
      var addressQrPopover = null
      var addressQrImage = null
      var addressQrAnchor = null
      var addressQrButton = null
      var addressQrPinned = false
      var addressQrHovered = false
      var addressQrHideTimer = null
      var addressQrDocumentListeners = null
      var journey = panelJourney(o.entry, panelEntry)
      var walletOwner = '', walletAt = 0, walletSeq = 0, walletPending = false
      var dailyExpanded = false
      var wallet = null, walletError = false, credited = '', exposed = false
      var cashToUtRate = null, nextRateAt = 0
      var creditTimer = null
      var creditLive = el('div', { class: 'urm-credit-live', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' })

      function clearDailyCredit() {
        clearTimeout(creditTimer)
        creditLive.replaceChildren()
      }

      function showDailyCredit(amount) {
        clearDailyCredit()
        var locale = t('share.locale')
        var value = rewardCny(amount, cashToUtRate, locale)
        var receipt = el('div', { class: 'urm-credit' },
          el('span', { class: 'urm-credit-check', 'aria-hidden': 'true' }, icon('check', 22)),
          t('checkin.credited'),
          el('strong', { text: '+' + formatInviteUtAmount(amount, locale) + ' UT' }),
          value ? el('small', { text: value }) : null)
        for (var i = 0; i < 9; i++) {
          receipt.appendChild(el('i', { 'aria-hidden': 'true', style: '--angle:' + (i - 4) * 26 + 'deg' }))
        }
        creditLive.appendChild(receipt)
        creditTimer = setTimeout(clearDailyCredit, 2500)
      }

      // 兑换比例独立加载，不阻塞邀请、签到和钱包刷新，未开放签到也能看邀请价值。
      function syncRewardRate() {
        if (Date.now() < nextRateAt) return
        nextRateAt = Infinity
        api('GET', '/reward-rate').then(function (r) {
          if (disposed) return
          var rate = r.ok && r.data && r.data.cash_to_ut_rate
          if (!Number.isSafeInteger(rate) || rate <= 0) rate = null
          nextRateAt = Date.now() + (rate ? 300000 : 60000)
          if (rate === cashToUtRate) return
          cashToUtRate = rate
          render(false)
          // 弹窗可能比汇率先打开，只替换金额，保留焦点和已选择的海报样式。
          if (share && share.invite) {
            if (share.records) share.records.refreshValues()
            var reward = inviteRegistrationReward(share.invite, t('share.locale'), rate)
            var amount = share.body.querySelector('.urm-invite-reward-amount')
            if (amount) amount.replaceWith(inviteRewardAmount(reward))
            var rule = share.body.querySelector('.urm-invite-eligibility')
            if (rule) rule.textContent = inviteRuleTextWithAmount(reward.ruleText, reward.amountText, t, reward.cny)
            if (share.canvas) sharePaint(share)
          }
        })
      }

      function syncWallet(status, force) {
        var owner = dshModelMarketEnabled(status) && status.state === 'paired' && status.device && status.device.device_id || ''
        if (owner !== walletOwner) {
          clearDailyCredit()
          walletOwner = owner
          dailyExpanded = false
          walletSeq++
          wallet = null
          walletPending = walletError = exposed = false
          credited = ''
          walletAt = 0
        }
        if (!owner || walletPending || (!force && Date.now() < walletAt)) return
        var seq = ++walletSeq
        walletPending = true
        api('GET', '/account/wallet').then(function (r) {
          if (disposed || seq !== walletSeq) return
          walletPending = false
          walletError = !r.ok || !r.data
          wallet = walletError ? null : r.data
          if (wallet && !wallet.checked_in_today) credited = ''
          walletAt = Date.now() + (walletError ? 10000 : 30000)
          render(false)
        })
      }

      function claimDaily() {
        if (walletPending || !walletOwner || !wallet || wallet.checked_in_today) return
        var seq = ++walletSeq
        walletPending = true
        var op = journey.operation('checkin_claim')
        render(true)
        api('POST', '/account/checkin', { device_id: walletOwner }, op).then(function (r) {
          if (disposed || seq !== walletSeq) return
          journey.response(op, r)
          walletPending = false
          if (r.ok && r.data) {
            // 同日重复签到也是成功响应，只按本次新入账的总额提示一次。
            credited = r.data.already_done === false ? positiveUt(r.data.credited_ut) : 0
            if (credited) showDailyCredit(credited)
            dailyExpanded = false
            wallet.checked_in_today = true
            wallet.streak_day = r.data.streak_day
            wallet.binding_bonus_today_ut = r.data.client_binding_boost_ut
            syncWallet(state.status, true)
          } else {
            walletError = true
            wallet = null
          }
          render(true)
        })
      }
      var wrap = el('div', { class: 'urm' })
      journey.bind(wrap)
      var view = el('div')
      var foot = el('div', { class: 'urm-foot' })
      wrap.appendChild(view)
      wrap.appendChild(foot)
      wrap.appendChild(creditLive)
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
        if (state.busy) {
          journey.busy()
          return
        }
        var op = journey.operation({
          '/pair/start': 'pair_start', '/pair/cancel': 'pair_cancel', '/reconnect': 'reconnect',
          '/unpair': 'unpair', '/exposure': 'exposure_' + (body && body.tier),
          '/invites': 'invite_create', '/invites/revoke': 'invite_revoke',
          '/grants/revoke': 'grant_revoke',
        }[path] || 'management')
        if (path === '/pair/start') journey.pairingStarted(op)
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
            el('button', { 'data-j-id': 'guide_dismiss', type: 'button', class: 'urm-btn', text: t('guide.dismiss'), onclick: function () {
              state.guide = false
              journey.emit(journey.operation('guide_dismiss'), 'dialog', 'closed')
              render(true)
            } })))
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
              journey.emit(journey.operation('connected_dismiss'), 'dialog', 'closed')
              markConnectedGuideSeen()
              render(true)
            },
          }, icon('close', 14)),
          el('span', { class: 'urm-connected-login', text: t('connectedGuide.login') }))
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
            el('div', { class: 'urm-pair-side' },
              el('div', { class: 'urm-pair-scan-title' }, icon('wechat', 20), t('pair.scanTitle')),
              qr, actions),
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
            t('pair.expires'),
            el('time', { datetime: p.expires_at, text: expires.toLocaleTimeString(i18nIntl(i18n)) })))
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

      function highlightedText(template, value, className) {
        var node = el('span')
        var at = value ? template.indexOf(value) : -1
        if (at < 0) {
          node.textContent = template
          return node
        }
        if (at > 0) node.appendChild(document.createTextNode(template.slice(0, at)))
        node.appendChild(el('em', { class: className || '', text: value }))
        if (at + value.length < template.length) node.appendChild(document.createTextNode(template.slice(at + value.length)))
        return node
      }

      function inviteFeatureDescription(reward) {
        if (reward.cny) {
          return el('span', { class: 'urm-invite-value' },
            highlightedText(t(isDshReward(reward) ? 'actions.dshValue' : 'actions.inviteValue', { cny: reward.cny }), reward.cny),
            el('span', { text: reward.amountText + ' UT' }))
        }
        if (reward.enabled && reward.amountText) {
          return highlightedText(t(isDshReward(reward) ? 'actions.dshReward' : 'actions.inviteReward', { amount: reward.amountText }), reward.amountText)
        }
        return el('span', { text: t('actions.inviteDesc') })
      }

      function featureCard(o) {
        var hasTarget = !!(o.action || o.href)
        var attrs = {
          'data-j-id': o.journeyId,
          class: 'urm-feature-card ' + o.tone + (hasTarget ? '' : ' is-disabled'),
          'aria-disabled': hasTarget ? undefined : 'true',
        }
        if (o.action) {
          attrs.type = 'button'
          attrs.disabled = state.busy
          attrs.onclick = o.action
        } else {
          attrs.href = o.href || undefined
          attrs.target = o.href ? '_blank' : undefined
          attrs.rel = o.href ? 'noopener' : undefined
          if (o.onclick) attrs.onclick = o.onclick
        }
        return el(o.action ? 'button' : o.href ? 'a' : 'div', attrs,
          el('span', { class: 'urm-feature-icon' }, icon(o.iconName, 21)),
          el('span', { class: 'urm-feature-copy' },
            el('b', { class: 'urm-feature-title', text: o.title }),
            el('span', { class: 'urm-feature-desc' }, o.description)),
          el('span', { class: 'urm-feature-action' }, el('span', { text: o.actionText }), icon('chevron', 12)))
      }

      function toolCard(iconName, title, href, journeyId) {
        var attrs = {
          'data-j-id': journeyId,
          class: 'urm-tool-card' + (href ? '' : ' is-disabled'),
          title: href ? title : undefined,
          'aria-disabled': href ? undefined : 'true',
        }
        if (href) {
          attrs.href = href
          attrs.target = '_blank'
          attrs.rel = 'noopener'
        }
        return el(href ? 'a' : 'div', attrs,
          el('span', { class: 'urm-tool-icon' }, icon(iconName, 20)),
          el('span', { class: 'urm-tool-label', text: title }),
          el('span', { class: 'urm-tool-chevron' }, icon('chevron', 13)))
      }

      // --- 邀请分享弹窗 ---

      function readShareInviteCache() {
        var cached = freshShareCache(shareInviteCache, SHARE_INVITE_CACHE_TTL_MS)
        if (!cached) shareInviteCache = null
        return cached
      }

      function rememberShareInvite(invite) {
        // 链接和二维码都齐全才缓存，避免把一次临时生成失败保留数分钟。
        if (!shareQrReady(invite)) return
        shareInviteCache = { data: invite, savedAt: Date.now() }
      }

      function loadShareInviteResource(forceRefresh, operation) {
        if (shareInviteFlight) return shareInviteFlight
        if (!forceRefresh) {
          var cached = readShareInviteCache()
          if (cached) return Promise.resolve({ ok: true, data: cached, cached: true })
        }
        var request = api('GET', '/share-invite', null, operation).then(function (result) {
          if (shareInviteFlight === request && result && result.ok) rememberShareInvite(result.data)
          return result
        })
        shareInviteFlight = request
        request.then(function () {
          if (shareInviteFlight === request) shareInviteFlight = null
        }, function () {
          if (shareInviteFlight === request) shareInviteFlight = null
        })
        return request
      }

      function readShareBackgroundCache() {
        var cached = freshShareCache(shareBackgroundCache, SHARE_BACKGROUND_CACHE_TTL_MS)
        if (!cached) shareBackgroundCache = null
        return cached
      }

      function loadShareBackgroundResource() {
        if (shareBackgroundFlight) return shareBackgroundFlight
        var cached = readShareBackgroundCache()
        if (cached) return Promise.resolve({ ok: true, data: cached, cached: true })
        var request = api('GET', '/share-poster/backgrounds').then(function (result) {
          if (result && result.ok && result.data) {
            shareBackgroundCache = { data: result.data, savedAt: Date.now() }
          }
          return result
        })
        shareBackgroundFlight = request
        request.then(function () {
          if (shareBackgroundFlight === request) shareBackgroundFlight = null
        }, function () {
          if (shareBackgroundFlight === request) shareBackgroundFlight = null
        })
        return request
      }

      function shareBackgroundUrl(id) {
        return API + '/share-poster/background/' + encodeURIComponent(id)
      }

      function shareFindBackground(list, id) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]
        return null
      }

      function shareLabels(invite) {
        var brandTag = t('share.posterBrandTag')
        var reward = inviteRegistrationReward(invite, t('share.locale'), cashToUtRate)
        return {
          brandTag: brandTag,
          inviteFrom: reward.cny ? t(isDshReward(reward) ? 'share.dshPosterValue' : 'share.standardPosterValue', {
            value: inviteRewardValue(reward.amountText, reward.cny, t),
          }) : t('share.posterInviteFrom'),
          headline: t('share.posterHeadline'),
          headlineHighlight: t(reward.cny ? 'share.posterCredits' : 'share.posterHeadlineHighlight'),
          codeLabel: t('share.posterCodeLabel'),
          footer: 'UUMit · ' + (reward.cny ? t('share.rewardUse') : brandTag),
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
        var journeyId = iconName === 'download' ? 'share_save' : iconName === 'text' ? 'share_copy_text' : 'share_copy_link'
        var btn = el('button', { type: 'button', 'data-j-id': journeyId, class: 'urm-share-btn' + (cls ? ' ' + cls : ''), onclick: onclick }, icon(iconName, 15), span)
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
            el('div', { class: 'urm-share-loading-status', role: 'status', 'aria-live': 'polite' },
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
              labels: shareLabels(shareState.invite),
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
        actions.appendChild(el('button', { 'data-j-id': 'share_retry', type: 'button', class: 'urm-btn', text: t('share.retry'), onclick: function () { shareLoad(shareState, true) } }))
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

      function sharePosterView(shareState) {
        var invite = shareState.invite
        var qrReady = shareQrReady(invite)
        var content = el('div', { class: 'urm-invite-poster-content' })

        if (!qrReady) {
          content.appendChild(el('div', { class: 'urm-invite-poster-unavailable' },
            el('div', { text: t('share.qrMissing') }),
            el('button', {
              type: 'button',
              class: 'urm-share-textbtn',
              text: t('share.retry'),
              onclick: function () { shareLoad(shareState, true) },
            })))
          return el('details', { class: 'urm-invite-poster' },
            el('summary', null,
              icon('gift', 16),
              el('span', { class: 'urm-invite-poster-label', text: t('share.posterTitle') }),
              el('span', { class: 'urm-invite-poster-chevron' }, icon('chevron', 14))),
            content)
        }

        var canvas = document.createElement('canvas')
        canvas.width = POSTER_WIDTH
        canvas.height = POSTER_HEIGHT
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', t('share.posterAlt'))
        shareState.canvas = canvas
        shareState.paintToken = 0

        var poster = el('div', { class: 'urm-share-poster' },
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
          poster.appendChild(el('div', { class: 'urm-share-styles' },
            el('div', { class: 'urm-share-styles-top' },
              el('span', { class: 'urm-share-styles-title', text: t('share.posterStyles') }),
              el('span', { class: 'urm-share-styles-meta', text: t('share.posterFormat') })),
            styleRow))
        }

        var saveBtn = shareButton('download', t('share.savePoster'), 'primary', function () {
          shareSavePoster(shareState, saveBtn)
        })
        poster.appendChild(saveBtn)
        content.appendChild(el('p', { class: 'urm-invite-poster-hint', text: t('share.posterHint') }))
        content.appendChild(poster)
        sharePaint(shareState)

        return el('details', { class: 'urm-invite-poster' },
          el('summary', null,
            icon('gift', 16),
            el('span', { class: 'urm-invite-poster-label', text: t('share.posterTitle') }),
            el('span', { class: 'urm-invite-poster-chevron' }, icon('chevron', 14))),
          content)
      }

      function inviteRewardRulesView(shareState, reward) {
        var dsh = isDshReward(reward)
        var steps = []
        for (var i = 0; i < reward.conditions.length; i++) {
          var condition = reward.conditions[i]
          var key = dsh && condition === 'registration' ? 'share.dshRegister' : 'share.condition.' + condition
          var label = t(key)
          if (label !== key) steps.push({ key: condition, label: label })
        }
        var trigger = reward.ruleText ? el('button', {
          type: 'button',
          'data-j-id': 'share_rules_open',
          class: 'urm-invite-rules-toggle',
          onclick: function () { showInviteRules(shareState) },
        },
          el('span', { text: t('share.rulesToggle') }),
          icon('chevron', 12)) : null

        if (!steps.length) {
          if (!reward.ruleText) return null
          var fallbackTitleId = 'urm-invite-rules-title-' + shareTitleSeq
          return el('section', { class: 'urm-invite-section', 'aria-labelledby': fallbackTitleId },
            el('div', { class: 'urm-invite-steps-head' },
              el('h3', { id: fallbackTitleId, class: 'urm-invite-section-title', text: t('share.rulesTitle') }),
              trigger),
            el('p', { class: 'urm-invite-rule-text', text: reward.ruleText }))
        }

        var titleId = 'urm-invite-steps-title-' + shareTitleSeq
        var list = el('ol', { class: 'urm-invite-steps' + (dsh ? ' urm-invite-steps-dsh' : '') })
        for (var j = 0; j < steps.length; j++) {
          list.appendChild(el('li', { class: 'urm-invite-step' },
            el('span', { class: 'urm-invite-step-number', 'aria-hidden': 'true', text: String(j + 1) }),
            el('span', { class: 'urm-invite-step-label', text: steps[j].label })))
        }

        var headerChildren = [
          el('h3', { id: titleId, class: 'urm-invite-section-title', text: t(dsh ? 'share.dshStepsTitle' : 'share.standardSteps') }),
        ]
        if (trigger) headerChildren.push(trigger)

        var header = el('div', { class: 'urm-invite-steps-head' })
        for (var k = 0; k < headerChildren.length; k++) header.appendChild(headerChildren[k])
        return el('section', { class: 'urm-invite-section', 'aria-labelledby': titleId },
          header,
          list)
      }

      function inviteRulesPageView(shareState, reward) {
        var dsh = isDshReward(reward)
        var page = el('div', { class: 'urm-invite-rules-page' })
        var eligibility = el('section', { class: 'urm-invite-rules-block' },
          el('h3', { tabindex: '-1', text: t('share.rulesEligibilityTitle') }))
        if (reward.ruleText) {
          eligibility.appendChild(el('p', {
            class: 'urm-invite-eligibility',
            text: inviteRuleTextWithAmount(reward.ruleText, reward.amountText, t, reward.cny),
          }))
        }
        page.appendChild(eligibility)
        page.appendChild(el('section', { class: 'urm-invite-rules-block' },
          el('h3', { text: t('share.rulesArrivalTitle') }),
          el('p', { text: t(dsh ? 'share.dshArrival' : 'share.rulesArrivalText') })))
        page.appendChild(el('section', { class: 'urm-invite-rules-block' },
          el('h3', { text: t(dsh ? 'share.dshLimitsTitle' : 'share.rulesRepeatTitle') }),
          el('p', { text: t(dsh ? 'share.dshLimits' : 'share.rulesRepeatText') })))
        page.appendChild(el('button', {
          type: 'button',
          'data-j-id': 'share_rules_back',
          class: 'urm-share-btn primary urm-invite-rules-back',
          text: t('share.rulesBack'),
          onclick: function () {
            shareReadyView(shareState)
            var trigger = shareState.body.querySelector('[data-j-id="share_rules_open"]')
            if (trigger) {
              try { trigger.focus() } catch (e) {}
            }
          },
        }))
        return page
      }

      function showInviteRules(shareState) {
        if (!shareState || shareState !== share || !shareState.invite) return
        var reward = inviteRegistrationReward(shareState.invite, t('share.locale'), cashToUtRate)
        if (!reward.ruleText) return
        shareState.heading.replaceChildren(shareState.title)
        shareState.title.textContent = t(isDshReward(reward) ? 'share.dshRulesTitle' : 'share.rulesPageTitle')
        var page = inviteRulesPageView(shareState, reward)
        shareState.body.replaceChildren(page)
        var heading = page.querySelector('h3[tabindex="-1"]')
        if (heading) {
          try { heading.focus({ preventScroll: true }) } catch (e) { try { heading.focus() } catch (e2) {} }
        }
      }

      function inviteRewardAmount(reward) {
        return el('strong', { class: 'urm-invite-reward-amount' + (reward.cny ? ' has-value' : '') },
          el('span', { text: reward.cny || '+' + reward.amountText }),
          reward.cny
            ? el('span', { class: 'urm-invite-ut', text: reward.amountText + ' UT' })
            : el('span', { class: 'unit', text: 'UT' }))
      }

      // C29 只统计从 DSH 链接注册的好友。C30 则是当前账号所有渠道的注册奖励。
      function inviteStatsView(invite) {
        var stats = invite.stats
        if (!isDshInvite(invite) || !stats || !Number.isSafeInteger(stats.invited) || !Number.isSafeInteger(stats.activated)) return null
        var earned = positiveUt(stats.earned_ut)
        var locale = t('share.locale')
        return el('section', { class: 'urm-history-summary' },
          el('h3', null, icon('gift', 16), t('share.dshStats')),
          el('div', { class: 'urm-history-stats' },
            el('div', null, t('share.invited'), el('strong', { text: stats.invited.toLocaleString(i18nIntl(i18n)) })),
            el('div', null, t('share.activated'), el('strong', { text: stats.activated.toLocaleString(i18nIntl(i18n)) })),
            el('div', null, t('share.earned'),
              el('strong', { text: (formatInviteUtAmount(earned, locale) || '0') + ' UT' }),
              rewardCny(earned, cashToUtRate, locale))))
      }

      function inviteRecordRow(row) {
        var locale = t('share.locale')
        var status = row.registration_reward_status
        var paid = status === 'issued' && positiveUt(row.registration_reward_ut)
        var label = status === 'issued' || status === 'pending' || status === 'waiting' ? status : 'unknownReward'
        var value = rewardCny(paid, cashToUtRate, locale)
        var registered = new Date(row.registered_at)
        return el('div', { class: 'urm-history-row', role: 'listitem' },
          el('div', null, el('strong', { text: row.invitee_nickname || t('share.friend') }),
            row.registered_at && isFinite(registered.getTime()) ? el('time', {
              datetime: row.registered_at,
              text: registered.toLocaleString(i18nIntl(i18n), { dateStyle: 'medium', timeStyle: 'short' }),
            }) : null),
          el('div', null,
            paid ? el('strong', { text: '+' + formatInviteUtAmount(paid, locale) + ' UT' }) : null,
            el('small', { text: t('share.' + label) + (value ? ' · ' + value : '') })))
      }

      function showInviteRecords(shareState) {
        if (share !== shareState || !shareState.invite || !shareOwner) return
        var back = el('button', {
          type: 'button', class: 'urm-history-back', 'data-j-id': 'share_records_back', 'aria-label': t('share.rulesBack'),
          onclick: function () {
            shareState.records = null
            journey.show('share')
            shareReadyView(shareState)
            shareState.heading.querySelector('[data-j-id="share_records_open"]').focus()
          },
        }, icon('chevron', 21))
        shareState.title.textContent = t('share.history')
        shareState.heading.replaceChildren(back, shareState.title)
        var summary = el('div')
        var list = el('div', { class: 'urm-history-list', role: 'list', 'aria-label': t('share.allChannels') })
        var foot = el('div', { class: 'urm-history-foot', role: 'status', 'aria-live': 'polite' })
        var scroll = el('div', { class: 'urm-history-scroll', tabindex: '0', role: 'region', 'aria-label': t('share.allChannels') }, list, foot)
        shareState.body.replaceChildren(summary,
          el('div', { class: 'urm-history-labels' },
            el('span', { text: t('share.allChannels') }), el('span', { text: t('share.myReward') })),
          scroll)
        var items = []
        function appendRow(row) { list.appendChild(inviteRecordRow(row)) }
        // 分享链接可缓存五分钟。打开记录时单独刷新较旧的统计，不阻塞明细或替换正在分享的链接。
        var recent = freshShareCache(shareInviteCache, 30000)
        var overview = recent || shareState.invite
        var records = {
          refreshValues: function () {
            var stats = inviteStatsView(overview)
            if (stats) summary.replaceChildren(stats)
            list.replaceChildren()
            items.forEach(appendRow)
          },
        }
        shareState.records = records
        records.refreshValues()
        journey.show('invite_records')
        back.focus()

        function nextButton(cursor, retry) {
          var action = retry ? 'share_records_retry' : 'share_records_more'
          return el('button', {
            type: 'button', class: 'urm-history-link', 'data-j-id': action,
            text: t(retry ? 'share.retry' : 'share.historyMore'),
            onclick: function () { load(cursor, action) },
          })
        }

        function load(cursor, action) {
          var op = journey.operation(action)
          foot.textContent = t('share.historyLoading')
          api('POST', '/share-invite/records', { device_id: shareOwner, cursor: cursor }, op).then(function (r) {
            if (share !== shareState || shareState.records !== records) return
            journey.response(op, r)
            if (!r.ok) {
              foot.replaceChildren(t('share.historyFailed'), nextButton(cursor, true))
              return
            }
            var start = list.scrollHeight
            items = items.concat(r.data.items)
            r.data.items.forEach(appendRow)
            if (r.data.next_cursor) foot.replaceChildren(nextButton(r.data.next_cursor, false))
            else if (!items.length) foot.replaceChildren(icon('users', 30),
              el('strong', { text: t('share.historyEmpty') }), t('share.historyHint'))
            else foot.replaceChildren()
            if (cursor) scroll.scrollTop = start
          })
        }
        load('', 'share_records_open')
        if (!recent && isDshInvite(overview)) {
          loadShareInviteResource(true, journey.operation('share_records_open')).then(function (r) {
            if (share !== shareState || shareState.records !== records || !r.ok || !r.data) return
            var stats = inviteStatsView(r.data)
            if (!stats) return
            overview = r.data
            summary.replaceChildren(stats)
          })
        }
      }

      function shareReadyView(shareState) {
        var invite = shareState.invite
        var inviteUrl = String(invite.invite_url || '')
        var reward = inviteRegistrationReward(invite, t('share.locale'), cashToUtRate)
        var dsh = isDshReward(reward)
        var eyebrow = t(dsh ? 'share.dshEyebrow' : 'share.standardTitle')
        var content = el('div', { class: 'urm-invite-content' })
        shareState.title.textContent = reward.enabled ? t('share.title') : t('share.titlePlain')
        shareState.heading.replaceChildren(shareState.title)
        if (shareOwner) shareState.heading.appendChild(el('button', {
          type: 'button', class: 'urm-history-link', 'data-j-id': 'share_records_open', 'aria-label': t('share.history'),
          onclick: function () { showInviteRecords(shareState) },
        }, icon('history', 15), t('share.historyLink')))

        if (reward.enabled) {
          content.appendChild(el('section', { class: 'urm-invite-reward', 'aria-label': eyebrow },
            el('div', { class: 'urm-invite-reward-copy' },
              el('span', { class: 'urm-invite-reward-eyebrow', text: eyebrow }),
              inviteRewardAmount(reward),
              el('p', { class: 'urm-invite-reward-use', text: t('share.rewardUse') })),
            el('img', {
              class: 'urm-invite-mascot',
              src: '/uumit-remote/invite-mascot.webp',
              width: '360',
              height: '360',
              alt: '',
              'aria-hidden': 'true',
              draggable: 'false',
            })))
        }

        var rulesView = inviteRewardRulesView(shareState, reward)
        if (rulesView) content.appendChild(rulesView)

        content.appendChild(el('section', { class: 'urm-invite-section', 'aria-label': t('share.inviteLink') },
          el('div', { class: 'urm-share-linkbox', title: inviteUrl },
            icon('link', 15),
            el('span', { class: 'urm-share-link', text: inviteUrl }))))

        var copyLinkBtn = shareButton('copy', t('share.copyLink'), 'primary', function () {
          shareCopyText(inviteUrl, copyLinkBtn, 'share.linkCopied')
        })
        var copyTextBtn = shareButton('text', t('share.copyText'), '', function () {
          shareCopyText(shareInviteText(invite, t, cashToUtRate), copyTextBtn, 'share.textCopied')
        })
        content.appendChild(el('div', { class: 'urm-share-actions' }, copyLinkBtn, copyTextBtn))
        content.appendChild(el('p', {
          class: 'urm-invite-link-note',
          text: t(dsh ? 'share.dshNote' : reward.ruleText ? 'share.standardNote' : 'share.linkNotePlain'),
        }))

        content.appendChild(sharePosterView(shareState))
        shareState.body.replaceChildren(content)
      }

      function shareLoad(shareState, forceRefresh) {
        shareState.invite = null
        shareState.canvas = null
        shareState.paintToken += 1
        shareState.backgrounds = []
        shareState.selectedId = ''
        shareState.bgImages = {}
        shareState.body.replaceChildren(shareLoadingView())
        var op = journey.operation('share_load')
        var invitePromise = loadShareInviteResource(forceRefresh === true, op)
        // 底图库是海报样式的可选增强，不可用时短暂等待后先展示邀请主内容。
        var bgPromise = new Promise(function (resolve) {
          var settled = false
          var timer = setTimeout(function () {
            if (settled) return
            settled = true
            resolve({ ok: false, data: null })
          }, 900)
          loadShareBackgroundResource().then(function (r) {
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
          // 插件后端还是旧版本时不会返回二维码矩阵；复制链接和文案仍应可用。
          var qrReady = shareQrReady(invite)
          var rawList = bgRes && bgRes.ok && bgRes.data && Array.isArray(bgRes.data.backgrounds) ? bgRes.data.backgrounds : []
          shareState.invite = invite
          shareState.backgrounds = rawList.filter(function (b) { return b && typeof b.id === 'string' && b.id })
          var wanted = bgRes && bgRes.ok && bgRes.data && typeof bgRes.data.default_id === 'string' ? bgRes.data.default_id : ''
          shareState.selectedId = shareFindBackground(shareState.backgrounds, wanted) ? wanted : (shareState.backgrounds[0] ? shareState.backgrounds[0].id : '')
          shareReadyView(shareState)
          if (qrReady) journey.emit(op, 'poster', 'shown')
          else journey.emit(op, 'poster', 'failed', 'unsupported')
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
        var title = el('h2', { id: titleId, text: t('share.titlePlain') })
        var heading = el('div', { class: 'urm-share-heading' }, title)
        var closeBtn = el('button', { 'data-j-id': 'share_close', type: 'button', class: 'urm-share-close', 'aria-label': t('share.close'), onclick: function () { closeShare() } }, icon('close', 16))
        var body = el('div')
        var notice = el('div', { class: 'urm-share-notice', role: 'status', 'aria-live': 'polite' })
        var box = el('div', { class: 'urm urm-share-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
          el('div', { class: 'urm-share-head' }, heading, closeBtn),
          body,
          notice)
        var mask = el('div', { class: 'urm-mask', 'aria-hidden': 'true' })
        var layer = el('div', { class: 'urm-overlay urm-share-overlay', role: 'presentation' }, mask, box)
        var shareState = {
          layer: layer,
          body: body,
          notice: notice,
          closeBtn: closeBtn,
          heading: heading,
          records: null,
          title: title,
          returnFocus: document.activeElement,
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
            return
          }
          if (e.key === 'Tab' && share === shareState) {
            var candidates = box.querySelectorAll('button:not(:disabled),a[href],summary,[tabindex]:not([tabindex="-1"])')
            var focusable = []
            for (var i = 0; i < candidates.length; i++) {
              var candidate = candidates[i]
              if (String(candidate.tagName || '').toLowerCase() !== 'summary'
                && candidate.closest && candidate.closest('details:not([open])')) continue
              focusable.push(candidate)
            }
            if (!focusable.length) {
              e.preventDefault()
              try { box.focus() } catch (err) {}
              return
            }
            var first = focusable[0]
            var last = focusable[focusable.length - 1]
            if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) {
              e.preventDefault()
              try { last.focus() } catch (err) {}
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault()
              try { first.focus() } catch (err) {}
            }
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
        var returnFocus = shareState.returnFocus
        if (returnFocus && typeof returnFocus.focus === 'function' && returnFocus !== document.body) {
          try { returnFocus.focus({ preventScroll: true }) } catch (e) { try { returnFocus.focus() } catch (e2) {} }
        }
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

      function openDownload(subtitle) {
        if (download) return
        var titleId = 'urm-download-title'
        var closeBtn = el('button', { 'data-j-id': 'download_close', type: 'button', class: 'urm-share-close', 'aria-label': t('download.close'), onclick: function () { closeDownload('button') } }, icon('close', 16))
        var body = el('div')
        var noticeBox = el('div')
        var box = el('div', { class: 'urm urm-share-box urm-download-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
          el('div', { class: 'urm-share-head' },
            el('div', null,
              el('h2', { id: titleId, text: t('download.title') }),
              el('p', { text: subtitle || t('download.subtitle') })),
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
        var closing = download
        download = null
        closing.loadSeq += 1
        if (closing.keyHandler) window.removeEventListener('keydown', closing.keyHandler, true)
        closing.layer.remove()
        var back = resumeRename
        resumeRename = null
        if (disposed) return
        walletAt = 0
        journey.emit(journey.operation('download_close'), 'dialog', 'closed', 'none', { method: reason })
        var current = state.status
        var target = back && current && renameTarget(current)
        if (target && back.device === current.device.device_id && back.url === current.service.entry_url) {
          showRename(target, back.draft)
        } else journey.show(current && current.state)
      }

      // 两种二维码用途不同。下载码来自本地静态资源，只对应公开的 App 下载页。
      var appDownloadUrl = 'https://m.uumit.com/harness-mobile/download'

      function appCode() {
        return el('img', { class: 'urm-app-code', src: '/uumit-remote/app-download.svg', alt: t('access.scan') })
      }

      function closeAccess() {
        if (!accessDialog) return
        var dialog = accessDialog
        accessDialog = null
        dialog.box.close()
        dialog.box.remove()
        if (!disposed && !resumeRename) journey.show(state.status && state.status.state)
      }

      function showAccess(page, title, body) {
        addressQrClose()
        var box = el('dialog', { class: 'urm urm-share-box urm-access-dialog', 'aria-labelledby': 'urm-access-title' },
          el('div', { class: 'urm-share-head' },
            el('h2', { id: 'urm-access-title', text: title }),
            el('button', { type: 'button', 'data-j-id': page + '_close', class: 'urm-share-close', 'aria-label': t('panel.close'), onclick: closeAccess }, icon('close', 16))),
          body)
        accessDialog = { box: box, page: page, device: state.status.device && state.status.device.device_id, url: state.status.service && state.status.service.entry_url }
        box.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') {
            e.stopPropagation()
            e.preventDefault()
            closeAccess()
          }
        })
        box.addEventListener('cancel', function (e) { e.preventDefault(); closeAccess() })
        box.addEventListener('click', function (e) {
          if (e.target !== box) return
          var rect = box.getBoundingClientRect()
          if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closeAccess()
        })
        journey.bind(box)
        document.body.appendChild(box)
        box.showModal()
        journey.show(page)
      }

      function appLink(label, cls) {
        return el('a', { class: cls, 'data-j-id': 'app_download', href: appDownloadUrl, target: '_blank', rel: 'noopener noreferrer' },
          t(label), icon('external', 14))
      }

      function showAppCode() {
        var label = el('span', { text: t('access.copy'), 'aria-live': 'polite' })
        var copyLink = el('button', { type: 'button', class: 'urm-access-link urm-access-secondary', 'data-j-id': 'app_copy',
          onclick: function () {
            clipboard(appDownloadUrl, function () { label.textContent = t('common.copied') },
              function () { label.textContent = t('access.copyFail') })
          } }, icon('copy', 14), label)
        showAccess('app', t('access.app'), el('div', null,
          el('p', { class: 'urm-muted', text: t('access.scanHint') }), appCode(),
          el('span', { class: 'urm-app-url', text: appDownloadUrl }),
          appLink('access.appOpen', 'urm-btn urm-primary urm-access-primary'), copyLink))
      }

      // 只对平台实际下发的独立应用域名提供预览，旧版路径入口不拼接虚构域名。
      function renameTarget(s) {
        if (s.state !== 'paired' || !s.device || !s.device.handle || !s.service || !s.service.full_access || !s.service.entry_url || !s.web_base) return null
        try {
          var url = new URL(s.service.entry_url)
          var web = new URL(s.web_base)
          var handle = s.device.handle
          if (!/^https?:$/.test(web.protocol) || !url.hostname.startsWith('dsh--' + handle + '.')) return null
          var suffix = url.host.slice(('dsh--' + handle).length)
          // 旧版插件没有本机推荐时也不从自动分配的长域名反推用户名。
          var names = s.rename_ideas || ['my-pc', 'my-desk', 'my-ai', 'work-pc']
          var ideas = names.filter(function (name) { return name !== handle }).slice(0, 3)
          return { handle: handle, host: url.host, suffix: suffix, ideas: ideas,
            href: s.web_base.replace(/\/+$/, '') + '/address?rename=' + encodeURIComponent(handle) }
        } catch (e) { return null }
      }

      function showRename(target, draft) {
        var input = el('input', { id: 'urm-domain-input', type: 'text', maxlength: '32', autocomplete: 'off', autocapitalize: 'none',
          spellcheck: 'false', autofocus: true, 'aria-describedby': 'urm-domain-result', placeholder: target.ideas[0] })
        var result = el('div', { id: 'urm-domain-result', class: 'urm-domain-result', 'aria-live': 'polite' })
        var ideas = el('div', { class: 'urm-domain-ideas' }, t('access.ideas'))
        var actions = el('div')
        var proceed = el('a', { 'data-j-id': 'rename_web', class: 'urm-btn urm-primary urm-access-primary', target: '_blank', rel: 'noopener noreferrer',
          onclick: function (e) {
            if (!proceed.hasAttribute('href')) { e.preventDefault(); return }
            renameReturn = accessDialog.device
            closeAccess()
          } }, t('access.confirm'), icon('external', 14))
        function preview() {
          var name = input.value.trim().toLowerCase()
          var error = name === target.handle ? t('access.same') :
            !/^[a-z][a-z0-9-]{1,30}[a-z0-9]$/.test(name) || name.includes('--') ? t('access.invalid') : ''
          input.setAttribute('aria-invalid', String(!!error))
          result.classList.toggle('invalid', !!error)
          result.textContent = error || t('access.preview') + '　dsh--' + name + target.suffix
          if (error) {
            proceed.removeAttribute('href')
            proceed.setAttribute('aria-disabled', 'true')
          } else {
            proceed.href = target.href + '&new_handle=' + encodeURIComponent(name)
            proceed.removeAttribute('aria-disabled')
          }
        }
        input.addEventListener('input', preview)
        input.value = draft === undefined ? target.ideas[0] : draft
        target.ideas.forEach(function (name) {
          ideas.appendChild(el('button', { type: 'button', class: 'urm-access-link', 'data-j-id': 'rename_suggest', text: name,
            onclick: function () { input.value = name; preview(); input.focus() } }))
        })
        var infoTitle = el('b')
        var infoBody = el('p')
        var hasWallet = dshModelMarketEnabled(state.status)
        var bindingRequested = false
        var profilePending = false
        var otherDevice = null
        var lastBindingState = ''
        // 未开放签到时，不读钱包。账号资料的设备用量排除了 DSH，零台时引导安装。
        // 有其他设备不代表已获改名权限，可用性和提交仍交给 Web。
        function checkBinding() {
          if (hasWallet) {
            syncWallet(state.status, true)
            updateBinding()
            return
          }
          profilePending = true
          updateBinding()
          var dialog = accessDialog
          api('GET', '/account/profile').then(function (r) {
            if (accessDialog !== dialog) return
            var profile = r.ok && r.data
            var devices = profile && profile.quota && profile.quota.devices
            profilePending = false
            otherDevice = devices && profile.handle === target.handle && Number.isInteger(devices.used) ? devices.used > 0 : null
            updateBinding()
          })
        }
        var refreshBtn = el('button', { type: 'button', class: 'urm-access-link urm-access-secondary', 'data-j-id': 'rename_refresh',
          text: t('access.refresh'), onclick: function () {
            bindingRequested = true
            checkBinding()
          } })
        var downloadBtn = el('button', { type: 'button', class: 'urm-btn urm-primary urm-access-primary', 'data-j-id': 'rename_download',
          onclick: function () {
            resumeRename = { device: accessDialog.device, url: accessDialog.url, draft: input.value }
            closeAccess()
            openDownload()
          } }, t('access.bindButton'), icon('download', 15))
        function updateBinding() {
          var pending = hasWallet ? walletPending : profilePending
          var linked = hasWallet ? wallet && wallet.client_binding_eligible : otherDevice
          var bindingState = [pending, linked, bindingRequested].join('/')
          if (lastBindingState === bindingState) return
          lastBindingState = bindingState
          var gated = linked !== true
          infoTitle.textContent = t(gated ? 'access.bind' : 'access.webHint')
          infoBody.textContent = t(gated ? 'access.bindHint' : 'access.webBody')
          if (gated) {
            if (pending && linked == null) infoBody.textContent = t('access.checking')
            else if (linked == null) infoBody.textContent = t('access.retry')
            else if (bindingRequested && !pending) infoBody.textContent = t('access.notLinked')
            refreshBtn.disabled = pending
            refreshBtn.textContent = t(pending ? 'access.checking' : 'access.refresh')
            if (!actions.contains(downloadBtn)) actions.replaceChildren(downloadBtn, refreshBtn)
            downloadBtn.hidden = linked == null
          } else if (!actions.contains(proceed)) actions.replaceChildren(proceed)
        }
        preview()
        updateBinding()
        showAccess('rename', t('access.rename'), el('div', null,
          el('p', { class: 'urm-muted', text: t('access.current') + '  ' + target.host }),
          el('label', { class: 'urm-domain-label', for: input.id, text: t('access.label') }),
          el('div', { class: 'urm-domain-field' }, el('span', { text: 'dsh--' }), input, el('span', { title: target.suffix, text: target.suffix })),
          result, ideas,
          el('div', { class: 'urm-domain-info' }, icon('laptop', 18), el('div', { 'aria-live': 'polite' }, infoTitle, infoBody)),
          el('p', { class: 'urm-domain-note', text: t('access.warning') }), actions))
        accessDialog.hasWallet = hasWallet
        accessDialog.updateBinding = updateBinding
        if (!hasWallet || draft !== undefined) checkBinding()
      }

      function returnFromRename() {
        if (!renameReturn || disposed || document.visibilityState !== 'visible') return
        var device = renameReturn
        renameReturn = null
        if (state.status.device && state.status.device.device_id === device) {
          api('POST', '/refresh-address', { device_id: device }).then(function () {
            if (!disposed) refresh(true)
          })
        }
      }

      function addressQrVisible() {
        return !!(addressQrPinned || addressQrHovered)
      }

      function addressQrSyncButton() {
        var button = addressQrButton
        if (!button || !button.setAttribute) return
        var visible = addressQrVisible()
        var label = addressQrPinned ? t('address.hideQr') : t('address.showQr')
        button.classList.toggle('is-pinned', addressQrPinned)
        button.setAttribute('aria-pressed', addressQrPinned ? 'true' : 'false')
        button.setAttribute('aria-expanded', visible ? 'true' : 'false')
        button.title = label
        button.setAttribute('aria-label', label)
      }

      function addressQrPosition() {
        if (!addressQrVisible() || !addressQrPopover || !addressQrAnchor) return
        var rect = addressQrAnchor.getBoundingClientRect()
        if (!rect || (!rect.width && !rect.height)) return
        var gap = 10
        var padding = 12
        var width = addressQrPopover.offsetWidth || 220
        var height = addressQrPopover.offsetHeight || 248
        var viewportWidth = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0)
        var viewportHeight = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0)
        var left = Math.min(Math.max(padding, rect.left), Math.max(padding, viewportWidth - width - padding))
        var below = rect.bottom + gap
        var top = below + height <= viewportHeight - padding
          ? below
          : Math.max(padding, rect.top - gap - height)
        addressQrPopover.style.left = Math.round(left) + 'px'
        addressQrPopover.style.top = Math.round(top) + 'px'
      }

      function addressQrSync() {
        var open = addressQrVisible() && !!addressQrPopover
        if (addressQrPopover) {
          addressQrPopover.classList.toggle('is-open', open)
          addressQrPopover.setAttribute('aria-hidden', open ? 'false' : 'true')
          if (open) addressQrPosition()
        }
        addressQrSyncButton()
      }

      function addressQrEnsure() {
        if (addressQrPopover) return
        addressQrImage = el('img', { class: 'urm-address-qr-img', alt: t('address.qrAlt'), draggable: 'false' })
        addressQrPopover = el('div', {
          id: 'urm-address-qr',
          class: 'urm urm-address-qr-popover',
          role: 'dialog',
          'aria-label': t('address.qrAlt'),
          'aria-hidden': 'true',
        },
        el('div', { class: 'urm-address-qr-frame' }, addressQrImage),
        el('div', { class: 'urm-address-qr-copy' },
          el('strong', { text: t('address.qrHint') })))
        addressQrPopover.addEventListener('mouseenter', function () {
          addressQrHovered = true
          clearTimeout(addressQrHideTimer)
          addressQrSync()
        })
        addressQrPopover.addEventListener('mouseleave', function () {
          addressQrHovered = false
          addressQrScheduleHide()
        })
        document.body.appendChild(addressQrPopover)
      }

      function addressQrShow(anchor, imageUrl, button, pinned) {
        addressQrEnsure()
        addressQrAnchor = anchor
        addressQrButton = button || addressQrButton
        if (pinned) addressQrPinned = true
        addressQrImage.alt = t('address.qrAlt')
        if (addressQrImage.getAttribute('src') !== imageUrl) addressQrImage.setAttribute('src', imageUrl)
        addressQrInstallDocumentListeners()
        addressQrSync()
      }

      function addressQrScheduleHide() {
        clearTimeout(addressQrHideTimer)
        if (addressQrPinned) return
        addressQrHideTimer = setTimeout(function () {
          if (addressQrPinned || addressQrHovered) return
          addressQrSync()
        }, 140)
      }

      function addressQrClose() {
        clearTimeout(addressQrHideTimer)
        addressQrPinned = false
        addressQrHovered = false
        addressQrSync()
      }

      function addressQrInstallDocumentListeners() {
        if (addressQrDocumentListeners) return
        var onDocumentClick = function (event) {
          if (!addressQrVisible()) return
          var target = event && event.target
          if (addressQrPopover && target && addressQrPopover.contains(target)) return
          if (addressQrAnchor && target && addressQrAnchor.contains(target)) return
          if (addressQrButton && target && addressQrButton.contains(target)) return
          addressQrClose()
        }
        var onKeyDown = function (event) {
          if (!addressQrVisible() || !event || event.key !== 'Escape') return
          if (typeof event.preventDefault === 'function') event.preventDefault()
          if (typeof event.stopPropagation === 'function') event.stopPropagation()
          if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation()
          addressQrClose()
        }
        var onLayout = function () {
          if (addressQrVisible()) addressQrPosition()
        }
        addressQrDocumentListeners = { onDocumentClick: onDocumentClick, onKeyDown: onKeyDown, onLayout: onLayout }
        document.addEventListener('click', onDocumentClick, true)
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('scroll', onLayout, true)
        window.addEventListener('resize', onLayout)
      }

      function removeAddressQr() {
        if (addressQrPopover && addressQrPopover.parentNode) addressQrPopover.parentNode.removeChild(addressQrPopover)
        if (addressQrDocumentListeners) {
          document.removeEventListener('click', addressQrDocumentListeners.onDocumentClick, true)
          document.removeEventListener('keydown', addressQrDocumentListeners.onKeyDown, true)
          document.removeEventListener('scroll', addressQrDocumentListeners.onLayout, true)
          window.removeEventListener('resize', addressQrDocumentListeners.onLayout)
        }
        clearTimeout(addressQrHideTimer)
        addressQrPopover = null
        addressQrImage = null
        addressQrAnchor = null
        addressQrButton = null
        addressQrDocumentListeners = null
        addressQrPinned = false
        addressQrHovered = false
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

      function heroQrButton(url, imageUrl, anchor) {
        var btn = el('button', {
          type: 'button',
          'data-j-id': 'show_address_qr',
          class: 'urm-hero-qr',
          'aria-controls': 'urm-address-qr',
          'aria-pressed': addressQrPinned ? 'true' : 'false',
          title: addressQrPinned ? t('address.hideQr') : t('address.showQr'),
          'aria-label': addressQrPinned ? t('address.hideQr') : t('address.showQr'),
        }, icon('qr', 15))
        addressQrButton = btn
        addressQrSyncButton()
        btn.addEventListener('click', function (event) {
          event.stopPropagation()
          if (addressQrPinned) {
            addressQrClose()
            return
          }
          addressQrShow(anchor, imageUrl, btn, true)
        })
        return btn
      }

      function addressSection(s, target) {
        var d = s.device || {}
        var svc = s.service
        var st = connectionStatus(s)
        var head = el('div', { class: 'urm-hero-head' },
          el('div', { class: 'urm-hero-title', title: d.device_name || '', text: d.device_name || t('device.thisComputer') }),
          el('div', { class: 'urm-hero-status' }, el('span', { class: 'urm-dot ' + st[0] }), el('b', { class: st[0], text: st[1] })))
        var main = el('div', { class: 'urm-hero-main' }, head,
          st[0] !== 'ok' && st[2] ? el('div', { class: 'urm-hero-desc', text: st[2] }) : null)
        if (svc && svc.entry_url) {
          var urlLink = el('a', { 'data-j-id': 'open_remote', class: 'urm-hero-url', href: svc.entry_url, target: '_blank', rel: 'noopener', title: svc.entry_url, text: shortURL(svc.entry_url) })
          var urlRow = el('div', { class: 'urm-hero-url-row' }, urlLink)
          var qrButton = null
          if (svc.entry_qr_data_url) {
            qrButton = heroQrButton(svc.entry_url, svc.entry_qr_data_url, urlLink)
            urlRow.appendChild(qrButton)
            addressQrAnchor = urlLink
            urlLink.addEventListener('mouseenter', function () {
              addressQrHovered = true
              clearTimeout(addressQrHideTimer)
              addressQrShow(urlLink, svc.entry_qr_data_url, qrButton, addressQrPinned)
            })
            urlLink.addEventListener('mouseleave', function () {
              addressQrHovered = false
              addressQrScheduleHide()
            })
            if (addressQrVisible()) addressQrShow(urlLink, svc.entry_qr_data_url, qrButton, addressQrPinned)
          }
          urlRow.appendChild(heroCopyButton(svc.entry_url))
          if (target) urlRow.appendChild(el('button', { type: 'button', 'data-j-id': 'rename_open', class: 'urm-access-link urm-rename-open',
            onclick: function () { showRename(target) } }, icon('edit', 14), t('access.rename')))
          main.appendChild(urlRow)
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
        head.appendChild(openBtn)
        var linked = wallet && wallet.client_binding_eligible
        var hint = el('span', { class: 'urm-access-hint' }, t(linked ? 'access.linked' : 'access.hint'))
        if (!linked && target) hint.appendChild(el('span', { class: 'urm-access-example' }, t('access.example'),
          el('b', { text: 'dsh--' + target.ideas[0] + target.suffix })))
        var foot = target ? el('div', { class: 'urm-access-foot' }, icon('laptop', 16), hint,
          el('button', { type: 'button', 'data-j-id': 'address_download', class: 'urm-access-link', onclick: function () { openDownload() } },
            t('access.desktop'), icon('download', 14))) : null
        var scan = { type: 'button', 'data-j-id': 'app_qr_open', 'aria-label': t('access.zoom'), title: t('access.zoom'), onclick: showAppCode }
        return el('div', { class: 'urm-access' }, el('div', { class: 'urm-access-grid' },
          el('div', { class: 'urm-hero' },
            el('div', { class: 'urm-hero-top' },
              el('img', { class: 'urm-hero-ill', src: '/uumit-remote/hero-device.png', alt: '', draggable: 'false' }), main),
            foot),
          el('button', Object.assign({ class: 'urm-scan' }, scan), appCode(), el('span', null, t('access.scan'), icon('expand', 13))),
          el('div', { class: 'urm-phone-download' }, appLink('access.app', 'urm-access-link'),
            el('button', Object.assign({ class: 'urm-access-link' }, scan), icon('qr', 17)))))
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
        var toggleOperation = null
        more.addEventListener('click', function (event) {
          if (event.target.closest('summary')) toggleOperation = journey.operation('details')
        })
        more.addEventListener('toggle', function () {
          state.moreOpen = more.open
          if (toggleOperation) {
            journey.emit(toggleOperation, 'dialog', more.open ? 'shown' : 'closed')
            toggleOperation = null
          }
          if (more.open && s.service && s.service.tier === 'granted' && !state.management && !state.managementError) {
            loadManagement().then(function () { render(true) })
          }
        })
        return more
      }

      function promoBanner(s) {
        // 已开放签到的账号在卡片内引导绑定，其他账号沿用独立推广条。
        if (promoDismissed || dshModelMarketEnabled(s)) return null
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
            journey.emit(journey.operation('promo_dismiss'), 'dialog', 'closed')
            render(true)
          },
        }, icon('close', 14))
        // 有地址时用箭头从推广条指向上方应用地址
        var arrow = s && s.service && s.service.entry_url
          ? el('img', { class: 'urm-promo-arrow', src: '/uumit-remote/promo-arrow.png', alt: '', 'aria-hidden': 'true', draggable: 'false' })
          : null
        return el('div', { class: 'urm-promo' }, arrow, link, close)
      }

      function openMarketFromPanel(event) {
        if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)) return
        if (typeof o.openModelMarket === 'function' && o.openModelMarket()) {
          if (event && typeof event.preventDefault === 'function') event.preventDefault()
        }
      }

      function dailyCard(s, marketURL, rate) {
        var shell = el('section', { class: 'urm-daily', 'aria-label': t('checkin.daily') })
        var done = wallet && wallet.checked_in_today
        var linked = wallet && wallet.client_binding_eligible
        var days = wallet && wallet.streak_day
        var current = Number.isInteger(days) ? days + (done ? 0 : 1) : 0
        var bonus = Number(wallet && wallet.expected_streak_bonus_ut || 0)
        var total = wallet && dailyReward(wallet)
        var paid = done && dailyCredited(wallet, credited)
        // 已领后只看当日回执。绑定状态变化不能把普通签到改成双倍签到。
        var boost = Number(wallet && (done ? wallet.binding_bonus_today_ut : linked && wallet.expected_binding_bonus_ut))
        var doubled = done && boost > 0 && paid >= boost * 2
        var compact = done && (doubled || linked !== false || promoDismissed)
        var box = el('div', { class: 'urm-daily-box' + (compact ? ' urm-daily-complete' : '') })
        var actions = el('div', { class: 'urm-daily-cta' })
        var title = walletError ? t('checkin.error') : t('checkin.loading')
        var amount = 0
        var rule = done ? t('checkin.nextBind') : t(linked ? 'checkin.bound' : 'checkin.before')
        var track = null
        var rules = wallet ? el('div', { class: 'urm-daily-rules', hidden: !dailyExpanded, text: t('checkin.rulesText') }) : null

        function calendarButton() {
          return el('button', {
            class: compact ? 'urm-daily-calendar' : 'urm-daily-info', type: 'button',
            'aria-label': t(compact ? 'checkin.calendar' : 'checkin.rules'),
            'aria-expanded': String(dailyExpanded), 'data-j-id': 'checkin_calendar',
            title: compact ? t('checkin.calendar') : rule,
            onclick: function (event) {
              dailyExpanded = !dailyExpanded
              event.currentTarget.setAttribute('aria-expanded', String(dailyExpanded))
              rules.hidden = !dailyExpanded
              if (compact && track) track.hidden = !dailyExpanded
            },
          }, compact ? icon('calendar', 15) : icon('info', 15),
          compact ? t('checkin.calendar') : null, compact ? icon('chevron', 12) : null)
        }

        function marketLink() {
          return el('a', { class: compact ? 'primary' : 'urm-daily-hint', href: marketURL, target: '_blank', rel: 'noopener',
            'data-j-id': 'model_market_open', onclick: openMarketFromPanel },
            t(compact ? 'checkin.models' : 'checkin.use'), icon('chevron', 12))
        }

        function stamp(text) {
          return el('b', { class: 'urm-daily-stamp' }, el('i', { 'aria-hidden': 'true' }, icon('check', 13)), text)
        }

        function withValue(label, ut) {
          var value = rewardCny(ut, rate, t('share.locale'))
          return value ? label + ' ' + value : label
        }

        if (walletError) {
          actions.appendChild(el('button', { class: 'primary', type: 'button', 'data-j-id': 'checkin_retry',
            disabled: walletPending, onclick: function () { syncWallet(s, true) } }, t('checkin.retry')))
        } else if (compact) {
          title = stamp(t(doubled ? 'checkin.doubled' : 'checkin.done'))
          amount = paid
          actions.appendChild(calendarButton())
          actions.appendChild(marketLink())
        } else if (wallet) {
          if (done) {
            title = t('checkin.nextTitle')
          } else {
            title = t(linked ? 'checkin.linkedTitle' : 'checkin.bindTitle')
            amount = linked ? total : Number(wallet.base_reward_ut) * 2 + bonus
          }
          if (!linked) {
            actions.appendChild(el('button', { type: 'button', class: 'primary', 'data-j-id': 'checkin_go_bind',
              onclick: function () { openDownload(rule) } }, icon('download', 17),
              t(done ? 'checkin.bindNext' : bonus ? 'checkin.bindBase' : 'checkin.bindAction')))
          }
          if (!done) {
            var claimLabel = linked ? (boost > 0 && !bonus ? 'checkin.linkedClaim' : 'checkin.claim') : 'checkin.direct'
            actions.appendChild(el('button', { type: 'button', class: linked ? 'primary' : 'secondary',
              'data-j-id': 'checkin_claim', disabled: walletPending, onclick: claimDaily },
              linked ? t(claimLabel) : withValue(t(claimLabel, { amount: total }), total), icon('chevron', 14)))
          }
        }
        // 双倍规则下实发加成等于当天基础奖励，剩余部分为连签奖励。
        var base = done ? boost : Number(wallet && wallet.base_reward_ut)
        var streak = done ? amount - boost - base : bonus
        var parts = boost > 0 && base > 0 && streak >= 0 && Number.isFinite(amount)
          ? el('span', { class: 'urm-daily-parts' },
            el('span', { text: t('checkin.basePart', { amount: base }) }),
            el('span', { class: 'urm-daily-boost', text: t('checkin.desktopPart', { amount: boost }) }),
            streak > 0 ? el('span', { text: t('checkin.streakPart', { amount: streak }) }) : null)
          : null
        var streakLabel = days > 0 ? t('checkin.streak', { days: days }) : !done && wallet ? t('checkin.first') : ''
        var meta = compact
          ? el('div', { class: 'urm-daily-meta' }, streakLabel, el('span', { text: t('checkin.use') }))
          : el('div', { class: 'urm-daily-meta' },
            done ? stamp(paid ? withValue(t('checkin.paid', { amount: paid }), paid) : t('checkin.done')) : el('b', { text: t('checkin.daily') }),
            streakLabel ? el('span', { text: streakLabel }) : null,
            wallet ? calendarButton() : null,
            !parts && !done && bonus > 0 ? el('span', { text: t('checkin.extra', { amount: bonus }) }) : null)
        var cny = rewardCny(amount, rate, t('share.locale'))
        var headline = el('div', { class: 'urm-daily-amount', 'aria-live': 'polite' },
          title, amount > 0 ? el('strong', {}, String(amount), el('small', { text: 'UT' })) : null,
          cny ? el('span', { class: 'urm-daily-value', text: cny }) : null, compact ? null : parts)
        box.appendChild(el('div', { class: 'urm-daily-main' },
          el('div', { class: 'urm-daily-art', 'aria-hidden': 'true' },
            el('img', { src: '/uumit-remote/checkin-mascot.webp', alt: '', draggable: 'false' }), icon('sparkles', 17)),
          compact ? el('div', { class: 'urm-daily-copy' }, headline, parts, meta)
            : el('div', { class: 'urm-daily-copy' }, meta, headline, wallet ? marketLink() : null),
          actions))
        // 每七天展示一段实际连签进度，只标注接口明确提供的当日加奖金额。
        if (current > 0) {
          track = el('div', { class: 'urm-daily-track', hidden: compact && !dailyExpanded })
          var start = Math.floor((current - 1) / 7) * 7 + 1
          for (var day = start; day < start + 7; day++) {
            var past = day <= days
            var today = day === current
            var rewardDay = today && streak > 0
            var gift = rewardDay || (day === 7 && day > current)
            if (day !== start) track.appendChild(el('em', { class: day <= current ? 'filled' : '' }))
            track.appendChild(el('span', {
              class: 'urm-daily-step' + (today ? ' is-today' : '') + (past ? ' is-past' : ''),
              'aria-current': today ? 'date' : null,
            }, gift ? icon('gift', 17, 'urm-daily-gift') : el('i', { 'aria-hidden': 'true' }, past ? icon('check', 12) : null),
            el('span', { text: today ? t('checkin.today') : t('checkin.day', { day: day }) }),
            rewardDay ? el('b', { text: t('checkin.day', { day: day }) }) : null))
          }
          box.appendChild(track)
        }
        if (rules) box.appendChild(rules)
        shell.appendChild(box)
        return shell
      }

      function moreActionsSection(s) {
        var base = s && s.web_base ? String(s.web_base).replace(/\/+$/, '') : DEFAULT_PUBLIC_WEB_BASE
        var features = el('div', { class: 'urm-feature-grid' })
        if (dshModelMarketEnabled(s)) {
          if (!exposed && journey.allowed() && !share && !download && !accessDialog) {
            exposed = true
            journey.emit(journey.operation('benefit_visible'), 'access', 'shown')
          }
          var marketURL = base + MODEL_MARKET_PATH
          features.appendChild(dailyCard(s, marketURL, cashToUtRate))
          features.appendChild(featureCard({
            tone: 'model',
            iconName: 'sparkles',
            title: t('actions.models'),
            description: t('actions.modelsDesc'),
            actionText: t('actions.modelsAction'),
            href: marketURL,
            onclick: openMarketFromPanel,
            journeyId: 'model_market_open',
          }))
        }
        var reward = inviteRegistrationReward(state.shareInvite, t('share.locale'), cashToUtRate)
        features.appendChild(featureCard({
          tone: 'invite',
          iconName: 'gift',
          title: t(reward.enabled ? 'actions.invite' : 'actions.invitePlain'),
          description: inviteFeatureDescription(reward),
          actionText: t('actions.inviteAction'),
          action: function () { openShare() },
          journeyId: 'share_open',
        }))
        return el('div', { class: 'urm-actions-section' },
          features,
          el('div', { class: 'urm-tools-grid' },
            toolCard('edit', t('actions.manageAddress'), base ? base + '/address' : '', 'manage_address'),
            toolCard('laptop', t('actions.manageDevices'), base ? base + '/address/devices' : '', 'manage_devices'),
            toolCard('help', t('actions.help'), PLATFORM_LANDING_URL, 'help')))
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

      function inviteQrExport(src) {
        var image = el('img', { class: 'urm-invite-qr', src: src, alt: t('sharing.qrAlt') })
        var label = el('span', { text: t('sharing.saveQr'), 'aria-live': 'polite' })
        var reset
        function save() {
          try {
            if (!image.complete || !image.naturalWidth) throw new Error('QR image unavailable')
            // 直接从矢量图导出，避免放大面板上的小尺寸预览。
            var canvas = document.createElement('canvas')
            canvas.width = canvas.height = 1024
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
            var png = canvas.toDataURL('image/png')
            if (png.indexOf('data:image/png;base64,') !== 0) throw new Error('PNG unavailable')
            shareTriggerDownload(png, 'uumit-dsh-invite.png', false)
            label.textContent = t('sharing.qrRequested')
          } catch (e) {
            label.textContent = t('sharing.qrFailed')
          }
          clearTimeout(reset)
          reset = setTimeout(function () { label.textContent = t('sharing.saveQr') }, 1800)
        }
        return el('div', { class: 'urm-invite-export' }, image,
          el('button', { type: 'button', class: 'urm-btn', 'data-j-id': 'invite_qr_save', onclick: save },
            icon('download', 15), label))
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
        var invite = state.invite
        if (invite && invite.invite_url) {
          inviteBox.appendChild(el('div', { class: 'urm-notice urm-mt urm-invite-result' },
            el('div', { class: 'urm-invite-details' },
              t(invite.qr_data_url ? 'sharing.scanNotice' : 'sharing.inviteNotice'),
              el('span', { class: 'urm-link', text: invite.invite_url }),
              copyButton(invite.invite_url)),
            invite.qr_data_url ? inviteQrExport(invite.qr_data_url) : null))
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
            i.service_name ? el('button', { 'data-j-id': 'invite_revoke', class: 'urm-btn urm-danger', text: t('sharing.revoke'), onclick: function () {
              act('POST', '/invites/revoke', { invite_id: i.invite_id }, function () {
                if (state.invite && state.invite.invite_id === i.invite_id) state.invite = null
              })
            } }) : el('span', { class: 'urm-muted', text: t('sharing.revokeOnWeb') })))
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
        return el('div', { class: 'more-sub' },
          el('h3', { text: t('sharing.title') }),
          el('p', { class: 'urm-muted', text: t('sharing.subtitle') }),
          inviteBox,
          el('h3', { text: t('sharing.activeInvites') }), invites.childNodes.length ? invites : el('p', { class: 'urm-muted', text: t('common.none') }),
          el('h3', { text: t('sharing.grantedPeople') }), grants.childNodes.length ? grants : el('p', { class: 'urm-muted', text: t('common.none') }))
      }

      function updateBlocking(s) {
        var u = s && s.update
        return !!(u && (u.state === 'update_required' || u.state === 'unsupported'))
      }

      function openPlugin(event) {
        // 自动降级入口已由升级动作记录，仅补用户显式打开插件页的反馈。
        var op = event ? journey.operation('update_open') : null
        if (typeof o.openPluginPage === 'function') {
          try {
            if (o.openPluginPage()) {
              journey.emit(op, 'update', 'requested')
              return
            }
          } catch (e) {}
        }
        journey.emit(op, 'update', 'unavailable', 'unsupported')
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
                journey.flush()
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
        if (dismissible) actions.appendChild(el('button', { 'data-j-id': 'update_dismiss', type: 'button', class: 'urm-btn', text: t('update.dismiss'), onclick: function () {
          writeDismiss(fp)
          state.dismissed = fp
          journey.emit(journey.operation('update_dismiss'), 'dialog', 'closed')
          render(true)
        } }))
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

      // 轮询结果与上次相同就不重画；用户正在输入时推迟，避免清掉天数、次数等输入
      function render(force) {
        if (disposed) return
        // 绑定结果可能与上次相同，主面板会跳过重绘，弹窗仍需结束检查状态。
        if (accessDialog && accessDialog.updateBinding) accessDialog.updateBinding()
        var key = JSON.stringify([wallet, walletError, walletPending, credited, cashToUtRate, state.status, state.localUpdate, state.management, state.managementError, state.shareInvite, state.busy, state.message, state.invite, state.dismissed, state.pairAutoTried, state.pairTrying, state.guide, state.updateRun, state.updateOutcome, i18nIntl(i18n)])
        if (!force && key === lastRendered) return
        var active = document.activeElement
        if (!force && active && wrap.contains(active) && active.tagName === 'INPUT' && active.type !== 'radio') return
        lastRendered = key
        var s = mergeStatusUpdate(state.status, state.localUpdate)
        if (!s || s.state !== 'paired' || !s.service || !s.service.entry_url || !s.service.entry_qr_data_url) addressQrClose()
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
          addressQrClose()
          closeAccess()
          journey.show('blocked')
          // 兼容性问题时不展示常规配对/管理操作，只保留原因与诊断
          setFoot(footText(s))
          return
        }
        if (accessDialog && (s.state !== 'paired' || !s.device || s.device.device_id !== accessDialog.device ||
          (accessDialog.page === 'rename' && (!renameTarget(s) || s.service.entry_url !== accessDialog.url || accessDialog.hasWallet !== dshModelMarketEnabled(s))))) closeAccess()
        journey.show(accessDialog ? accessDialog.page : share ? (share.records ? 'invite_records' : 'share') : download ? 'download' : s.state)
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
          var target = renameTarget(s)
          view.appendChild(addressSection(s, target))
          // 地址卡片已有下载按钮时，不再重复展示独立推广条。
          var promo = target ? null : promoBanner(s)
          if (promo) view.appendChild(promo)
          view.appendChild(moreActionsSection(s))
          view.appendChild(moreInfoSection(s))
        }
        setFoot(footText(s))
        if (addressQrVisible()) addressQrPosition()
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

      // 邀请主卡只展示后端当前下发的注册奖励金额；接口不可用时回退到不含金额的说明。
      function loadShareInvite() {
        if (state.shareInviteState !== 'idle') return Promise.resolve()
        var owner = shareOwner
        state.shareInviteState = 'loading'
        return loadShareInviteResource(false).then(function (r) {
          if (disposed || owner !== shareOwner) return
          state.shareInvite = r.ok ? r.data : null
          state.shareInviteState = 'done'
          render(false)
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
          var owner = r.data && r.data.state === 'paired' && r.data.device && r.data.device.device_id || ''
          if (shareOwner !== owner) {
            closeShare()
            shareOwner = owner
            shareInviteCache = shareInviteFlight = state.shareInvite = null
            state.shareInviteState = 'idle'
          }
          state.status = r.data
          journey.attach(r.data)
          syncWallet(r.data, false)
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
          if (s && s.state === 'paired') {
            syncRewardRate()
            if (state.shareInviteState === 'idle') loadShareInvite()
          }
          if (tier !== 'granted') {
            state.invite = null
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

      window.addEventListener('focus', returnFromRename)
      document.addEventListener('visibilitychange', returnFromRename)
      var onPageHide = function () { trackPanelClosed('pagehide') }
      try {
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('pagehide', onPageHide)
      } catch (e) {}
      render(true)
      refresh(true).then(schedule)
      return function dispose() {
        disposed = true
        window.removeEventListener('focus', returnFromRename)
        document.removeEventListener('visibilitychange', returnFromRename)
        closeAccess()
        trackPanelClosed('unmount')
        try {
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('pagehide', onPageHide)
        } catch (e) {}
        journey.flush()
        journey.clear()
        clearTimeout(pollTimer)
        downloadWatches.slice().forEach(stopDownloadWatch)
        clearTimeout(toastTimer)
        clearDailyCredit()
        closeShare()
        closeDownload()
        removeAddressQr()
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

    function startSectionJourney(events, name) {
      events.begin(name)
      function context(attempt) {
        if (!events.waiting()) return
        api('GET', '/status').then(function (res) {
          if (res.ok) events.connect(res.data)
          if (events.waiting() && attempt < 2) setTimeout(function () { context(attempt + 1) }, 300 * (attempt + 1))
        })
      }
      context(0)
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
        var guideRoot = React.useRef(null)
        React.useEffect(function () {
          var node = guideRoot.current
          if (!node || node.__uumitJourney) return
          var events = panelJourney(null, function () { return 'panel' })
          node.__uumitJourney = events
          events.bind(node)
          startSectionJourney(events, 'activation')
          return function () { events.drain() }
        }, [])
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
          h('div', { ref: guideRoot, className: 'urm-overlay', role: 'presentation' },
            h('div', { className: 'urm-mask', 'aria-hidden': 'true', onClick: function () { dismiss(false) } }),
            h('div', { className: 'urm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('activation.title') },
              h('div', { className: 'urm-head' },
                h('div', { className: 'urm-titles' }, h('h1', null, t('activation.title')), h('p', null, t('activation.subtitle'))),
                h('button', { type: 'button', className: 'urm-close', 'data-j-id': 'activation_close', 'aria-label': t('activation.close'), onClick: function () { dismiss(false) } }, h(CloseIcon))),
              h('div', { className: 'urm-body' },
                h('div', { className: 'urm' },
                  h('div', { className: 'urm-card urm-guide' },
                    h('span', { className: 'urm-pill' }, t('activation.pill')),
                    h('h2', null, t('activation.heading')),
                    guideSteps(t)),
                  h('div', { className: 'urm-row urm-mt' },
                    h('button', { type: 'button', className: 'urm-btn urm-primary', 'data-j-id': 'activation_start', onClick: function () { dismiss(true) } }, t('activation.start'))))))),
          document.body)
      }
    }

    function createModelMarketSection(React, i18n, hostCtx) {
      var h = React.createElement
      var SECTION_ID = MODEL_MARKET_SECTION_ID

      function StrokeIcon(props) {
        return h('svg', {
          width: props.size || 16,
          height: props.size || 16,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
        }, h('path', {
          d: props.path,
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }))
      }

      function ModelMarketSection(props) {
        var t = props && typeof props.t === 'function' ? props.t : i18n.t
        var stateHook = React.useState({ status: 'loading', models: [], webBase: '', gatewayBaseURL: '', error: null })
        var state = stateHook[0]
        var setState = stateHook[1]
        var queryHook = React.useState('')
        var query = queryHook[0]
        var setQuery = queryHook[1]
        var vendorHook = React.useState('')
        var vendorKey = vendorHook[0]
        var setVendorKey = vendorHook[1]
        var importHook = React.useState(null)
        var importState = importHook[0]
        var setImportState = importHook[1]
        var generation = React.useRef(0)
        var importGeneration = React.useRef(0)
        var stats = React.useRef(null)
        if (!stats.current) stats.current = panelJourney(null, function () { return 'panel' })
        var walletHook = React.useState(null)
        var section = React.useRef(null)

        function markImported(ids, deviceId, gatewayBaseURL) {
          if (!ids.size) return
          setState(function (previous) {
            if (previous.deviceId !== deviceId || previous.gatewayBaseURL !== gatewayBaseURL) return previous
            // 目录读取和用户导入可能并发，保留本次加载期间已写入成功的模型。
            var imported = new Set(previous.imported)
            ids.forEach(function (id) { imported.add(id) })
            return Object.assign({}, previous, { imported: imported })
          })
        }

        var search = React.useRef(null)
        function reportSearch() {
          var pending = search.current
          if (!pending) return
          clearTimeout(pending.timer)
          search.current = null
          stats.current.emit(pending.op, 'search', pending.count ? 'success' : 'empty', 'none', pending)
        }
        function changeSearch(value) {
          setQuery(value)
          if (search.current) clearTimeout(search.current.timer)
          search.current = null
          if (!value.trim()) return
          // 只保留本次匹配数，输入内容不进入分析队列。
          search.current = { op: stats.current.operation('model_search'), provider: activeVendor || 'all',
            count: filterModelCatalog(state.models, value, activeVendor).length,
            timer: setTimeout(reportSearch, 400) }
        }
        function loadModels(refresh) {
          var events = stats.current
          var started = Date.now()
          var op = events.operation('model_load')
          var current = ++generation.current
          setState(function (previous) {
            return Object.assign({}, previous, { status: 'loading', error: null })
          })
          api('GET', refresh ? '/models?refresh=1' : '/models').then(function (response) {
            if (current !== generation.current) return
            var data = response && response.ok ? response.data : null
            if (!data || !Array.isArray(data.models)) {
              var code = response && response.error && response.error.error_code
              var reason = response && response.ok ? 'invalid' : modelAccessChanged(code) ? 'access-changed'
                : code === 'RATE_LIMITED' ? 'rate_limited' : code === 'NETWORK_UNAVAILABLE' ? 'network' : 'unavailable'
              events.emit(op, 'catalog', 'failed', reason, { duration_ms: Date.now() - started })
              setState({ status: 'error', models: [], webBase: '', gatewayBaseURL: '', error: response && response.error || null })
              return
            }
            events.connect(data)
            var models = data.models.filter(function (model) { return model && model.slug && model.name })
            events.emit(op, 'catalog', 'success', 'none', { duration_ms: Date.now() - started, count: models.length })
            var gateway = data.model_gateway_url || ''
            setState({
              status: 'ready',
              models: models.map(function (model) { return Object.assign({}, model, { dshDevice: data.device_id }) }),
              deviceId: data.device_id,
              imported: new Set(),
              webBase: data.web_base || '',
              gatewayBaseURL: gateway,
              error: null,
            })
            if (data.models.length) {
              readImportedModelIds(hostCtx, data.device_id, gateway).then(function (ids) {
                if (current === generation.current) markImported(ids, data.device_id, gateway)
              })
            }
          })
        }

        React.useEffect(function () {
          // 每次进入设置分区都主动拿最新目录；并发挂载由本机缓存的 inflight 合并。
          var alive = true
          var events = stats.current
          var root = section.current
          if (root && !root.__uumitJourney) {
            root.__uumitJourney = true
            events.bind(root, function (action, target) {
              var scope = target.closest('[data-j-product]') || target
              return {
                product_id: Number(scope.getAttribute('data-j-product')) || undefined,
                provider: scope.getAttribute('data-j-provider') || undefined,
                choice: action === 'model_reissue' ? (target.checked ? 'on' : 'off') : scope.getAttribute('data-j-choice') || undefined,
              }
            })
          }
          var mounted = Date.now(), departed = false
          function leave(method) {
            if (departed) return
            departed = true
            reportSearch()
            events.emit(events.operation('model_leave'), 'leave', 'closed', 'none', { duration_ms: Date.now() - mounted, method: method })
            events.drain()
          }
          function hide() { leave('pagehide') }
          if (!events.allowed()) startSectionJourney(events, 'models')
          window.addEventListener('pagehide', hide)
          loadModels(true)
          api('GET', '/account/wallet').then(function (r) {
            if (alive && r.ok) walletHook[1](r.data)
          })
          return function () {
            alive = false
            generation.current += 1
            importGeneration.current += 1
            window.removeEventListener('pagehide', hide)
            // React 开发模式会立即复挂同一节点，不应伪造离开事件。
            Promise.resolve().then(function () { if (!section.current || section.current !== root) leave('unmount') })
          }
        }, [])

        function importErrorText(code, detail) {
          if (code === 'access-changed') return t('models.importAccessChanged')
          if (code === 'access-check-failed') return t('models.importAccessCheckFailed')
          if (code === 'unavailable' || code === 'model-invalid') return t('models.importUnavailable')
          if (code === 'read-only') return t('models.importWritable')
          if (code === 'settings-conflict') return t('models.importConflict')
          if (code === 'provider-conflict') return t('models.importProviderConflict')
          if (code === 'verification') return t('models.importVerification')
          if (code === 'key-issue-failed') return t('models.importKeyIssueFailed')
          if (code === 'credential-failed') return t('models.importCredentialFailed')
          return code === 'settings-failed' && detail ? detail : t('models.importSettingsFailed')
        }

        function requestModelKey(deviceId) {
          return api('POST', '/models/key', { device_id: deviceId }).then(function (response) {
            var data = response && response.ok ? response.data : null
            var token = data && typeof data.token === 'string' ? data.token.trim() : ''
            if (token) return { status: 'ok', token: token }
            var code = response && response.error && response.error.error_code
            if (modelAccessChanged(code)) return { status: 'error', code: 'access-changed' }
            if (code === 'VERIFICATION_REQUIRED' || code === 'SPEND_KYC_REQUIRED') {
              return { status: 'error', code: 'verification', verificationUrl: modelVerificationUrl(state.webBase, response.error.data) }
            }
            if (code === 'PLUGIN_UNAVAILABLE') return { status: 'error', code: 'unavailable' }
            return { status: 'error', code: 'key-issue-failed' }
          }, function () {
            return { status: 'error', code: 'key-issue-failed' }
          })
        }

        function importModelAutomatically(model, reissue) {
          return checkModelImportAccess(model.dshDevice, api, state.webBase).then(function (error) {
            if (error) return error
            return importModelWithDeviceKey(hostCtx, model, state.gatewayBaseURL, function () { return requestModelKey(model.dshDevice) }, reissue)
          })
        }

        function openImportConfirmation(model) {
          if (importState && (importState.phase === 'checking' || importState.phase === 'importing')) return
          importGeneration.current += 1
          setImportState({ model: model, phase: 'confirm', code: '' })
        }

        function startImport(model) {
          if (importState && (importState.phase === 'checking' || importState.phase === 'importing')) return
          var current = ++importGeneration.current
          setImportState({ model: model, phase: 'checking', code: '' })
          var events = stats.current
          var op = events.operation(importState.phase === 'error' ? 'model_retry' : 'model_confirm')
          var started = Date.now()
          function outcome(ok, reason, existing) {
            events.emit(op, 'response', ok ? 'success' : 'failed', reason, {
              product_id: model.product_id, provider: model.vendor_key, duration_ms: Date.now() - started,
              choice: ok ? (existing ? 'existing' : 'new') : undefined,
            })
          }
          importModelAutomatically(model, importState.phase === 'confirm' && importState.reissue).then(function (result) {
            outcome(result.status === 'imported', result.status === 'imported' ? 'none' :
              result.status === 'needs-key' ? 'key-issue-failed' : result.code || 'settings-failed', result.alreadyImported)
            if (current !== importGeneration.current) return
            if (result.status === 'imported') {
              markImported(new Set([model.slug.trim()]), model.dshDevice, state.gatewayBaseURL)
              setImportState({
                model: model,
                phase: 'success',
                code: '',
                alreadyImported: result.alreadyImported === true,
              })
            } else if (result.status === 'needs-key') {
              setImportState({ model: model, phase: 'error', code: 'key-issue-failed' })
            } else {
              setImportState({
                model: model, phase: 'error', code: result.code || 'settings-failed',
                detail: result.detail || '', verificationUrl: result.verificationUrl,
              })
            }
          }, function () {
            outcome(false, 'settings-failed')
            if (current === importGeneration.current) {
              setImportState({ model: model, phase: 'error', code: 'settings-failed' })
            }
          })
        }

        function closeImport() {
          if (!importState || importState.phase === 'checking' || importState.phase === 'importing') return
          importGeneration.current += 1
          setImportState(null)
        }

        var vendorMap = {}
        state.models.forEach(function (model) {
          var key = model.vendor_key || 'other'
          if (!vendorMap[key]) vendorMap[key] = { key: key, label: modelVendorLabel(model, i18n.lang()), count: 0 }
          vendorMap[key].count += 1
        })
        var vendors = Object.keys(vendorMap).map(function (key) { return vendorMap[key] }).sort(function (left, right) {
          return right.count - left.count || left.label.localeCompare(right.label)
        })
        var activeVendor = vendorKey && vendorMap[vendorKey] ? vendorKey : ''
        var visible = filterModelCatalog(state.models, query, activeVendor)
        var loading = state.status === 'loading'
        var hasModels = state.models.length > 0

        function stateBlock(kind, title, hint, retry) {
          return h('div', { className: 'urm-models-state', role: kind === 'error' ? 'alert' : 'status' },
            h('span', { className: 'urm-models-state-icon' },
              h(StrokeIcon, {
                size: 21,
                path: kind === 'error'
                  ? 'M12 8v5M12 17h.01M10.3 4.8 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.8a2 2 0 0 0-3.4 0Z'
                  : 'M10 4.2 12 8l3.8 1.5L12 11l-2 3.8L8 11l-3.8-1.5L8 8l2-3.8ZM17.5 14l1 2.5L21 17.5l-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z',
              })),
            h('strong', null, title),
            h('p', null, hint),
            retry ? h('button', { type: 'button', className: 'urm-models-retry', 'data-j-id': 'model_refresh', onClick: function () { loadModels(true) } }, t('models.retry')) : null)
        }

        function modelCard(model) {
          var provider = model.is_official ? t('models.official') : model.provider_name || ''
          var imported = state.imported.has(model.slug.trim())
          var label = t(imported ? 'models.imported' : 'models.use')
          return h('button', {
            key: model.slug,
            type: 'button',
            className: 'urm-models-card',
            'aria-label': model.name + ' · ' + label,
            title: imported ? t('models.reconfigure') : undefined,
            'data-j-product': model.product_id, 'data-j-provider': model.vendor_key,
            'data-j-choice': imported ? 'existing' : 'new',
            'data-j-id': 'model_choose', onClick: function () { openImportConfirmation(model) },
          },
            h('span', { className: 'urm-models-card-top' },
              h('span', { className: 'urm-models-logo', 'aria-hidden': 'true' },
                String(model.name).trim().charAt(0).toUpperCase() || 'M',
                model.logo_url ? h('img', {
                  src: model.logo_url,
                  alt: '',
                  loading: 'lazy',
                  onError: function (event) {
                    if (event && event.currentTarget) event.currentTarget.style.display = 'none'
                  },
                }) : null),
              h('span', { className: 'urm-models-card-title' },
                h('span', { className: 'urm-models-name', title: model.name }, model.name),
                provider ? h('span', { className: 'urm-models-provider' }, provider) : null)),
            h('span', { className: 'urm-models-summary' }, model.summary || model.slug),
            h('span', { className: 'urm-models-card-foot' },
              h('span', { className: 'urm-models-price' },
                h('span', null, model.from_price || t('models.priceUnavailable')),
                typeof model.endpoint_count === 'number'
                  ? h('span', { className: 'urm-models-supplies' }, t('models.supplyCount', { count: model.endpoint_count }))
                  : null),
              h('span', { className: 'urm-models-open' + (imported ? ' is-imported' : '') },
                h('span', null, label),
                h(StrokeIcon, { size: 13, path: imported ? 'M5 12l4 4L19 6' : 'M5 12h14M13 6l6 6-6 6' }))))
        }

        function importDialog() {
          if (!importState) return null
          var model = importState.model
          var busy = importState.phase === 'checking' || importState.phase === 'importing'
          var titleId = 'uumit-model-import-title'
          var body
          if (importState.phase === 'confirm') {
            body = h('div', { className: 'urm-import-confirm' },
              h('p', { className: 'urm-import-confirm-body' }, t('models.importConfirmBody', { model: model.name })),
              h('dl', { className: 'urm-import-summary' },
                h('div', null,
                  h('dt', null, t('models.importConfirmModel')),
                  h('dd', null, model.name)),
                h('div', null,
                  h('dt', null, t('models.importConfirmProvider')),
                  h('dd', null, t('models.importConfirmProviderValue')))),
              h('p', { className: 'urm-import-confirm-note' }, t('models.importConfirmNote')),
              h('label', { className: 'urm-import-confirm-note' },
                h('input', { type: 'checkbox', 'data-j-id': 'model_reissue', checked: !!importState.reissue,
                  onChange: function (e) { setImportState(Object.assign({}, importState, { reissue: e.target.checked })) } }),
                ' ' + t('models.reissue')),
              h('div', { className: 'urm-import-actions' },
                h('button', { type: 'button', className: 'urm-import-btn', 'data-j-id': 'model_cancel', onClick: closeImport }, t('models.importCancel')),
                h('button', { type: 'button', className: 'urm-import-btn primary', 'data-j-id': 'model_confirm', onClick: function () { startImport(model) } }, t('models.importConfirmAction'))))
          } else if (busy) {
            body = h('div', { className: 'urm-import-state', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'urm-import-spinner', 'aria-hidden': 'true' },
                h(StrokeIcon, { size: 21, path: 'M20 11a8 8 0 0 0-14.6-4.5M5 3.5v4h4M4 13a8 8 0 0 0 14.6 4.5M19 20.5v-4h-4' })),
              h('p', null, t(importState.phase === 'checking' ? 'models.importChecking' : 'models.importing')))
          } else if (importState.phase === 'success') {
            body = h('div', { className: 'urm-import-state success', role: 'status' },
              h('span', { className: 'urm-import-success-icon', 'aria-hidden': 'true' },
                h(StrokeIcon, { size: 21, path: 'M5 12.5l4.2 4.2L19 7' })),
              h('strong', null, t('models.importSuccessTitle')),
              h('p', null, t(importState.alreadyImported ? 'models.importAlready' : 'models.importSuccessHint', { model: model.name })),
              h('button', { type: 'button', className: 'urm-import-btn primary', 'data-j-id': 'model_done', onClick: closeImport }, t('models.importDone')))
          } else {
            body = h('div', { className: 'urm-import-state error', role: 'alert' },
              h('span', { className: 'urm-import-error-icon', 'aria-hidden': 'true' },
                h(StrokeIcon, { size: 21, path: 'M12 8v5M12 17h.01M10.3 4.8 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.8a2 2 0 0 0-3.4 0Z' })),
              h('strong', null, t('models.importErrorTitle')),
              h('p', null, importErrorText(importState.code, importState.detail)),
              h('div', { className: 'urm-import-actions' },
                h('button', { type: 'button', className: 'urm-import-btn', 'data-j-id': 'model_cancel', onClick: closeImport }, t('models.importCancel')),
                importState.code === 'verification'
                  ? h('a', {
                    className: 'urm-import-btn primary', 'data-j-id': 'model_verify',
                    href: importState.verificationUrl, target: '_blank', rel: 'noopener noreferrer',
                  }, t('notice.toVerification'))
                  : h('button', { type: 'button', className: 'urm-import-btn primary', 'data-j-id': 'model_retry', onClick: function () { startImport(model) } }, t('models.importRetry'))))
          }
          return h('div', {
            className: 'urm-import-overlay',
            role: 'presentation',
            onClick: function (event) {
              if (!busy && event.target === event.currentTarget) {
                stats.current.emit(stats.current.operation('model_cancel'), 'click', 'requested', 'none',
                  { method: 'mask', product_id: model.product_id, provider: model.vendor_key })
                closeImport()
              }
            },
          },
            h('div', {
              className: 'urm-import-dialog', 'data-j-product': model.product_id, 'data-j-provider': model.vendor_key,
              role: 'dialog',
              'aria-modal': 'true',
              'aria-labelledby': titleId,
            },
              h('div', { className: 'urm-import-head' },
                h('h2', { id: titleId }, t(importState.phase === 'confirm' ? 'models.importConfirmTitle' : 'models.importTitle', { model: model.name })),
                busy ? null : h('button', {
                  type: 'button',
                  className: 'urm-import-close',
                  'aria-label': t('models.importCancel'),
                  'data-j-id': 'model_cancel', onClick: closeImport,
                }, h(StrokeIcon, { size: 16, path: 'M6 6l12 12M18 6 6 18' }))),
              body))
        }

        var content
        if (loading && !hasModels) content = stateBlock('loading', t('models.loading'), t('models.subtitle'), false)
        else if (state.status === 'error') content = stateBlock('error', t('models.errorTitle'), t('models.errorHint'), true)
        else if (!hasModels) content = stateBlock('empty', t('models.emptyTitle'), t('models.emptyHint'), false)
        else if (visible.length === 0) content = stateBlock('empty', t('models.searchEmptyTitle'), t('models.searchEmptyHint'), false)
        else content = h('div', { className: 'urm-models-grid' }, visible.map(modelCard))

        return h('section', { ref: section, className: 'urm-models', 'aria-labelledby': 'uumit-models-title' },
          h('header', { className: 'urm-models-head' },
            h('div', { className: 'urm-models-heading' },
              h('h1', { id: 'uumit-models-title' }, t('models.title')),
              h('p', { className: 'urm-models-sub' }, t('models.subtitle')),
              h('div', { className: 'urm-models-wallet' },
                walletHook[0] ? h('span', { className: 'urm-models-sub' }, checkinLabel(walletHook[0], t) + ' · ' + t('checkin.balance') + ' ' + walletHook[0].available_ut + ' UT') : null,
                state.status === 'ready' ? h('a', {
                  className: 'urm-models-refresh urm-models-recharge', 'data-j-id': 'model_recharge',
                  href: modelWebOrigin(state.webBase) + '/wallet?action=recharge', target: '_blank', rel: 'noopener noreferrer',
                }, t('models.recharge'), h(StrokeIcon, { size: 12, path: 'M7 17 17 7M7 7h10v10' })) : null)),
            h('button', {
              type: 'button',
              className: 'urm-models-refresh',
              disabled: loading,
              'data-j-id': 'model_refresh', onClick: function () { loadModels(true) },
            },
              h(StrokeIcon, { size: 14, path: 'M20 11a8 8 0 0 0-14.6-4.5M5 3.5v4h4M4 13a8 8 0 0 0 14.6 4.5M19 20.5v-4h-4' }),
              h('span', null, t('models.refresh')))),
          h('div', { className: 'urm-models-toolbar' },
            h('div', { className: 'urm-models-search-wrap' },
              h('span', { className: 'urm-models-search-icon' },
                h(StrokeIcon, { size: 15, path: 'm20 20-4.4-4.4M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z' })),
              h('input', {
                className: 'urm-models-search', 'data-j-field': 'model_search',
                type: 'search',
                value: query,
                placeholder: t('models.searchPlaceholder'),
                'aria-label': t('models.searchAria'),
                disabled: !hasModels || state.status === 'error',
                onChange: function (event) { changeSearch(event.target.value) }, onBlur: reportSearch,
              })),
            h('span', { className: 'urm-models-count', 'aria-live': 'polite' },
              query || activeVendor
                ? t('models.filteredCount', { count: visible.length })
                : t('models.count', { count: state.models.length }))),
          vendors.length > 1
            ? h('div', { className: 'urm-models-vendors', role: 'group', 'aria-label': t('models.vendorAria') },
              h('button', {
                type: 'button',
                className: 'urm-models-vendor',
                'aria-pressed': activeVendor === '' ? 'true' : 'false',
                'data-j-id': 'model_filter', 'data-j-provider': 'all', onClick: function () { setVendorKey('') },
              }, t('models.allVendors') + ' ' + state.models.length),
              vendors.map(function (vendor) {
                return h('button', {
                  key: vendor.key,
                  type: 'button',
                  className: 'urm-models-vendor',
                  'aria-pressed': activeVendor === vendor.key ? 'true' : 'false',
                  'data-j-id': 'model_filter', 'data-j-provider': vendor.key, onClick: function () { setVendorKey(vendor.key) },
                }, vendor.label + ' ' + vendor.count)
              }))
            : null,
          content,
          importDialog())
      }

      return { id: SECTION_ID, Component: ModelMarketSection }
    }

    function createEntry(React, ReactDOM, hostCtx, probe, i18n, onFeatureStatus) {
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
            onStatus: function (status) {
              if (typeof onFeatureStatus === 'function') onFeatureStatus(status)
              if (props && typeof props.onStatus === 'function') props.onStatus(status)
            },
            entry: props.entry,
            openPluginPage: props.openPluginPage,
            openModelMarket: function () { return openModelMarketSettings(hostCtx, props.onClose) },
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
        // DSH 0.3 需要插件桥接旧目录工厂；0.4 起宿主已原生注册，再桥接会重复占用 directoryPicker。
        return major === 0 && minor === 3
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
          // 模型导入只可选依赖 DSH 配置与凭据 Remote；旧宿主没有这些服务时保留网页详情兜底。
          ctx.inject(['remote', 'remote:settings', 'remote:credentials'], function (scope) {
            modelImportRemote = scope && scope.remote ? scope.remote : null
            if (scope && typeof scope.effect === 'function' && modelImportRemote) {
              scope.effect(function () {
                return function () {
                  if (modelImportRemote === scope.remote) modelImportRemote = null
                }
              }, 'uumit-remote: model import remote')
            }
          })
        } catch (e) {}
      }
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
      var modelMarketFeatureEnabled = false
      var modelMarketInjectionDispose = null
      var modelMarketRegistrationDispose = null
      function syncModelMarketSettings(enabled) {
        var next = enabled === true
        if (next === modelMarketFeatureEnabled) return
        modelMarketFeatureEnabled = next
        if (next) {
          try {
            var stop = ctx.slots.inject('settings.section', function () {
              if (!modelMarketFeatureEnabled) return function () {}
              try {
                modelMarketRegistrationDispose = ctx.slots.register({
                  name: 'settings.section',
                  id: ModelMarket.id,
                  order: 60,
                  label: function () { return i18n.t('models.title') },
                  locale: LOCALE_NS,
                }, ModelMarket.Component)
                modelMarketPageAvailable = true
                return function () {
                  modelMarketPageAvailable = false
                  if (typeof modelMarketRegistrationDispose === 'function') {
                    var dispose = modelMarketRegistrationDispose
                    modelMarketRegistrationDispose = null
                    dispose()
                  }
                }
              } catch (e) {
                modelMarketPageAvailable = false
                return function () {}
              }
            })
            if (typeof stop === 'function') modelMarketInjectionDispose = stop
          } catch (e) {
            modelMarketFeatureEnabled = false
            modelMarketPageAvailable = false
          }
        } else {
          if (typeof modelMarketInjectionDispose === 'function') {
            var stopInjection = modelMarketInjectionDispose
            modelMarketInjectionDispose = null
            stopInjection()
          }
          if (typeof modelMarketRegistrationDispose === 'function') {
            var disposeRegistration = modelMarketRegistrationDispose
            modelMarketRegistrationDispose = null
            disposeRegistration()
          }
          modelMarketPageAvailable = false
        }
      }
      function startModelMarketFeatureSync() {
        var stopped = false
        var timer = null
        function refresh() {
          if (stopped || typeof window.fetch !== 'function') return Promise.resolve()
          return window.fetch(API + '/features', {
            headers: { accept: 'application/json' },
            credentials: 'same-origin',
            cache: 'no-store',
          }).then(function (response) {
            return response && typeof response.json === 'function' ? response.json() : null
          }).then(function (body) {
            if (stopped || !body || !body.ok || !body.data) return
            syncModelMarketSettings(body.data.dsh_model_market === true)
          }, function () {})
        }
        syncModelMarketSettings(false)
        refresh()
        if (typeof window.setInterval === 'function') timer = window.setInterval(refresh, 30000)
        var onVisible = function () {
          if (!window.document || window.document.visibilityState === 'visible') refresh()
        }
        if (window.document && typeof window.document.addEventListener === 'function') {
          window.document.addEventListener('visibilitychange', onVisible)
        }
        return function () {
          stopped = true
          if (timer != null && typeof window.clearInterval === 'function') window.clearInterval(timer)
          if (window.document && typeof window.document.removeEventListener === 'function') {
            window.document.removeEventListener('visibilitychange', onVisible)
          }
          syncModelMarketSettings(false)
        }
      }
      var Entry = createEntry(React, ReactDOM, ctx, probe, i18n, function (status) {
        syncModelMarketSettings(dshModelMarketEnabled(status))
      })
      var ActivationGuide = createActivationGuide(React, ReactDOM, i18n)
      var ModelMarket = createModelMarketSection(React, i18n, ctx)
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
      try {
        if (typeof ctx.effect === 'function') {
          ctx.effect(startModelMarketFeatureSync, 'uumit-remote: model market feature')
        } else {
          startModelMarketFeatureSync()
        }
      } catch (e) {}
    }
    module.exports.mountManager = mountManager
    module.exports.isLocalPage = isLocalPage
    module.exports.checkinLabel = checkinLabel
    module.exports.rewardCny = rewardCny
    module.exports.dshModelMarketEnabled = dshModelMarketEnabled
    module.exports.ensureFooterHost = ensureFooterHost
    module.exports.dropStaleFooterHosts = dropStaleFooterHosts
    module.exports.FOOTER_ANCHOR_SELECTOR = FOOTER_ANCHOR_SELECTOR
    module.exports.FOOTER_SEAT_SELECTOR = FOOTER_SEAT_SELECTOR
    module.exports.FOOTER_HOST_MARK = FOOTER_HOST_MARK
    module.exports.MODEL_MARKET_PATH = MODEL_MARKET_PATH
    module.exports.modelDetailUrl = modelDetailUrl
    module.exports.filterModelCatalog = filterModelCatalog
    module.exports.modelVendorLabel = modelVendorLabel
    module.exports.openModelMarketSettings = openModelMarketSettings
    module.exports.mergeUumitProviderProfile = mergeUumitProviderProfile
    module.exports.importModelToDsh = importModelToDsh
    module.exports.importModelWithDeviceKey = importModelWithDeviceKey
    module.exports.dailyReward = dailyReward
    module.exports.dailyCredited = dailyCredited
    module.exports.checkModelImportAccess = checkModelImportAccess
    module.exports.pairingCode = pairingCode
    module.exports.updateFingerprint = updateFingerprint
    module.exports.pluginUpdateFromVersionList = pluginUpdateFromVersionList
    module.exports.normalizeUpdateOutcome = normalizeUpdateOutcome
    module.exports.mergeStatusUpdate = mergeStatusUpdate
    module.exports.entryPresentation = entryPresentation
    module.exports.badgeLabel = badgeLabel
    module.exports.createUpdateProbe = createUpdateProbe
    module.exports.diagnosticsText = diagnosticsText
    module.exports.inviteRegistrationReward = inviteRegistrationReward
    module.exports.inviteRuleTextWithAmount = inviteRuleTextWithAmount
    module.exports.freshShareCache = freshShareCache
    module.exports.shareQrReady = shareQrReady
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

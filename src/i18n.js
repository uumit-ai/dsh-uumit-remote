// 宿主侧与 Agent 工具使用的中英文文案。与浏览器端 client.js 的字典保持独立：
// 工具结果在 Node 侧生成，而 client.js 运行在 DSH 页面里且没有构建步骤。
const TEXT = {
  zh: {
    'tier.private': '仅自己',
    'tier.granted': '我和我邀请的人',
    'tier.public': '所有人',
    'tier.disabled': '关闭',
    'tool.compat': '当前 DSH {dsh} 与远程访问插件不兼容（缺少能力：{missing}），远程访问已暂停。请更新插件后重试。',
    'tool.unknown': '未知',
    'tool.activeElsewhere': '这台电脑当前由 {label} 连接。要改由当前 DSH 连接，请点侧栏底部 UUMit 图标，在面板里点「在此 DSH 连接」。',
    'tool.host.desktop': 'DSH 桌面版',
    'tool.host.web': 'DSH Web 版',
    'tool.pairing': '请在浏览器打开确认页登录 UUMit，核对网页上的连接码 {code} 后点「是我」。',
    'tool.revoked': '这台电脑已在 UUMit 上被移除，可以重新连接。',
    'tool.unpaired': '这台电脑还没有连到 UUMit。',
    'tool.connected': '已连接。应用网址 {url}，现在「{who}」可以打开。要改谁能用，请点侧栏底部设置按钮旁的 UUMit 图标。',
    'tool.generatingUrl': '（还在生成）',
    'tool.connecting': '已连接，正在把 DSH 登记到 UUMit。',
    'tool.manage': '请点 DSH 侧栏底部设置按钮旁的 UUMit 图标，在弹出的面板里选择谁能用、邀请别人或断开。图标不出现时也可以打开本机管理页。',
    'tool.failed': '操作没有成功，请打开本机管理页查看原因。',
    'tool.badAction': '调用方式不对。',
    'page.unauthorizedTitle': '请先打开 DeepSeek Harness',
    'page.unauthorizedHeading': '请先打开 DeepSeek Harness',
    'page.unauthorizedBody': '这个页面只给这台电脑的主人使用。请用 <code>dsh web</code> 打印的地址在本机打开 DSH，再点侧栏底部设置按钮旁的 UUMit 图标。',
  },
  en: {
    'tier.private': 'Only me',
    'tier.granted': 'Me and people I invited',
    'tier.public': 'Everyone',
    'tier.disabled': 'Off',
    'tool.compat': 'This DSH {dsh} is not compatible with the remote access plugin (missing capabilities: {missing}). Remote access is paused. Update the plugin and try again.',
    'tool.unknown': 'unknown',
    'tool.activeElsewhere': 'This computer is currently connected by {label}. To connect from this DSH, click the UUMit icon at the bottom of the sidebar and choose "Connect from this DSH" in the panel.',
    'tool.host.desktop': 'DSH Desktop',
    'tool.host.web': 'DSH Web',
    'tool.pairing': 'Open the confirmation page in a browser and sign in to UUMit, check that the connection code is {code}, then click "It\'s me".',
    'tool.revoked': 'This computer was removed from UUMit. You can reconnect.',
    'tool.unpaired': 'This computer is not connected to UUMit yet.',
    'tool.connected': 'Connected. App URL: {url}. "{who}" can open it now. To change who can use it, click the UUMit icon next to the settings button at the bottom of the sidebar.',
    'tool.generatingUrl': '(still generating)',
    'tool.connecting': 'Connected. Registering DSH on UUMit.',
    'tool.manage': 'Click the UUMit icon next to the settings button at the bottom of the DSH sidebar. In the panel you can choose who can use it, invite people or disconnect. If the icon does not appear, open the local management page.',
    'tool.failed': 'The action did not succeed. Open the local management page to see why.',
    'tool.badAction': 'Invalid action.',
    'page.unauthorizedTitle': 'Open DeepSeek Harness first',
    'page.unauthorizedHeading': 'Open DeepSeek Harness first',
    'page.unauthorizedBody': 'This page is only for the owner of this computer. Open DSH on this computer using the address printed by <code>dsh web</code>, then click the UUMit icon next to the settings button at the bottom of the sidebar.',
  },
}

/** DSH 语言或浏览器语言标签归一为插件支持的两种语言；其他语言回退英文。 */
export function normalizeLocale(raw) {
  const s = String(raw || '').toLowerCase()
  if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh'
  return 'en'
}

/** 从 Accept-Language 头中取第一个可匹配语言（用于受保护页面的静态提示）。 */
export function localeFromAcceptLanguage(value) {
  const parts = String(value || '').split(',')
  for (const part of parts) {
    const tag = part.split(';')[0].trim()
    if (!tag) continue
    if (tag.toLowerCase().startsWith('zh')) return 'zh'
    if (tag.toLowerCase().startsWith('en')) return 'en'
  }
  return null
}

export function translate(locale, key, params) {
  const lang = normalizeLocale(locale)
  let value = TEXT[lang][key]
  if (value === undefined) value = TEXT.zh[key]
  if (value === undefined) return key
  if (!params) return value
  return String(value).replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match)
}

export function makeT(locale) {
  return (key, params) => translate(locale, key, params)
}

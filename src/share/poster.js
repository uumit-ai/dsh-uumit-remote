// 邀请海报背景库：把平台公开接口返回的配置收敛成插件端需要的字段。
// 任何异常数据都只丢弃该项；列表为空时客户端自动回退内置渐变海报。

const MAX_BACKGROUNDS = 12
const MAX_URL_LENGTH = 2048

const COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const BACKGROUND_ID_RE = /^[A-Za-z0-9_-]{1,64}$/

function asText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function asColor(value, fallback) {
  const text = asText(value)
  return COLOR_RE.test(text) ? text : fallback
}

function asScrim(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0.26
  return Math.min(0.9, Math.max(0, n))
}

function asSort(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** 背景 id 只允许短字母数字串；用于本地图片代理入口校验。 */
export function posterBackgroundIdValid(id) {
  return BACKGROUND_ID_RE.test(String(id || ''))
}

/**
 * 归一化背景库响应。
 * 输出不包含底图的 OSS 直连地址：客户端一律走插件本地同源代理，避免 Canvas 跨域污染。
 */
export function normalizePosterBackgrounds(raw) {
  const data = raw && typeof raw === 'object' ? raw : {}
  const list = Array.isArray(data.backgrounds) ? data.backgrounds : []
  const seen = new Set()
  const backgrounds = []

  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    if (item.enabled === false) continue
    const id = asText(item.id)
    if (!posterBackgroundIdValid(id) || seen.has(id)) continue
    const url = asText(item.url)
    if (!url || url.length > MAX_URL_LENGTH) continue
    seen.add(id)
    backgrounds.push({
      id,
      tag: asText(item.tag, 'inspire') || 'inspire',
      line1: asText(item.line1),
      line2: asText(item.line2),
      sub: asText(item.sub),
      text_color: asColor(item.text_color, '#FFFFFF'),
      sub_color: asColor(item.sub_color, '#FFD9BF'),
      accent_color: asColor(item.accent_color, '#FF8A3D'),
      scrim: asScrim(item.scrim),
      glow: item.glow === 'light' ? 'light' : 'dark',
      sort: asSort(item.sort),
      enabled: true,
    })
  }

  backgrounds.sort((a, b) => a.sort - b.sort)
  const limited = backgrounds.slice(0, MAX_BACKGROUNDS)
  const wanted = asText(data.default_id)
  const defaultId = limited.some((b) => b.id === wanted) ? wanted : (limited[0]?.id || '')
  return { backgrounds: limited, default_id: defaultId }
}

// 能力广场模型目录：复用公开列表契约，不再逐个读取详情判断模型模态。
const PUBLIC_PREFIX = '/api/v1/openclub/public'
const CATALOG_PAGE_SIZE = 50
const CATALOG_MAX_PAGES = 20
const REQUEST_TIMEOUT_MS = 15_000
export const MODEL_CATALOG_CACHE_TTL_MS = 5 * 60 * 1000
const LOCAL_API_HOSTS = new Set(['localhost', '127.0.0.1', '::1'])

export function modelGatewayBaseURL(apiBase = 'https://api.uumit.com') {
  try {
    const api = new URL(apiBase)
    const protocol = LOCAL_API_HOSTS.has(api.hostname) ? 'http:' : 'https:'
    return `${protocol}//${api.host}/llm/v1`
  } catch {
    return 'https://api.uumit.com/llm/v1'
  }
}
// 与能力广场模型算力页保持同一套系列识别规则；模型产品暂无独立厂商字段。
const VENDOR_RULES = [
  ['anthropic', 'Anthropic', ['anthropic', 'claude']],
  ['openai', 'OpenAI', ['openai', 'gpt', 'chatgpt', 'o1', 'o3', 'o4', 'dall-e', 'whisper', 'tts']],
  ['google', 'Google', ['google', 'gemini', 'gemma', 'imagen', 'veo', 'palm']],
  ['deepseek', 'DeepSeek', ['deepseek']],
  ['meta', 'Meta', ['meta', 'llama']],
  ['xai', 'xAI', ['xai', 'grok']],
  ['mistral', 'Mistral AI', ['mistral', 'mixtral', 'codestral', 'pixtral', 'magistral']],
  ['alibaba', 'Alibaba Qwen', ['alibaba', 'qwen', 'qwq', 'qvq', 'wanx', 'wan2', 'tongyi']],
  ['moonshot', 'Moonshot AI', ['moonshot', 'kimi']],
  ['zhipu', 'Zhipu AI', ['zhipu', 'glm', 'chatglm', 'cogview', 'cogvideo']],
  ['bytedance', 'ByteDance', ['bytedance', 'doubao', 'seedream', 'seedance', 'seed-oss']],
  ['baidu', 'Baidu', ['baidu', 'ernie', 'wenxin']],
  ['tencent', 'Tencent', ['tencent', 'hunyuan']],
  ['xiaomi', 'Xiaomi', ['xiaomi', 'mimo']],
  ['minimax', 'MiniMax', ['minimax', 'abab']],
  ['cohere', 'Cohere', ['cohere', 'command']],
  ['microsoft', 'Microsoft', ['microsoft', 'azure', 'phi']],
  ['platform', 'Platform', ['openclub', 'uumit', 'e2e', 'mock']],
]

function joinURL(base, path) {
  return `${String(base || 'https://api.uumit.com').replace(/\/+$/, '')}${path}`
}

async function fetchJSON(fetchImpl, url) {
  const response = await fetchImpl(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw Object.assign(new Error(`模型目录请求失败（HTTP ${response.status}）`), {
      status: response.status >= 500 ? 502 : response.status,
      httpStatus: response.status,
    })
  }
  const payload = await response.json()
  if (!payload || payload.code !== 0 || !payload.data) {
    throw new Error(payload?.message || '模型目录返回格式不正确')
  }
  return payload.data
}

function normalizeVendorText(value) {
  return String(value || '').trim().toLowerCase().replace(/[\s_]+/g, '-')
}

function hasVendorPrefix(value, prefix) {
  if (value === prefix) return true
  if (!value.startsWith(prefix)) return false
  const next = value.charAt(prefix.length)
  return next === '-' || next === '.' || next === '/' || next === ':' || /\d/.test(next)
}

export function getModelVendor(product) {
  const candidates = [product?.slug, product?.name]
    .filter((value) => typeof value === 'string' && value.trim())
    .map(normalizeVendorText)
  for (const candidate of candidates) {
    for (const [key, name, prefixes] of VENDOR_RULES) {
      if (prefixes.some((prefix) => hasVendorPrefix(candidate, prefix))) {
        return { key, name }
      }
    }
  }
  const provider = String(product?.provider_name || '').trim()
  if (provider) return { key: `provider:${normalizeVendorText(provider)}`, name: provider }
  return { key: 'other', name: 'Other' }
}

export function normalizeModel(product) {
  if (!product?.slug || !product?.name) return null
  const vendor = getModelVendor(product)
  return {
    ...(Number.isSafeInteger(product.id) && product.id > 0 ? { product_id: product.id } : {}),
    slug: String(product.slug),
    name: String(product.name),
    summary: String(product.summary || product.summary_en || ''),
    logo_url: typeof product.logo_url === 'string' ? product.logo_url : null,
    provider_name: product.provider_name ? String(product.provider_name) : null,
    is_official: product.is_official === true,
    from_price: product.from_price ? String(product.from_price) : null,
    endpoint_count: typeof product.endpoint_count === 'number' ? product.endpoint_count : null,
    vendor_key: vendor.key,
    vendor_name: vendor.name,
    updated_at: product.updated_at || null,
  }
}

export async function listModels({
  apiBase = 'https://api.uumit.com',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('当前运行环境不支持读取模型目录')

  const products = []
  let cursor = null
  for (let page = 0; page < CATALOG_MAX_PAGES; page += 1) {
    const url = new URL(joinURL(apiBase, `${PUBLIC_PREFIX}/products`))
    url.searchParams.set('category', 'compute')
    url.searchParams.set('limit', String(CATALOG_PAGE_SIZE))
    if (cursor) url.searchParams.set('cursor', cursor)
    const result = await fetchJSON(fetchImpl, url)
    const items = Array.isArray(result.items) ? result.items : []
    products.push(...items.filter((item) => item?.category_id === 'compute'))
    if (!result.has_more || !result.next_cursor) break
    cursor = result.next_cursor
  }

  return products.map(normalizeModel).filter(Boolean)
}

/**
 * 本机模型目录缓存：普通读取命中短时缓存，refresh 强制回源并更新缓存。
 * 同一平台的并发请求复用同一个回源任务，避免页面快速切换时重复请求上游。
 */
export function createModelCatalogCache({
  ttlMs = MODEL_CATALOG_CACHE_TTL_MS,
  load = listModels,
  now = Date.now,
} = {}) {
  const entries = new Map()

  function entryFor(apiBase) {
    const key = String(apiBase || 'https://api.uumit.com').replace(/\/+$/, '')
    let entry = entries.get(key)
    if (!entry) {
      entry = { apiBase: key, value: null, expiresAt: 0, inflight: null }
      entries.set(key, entry)
    }
    return entry
  }

  return {
    async get(apiBase, { refresh = false } = {}) {
      const entry = entryFor(apiBase)
      if (!refresh && entry.value !== null && now() < entry.expiresAt) return entry.value
      if (entry.inflight) return entry.inflight

      const pending = Promise.resolve()
        .then(() => load({ apiBase: entry.apiBase }))
        .then((models) => {
          entry.value = models
          entry.expiresAt = now() + ttlMs
          return models
        })
        .finally(() => {
          if (entry.inflight === pending) entry.inflight = null
        })
      entry.inflight = pending
      return pending
    },
    clear() {
      entries.clear()
    },
  }
}

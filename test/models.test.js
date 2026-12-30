import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  createModelCatalogCache,
  getModelVendor,
  listModels,
  modelGatewayBaseURL,
  normalizeModel,
} from '../src/models.js'

function reply(data) {
  return {
    ok: true,
    status: 200,
    async json() {
      return { code: 0, message: 'success', data }
    },
  }
}

test('模型目录直接整理列表摘要，不再根据详情供给协议过滤模型', () => {
  assert.deepEqual(getModelVendor({ slug: 'qwen3-8-flash', name: 'Qwen3.8-Flash' }), {
    key: 'alibaba',
    name: 'Alibaba Qwen',
  })
  assert.deepEqual(
    getModelVendor({ slug: 'custom-model', name: 'Custom', provider_name: 'Acme AI' }),
    { key: 'provider:acme-ai', name: 'Acme AI' },
  )

  const base = {
    slug: 'model-a',
    name: 'Model A',
    summary: '模型',
    logo_url: 'https://oss.uumit.com/model-a.png',
    is_official: true,
    from_price: '输入 1 UT / 百万 token',
    endpoint_count: 2,
  }
  assert.deepEqual(
    normalizeModel(base),
    {
      slug: 'model-a',
      name: 'Model A',
      summary: '模型',
      logo_url: 'https://oss.uumit.com/model-a.png',
      provider_name: null,
      is_official: true,
      from_price: '输入 1 UT / 百万 token',
      endpoint_count: 2,
      vendor_key: 'other',
      vendor_name: 'Other',
      updated_at: null,
    },
  )
})

test('模型目录沿游标读取全部模型算力，只请求列表接口，不发起详情请求', async () => {
  const calls = []
  const fetchImpl = async (input) => {
    const url = String(input)
    calls.push(url)
    if (url.includes('/products?')) {
      if (url.includes('cursor=next-1')) {
        return reply({
          items: [
            { category_id: 'compute', slug: 'image-model', name: 'Image Model' },
            { category_id: 'storage', slug: 'ignored', name: 'Ignored' },
          ],
          has_more: false,
          next_cursor: null,
        })
      }
      return reply({
        items: [
          { category_id: 'compute', slug: 'text-model', name: 'Text Model' },
          { category_id: 'compute', slug: 'video-model', name: 'Video Model' },
        ],
        has_more: true,
        next_cursor: 'next-1',
      })
    }
    throw new Error('不应读取模型详情')
  }

  const models = await listModels({ apiBase: 'https://pre.api.uumit.com/', fetchImpl })
  assert.deepEqual(models.map((model) => model.slug), ['text-model', 'video-model', 'image-model'])
  assert.equal(calls.length, 2)
  assert.ok(calls.every((url) => url.includes('/products?')))
  assert.ok(calls.every((url) => url.startsWith('https://pre.api.uumit.com/api/v1/openclub/public/')))
  assert.ok(calls.some((url) => url.includes('category=compute')))
  assert.ok(calls.some((url) => url.includes('cursor=next-1')))
  assert.equal(calls.some((url) => url.includes('/ignored')), false)
})

test('模型目录缓存命中 TTL，refresh 强制回源并更新缓存', async () => {
  let current = 1_000
  let loads = 0
  const cache = createModelCatalogCache({
    ttlMs: 5_000,
    now: () => current,
    load: async ({ apiBase }) => {
      loads += 1
      return [{ slug: `model-${loads}`, apiBase }]
    },
  })
  const base = 'https://api.uumit.com/'

  assert.deepEqual(await cache.get(base), [{ slug: 'model-1', apiBase: 'https://api.uumit.com' }])
  assert.deepEqual(await cache.get(base), [{ slug: 'model-1', apiBase: 'https://api.uumit.com' }])
  assert.equal(loads, 1)

  assert.deepEqual(await cache.get(base, { refresh: true }), [{ slug: 'model-2', apiBase: 'https://api.uumit.com' }])
  assert.equal(loads, 2)
  assert.deepEqual(await cache.get(base), [{ slug: 'model-2', apiBase: 'https://api.uumit.com' }])

  current += 5_001
  assert.deepEqual(await cache.get(base), [{ slug: 'model-3', apiBase: 'https://api.uumit.com' }])
  assert.equal(loads, 3)
})

test('同一平台并发读取只回源一次，不同平台缓存互相隔离', async () => {
  let release
  let loads = 0
  const cache = createModelCatalogCache({
    load: ({ apiBase }) => {
      loads += 1
      if (loads === 1) {
        return new Promise((resolve) => {
          release = () => resolve([{ slug: 'one', apiBase }])
        })
      }
      return Promise.resolve([{ slug: `model-${loads}`, apiBase }])
    },
  })
  const first = cache.get('https://api.uumit.com')
  const second = cache.get('https://api.uumit.com')
  await Promise.resolve()
  assert.equal(loads, 1)
  release()
  assert.deepEqual(await first, [{ slug: 'one', apiBase: 'https://api.uumit.com' }])
  assert.deepEqual(await second, [{ slug: 'one', apiBase: 'https://api.uumit.com' }])

  assert.deepEqual(await cache.get('https://pre.api.uumit.com'), [{ slug: 'model-2', apiBase: 'https://pre.api.uumit.com' }])
  assert.equal(loads, 2)
})

test('模型网关地址跟随当前平台 API，生产与本地开发使用对应协议', () => {
  assert.equal(modelGatewayBaseURL('https://api.uumit.com'), 'https://api.uumit.com/llm/v1')
  assert.equal(modelGatewayBaseURL('https://pre.api.uumit.com/'), 'https://pre.api.uumit.com/llm/v1')
  assert.equal(modelGatewayBaseURL('http://127.0.0.1:8000'), 'http://127.0.0.1:8000/llm/v1')
  assert.equal(modelGatewayBaseURL('not-a-url'), 'https://api.uumit.com/llm/v1')
})

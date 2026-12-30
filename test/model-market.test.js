import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { randomUUID } from 'node:crypto'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
const plain = (value) => JSON.parse(JSON.stringify(value))

function load(requireFn = () => ({}), windowExtras) {
  let registered = null
  const window = {
    location: { hostname: '127.0.0.1', protocol: 'http:' },
    __ModuleLoader__: { load: (entry) => { registered = entry } },
  }
  if (windowExtras) Object.assign(window, windowExtras)
  vm.runInNewContext(source, { window, URL, fetch: window.fetch })
  return registered.factory(requireFn)
}

test('已打开的导入窗口区分关停、设备变化和网络错误，预检失败时停止导入', async () => {
  const { checkModelImportAccess } = load()
  const denied = (error_code) => ({ ok: false, error: { error_code } })
  const check = async response => {
    const result = await checkModelImportAccess('original', async (method, path, body) => {
      assert.equal(method, 'POST')
      assert.equal(path, '/models/access')
      assert.deepEqual(plain(body), { device_id: 'original' })
      return response
    })
    return result?.code
  }
  for (const code of [1003, 'FEATURE_REQUIRED', 'DEVICE_CHANGED']) {
    assert.equal(await check(denied(code)), 'access-changed')
  }
  assert.equal(await check(denied('NETWORK_UNAVAILABLE')), 'access-check-failed')
  for (const data of [null, {}, { allowed: 'true' }, { allowed: false }]) {
    assert.equal(await check({ ok: true, data }), 'access-check-failed')
  }
  assert.equal(await check({ ok: true, data: { allowed: true } }), undefined)
})

test('模型广场详情地址与目录搜索、厂商筛选保持一致', () => {
  const exports = load()
  assert.equal(
    exports.modelDetailUrl('https://m.uumit.com/', 'qwen3-8 flash'),
    'https://m.uumit.com/capabilities/models/product/qwen3-8%20flash',
  )
  const models = [
    { slug: 'deepseek-v4', name: 'DeepSeek V4', summary: '通用推理', vendor_key: 'deepseek', vendor_name: 'DeepSeek' },
    { slug: 'qwen3-8', name: 'Qwen3.8', summary: '快速响应', vendor_key: 'alibaba', vendor_name: 'Alibaba Qwen' },
  ]
  assert.deepEqual(
    exports.filterModelCatalog(models, '推理').map((model) => model.slug),
    ['deepseek-v4'],
  )
  assert.deepEqual(
    exports.filterModelCatalog(models, '', 'alibaba').map((model) => model.slug),
    ['qwen3-8'],
  )
  assert.equal(exports.modelVendorLabel(models[1], 'zh-CN'), '阿里通义')
})

test('模型广场主按钮使用 DSH 按钮语义色，适配深浅主题', () => {
  assert.ok(source.includes('.urm-import-btn.primary{border-color:var(--dsw-alias-button-primary-fill'))
  assert.ok(source.includes('background:var(--dsw-alias-button-primary-fill'))
  assert.ok(source.includes('color:var(--dsw-alias-label-primary-foreground'))
  assert.ok(source.includes('background:var(--dsw-alias-button-primary-hover'))
})

test('模型广场使用 DSH 官方 settingsNavigation 服务直接打开', async () => {
  const fakeReact = {
    createElement: () => null,
    useState: (value) => [value, () => {}],
    useRef: () => ({}),
    useEffect: () => {},
    useCallback: (fn) => fn,
    Fragment: 'fragment',
  }
  const exports = load((name) => name === 'react' ? fakeReact : { createPortal: () => null }, {
    fetch: async () => ({ json: async () => ({ ok: true, data: { dsh_model_market: true } }) }),
  })
  let disposeModelPage
  exports.apply({
    slots: {
      inject: (name, fn) => {
        const dispose = fn()
        if (name === 'settings.section') disposeModelPage = dispose
        return dispose
      },
      register: () => () => {},
    },
  })
  await new Promise((resolve) => setTimeout(resolve, 0))

  const opened = []
  const hostCtx = {
    get: (name) => name === 'settingsNavigation'
      ? { open: (target) => opened.push(plain(target)) }
      : null,
  }
  let closed = 0
  assert.equal(exports.openModelMarketSettings(hostCtx, () => { closed += 1 }), true)
  assert.equal(closed, 1)
  assert.deepEqual(opened, [{ section: 'uumit-model-market' }])

  assert.equal(exports.openModelMarketSettings({ get: () => null }, () => { closed += 1 }), false)
  assert.equal(closed, 1)
  disposeModelPage()
  assert.equal(exports.openModelMarketSettings(hostCtx), false)
})

async function mountMarket({ remote, access, issueKey }) {
  const hooks = []
  let cursor, actions, cards, section
  const react = {
    createElement(type, props, label) {
      if (props?.['data-j-id'] === 'model_choose') cards[props.key] = props
      if (props?.['data-j-id']) actions[props['data-j-id']] = { type, props, label }
    },
    useRef(value) { return hooks[cursor++] ??= { current: value } },
    useState(initial) {
      const i = cursor++
      if (!(i in hooks)) hooks[i] = initial
      return [hooks[i], value => { hooks[i] = typeof value === 'function' ? value(hooks[i]) : value }]
    },
    useEffect() {},
    useCallback: fn => fn,
  }
  const catalog = {
    models: [{ slug: 'demo', name: 'Demo' }], device_id: 'abcdef01-1234-4567-89ab-0123456789ab',
    web_base: 'http://127.0.0.1:3010/', model_gateway_url: 'http://127.0.0.1:8010/llm/v1',
  }
  const fetch = async path => ({ json: async () => {
    if (path.endsWith('/models/access')) return { ok: true, data: access() }
    if (path.endsWith('/models/key')) return issueKey()
    if (path.endsWith('/models?refresh=1')) return { ok: true, data: catalog }
    return { ok: true, data: { dsh_model_market: true, client_features: { dsh_model_market: true }, device: { device_id: catalog.device_id } } }
  } })
  const plugin = load(name => name === 'react' ? react : {}, { fetch })
  plugin.apply({
    remote,
    slots: {
      inject: (_, fn) => fn(),
      register(spec, component) {
        if (spec.id === 'uumit-model-market') section = component
        return () => {}
      },
    },
  })
  async function render() {
    await new Promise(resolve => setImmediate(resolve))
    cursor = 0
    actions = {}
    cards = {}
    section({ t: key => key })
    return { actions, cards }
  }
  await render()
  async function refresh() {
    actions.model_refresh.props.onClick()
    return render()
  }
  return { catalog, plugin, refresh, render }
}

test('充值积分在新窗口打开当前环境的钱包充值入口，不依赖余额接口', async () => {
  const { catalog, refresh } = await mountMarket({})
  for (const base of ['http://127.0.0.1:3010/', 'https://m.uumit.com/']) {
    catalog.web_base = base
    const { actions } = await refresh()
    const { type, props, label } = actions.model_recharge
    assert.equal(type, 'a')
    assert.equal(label, 'models.recharge')
    assert.equal(props.href, base + 'wallet?action=recharge')
    assert.equal(props.target, '_blank')
    assert.equal(props.rel, 'noopener noreferrer')
    assert.equal(props.onClick, undefined)
  }
})

test('模型广场充值按钮经面板委托只记录一次点击并关联当前访问', async () => {
  const { refresh } = await mountMarket({})
  const { actions } = await refresh()
  const rows = []
  const start = source.indexOf('function panelJourney(')
  const end = source.indexOf('function shareInviteText(', start)
  const panel = vm.runInNewContext(source.slice(start, end) + 'panelJourney', {
    crypto: { randomUUID }, setTimeout: () => 1, clearTimeout: () => {},
    api: async (_method, _path, body) => {
      rows.push(...plain(body.events))
      return { ok: true, data: { accepted: body.events.length } }
    },
  })(null, () => 'models')
  panel.attach({ usage: { session_id: randomUUID() } })
  panel.show('models')
  let click
  panel.bind({
    addEventListener: (name, fn) => { if (name === 'click') click = fn },
    contains: () => true,
  })
  const target = { closest: () => target, getAttribute: key => actions.model_recharge.props[key] }
  click({ target })
  panel.flush()
  assert.deepEqual(rows.map(e => [e.page, e.properties.stage, e.properties.action]), [
    ['models', 'visible', 'panel'], ['models', 'click', 'model_recharge'],
  ])
  assert.ok(rows[0].properties.page_view_id)
  assert.equal(rows[1].properties.page_view_id, rows[0].properties.page_view_id)
})

test('导入被实名拦截时仅展示当前环境的新标签页认证入口，普通错误仍可重试', async () => {
  let error
  let settingsReads = 0
  let keyRequests = 0
  const { render, refresh } = await mountMarket({
    access: () => error ? { allowed: true } : { allowed: false, required_level: 3 },
    issueKey() {
      keyRequests++
      return { ok: false, error }
    },
    remote: {
      settings: {
        describe: async () => {
          settingsReads++
          return { ok: true, value: { writable: true, namespaces: [{ ns: 'llm-pi-ai' }] } }
        },
        mutate: assert.fail,
      },
      credentials: { describe: async () => ({ ok: true, value: {} }), set: assert.fail },
    },
  })
  let { actions } = await refresh()
  assert.equal(settingsReads, 1, '进入广场只读一次模型配置')
  for (const [error_code, data, level] of [
    [null, null, 3],
    ['SPEND_KYC_REQUIRED', { verify_url: 'https://m.uumit.com/settings/verification?required_level=3&return_to=other' }, 3],
    ['SPEND_KYC_REQUIRED', { missing: ['face'] }, 3],
    ['VERIFICATION_REQUIRED', { required_level: 2 }, 2],
    ['NETWORK_UNAVAILABLE', null, null],
  ]) {
    error = error_code ? { error_code, data } : null
    actions.model_choose.props.onClick()
    actions = (await render()).actions
    actions.model_confirm.props.onClick()
    actions = (await render()).actions
    assert.equal(actions.model_choose.props['aria-label'], 'Demo · models.use')
    if (!error) {
      assert.equal(settingsReads, 1, '实名拦截后不得继续导入')
      assert.equal(keyRequests, 0)
    }
    if (level) {
      assert.equal(actions.model_retry, undefined)
      const { type, props, label } = actions.model_verify
      assert.equal(type, 'a')
      assert.equal(label, 'notice.toVerification')
      assert.equal(props.target, '_blank')
      assert.equal(props.rel, 'noopener noreferrer')
      assert.equal(props.href, `http://127.0.0.1:3010/settings/verification?required_level=${level}&edition=cn&scene=compute_key_create&source=dsh_model_market`)
    } else {
      assert.equal(actions.model_verify, undefined)
      assert.equal(typeof actions.model_retry.props.onClick, 'function')
    }
    actions.model_cancel.props.onClick()
    actions = (await render()).actions
  }
})

test('广场按设备和网关识别已导入模型，成功后立即更新，删除后刷新清除', async () => {
  const providers = {}
  let credentialReads = 0
  let writes = 0
  const settings = {
    describe: async () => ({
      ok: true,
      value: { writable: true, namespaces: [{ ns: 'llm-pi-ai', revision: 1, value: { providers } }] },
    }),
    async mutate(ns, [op]) {
      writes++
      providers[op.path[1]] = op.value
      return { ok: true }
    },
  }
  const { catalog, render, refresh, plugin } = await mountMarket({
    access: () => ({ allowed: true }),
    issueKey: assert.fail,
    remote: {
      settings,
      credentials: {
        async describe([ref]) {
          credentialReads++
          return { ok: true, value: { [ref]: { configured: true } } }
        },
        set: assert.fail,
      },
    },
  })
  const device = catalog.device_id
  const provider = 'uumit-dsh_' + device.replaceAll('-', '')
  const gateway = catalog.model_gateway_url
  const profile = plugin.mergeUumitProviderProfile(null, { ...catalog.models[0], dshDevice: device }, gateway).profile
  providers[provider] = { ...profile, baseURL: gateway + '/' }
  catalog.models.push({ slug: 'other', name: 'Demo' })
  const label = card => card['aria-label']
  const imported = 'Demo · models.imported'
  const available = 'Demo · models.use'
  const { cards } = await refresh()
  assert.equal(label(cards.demo), imported)
  assert.equal(label(cards.other), available, '同名模型不能误标')
  assert.equal(credentialReads, 0)
  assert.equal(writes, 0)
  cards.demo.onClick()
  const confirm = (await render()).actions
  assert.ok(confirm.model_reissue)
  confirm.model_cancel.props.onClick()
  const afterCancel = await render()
  afterCancel.cards.other.onClick()
  const dialog = (await render()).actions
  dialog.model_confirm.props.onClick()
  const result = await render()
  assert.equal(label(result.cards.other), imported)
  assert.equal(writes, 1)
  assert.equal(credentialReads, 1)
  result.actions.model_done.props.onClick()
  assert.equal(label((await refresh()).cards.other), imported)
  providers[provider] = profile
  assert.equal(label((await refresh()).cards.other), available)
  catalog.device_id = '12345678-1234-4567-89ab-0123456789ab'
  assert.equal(label((await refresh()).cards.demo), available)
  catalog.device_id = device
  catalog.model_gateway_url = 'https://other.example/v1'
  assert.equal(label((await refresh()).cards.demo), available)
  catalog.model_gateway_url = gateway
  for (const conflict of [{ apiKeyEnv: 'OTHER' }, { api: 'other' }]) {
    providers[provider] = { ...profile, ...conflict }
    assert.equal(label((await refresh()).cards.demo), available)
  }
  providers[provider] = profile
  const describe = settings.describe
  let resolvePrevious
  settings.describe = () => new Promise(resolve => { resolvePrevious = resolve })
  await refresh()
  settings.describe = async () => { throw new Error('不可读') }
  assert.equal(label((await refresh()).cards.demo), available)
  resolvePrevious(await describe())
  assert.equal(label((await render()).cards.demo), available, '旧配置返回不能污染新目录')
  assert.equal(credentialReads, 1)
  assert.equal(writes, 1)
})

test('立即使用会把模型合并进 UUMit 供应商，已有配置保留模型列表和其它字段', () => {
  const exports = load()
  const gateway = 'https://api.uumit.com/llm/v1'
  const created = exports.mergeUumitProviderProfile(undefined, { slug: 'deepseek-v4', name: 'DeepSeek V4' }, gateway)
  assert.equal(created.error, undefined)
  assert.equal(created.credentialRef, 'UUMIT_DSH_API_KEY')
  assert.deepEqual(plain(created.profile), {
    apiKeyEnv: 'UUMIT_DSH_API_KEY',
    displayName: 'UUMit',
    api: 'openai-completions',
    baseURL: gateway,
    models: [{ id: 'deepseek-v4', name: 'DeepSeek V4', input: ['text'] }],
  })

  const existing = {
    ...created.profile,
    displayName: '我的 UUMit',
    retryPolicy: { mode: 'transient' },
  }
  const added = exports.mergeUumitProviderProfile(existing, { slug: 'qwen3-8-flash', name: 'Qwen3.8-Flash' }, gateway)
  assert.equal(added.profile.displayName, '我的 UUMit')
  assert.deepEqual(plain(added.profile.retryPolicy), { mode: 'transient' })
  assert.deepEqual(plain(added.profile.models.map((model) => model.id)), ['deepseek-v4', 'qwen3-8-flash'])
  assert.equal(added.alreadyImported, false)

  const repeated = exports.mergeUumitProviderProfile(added.profile, { slug: 'deepseek-v4', name: 'DeepSeek V4' }, gateway)
  assert.equal(repeated.alreadyImported, true)
  assert.equal(repeated.profile.models.length, 2)
  assert.equal(
    exports.mergeUumitProviderProfile(
      { ...added.profile, baseURL: 'https://other.example/v1' },
      { slug: 'new-model', name: 'New' },
      gateway,
    ).error,
    'provider-conflict',
  )
})

test('立即使用缺少凭据时自动领取设备通用 Key，再通过官方设置接口导入', async () => {
  const exports = load()
  let configured = false
  let writes = 0
  let storedKey = ''
  let mutated
  let refreshed = 0
  const remote = {
    settings: {
      describe: async () => ({
        ok: true,
        value: {
          writable: true,
          namespaces: [{
            ns: 'llm-pi-ai',
            revision: 7,
            value: { providers: {} },
          }],
        },
      }),
      mutate: async (namespace, operations, revision) => {
        writes += 1
        mutated = plain({ namespace, operations, revision })
        return { ok: true }
      },
    },
    credentials: {
      describe: async () => ({
        ok: true,
        value: { UUMIT_DSH_API_KEY: { configured, writable: true } },
      }),
      set: async (ref, value) => {
        assert.equal(ref, 'UUMIT_DSH_API_KEY')
        storedKey = value
        configured = true
        return { ok: true }
      },
    },
  }
  const hostCtx = {
    get: (name) => name === 'remote'
      ? remote
      : name === 'modelDirectories'
        ? { refreshCatalog: async () => { refreshed += 1 } }
        : null,
  }
  const model = { slug: 'deepseek-v4', name: 'DeepSeek V4' }
  const gateway = 'https://api.uumit.com/llm/v1'

  assert.deepEqual(plain(await exports.importModelToDsh(hostCtx, model, gateway, '')), {
    status: 'needs-key',
    credentialRef: 'UUMIT_DSH_API_KEY',
  })
  assert.equal(writes, 0)

  const denied = await exports.importModelWithDeviceKey(hostCtx, model, gateway, async () => ({
    status: 'error',
    code: 'verification',
  }))
  assert.deepEqual(plain(denied), { status: 'error', code: 'verification' })
  assert.equal(writes, 0)

  let keyRequests = 0
  assert.deepEqual(plain(await exports.importModelWithDeviceKey(hostCtx, model, gateway, async () => {
    keyRequests += 1
    return { status: 'ok', token: 'pat_test_only' }
  })), {
    status: 'imported',
    alreadyImported: false,
  })
  assert.equal(keyRequests, 1)
  assert.equal(storedKey, 'pat_test_only')
  assert.equal(writes, 1)
  assert.equal(refreshed, 1)
  assert.equal(mutated.namespace, 'llm-pi-ai')
  assert.equal(mutated.revision, 7)
  assert.deepEqual(mutated.operations[0], {
    op: 'set',
    path: ['providers', 'uumit-dsh'],
    value: {
      apiKeyEnv: 'UUMIT_DSH_API_KEY',
      displayName: 'UUMit',
      api: 'openai-completions',
      baseURL: gateway,
      models: [{ id: 'deepseek-v4', name: 'DeepSeek V4', input: ['text'] }],
    },
  })

  configured = true
  storedKey = ''
  assert.equal((await exports.importModelToDsh(hostCtx, model, gateway, '')).status, 'imported')
  assert.equal(storedKey, '', '已有凭据时不重复写入密钥')
  const reissued = await exports.importModelWithDeviceKey(hostCtx, model, gateway, async () => ({
    status: 'ok', token: 'pat_dsh_new',
  }), true)
  assert.equal(reissued.status, 'imported')
  assert.equal(storedKey, 'pat_dsh_new')
})

test('签到展示服务端基础奖励与绑定加成，签过后不再展示待领取金额', () => {
  const { checkinLabel } = load()
  const wallet = { base_reward_ut: 6, expected_binding_bonus_ut: 0 }
  const t = (key) => key
  assert.equal(checkinLabel(wallet, t), 'checkin.reward +6 UT')
  wallet.expected_binding_bonus_ut = 6
  assert.equal(checkinLabel(wallet, t), 'checkin.reward +12 UT')
  wallet.checked_in_today = true
  assert.equal(checkinLabel(wallet, t), 'checkin.done')
})

test('状态未就绪时暂存操作，目录补齐会话后一次投递并关联后到的回执', async () => {
  const { reportJourney } = await import('../src/control/journey.js')
  const rows = []
  const sessionId = randomUUID()
  const agent = {
    status: () => ({ device: { device_id: 'current' } }),
    events: { sessionId, anonymousId: randomUUID() },
    api: { reportEvents: async events => { rows.push(...events); return { accepted: events.length } } },
  }
  const start = source.indexOf('function panelJourney(')
  const end = source.indexOf('function shareInviteText(', start)
  const panel = vm.runInNewContext(source.slice(start, end) + 'panelJourney', {
    URL, crypto: { randomUUID }, setTimeout: () => 1, clearTimeout() {},
    api: async (_, path, body) => ({ ok: true, data: await reportJourney(agent, plain(body)) }),
  })(null, () => 'panel')
  let click
  panel.bind({
    addEventListener(name, fn) { if (name === 'click') click = fn },
    contains: () => true,
  })
  panel.begin('models')
  const target = { href: 'https://test.example/wallet?action=recharge', closest: () => target,
    getAttribute: key => key === 'data-j-id' ? 'model_recharge' : null }
  click({ target })
  target.getAttribute = key => key === 'data-j-id' ? 'model_confirm' : null
  click({ target })
  const op = panel.operation('model_confirm')
  panel.drain()
  assert.equal(rows.length, 0)
  panel.connect({ usage: { session_id: sessionId }, device_id: 'current' })
  panel.connect({ usage: { session_id: randomUUID() }, device_id: 'other' })
  await new Promise(resolve => setImmediate(resolve))
  panel.emit(op, 'response', 'failed', 'verification', { product_id: 7, provider: 'deepseek', duration_ms: 15 })
  panel.emit(panel.operation('model_search'), 'search', 'empty', 'none', { count: 0, query: 'private', provider: 'private' })
  panel.flush()
  assert.equal(rows.length, 5)
  assert.equal(new Set(rows.map(e => e.properties.page_view_id)).size, 1)
  assert.equal(new URL(target.href).searchParams.get('dsh_action'), rows[1].properties.action_id)
  assert.equal(rows[2].properties.action_id, rows[3].properties.action_id)
  assert.equal(rows[3].properties.reason, 'verification')
  assert.equal(rows[3].properties.product_id, 7)
  assert.equal(rows[4].properties.count, 0)
  assert.equal(rows[4].properties.provider, 'other')
  assert.ok(rows.every(e => e.session_id === sessionId))
  assert.doesNotMatch(JSON.stringify(rows), /private/)
})

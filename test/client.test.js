import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
// vm 上下文里创建的对象原型不同，按值比较
const plain = (v) => JSON.parse(JSON.stringify(v))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'))

// 按 DSH 浏览器端加载器的方式执行：脚本只登记工厂，工厂拿到 require 后返回 cordis 插件导出
function load(hostname, requireFn = () => ({}), protocol = 'http:', storage) {
  let registered = null
  const window = {
    location: { hostname, protocol },
    __ModuleLoader__: { load: (entry) => { registered = entry } },
  }
  if (storage) window.localStorage = storage
  vm.runInNewContext(source, { window })
  const requested = []
  const exports = registered.factory((name) => {
    requested.push(name)
    return requireFn(name)
  })
  return { registered, exports, window, requested }
}

test('client.js 是 DSH 加载器认的工厂格式，id 与包名一致，顶层不取任何模块', () => {
  const { registered, exports, requested } = load('127.0.0.1')
  assert.equal(registered.id, pkg.name)
  assert.equal(typeof registered.factory, 'function')
  assert.deepEqual(plain(exports.inject), ['slots'])
  assert.equal(typeof exports.apply, 'function')
  assert.equal(typeof exports.mountManager, 'function')
  assert.deepEqual(requested, [], 'standalone page shim relies on no top-level require')
})

test('package.json 声明浏览器端：dsh.client 与 ./client 导出', () => {
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar'))
  assert.ok(pkg.files.includes('client.js'))
})

test('只在本机页面注册侧栏入口：回环地址与桌面客户端 dsh-app://app；远程页面不注册', () => {
  const { exports } = load('127.0.0.1')
  assert.ok(exports.isLocalPage({ hostname: '127.0.0.1', protocol: 'http:' }))
  assert.ok(exports.isLocalPage({ hostname: 'localhost', protocol: 'http:' }))
  assert.ok(exports.isLocalPage({ hostname: '[::1]', protocol: 'http:' }))
  // DSH 桌面客户端主窗口：dsh-app://app，请求由主进程代转到本机 Host
  assert.ok(exports.isLocalPage({ hostname: 'app', protocol: 'dsh-app:' }))
  // 同名的浏览器页面不是本机页面
  assert.ok(!exports.isLocalPage({ hostname: 'app', protocol: 'https:' }))
  assert.ok(!exports.isLocalPage({ hostname: 'app', protocol: 'http:' }))
  assert.ok(!exports.isLocalPage({ hostname: 'dsh--my-mac.uumit.cn', protocol: 'https:' }))
  assert.ok(!exports.isLocalPage(null))

  const remote = load('dsh--my-mac.uumit.cn', () => ({}), 'https:')
  let injected = 0
  remote.exports.apply({ slots: { inject: () => injected++, register: () => () => {} } })
  assert.equal(injected, 0)
})

test('桌面客户端页面同样注册入口', () => {
  const calls = []
  const desktop = load('app', () => ({}), 'dsh-app:')
  desktop.exports.apply({
    slots: {
      inject: (name, fn) => {
        calls.push(['inject', name])
        fn()
      },
      register: (spec) => {
        calls.push(['register', spec])
        return () => {}
      },
    },
  })
  assert.deepEqual(plain(calls[0]), ['inject', 'sidebar.footer.action'])
  assert.deepEqual(plain(calls[1]), ['register', { name: 'sidebar.footer.action', id: 'uumit-remote' }])
})

test('本机页面把入口注册到 sidebar.footer.action', () => {
  const calls = []
  const fakeReact = { createElement: () => null, useState: (v) => [v, () => {}], useRef: () => ({}), useEffect: () => {}, useCallback: (f) => f, Fragment: 'f' }
  const local = load('127.0.0.1', (name) => (name === 'react' ? fakeReact : { createPortal: () => null }))
  // vm 上下文里没有 document，ensureStyle 直接跳过
  local.exports.apply({
      slots: {
        inject: (name, fn) => {
          calls.push(['inject', name])
          fn()
        },
        register: (spec, comp) => {
          calls.push(['register', spec, typeof comp])
          return () => {}
        },
      },
  })
  assert.deepEqual(plain(calls[0]), ['inject', 'sidebar.footer.action'])
  assert.deepEqual(plain(calls[1]), ['register', { name: 'sidebar.footer.action', id: 'uumit-remote' }, 'function'])
  assert.deepEqual(local.requested, ['react', 'react-dom'])
})

test('面板连接码取 user_code（与客户端、网页一致），只保留字母数字，没有时退回确认码', () => {
  const { exports } = load('127.0.0.1')
  assert.equal(exports.pairingCode({ user_code: 'k7qx-m2pa', confirm_code: 'AB12' }), 'K7QXM2PA')
  assert.equal(exports.pairingCode({ confirm_code: 'ab12' }), 'AB12')
  assert.equal(exports.pairingCode(null), '')
})


test('客户端更新/兼容诊断辅助：指纹、诊断文本、按宿主给出更新命令', () => {
  const { exports } = load('127.0.0.1')
  const st = {
    plugin_version: '0.1.0-beta.7',
    host_kind: 'desktop',
    dsh_version: '0.3.0-rc.2',
    compat: { level: 'ok', missing: [] },
    update: { state: 'update_available', target_version: '0.1.0-beta.8' },
  }
  assert.equal(exports.updateFingerprint(st), 'desktop|0.3.0-rc.2|0.1.0-beta.7|update_available|0.1.0-beta.8')
  const diag = exports.diagnosticsText(st)
  assert.match(diag, /host=desktop/)
  assert.match(diag, /dsh=0\.3\.0-rc\.2/)
  assert.match(diag, /plugin=0\.1\.0-beta\.7/)
  assert.equal(exports.updateInstruction(st), '', '桌面端默认不输出 CLI 命令')
  assert.equal(
    exports.updateInstruction({ host_kind: 'web', update: { target_version: '0.1.0-beta.8' } }),
    'dsh plugin --profile web add @uumit-ai/dsh-uumit-remote@0.1.0-beta.8'
  )
  assert.equal(exports.updateInstruction({ host_kind: 'web', update: { command: 'custom-cmd' } }), 'custom-cmd')
  assert.equal(
    exports.updateInstruction({ host_kind: 'web', update: { command: 'dsh plugin --profile web add @uumit-ai/dsh-uumit-remote@0.1.0-beta.8' } }),
    'dsh plugin --profile web add @uumit-ai/dsh-uumit-remote@0.1.0-beta.8'
  )
})


test('首次安装引导：未连接且首次加载时自动弹；标记后刷新不重复；已连接或降级不弹', () => {
  const data = {}
  const storage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
  }
  const first = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(first.hasSeenOnboarding(), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), true)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'paired', compat: { level: 'ok' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'pairing', compat: { level: 'ok' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'degraded' } }), false)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unavailable' }), false)
  first.markOnboardingSeen()
  assert.equal(first.hasSeenOnboarding(), true)
  assert.equal(first.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), false)
  // 模拟刷新/重启后的新模块实例：localStorage 里的标记继续生效
  const second = load('127.0.0.1', () => ({}), 'http:', storage).exports
  assert.equal(second.hasSeenOnboarding(), true)
  assert.equal(second.shouldAutoOpenOnboarding({ state: 'unpaired', compat: { level: 'ok' } }), false)
})

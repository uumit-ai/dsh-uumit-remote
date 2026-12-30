import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { detectHostKind, detectDshVersion, desktopRuntimeVersion } from '../src/compat/host.js'
import { probeCapabilities } from '../src/compat/capabilities.js'
import { evaluateCompatibility, publicCompat } from '../src/compat/guard.js'
import { normalizePluginUpdate } from '../src/compat/update.js'

test('宿主识别：桌面运行时目录和 desktopFrameReceiver 判定为 desktop，否则 web', () => {
  assert.equal(detectHostKind({}, {}), 'web')
  assert.equal(detectHostKind({}, { DSH_PRIMARY_RUNTIME: '/some/runtime' }), 'desktop')
  assert.equal(detectHostKind({ get: (name) => (name === 'desktopFrameReceiver' ? { path: '/x' } : undefined) }, {}), 'desktop')
})

test('DSH 版本：优先 desktop runtime.json，否则从候选路径解析，拿不到返回 unknown', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-host-'))
  try {
    writeFileSync(join(dir, 'runtime.json'), JSON.stringify({ desktopVersion: '0.3.0-rc.2' }))
    assert.equal(desktopRuntimeVersion({ DSH_PRIMARY_RUNTIME: dir }), '0.3.0-rc.2')
    assert.equal(detectDshVersion({ env: { DSH_PRIMARY_RUNTIME: dir } }), '0.3.0-rc.2')
    const unknown = detectDshVersion({ env: {}, argv: ['node', join(dir, 'missing-bin.js')], baseFile: join(dir, 'noop.js') })
    assert.equal(unknown, 'unknown')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('DSH 版本：全局安装的命令软链接指向真实宿主包', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-global-'))
  try {
    const pkg = join(dir, 'lib', 'node_modules', '@deepseek-ai', 'dsh')
    const cli = join(dir, 'bin', 'dsh')
    mkdirSync(join(pkg, 'lib'), { recursive: true })
    mkdirSync(join(dir, 'bin'))
    writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: '@deepseek-ai/dsh', version: '0.4.0-rc.1' }))
    writeFileSync(join(pkg, 'lib', 'bin.js'), '')
    symlinkSync(join(pkg, 'lib', 'bin.js'), cli)
    const version = detectDshVersion({ env: {}, argv: ['node', cli], baseFile: join(dir, 'noop.js') })
    assert.equal(version, '0.4.0-rc.1')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('能力探测：0.2 与 0.3 的认证/入口路径都判定 ok', () => {
  const base = {
    webServer: { getOrigin: () => 'http://127.0.0.1:3080', register: () => () => {} },
  }
  const c02 = probeCapabilities({ ...base, connection: { requestRejection: () => undefined, authenticatedUrl: (b) => b } })
  assert.equal(c02.level, 'ok')
  const c03 = probeCapabilities({
    ...base,
    connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) },
    emit: () => {},
  })
  assert.equal(c03.level, 'ok')
  assert.ok(c03.present.includes('connection.entryUrl'))
})

test('能力探测：缺少入口 URL 或认证方法时 degraded，并列出缺失能力', () => {
  const c = probeCapabilities({
    webServer: { getOrigin: () => 'http://127.0.0.1:3080', register: () => () => {} },
    connection: { requestRejection: () => undefined },
  })
  assert.equal(c.level, 'degraded')
  assert.ok(c.missing.includes('connection.entryUrl'))
  const noServer = probeCapabilities({ connection: { requestRejection: () => undefined } })
  assert.equal(noServer.level, 'degraded')
  assert.ok(noServer.missing.includes('webServer.getOrigin'))
  assert.ok(noServer.missing.includes('webServer.register'))
})

test('兼容判定：低于下界拒绝；未验证的未来版本放行；能力缺失降级；版本未知不误杀', () => {
  const capabilities = { level: 'ok', missing: [] }
  const host = (dshVersion) => ({ hostKind: 'web', dshVersion, nodeVersion: '24.0.0', pluginVersion: '0.1.0' })
  const old = evaluateCompatibility({ host: host('0.2.0'), capabilities })
  assert.equal(old.level, 'unsupported')
  assert.equal(old.reason, 'dsh-version')
  assert.equal(evaluateCompatibility({ host: host('0.2.2-rc.1'), capabilities }).level, 'ok')
  assert.equal(evaluateCompatibility({ host: host('0.3.0-rc.2'), capabilities }).level, 'ok')
  assert.equal(evaluateCompatibility({ host: host('0.9.0'), capabilities }).level, 'ok')
  assert.equal(evaluateCompatibility({ host: host('unknown'), capabilities }).level, 'ok')
  const degraded = evaluateCompatibility({ host: host('0.3.0-rc.2'), capabilities: { level: 'degraded', missing: ['connection.admit'] } })
  assert.equal(degraded.level, 'degraded')
  assert.equal(degraded.reason, 'missing-capabilities')
  assert.deepEqual(publicCompat(degraded).missing, ['connection.admit'])
})

test('平台更新信息规范化：空/ok 不打扰，状态与字段防御性处理', () => {
  assert.equal(normalizePluginUpdate(null), null)
  assert.equal(normalizePluginUpdate({}), null)
  assert.equal(normalizePluginUpdate({ state: 'ok' }), null)
  const u = normalizePluginUpdate({
    state: 'update_available',
    current: '0.1.0-beta.7',
    latest: '0.1.0-beta.8',
    chunk: 'ignored',
    published_at: '2026-12-16T00:00:00Z',
    wait_seconds: '120',
    message: '  have update  ',
  })
  assert.equal(u.state, 'update_available')
  assert.equal(u.target_version, '0.1.0-beta.8')
  assert.equal(u.wait_seconds, 120)
  assert.equal(u.message, 'have update')
  assert.equal(normalizePluginUpdate({ state: 'weird', latest: '1.0.0' }).state, 'update_available')
})

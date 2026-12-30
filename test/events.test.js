import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ClientEvents, sanitizeEventProps } from '../src/control/events.js'
import { Store } from '../src/control/store.js'

function makeIds() {
  let n = 0
  return () => '00000000-0000-4000-8000-' + String(++n).padStart(12, '0')
}

test('客户端事件：只保留白名单属性，丢弃未知字段与敏感键', () => {
  assert.deepEqual(sanitizeEventProps('agent_address.download_clicked', {
    platform: 'macos',
    version: '1.0.34',
    recommended: true,
    ch: 'dsh_plugin',
    token: 'secret',
    link_url: 'https://oss.example/a.dmg',
  }), {
    platform: 'macos',
    version: '1.0.34',
    recommended: true,
    ch: 'dsh_plugin',
  })
  assert.deepEqual(sanitizeEventProps('ui.action', { page: 'dsh_panel', action: 'download_dialog_open', target: 'promo', ok: true, extra: 1 }), {
    page: 'dsh_panel',
    action: 'download_dialog_open',
    target: 'promo',
    ok: true,
  })
  assert.deepEqual(sanitizeEventProps('unknown.event', { a: 1 }), {})
  assert.deepEqual(sanitizeEventProps('ui.action', null), {})
  assert.deepEqual(sanitizeEventProps('plugin.started', {
    plugin_version: '0.2.6',
    host_kind: 'desktop',
    dsh_version: '0.3.0',
    node_version: '22.19.0',
    os: 'macos',
    token: 'secret',
  }), {
    plugin_version: '0.2.6',
    host_kind: 'desktop',
    dsh_version: '0.3.0',
    node_version: '22.19.0',
    os: 'macos',
  })
  assert.deepEqual(sanitizeEventProps('pairing.approved', { pairing_kind: 'browser_confirm', duration_ms: 1234, extra: true }), {
    pairing_kind: 'browser_confirm',
    duration_ms: 1234,
  })
  assert.deepEqual(sanitizeEventProps('service.registered', { ok: false, error_code: 'TUNNEL_UNAVAILABLE', duration_ms: 120 }), {
    ok: false,
    error_code: 'TUNNEL_UNAVAILABLE',
    duration_ms: 120,
  })
  assert.deepEqual(sanitizeEventProps('plugin.panel_closed', { duration_ms: 5000, panel_state: 'paired', entry: 'panel', reason: 'unmount', secret: 'x' }), {
    duration_ms: 5000,
    panel_state: 'paired',
    entry: 'panel',
    reason: 'unmount',
  })
  assert.deepEqual(sanitizeEventProps('plugin.panel_state_changed', { from_state: 'unpaired', to_state: 'pairing', entry: 'panel' }), {
    from_state: 'unpaired',
    to_state: 'pairing',
    entry: 'panel',
  })
  assert.deepEqual(sanitizeEventProps('plugin.connected_guide_clicked', { target: 'copy', foo: 1 }), { target: 'copy' })
})

test('客户端事件：入队持久化、字段补全、批量发送后清理队列', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-events-'))
  const store = new Store(join(dir, 'state'))
  const posted = []
  const events = new ClientEvents({
    store,
    version: '1.2.3',
    anonymousId: 'install-abc',
    post: async (batch) => {
      posted.push(batch)
      return { accepted: batch.length, rejected: [] }
    },
    now: () => Date.UTC(2026, 0, 2, 3, 4, 5),
    randomUUID: makeIds(),
    flushDelayMs: 100000,
    retryDelayMs: 100000,
  })
  try {
    const ev = events.record('agent_address.download_clicked', {
      page: 'dsh_panel',
      session_id: 'session-1',
      properties: { platform: 'macos', version: '1.0.34', recommended: true, ch: 'dsh_plugin', bad: 'drop' },
    })
    assert.equal(ev.event, 'agent_address.download_clicked')
    assert.equal(ev.page, 'dsh_panel')
    assert.equal(ev.session_id, 'session-1')
    assert.equal(ev.occurred_at, '2026-01-02T03:04:05.000Z')
    assert.equal(ev.app_version, '1.2.3')
    assert.equal(ev.connector_version, '1.2.3')
    assert.equal(ev.anonymous_id, 'install-abc')
    assert.equal(typeof ev.platform, 'string')
    assert.equal(typeof ev.arch, 'string')
    assert.deepEqual(ev.properties, { platform: 'macos', version: '1.0.34', recommended: true, ch: 'dsh_plugin' })
    assert.equal(events.record('not.allowed', { properties: {} }), null)
    assert.equal(store.readJSON('telemetryQueue').length, 1)

    await events.flush()
    assert.equal(posted.length, 1)
    assert.equal(posted[0].length, 1)
    assert.equal(posted[0][0].event, 'agent_address.download_clicked')
    assert.equal(store.readJSON('telemetryQueue'), null)
  } finally {
    events.stop()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('客户端事件：上报失败保留队列，下次成功再发送；过期事件会被清理', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uumit-events-fail-'))
  const store = new Store(join(dir, 'state'))
  let online = false
  const posted = []
  let now = Date.UTC(2026, 0, 2)
  const events = new ClientEvents({
    store,
    version: '1.2.3',
    post: async (batch) => {
      if (!online) throw new Error('offline')
      posted.push(batch)
      return { accepted: batch.length, rejected: [] }
    },
    now: () => now,
    randomUUID: makeIds(),
    flushDelayMs: 100000,
    retryDelayMs: 100000,
  })
  try {
    events.record('ui.action', { page: 'dsh_panel', properties: { page: 'dsh_panel', action: 'download_dialog_open', target: 'promo', ok: true } })
    const failed = await events.flush()
    assert.equal(failed.error, true)
    assert.equal(store.readJSON('telemetryQueue').length, 1)

    online = true
    await events.flush()
    assert.equal(posted.length, 1)
    assert.equal(store.readJSON('telemetryQueue'), null)

    events.record('ui.action', { page: 'dsh_panel', properties: { page: 'dsh_panel', action: 'promo_dismiss', target: 'promo', ok: true } })
    now += 7 * 24 * 60 * 60 * 1000
    await events.flush()
    assert.equal(posted.length, 1, '超过 6 天的待发送事件被清理')
    assert.equal(store.readJSON('telemetryQueue'), null)
  } finally {
    events.stop()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('服务端零确认时用原事件号重试，永久拒收和已确认项不重投', async () => {
  const calls = []
  const events = new ClientEvents({
    post: async (rows) => {
      calls.push(rows.map(r => r.event_id))
      if (calls.length === 1) return { accepted: 1, rejected: [
        { index: 0, reason: 'invalid_dsh_event' }, { index: 2, reason: 'journey_unavailable' },
      ] }
      if (calls.length === 2) return { accepted: 0 }
      return { accepted: rows.length }
    }, flushDelayMs: 60000,
  })
  try {
    for (let n = 0; n < 3; n++) events.record('plugin.started')
    await events.flush()
    await events.flush()
    await events.flush()
    assert.deepEqual(calls[1], [calls[0][2]])
    assert.deepEqual(calls[2], calls[1])
    assert.equal(events.unconfirmed, 0)
    assert.equal(events.queue.length, 0)
  } finally {
    events.stop()
  }
})

test('面板临时拒收索引还原到过滤前的位置，不把旧设备事件带入新会话', async () => {
  const { reportJourney } = await import('../src/control/journey.js')
  const uuid = makeIds()
  const sessionId = uuid()
  const item = {
    event_id: uuid(), session_id: sessionId, page: 'paired', event: 'dsh.action',
    occurred_at: new Date().toISOString(),
    properties: {
      consent: true, page_view_id: uuid(), trace_id: uuid(), action_id: uuid(),
      sequence: 2, action: 'open_remote', stage: 'click', result: 'requested', reason: 'none',
    },
  }
  const agent = {
    events: { sessionId, anonymousId: uuid() }, status: () => ({ device: { device_id: 'one' } }),
    api: { reportEvents: async (rows) => {
      assert.equal(rows.length, 1)
      return { accepted: 0, rejected: [{ index: 0, reason: 'journey_unavailable' }] }
    } },
  }
  const events = [{ ...item, session_id: uuid() }, item]
  assert.deepEqual((await reportJourney(agent, { device_id: 'one', events })).retry, [1])
  assert.deepEqual((await reportJourney(agent, { device_id: 'two', events })).retry, [])
})

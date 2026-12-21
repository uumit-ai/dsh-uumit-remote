import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { satisfiesRange, compareVersions } from '../src/compat/semver.js'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'))

test('兼容声明：engines.dsh 位于顶层且只保留下界，不用“已验证上限”做硬门槛', () => {
  assert.equal(typeof pkg.engines?.dsh, 'string')
  assert.equal(pkg.engines.dsh, '>=0.2.1-rc.2')
  assert.equal(pkg.dsh?.engines, undefined, 'dsh.engines 不是 DSH 读取的字段，不能作为兼容声明来源')
})

test('兼容声明：下界拒绝旧宿主，但不阻挡未验证的新 DSH 版本', () => {
  const range = pkg.engines.dsh
  assert.equal(satisfiesRange('0.2.1-rc.2', range), true)
  assert.equal(satisfiesRange('0.2.1-rc.5', range), true)
  assert.equal(satisfiesRange('0.2.2-rc.1', range), true)
  assert.equal(satisfiesRange('0.3.0-rc.2', range), true)
  // 不设上界：新版本先尝试加载，由稳定壳/能力探测决定是否降级
  assert.equal(satisfiesRange('0.4.0-rc.1', range), true)
  assert.equal(satisfiesRange('0.9.0', range), true)
  assert.equal(satisfiesRange('1.0.0', range), true)
  // 低于最低支持版本仍拒绝
  assert.equal(satisfiesRange('0.2.0', range), false)
  assert.equal(satisfiesRange('0.1.9', range), false)
  assert.equal(satisfiesRange('0.2.1-rc.1', range), false)
})

test('兼容声明：Node 范围覆盖 Web CLI 的 Node 22.19+ 与桌面端内置 Node 24', () => {
  const range = pkg.engines.node
  assert.equal(satisfiesRange('22.19.0', range), true)
  assert.equal(satisfiesRange('22.23.1', range), true)
  assert.equal(satisfiesRange('24.22.3', range), true)
  assert.equal(satisfiesRange('22.18.0', range), false)
  assert.equal(satisfiesRange('23.0.0', range), false)
})

test('SemVer 比较：预发布优先级与稳定版边界', () => {
  assert.equal(compareVersions('0.3.0-rc.2', '0.2.2-rc.1') > 0, true)
  assert.equal(compareVersions('0.3.0-rc.2', '0.3.0') < 0, true)
  assert.equal(compareVersions('0.3.0-rc.2', '0.3.0-rc.10') < 0, true)
  assert.equal(satisfiesRange('0.3.0-rc.2', '>=0.2.1-rc.2 <0.4.0-0'), true)
  assert.equal(satisfiesRange('0.4.0-rc.1', '>=0.2.1-rc.2 <0.4.0-0'), false)
  assert.equal(satisfiesRange('0.3.0', '>=0.2.1-rc.2 <0.4.0-0'), true)
})

test('打包白名单包含运行所需文件', () => {
  for (const f of ['index.js', 'client.js', 'cordis.patch.yml', 'README.md', 'README.en.md', 'CHANGELOG.md', 'COMPATIBILITY.md']) {
    assert.ok(pkg.files.includes(f), `missing ${f}`)
  }
  assert.ok(pkg.files.includes('src/**/*.js'))
  assert.equal(pkg.icon, './assets/icon-180.png')
  assert.ok(pkg.files.includes('assets/icon-180.png'))
})

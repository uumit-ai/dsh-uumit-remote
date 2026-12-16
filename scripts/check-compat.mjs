#!/usr/bin/env node
// 发布前兼容声明检查：确认 engines.dsh 是顶层声明、下界覆盖当前 Web/Desktop 实测版本，且不阻挡未来版本。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { satisfiesRange } from '../src/compat/semver.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

const fail = (msg) => {
  console.error(`check-compat: ${msg}`)
  process.exitCode = 1
}

if (typeof pkg.engines?.dsh !== 'string' || !pkg.engines.dsh.trim()) fail('package.json engines.dsh is required at the top level')
if (pkg.dsh?.engines !== undefined) fail('package.json must not use dsh.engines (DSH reads engines.dsh)')
if (fail) {
  // list below still runs for diagnostics
}
if (pkg.engines?.dsh) {
  for (const v of ['0.2.1-rc.2', '0.2.2-rc.1', '0.2.2-rc.5', '0.3.0-rc.2']) {
    if (!satisfiesRange(v, pkg.engines.dsh)) fail(`engines.dsh does not accept tested host ${v}`)
  }
  for (const v of ['0.2.0', '0.1.9']) {
    if (satisfiesRange(v, pkg.engines.dsh)) fail(`engines.dsh unexpectedly accepts old host ${v}`)
  }
  // 方案约定：不设已验证上限；未来 DSH 版本先尝试加载，由稳定壳/能力探测决定降级。
  for (const v of ['0.4.0-rc.1', '0.9.0']) {
    if (!satisfiesRange(v, pkg.engines.dsh)) fail(`engines.dsh unexpectedly blocks future DSH ${v}`)
  }
}
for (const f of ['index.js', 'client.js', 'cordis.patch.yml', 'README.md', 'README.zh-CN.md', 'COMPATIBILITY.md']) {
  if (!pkg.files?.includes(f)) fail(`package.json files missing ${f}`)
}
if (process.exitCode) process.exit(process.exitCode)
console.log(`check-compat: ok (engines.dsh ${pkg.engines.dsh})`)

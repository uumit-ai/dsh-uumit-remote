// 极简 SemVer 比较与范围判定：只覆盖插件/宿主兼容声明需要的比较器语法。
// DSH 宿主使用 semver.satisfies(runtime, range, { includePrerelease: true })，
// 因此预发布版本参与比较，不额外套用“预发布不匹配稳定范围”的规则。
const VERSION_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

export function parseVersion(raw) {
  const m = VERSION_RE.exec(String(raw || '').trim())
  if (!m) return null
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
  }
}

function comparePre(a, b) {
  if (!a.length && !b.length) return 0
  if (!a.length) return 1
  if (!b.length) return -1
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    const x = a[i]
    const y = b[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (x === y) continue
    const xn = /^\d+$/.test(x)
    const yn = /^\d+$/.test(y)
    if (xn && yn) return Number(x) - Number(y)
    if (xn) return -1
    if (yn) return 1
    return x < y ? -1 : 1
  }
  return 0
}

export function compareVersions(a, b) {
  const x = parseVersion(a)
  const y = parseVersion(b)
  if (!x || !y) throw new Error(`invalid version: ${!x ? a : b}`)
  return x.major - y.major || x.minor - y.minor || x.patch - y.patch || comparePre(x.prerelease, y.prerelease)
}

function testComparator(version, op, target) {
  const c = compareVersions(version, target)
  switch (op) {
    case '>=': return c >= 0
    case '>': return c > 0
    case '<=': return c <= 0
    case '<': return c < 0
    case '=':
    case '':
    case undefined: return c === 0
    default: throw new Error(`unsupported comparator: ${op}`)
  }
}

function expandPart(part) {
  const m = /^(>=|<=|>|<|=|\^|~)?(.+)$/.exec(part)
  if (!m) return null
  const op = m[1] || ''
  const target = m[2]
  if (target === '*' || target === 'x') return []
  const v = parseVersion(target)
  if (!v) return null
  if (op === '^') {
    const upper = v.major > 0
      ? `${v.major + 1}.0.0-0`
      : v.minor > 0
        ? `0.${v.minor + 1}.0-0`
        : `0.0.${v.patch + 1}-0`
    return [[ '>=', target ], [ '<', upper ]]
  }
  if (op === '~') {
    return [[ '>=', target ], [ '<', `${v.major}.${v.minor + 1}.0-0` ]]
  }
  return [[ op, target ]]
}

export function satisfiesRange(version, range) {
  if (!parseVersion(version)) return false
  const sets = String(range || '').split('||').map((s) => s.trim()).filter(Boolean)
  if (sets.length === 0) return false
  return sets.some((set) => {
    const rawParts = set.split(/\s+/).filter(Boolean)
    if (rawParts.length === 0) return false
    for (const raw of rawParts) {
      const expanded = expandPart(raw)
      if (expanded === null) return false
      for (const [op, target] of expanded) {
        if (!testComparator(version, op, target)) return false
      }
    }
    return true
  })
}

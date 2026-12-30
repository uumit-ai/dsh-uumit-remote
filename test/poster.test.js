import { test } from 'node:test'
import assert from 'node:assert/strict'
import { qrMatrix, qrSvgDataUrl } from '../src/share/qr.js'
import { normalizePosterBackgrounds, posterBackgroundIdValid } from '../src/share/poster.js'

test('邀请海报二维码：生成方阵，定位图案与尺寸稳定', () => {
  const matrix = qrMatrix('https://m.uumit.com/join?code=ABC123&invite_code=ABC123')
  assert.ok(matrix.size >= 21 && matrix.size <= 57)
  assert.equal(matrix.rows.length, matrix.size)
  assert.ok(matrix.rows.every((row) => row.length === matrix.size && /^[01]+$/.test(row)))
  // 左上角定位图案：7x7 黑框、白环、3x3 黑心
  assert.equal(matrix.rows[0].slice(0, 7), '1111111')
  assert.equal(matrix.rows[1].slice(0, 7), '1000001')
  assert.equal(matrix.rows[3].slice(0, 7), '1011101')
  // 内容不同，矩阵不同
  assert.notDeepEqual(matrix.rows, qrMatrix('https://m.uumit.com/join?code=ZZZ999').rows)
})

test('地址二维码：直接产出可离线显示的 SVG 数据地址，内容变化时图案同步变化', () => {
  const url = 'https://dsh--my-mac.uumit.cn/?from=remote'
  const matrix = qrMatrix(url)
  const dataUrl = qrSvgDataUrl(url)
  assert.match(dataUrl, /^data:image\/svg\+xml;charset=utf-8,/)
  const svg = decodeURIComponent(dataUrl.slice(dataUrl.indexOf(',') + 1))
  assert.match(svg, new RegExp(`viewBox="0 0 ${matrix.size + 8} ${matrix.size + 8}"`))
  assert.match(svg, /shape-rendering="crispEdges"/)
  assert.match(svg, /fill="#ffffff"/)
  assert.match(svg, /<path d="M[^"]+" fill="#0f172a"\/>/)
  assert.notEqual(qrSvgDataUrl('https://dsh--other.uumit.cn/'), dataUrl)
})

test('背景库归一化：过滤脏数据、排序、默认项回退，且不透传 OSS 直连地址', () => {
  const normalized = normalizePosterBackgrounds({
    default_id: 'missing',
    backgrounds: [
      { id: 'b', url: 'https://oss.example/b.jpg', sort: 2, enabled: true, text_color: 'bad', scrim: 3, glow: 'light' },
      { id: 'a', url: 'https://oss.example/a.jpg', sort: 1, enabled: true },
      { id: 'disabled', url: 'https://oss.example/d.jpg', enabled: false },
      { id: 'bad id', url: 'https://oss.example/x.jpg', enabled: true },
      { id: 'no-url', enabled: true },
      { id: 'a', url: 'https://oss.example/a2.jpg', enabled: true },
      null,
    ],
  })
  assert.deepEqual(normalized.backgrounds.map((b) => b.id), ['a', 'b'])
  assert.equal(normalized.default_id, 'a', 'default_id 不在列表时回退第一项')
  assert.equal(normalized.backgrounds[0].url, undefined)
  assert.equal(normalized.backgrounds[0].text_color, '#FFFFFF')
  assert.equal(normalized.backgrounds[1].text_color, '#FFFFFF')
  assert.equal(normalized.backgrounds[1].scrim, 0.9)
  assert.equal(normalized.backgrounds[1].glow, 'light')
  assert.equal(normalized.backgrounds[0].enabled, true)
  assert.deepEqual(normalizePosterBackgrounds(null), { backgrounds: [], default_id: '' })
  assert.deepEqual(normalizePosterBackgrounds({ backgrounds: 'oops' }), { backgrounds: [], default_id: '' })
  assert.ok(posterBackgroundIdValid('mountain'))
  assert.ok(!posterBackgroundIdValid('../secret'))
  assert.ok(!posterBackgroundIdValid(''))
})

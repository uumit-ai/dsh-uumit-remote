import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
  DOWNLOAD_FALLBACK_URL,
  downloadFilename,
  downloadPlatformFor,
  normalizeDownloadUrls,
  normalizeDownloadVersion,
  streamDownload,
} from '../src/control/download.js'

test('客户端下载：按系统与架构映射推荐平台', () => {
  assert.equal(downloadPlatformFor('darwin', 'arm64'), 'macos')
  assert.equal(downloadPlatformFor('darwin', 'x64'), 'macos_intel')
  assert.equal(downloadPlatformFor('win32', 'x64'), 'windows')
  assert.equal(downloadPlatformFor('win32', 'arm64'), 'windows')
  assert.equal(downloadPlatformFor('linux', 'x64'), 'linux')
  assert.equal(downloadPlatformFor('linux', 'arm64'), 'linux_arm64')
  assert.equal(downloadPlatformFor('darwin', 'ia32'), null)
  assert.equal(downloadPlatformFor('linux', 'ia32'), null)
  assert.equal(downloadPlatformFor('freebsd', 'x64'), null)
})

test('客户端下载：只保留白名单平台的 HTTPS 地址，版本号去掉 v', () => {
  const urls = normalizeDownloadUrls({
    macos: 'https://oss.example/UUMit.dmg',
    macos_intel: 'http://oss.example/not-https.dmg',
    windows: '  https://oss.example/UUMit.exe  ',
    linux: '',
    linux_arm64: 'not a url',
    docker: null,
    unknown: 'https://oss.example/other',
  })
  assert.deepEqual(urls, {
    macos: 'https://oss.example/UUMit.dmg',
    windows: 'https://oss.example/UUMit.exe',
  })
  assert.deepEqual(normalizeDownloadUrls(null), {})
  assert.deepEqual(normalizeDownloadUrls(['https://oss.example/a']), {})
  assert.equal(normalizeDownloadVersion(' v1.0.34 '), '1.0.34')
  assert.equal(normalizeDownloadVersion(null), '')
  assert.equal(downloadFilename('https://oss.example/xx/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg'), 'UUMit-1.0.34-prod-macOS-AppleSilicon.dmg')
  assert.equal(downloadFilename('not a url'), 'UUMit-Client-setup')
})

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))
}

function closeServer(server) {
  return new Promise((resolve) => server.close(() => resolve()))
}

function requestJsonless(port, path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method: 'GET', path }, (res) => {
      const chunks = []
      res.on('data', (d) => chunks.push(d))
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }))
    })
    req.on('error', reject)
    req.end()
  })
}

test('客户端下载：同源流式转发、跟随重定向、保留附件文件名，失败回退网页下载页', async () => {
  const targetCalls = []
  const installer = 'installer-bytes'
  const target = http.createServer((req, res) => {
    targetCalls.push(req.url)
    if (req.url === '/old.dmg') {
      res.writeHead(302, { location: '/files/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg' })
      res.end()
      return
    }
    if (req.url === '/files/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg') {
      res.writeHead(200, { 'content-type': 'application/x-apple-diskimage', 'content-length': String(Buffer.byteLength(installer)) })
      res.end(installer)
      return
    }
    res.writeHead(404)
    res.end('not found')
  })
  const targetPort = await listen(target)
  const targetBase = `http://127.0.0.1:${targetPort}`
  const proxy = http.createServer((req, res) => {
    const url = req.url || '/'
    const opts = { transport: http, allowHttp: true, fallbackUrl: DOWNLOAD_FALLBACK_URL }
    if (url === '/blocked.dmg') {
      streamDownload(`${targetBase}/files/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg`, req, res, { ...opts, allowHttp: false })
      return
    }
    streamDownload(`${targetBase}${url}`, req, res, opts)
  })
  const proxyPort = await listen(proxy)
  try {
    const okRes = await requestJsonless(proxyPort, '/old.dmg')
    assert.equal(okRes.status, 200)
    assert.equal(okRes.body, installer)
    assert.equal(okRes.headers['content-type'], 'application/octet-stream')
    assert.match(okRes.headers['content-disposition'], /^attachment; filename="UUMit-1\.0\.34-prod-macOS-AppleSilicon\.dmg"/)
    assert.match(okRes.headers['content-disposition'], /filename\*=UTF-8''UUMit-1\.0\.34-prod-macOS-AppleSilicon\.dmg/)
    assert.equal(okRes.headers['content-length'], String(Buffer.byteLength(installer)))
    assert.deepEqual(targetCalls, ['/old.dmg', '/files/UUMit-1.0.34-prod-macOS-AppleSilicon.dmg'])

    const missing = await requestJsonless(proxyPort, '/missing.dmg')
    assert.equal(missing.status, 302)
    assert.equal(missing.headers.location, DOWNLOAD_FALLBACK_URL)

    const blocked = await requestJsonless(proxyPort, '/blocked.dmg')
    assert.equal(blocked.status, 302)
    assert.equal(blocked.headers.location, DOWNLOAD_FALLBACK_URL)
  } finally {
    await closeServer(proxy)
    await closeServer(target)
  }
})

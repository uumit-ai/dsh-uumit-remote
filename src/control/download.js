// 电脑客户端安装包：平台识别、公开配置解析与本机同源流式转发。
// 安装包地址只来自平台公开配置，路由不接受客户端传入任意 URL。
import https from 'node:https'

export const DOWNLOAD_PLATFORMS = Object.freeze(['macos', 'macos_intel', 'windows', 'linux', 'linux_arm64', 'docker'])
export const DOWNLOAD_FALLBACK_URL = 'https://uumit.com/download/'
export const DOWNLOAD_CACHE_MS = 5 * 60 * 1000

const MAX_REDIRECTS = 5
const STREAM_TIMEOUT_MS = 60_000

/** 按本机系统与架构选择平台 key；识别不了返回 null（由界面让用户手动选择）。 */
export function downloadPlatformFor(platform = process.platform, arch = process.arch) {
  if (platform === 'darwin') {
    if (arch === 'arm64') return 'macos'
    if (arch === 'x64') return 'macos_intel'
    return null
  }
  if (platform === 'win32') return 'windows'
  if (platform === 'linux') {
    if (arch === 'arm64') return 'linux_arm64'
    if (arch === 'x64') return 'linux'
    return null
  }
  return null
}

/** 只保留白名单平台且为 HTTPS 的安装包地址。 */
export function normalizeDownloadUrls(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const key of DOWNLOAD_PLATFORMS) {
    const value = raw[key]
    if (typeof value !== 'string' || !value.trim()) continue
    try {
      const url = new URL(value.trim())
      if (url.protocol === 'https:') out[key] = url.toString()
    } catch {
      // 非法地址直接跳过，界面按「暂未提供」处理
    }
  }
  return out
}

/** 版本号去掉开头的 v；非法输入返回空字符串。 */
export function normalizeDownloadVersion(raw) {
  return typeof raw === 'string' ? raw.trim().replace(/^v/i, '') : ''
}

/** 从 URL 最后一段取文件名，去掉换行、引号与路径分隔符，避免响应头注入。 */
export function downloadFilename(rawUrl) {
  try {
    const url = new URL(rawUrl)
    const name = decodeURIComponent(url.pathname.split('/').pop() || '')
    const safe = name.replace(/[\r\n"\\/]/g, '').trim()
    return safe || 'UUMit-Client-setup'
  } catch {
    return 'UUMit-Client-setup'
  }
}

/**
 * 把平台配置的安装包流式转发给本机浏览器。
 * 上游失败且尚未发送响应头时跳回网页下载页，避免用户看到本地错误 JSON。
 * @returns {Promise<{ok: boolean, redirected?: boolean}>}
 */
export function streamDownload(rawUrl, req, res, opts = {}) {
  const log = opts.log || {}
  const transport = opts.transport || https
  const allowHttp = opts.allowHttp === true
  const fallbackUrl = typeof opts.fallbackUrl === 'string' && /^https:\/\//.test(opts.fallbackUrl) ? opts.fallbackUrl : DOWNLOAD_FALLBACK_URL
  const urlAllowed = (u) => u.protocol === 'https:' || (allowHttp && u.protocol === 'http:')

  return new Promise((resolve) => {
    let settled = false
    let currentReq = null
    const finish = (result) => {
      if (settled) return
      settled = true
      resolve(result)
    }
    const redirectToFallback = () => {
      if (settled) return
      if (res.headersSent) {
        try {
          res.destroy()
        } catch {
          // 已断开
        }
        return finish({ ok: false })
      }
      try {
        res.writeHead(302, { location: fallbackUrl, 'cache-control': 'no-store' })
        res.end()
        finish({ ok: false, redirected: true })
      } catch {
        finish({ ok: false })
      }
    }

    let initial
    try {
      initial = new URL(rawUrl)
    } catch {
      redirectToFallback()
      return
    }
    if (!urlAllowed(initial)) {
      redirectToFallback()
      return
    }

    // 客户端取消下载或连接断开时中止上游请求，避免继续占用带宽
    res.on('close', () => {
      if (!res.writableEnded) {
        try {
          currentReq?.destroy()
        } catch {
          // 已结束
        }
        finish({ ok: false })
      }
    })

    const request = (target, redirects) => {
      if (settled) return
      const clientReq = transport.request(
        target,
        {
          method: 'GET',
          headers: {
            accept: 'application/octet-stream',
            'user-agent': opts.userAgent || 'uumit-dsh-remote',
          },
        },
        (upstream) => {
          const status = upstream.statusCode || 0
          if (status >= 300 && status < 400 && upstream.headers.location) {
            upstream.resume()
            if (redirects >= MAX_REDIRECTS) return redirectToFallback()
            try {
              const next = new URL(upstream.headers.location, target)
              if (!urlAllowed(next)) return redirectToFallback()
              return request(next, redirects + 1)
            } catch {
              return redirectToFallback()
            }
          }
          if (status < 200 || status >= 300) {
            upstream.resume()
            log.warn?.(`client download upstream http ${status}`)
            return redirectToFallback()
          }
          if (settled || res.headersSent) {
            upstream.resume()
            return
          }
          // 文件名取重定向后的最终地址，避免 302 的旧路径成为下载文件名
          const filename = downloadFilename(String(target))
          const asciiName = filename.replace(/[^A-Za-z0-9._-]/g, '_') || 'UUMit-Client-setup'
          const headers = {
            'content-type': 'application/octet-stream',
            'content-disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
          }
          const length = upstream.headers['content-length']
          if (length && /^\d+$/.test(String(length))) headers['content-length'] = String(length)
          res.writeHead(200, headers)
          upstream.on('error', (err) => {
            log.warn?.(`client download stream failed: ${err && err.message}`)
            try {
              res.destroy()
            } catch {
              // 已断开
            }
            finish({ ok: false })
          })
          // 以响应写完（数据全部刷给浏览器）作为完成，比上游结束更贴近真实下载完成
          res.once('finish', () => finish({ ok: true }))
          upstream.pipe(res)
        },
      )
      currentReq = clientReq
      clientReq.setTimeout(STREAM_TIMEOUT_MS, () => {
        clientReq.destroy(new Error('client download timed out'))
      })
      clientReq.on('error', (err) => {
        if (settled) return
        log.warn?.(`client download request failed: ${err && err.message}`)
        redirectToFallback()
      })
      clientReq.end()
    }

    request(initial, 0)
  })
}

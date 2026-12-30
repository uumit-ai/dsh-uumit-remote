// DSH 需要服务端签发的分享 ID 与渠道。旧服务返回的普通邀请仍只保留邀请码。
// 仅处理 /join 落地页链接；其他路径原样返回，避免破坏未知链接语义。

export function simplifyInviteUrl(inviteUrl, code) {
  const raw = String(inviteUrl || '').trim()
  if (!raw) return ''
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return raw
  }
  if (!/\/join\/?$/.test(parsed.pathname)) return raw
  const inviteCode = String(code || '').trim() || String(parsed.searchParams.get('code') || '').trim()
  if (!inviteCode) return raw
  const params = new URLSearchParams({ code: inviteCode })
  const channel = parsed.searchParams.get('channel') || parsed.searchParams.get('ch')
  const sid = parsed.searchParams.get('share_id') || parsed.searchParams.get('sid')
  if (channel === 'dsh' && sid) {
    params.set('ch', 'dsh')
    params.set('sid', sid)
    params.set('intent', 'register')
  }
  return `${parsed.origin}${parsed.pathname}?${params.toString().replace(/\+/g, '%20')}`
}

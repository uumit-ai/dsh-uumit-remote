// 邀请链接精简：只保留邀请码，去掉 sid / channel / share_id 等归因参数。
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
  return `${parsed.origin}${parsed.pathname}?code=${encodeURIComponent(inviteCode)}`
}

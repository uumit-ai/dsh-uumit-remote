import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simplifyInviteUrl } from '../src/share/invite.js'

test('邀请链接精简：/join 只保留 code 参数，去掉 sid / channel 等归因参数', () => {
  assert.equal(
    simplifyInviteUrl('https://m.uumit.com/join?code=UU-WFH06T&sid=sh_abc&channel=connector&invite_code=UU-WFH06T', 'UU-WFH06T'),
    'https://m.uumit.com/join?code=UU-WFH06T',
  )
  // 后端没给 code 时退回链接里的 code
  assert.equal(
    simplifyInviteUrl('https://m.uumit.ai/join?code=ABC-123&sid=x&foo=bar'),
    'https://m.uumit.ai/join?code=ABC-123',
  )
  // 显式 code 优先
  assert.equal(simplifyInviteUrl('https://m.uumit.com/join?sid=x', 'XYZ 1'), 'https://m.uumit.com/join?code=XYZ%201')
  // 其他路径 / 非法输入原样返回，避免误伤
  assert.equal(simplifyInviteUrl('https://m.uumit.com/address/invite?t=abc', 'ABC'), 'https://m.uumit.com/address/invite?t=abc')
  assert.equal(simplifyInviteUrl('not a url', 'ABC'), 'not a url')
  assert.equal(simplifyInviteUrl('', 'ABC'), '')
  assert.equal(simplifyInviteUrl('https://m.uumit.com/join?sid=x'), 'https://m.uumit.com/join?sid=x')
})

test('DSH 海报与复制链接保留渠道和分享 ID，精简后再次处理不变', () => {
  const url = simplifyInviteUrl('https://m.uumit.com/join?code=UU-1&share_id=sh_1&channel=dsh&extra=abc')
  assert.equal(url, 'https://m.uumit.com/join?code=UU-1&ch=dsh&sid=sh_1&intent=register')
  assert.equal(simplifyInviteUrl(url), url)
})

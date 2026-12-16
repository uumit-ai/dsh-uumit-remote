// 运行时能力探测：判断当前 DSH 是否还提供插件启动所需的宿主接口。
// 探测只读取函数是否存在，不主动调用可能依赖 Cordis 注入上下文的宿主方法。
function isFn(obj, name) {
  try {
    return typeof obj?.[name] === 'function'
  } catch {
    return false
  }
}

function hasValue(obj, name) {
  try {
    return obj?.[name] != null
  } catch {
    return false
  }
}

/**
 * @param {object} ctx Cordis 插件上下文
 * @returns {{level: 'ok'|'degraded', missing: string[], present: string[]}}
 */
export function probeCapabilities(ctx) {
  const present = []
  const missing = []
  const check = (name, ok, required = true) => {
    if (ok) present.push(name)
    else if (required) missing.push(name)
  }

  const webServer = ctx?.webServer
  const connection = ctx?.connection
  const hasAdmit = isFn(connection, 'admit')
  const hasRejection = isFn(connection, 'requestRejection')
  const hasAuthUrl = isFn(connection, 'authenticatedUrl')
  const hasEmit = isFn(ctx, 'emit')

  check('webServer.getOrigin', isFn(webServer, 'getOrigin'))
  check('webServer.register', isFn(webServer, 'register'))
  check('connection', hasValue(ctx, 'connection'))
  check('connection.auth', hasAdmit || hasRejection || hasAuthUrl)
  check('connection.entryUrl', hasAuthUrl || (hasEmit && !!webServer))

  // 非必需能力：缺失时只记录，不阻止插件启动。
  check('connection.admit', hasAdmit, false)
  check('connection.requestRejection', hasRejection, false)
  check('connection.authenticatedUrl', hasAuthUrl, false)
  check('webserver/entry-url', hasEmit, false)
  check('ctx.inject', isFn(ctx, 'inject'), false)
  check('ctx.get', isFn(ctx, 'get'), false)
  check('ctx.provide', isFn(ctx, 'provide'), false)
  check('ctx.on', isFn(ctx, 'on'), false)
  check('tools', hasValue(ctx, 'tools'), false)

  return { level: missing.length ? 'degraded' : 'ok', missing, present }
}

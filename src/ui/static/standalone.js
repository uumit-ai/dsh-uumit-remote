// 独立兜底页：复用 DSH 浏览器端的 client.js。这里没有 DSH 的模块加载器，用一个最小垫片接住工厂，只挂管理界面。
;(function () {
  'use strict'
  // 深色模式沿用 DSH 的 body 标记，样式与 DSH 页面内的面板共用一份
  var dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
  function applyTheme() {
    if (dark && dark.matches) document.body.setAttribute('data-ds-dark-theme', '')
    else document.body.removeAttribute('data-ds-dark-theme')
  }
  applyTheme()
  if (dark && dark.addEventListener) dark.addEventListener('change', applyTheme)

  window.__ModuleLoader__ = {
    load: function (entry) {
      var mod = entry.factory(function (name) {
        throw new Error('module ' + name + ' is not available on the standalone page')
      })
      // 兜底页没有 DSH 的 ctx.locale，按浏览器语言自动选择中英文并同步页面标题与说明
      var i18n = typeof mod.createStandaloneI18n === 'function' ? mod.createStandaloneI18n() : null
      if (i18n) {
        document.documentElement.lang = i18n.htmlLang
        document.title = i18n.t('standalone.pageTitle')
        var nodes = document.querySelectorAll('[data-i18n]')
        for (var i = 0; i < nodes.length; i++) {
          var key = nodes[i].getAttribute('data-i18n')
          if (key) nodes[i].textContent = i18n.t(key)
        }
      }
      mod.mountManager(document.getElementById('view'), i18n ? { i18n: i18n } : undefined)
    },
  }
})()

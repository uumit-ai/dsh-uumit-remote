// UUMit 远程访问 · DSH 浏览器端（dsh.client）。手写的加载器工厂格式，不需要构建：
// 外层 window.__ModuleLoader__.load({ id, factory })，react / react-dom 由 DSH 页面经 require 提供。
// 入口注册到侧栏底部 sidebar.footer.action（设置按钮旁），点击在 DSH 页面内弹出管理面板，不另开窗口。
// 管理面板是原生 DOM（mountManager），独立兜底页 /uumit-remote/ 复用同一份代码。
window.__ModuleLoader__.load({
  id: 'dsh-uumit-remote',
  factory: (require) => {
    'use strict'
    var module = { exports: {} }

    var API = '/uumit-remote/api'
    var STYLE_ID = 'uumit-remote-style'

    var LIGHT = '--urm-line:#e6eaf0;--urm-card:#fbfcfe;--urm-surface:var(--dsw-alias-bg-layer-2,#fff);--urm-accent:#2563eb;--urm-accent-fill:#2563eb;--urm-accent-soft:#eff5ff;--urm-accent-line:#c7d9fd;--urm-title:#1e3a8a;--urm-ok:#16a34a;--urm-ok-soft:#e7f7ed;--urm-warn:#b45309;--urm-warn-soft:#fff6e5;--urm-bad:#dc2626;--urm-bad-fill:#dc2626;--urm-bad-soft:#fff5f5;--urm-bad-line:#fad4d4;--urm-hover:rgba(15,23,42,.04);--urm-radio-dot:#fff'
    var DARK = '--urm-line:rgba(255,255,255,.1);--urm-card:rgba(255,255,255,.03);--urm-accent:#60a5fa;--urm-accent-fill:#3b82f6;--urm-accent-soft:rgba(96,165,250,.12);--urm-accent-line:rgba(96,165,250,.45);--urm-title:#93c5fd;--urm-ok:#4ade80;--urm-ok-soft:rgba(74,222,128,.12);--urm-warn:#fbbf24;--urm-warn-soft:rgba(251,191,36,.1);--urm-bad:#f87171;--urm-bad-fill:#ef4444;--urm-bad-soft:rgba(248,113,113,.07);--urm-bad-line:rgba(248,113,113,.3);--urm-hover:rgba(255,255,255,.06);--urm-radio-dot:var(--dsw-alias-bg-layer-2,#1b1f27)'

    var CSS = [
      // 颜色变量：文字沿用 DSH 的语义变量；品牌蓝、状态色是 UUMit 自己的，深色模式跟随 DSH 的 body[data-ds-dark-theme]
      '.urm,.urm-panel,.urm-standalone{--urm-fg:var(--dsw-alias-label-primary,#1f2328);--urm-muted:var(--dsw-alias-label-secondary,#667085);--urm-faint:var(--dsw-alias-label-tertiary,#98a2b3);' + LIGHT + '}',
      'body[data-ds-dark-theme] .urm,body[data-ds-dark-theme] .urm-panel,body[data-ds-dark-theme] .urm-standalone{' + DARK + '}',
      '.urm{color:var(--urm-fg);font-size:14px;line-height:22px;position:relative}',
      '.urm *{box-sizing:border-box}',
      '.urm p{margin:0}',
      '.urm .urm-muted{color:var(--urm-muted);font-size:13px;line-height:20px}',
      '.urm .urm-card{background:var(--urm-card);border:1px solid var(--urm-line);border-radius:16px;padding:20px 24px;margin-top:18px}',
      '.urm .urm-card:first-child{margin-top:0}',
      '.urm .urm-card h2{font-size:16px;font-weight:600;line-height:24px;margin:0}',
      '.urm .urm-card h2+.urm-muted{margin-top:2px}',
      '.urm h3{font-size:13px;font-weight:600;line-height:20px;margin:18px 0 8px}',
      '.urm .urm-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
      '.urm .urm-mt{margin-top:14px}',
      '.urm .urm-spread{display:flex;justify-content:space-between;align-items:center;gap:12px}',
      // 按钮：描边（刷新、复制）、品牌蓝实心、危险红实心
      '.urm .urm-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border:1px solid var(--urm-line);border-radius:10px;background-color:var(--urm-surface);color:var(--urm-fg);font:inherit;font-size:13px;font-weight:500;line-height:1;cursor:pointer;text-decoration:none;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,opacity 120ms ease}',
      '.urm .urm-btn:hover:not(:disabled){background-image:linear-gradient(var(--urm-hover),var(--urm-hover));border-color:var(--urm-accent-line)}',
      '.urm .urm-btn:focus-visible,.urm .urm-tier:focus-within{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-btn svg{flex:none}',
      '.urm .urm-btn .urm-ico-accent{color:var(--urm-accent)}',
      '.urm .urm-btn.urm-copied{color:var(--urm-ok)}',
      '.urm .urm-btn.urm-primary{background-color:var(--urm-accent-fill);border-color:transparent;color:#fff}',
      '.urm .urm-btn.urm-danger-fill{background-color:var(--urm-bad-fill);border-color:transparent;color:#fff}',
      '.urm .urm-btn.urm-primary:hover:not(:disabled),.urm .urm-btn.urm-danger-fill:hover:not(:disabled){background-image:linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.1));border-color:transparent}',
      '.urm .urm-btn.urm-lg{height:40px;padding:0 24px;border-radius:999px;font-size:14px}',
      '.urm .urm-btn.urm-danger{color:var(--urm-bad)}',
      '.urm .urm-btn:disabled{opacity:.5;cursor:default}',
      '.urm .urm-link{color:inherit;text-decoration:none;word-break:break-all}',
      '.urm .urm-link:hover{color:var(--urm-accent);text-decoration:underline;text-underline-offset:3px}',
      // 状态胶囊与圆点
      '.urm .urm-pill{display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:500;background:var(--urm-hover);color:var(--urm-muted)}',
      '.urm .urm-pill.ok{background:var(--urm-ok-soft);color:var(--urm-ok)}.urm .urm-pill.warn{background:var(--urm-warn-soft);color:var(--urm-warn)}.urm .urm-pill.bad{background:var(--urm-bad-soft);color:var(--urm-bad)}',
      '.urm .urm-dot{display:inline-block;flex:none;width:8px;height:8px;border-radius:50%;background:var(--urm-faint)}',
      '.urm .urm-dot.ok{background:var(--urm-ok)}.urm .urm-dot.warn{background:var(--urm-warn)}.urm .urm-dot.bad{background:var(--urm-bad)}',
      // 电脑信息：左侧图标块，右侧名称与地址、通道、应用网址
      '.urm .urm-device{display:grid;grid-template-columns:56px minmax(0,1fr);column-gap:20px;margin-top:14px}',
      '.urm .urm-device-flush{margin-top:0}',
      '.urm .urm-tile{width:56px;height:56px;border-radius:14px;background:var(--urm-accent-soft);color:var(--urm-accent);display:flex;align-items:center;justify-content:center}',
      '.urm .urm-cap{color:var(--urm-muted);font-size:13px;line-height:20px}',
      '.urm .urm-name{font-size:16px;font-weight:600;line-height:24px;margin-top:2px;word-break:break-all}',
      // 已连接卡片：头部一行（图标、名称、状态、刷新），主体是应用网址，其余收进「更多连接信息」
      '.urm .urm-head-row{display:flex;align-items:center;gap:14px}',
      '.urm .urm-tile.urm-tile-sm{width:44px;height:44px;border-radius:12px}',
      '.urm .urm-head-text{flex:1;min-width:0}',
      '.urm .urm-title{font-size:16px;font-weight:600;line-height:24px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-status{display:flex;align-items:center;gap:6px;margin-top:1px;min-width:0;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-status>b{font-weight:500;color:var(--urm-fg)}',
      '.urm .urm-status>b.ok{color:var(--urm-ok)}.urm .urm-status>b.warn{color:var(--urm-warn)}.urm .urm-status>b.bad{color:var(--urm-bad)}',
      '.urm .urm-status>span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '.urm .urm-btn.urm-icon-btn{width:32px;padding:0}',
      '.urm .urm-field-label{margin:18px 0 8px;font-size:13px;line-height:20px;color:var(--urm-muted)}',
      '.urm .urm-linkbox{display:flex;align-items:center;gap:2px;padding:4px 6px 4px 14px;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-linkbox .urm-link{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal;font:500 14px/22px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace)}',
      '.urm .urm-linkbox .urm-btn{height:34px;padding:0 10px;background-color:transparent;border-color:transparent;color:var(--urm-fg);font-size:12.5px}',
      '.urm .urm-linkbox .urm-btn:hover:not(:disabled){background-image:linear-gradient(var(--urm-hover),var(--urm-hover));border-color:transparent}',
      '.urm .urm-linkbox .urm-link-open{border-left:1px solid var(--urm-line);border-radius:0 8px 8px 0;padding-left:12px}',
      '.urm .urm-hint{margin-top:8px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-hint.warn{color:var(--urm-warn)}',
      '.urm .urm-more{margin-top:14px}',
      '.urm .urm-more>summary{display:inline-flex;align-items:center;gap:6px;list-style:none;cursor:pointer;user-select:none;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-more>summary::-webkit-details-marker{display:none}',
      '.urm .urm-more>summary::before{content:"";width:5px;height:5px;margin:0 2px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);transition:transform 120ms ease}',
      '.urm .urm-more[open]>summary::before{transform:rotate(45deg)}',
      '.urm .urm-more>summary:hover{color:var(--urm-fg)}',
      '.urm .urm-more-body{margin-top:8px;padding:2px 4px 2px 12px;border-radius:12px;background:var(--urm-hover)}',
      '.urm .more-sub{margin-top:14px;padding-top:12px;border-top:1px solid var(--urm-line)}',
      '.urm .more-sub>h3:first-child{margin-top:0}',
      '.urm .more-sub .urm-tiers{margin-top:10px}', 
      '.urm .urm-mini-row{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:center;column-gap:8px;min-height:36px;font-size:12.5px}',
      '.urm .urm-mini-row>span:first-child{color:var(--urm-muted)}',
      '.urm .urm-mini-row .urm-link{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;word-break:normal}',
      '.urm .urm-mini-row .urm-btn{height:28px;width:28px;padding:0;background-color:transparent;border-color:transparent}',
      '.urm .urm-refresh-btn{height:34px;padding:0 14px;border-radius:10px;font-weight:500}',
      '.urm .urm-actions-section{margin-top:20px}',
      '.urm .urm-section-title{margin:0 0 10px;font-size:15px;font-weight:600;line-height:22px;color:var(--urm-fg)}',
      '.urm .urm-actions-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}',
      '.urm .urm-action-card{display:flex;align-items:center;gap:12px;min-width:0;width:100%;padding:14px 16px;border:1px solid var(--urm-line);border-radius:14px;background:var(--urm-surface);color:var(--urm-fg);font:inherit;text-align:left;text-decoration:none;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease,box-shadow 120ms ease}',
      '.urm .urm-action-card:hover{border-color:var(--urm-accent-line);background-color:var(--urm-card);box-shadow:0 2px 8px rgba(15,23,42,.04)}',
      '.urm .urm-action-card:focus-visible{outline:2px solid var(--urm-accent);outline-offset:2px}',
      '.urm .urm-action-card:disabled,.urm .urm-action-card.is-disabled{opacity:.5;cursor:default;pointer-events:none}',
      '.urm .urm-action-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;color:var(--urm-accent)}',
      '.urm .urm-action-text{display:flex;flex-direction:column;min-width:0;gap:2px}',
      '.urm .urm-action-text b{font-size:13px;font-weight:600;line-height:20px;color:var(--urm-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-action-text span{font-size:12px;line-height:18px;color:var(--urm-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm .urm-info-banner{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:18px;padding:14px 18px;border:1px solid var(--urm-accent-line);border-radius:14px;background:var(--urm-accent-soft)}',
      '.urm .urm-info-main{display:flex;align-items:flex-start;gap:10px;flex:1 1 360px;min-width:0}',
      '.urm .urm-info-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;margin-top:1px;color:var(--urm-accent)}',
      '.urm .urm-info-title{margin:0;font-size:14px;font-weight:600;line-height:22px;color:var(--urm-accent)}',
      '.urm .urm-info-desc{margin:2px 0 0;font-size:13px;line-height:20px;color:var(--urm-fg)}',
      '.urm .urm-info-action{flex:none;height:36px;padding:0 18px;border-color:var(--urm-accent-line);color:var(--urm-accent);background:var(--urm-surface);font-weight:500}',
      '.urm .urm-info-action:hover:not(:disabled){background-color:var(--urm-surface);border-color:var(--urm-accent)}',
      // 选项卡片（保留样式）
      '.urm .urm-tiers{display:grid;gap:10px;margin-top:14px}',
      '.urm .urm-tier{position:relative;display:flex;gap:14px;align-items:center;border:1px solid var(--urm-line);border-radius:14px;padding:12px 16px;background:var(--urm-surface);cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}',
      '.urm .urm-tier:hover{border-color:var(--urm-accent-line)}',
      '.urm .urm-tier.on{background:var(--urm-accent-soft);border-color:var(--urm-accent-line)}',
      '.urm .urm-tier input{position:absolute;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}',
      '.urm .urm-radio{flex:none;width:18px;height:18px;border-radius:50%;border:1.5px solid var(--urm-faint);background:var(--urm-surface);transition:border 120ms ease}',
      '.urm .urm-tier.on .urm-radio{border:5px solid var(--urm-accent);background:var(--urm-radio-dot)}',
      '.urm .urm-tier-text{min-width:0}',
      '.urm .urm-tier b{display:block;font-size:14px;font-weight:500;line-height:22px}',
      '.urm .urm-tier small{display:block;margin-top:1px;color:var(--urm-muted);font-size:12.5px;line-height:18px}',
      '.urm .urm-tier[data-disabled]{cursor:default;opacity:.6}',
      // 断开：浅红卡片
      '.urm .urm-card.urm-danger-card{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:var(--urm-bad-soft);border-color:var(--urm-bad-line)}',
      '.urm .urm-danger-card h2{color:var(--urm-bad)}',
      '.urm .urm-danger-card .urm-danger-text{flex:1 1 260px;min-width:0}',
      '.urm .urm-code-label{margin:16px 0 6px;font-size:12.5px;line-height:18px;color:var(--urm-muted)}',
      '.urm .urm-code{font:700 30px/1.2 var(--dsw-font-mono,ui-monospace,Menlo,monospace);letter-spacing:.18em;text-align:center;color:var(--urm-title);background:var(--urm-accent-soft);border-radius:12px;padding:14px;font-variant-numeric:tabular-nums}',
      '.urm .urm-code-sep{margin:0 .04em 0 -.06em;color:var(--urm-faint);font-weight:500;user-select:none}',
      '.urm .urm-code+.urm-hint{margin:8px 0 16px}',
      '.urm .qr-layout{display:grid;grid-template-columns:196px minmax(0,1fr);gap:24px;align-items:center;margin-top:16px}',
      '.urm .qr-frame{width:196px;height:196px;padding:10px;border:1px solid var(--urm-line);border-radius:16px;background:#fff;box-shadow:0 4px 14px rgba(15,23,42,.06)}',
      '.urm .qr-frame img{width:100%;height:100%;display:block;border-radius:8px}',
      '.urm .qr-side{min-width:0}',
      '.urm .urm-code.qr-code{font-size:26px;letter-spacing:.2em;padding:11px 12px}',
      '.urm .qr-code+.urm-hint{margin:6px 0 0}',
      '.urm .qr-empty{display:flex;align-items:center;justify-content:center;text-align:center;height:100%}',
      '@media (max-width:520px){.urm .qr-layout{grid-template-columns:1fr;justify-items:center;text-align:center}.urm .qr-side{display:flex;flex-direction:column;align-items:center}}',
      '.urm input[type=text],.urm input[type=tel],.urm input[type=number]{height:32px;font:inherit;font-size:13px;color:var(--urm-fg);background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:10px;padding:0 10px;outline:none}',
      '.urm input[type=text]:focus,.urm input[type=tel]:focus,.urm input[type=number]:focus{border-color:var(--urm-accent)}',
      '.urm input[type=number]{width:4.5em}',
      '.urm .urm-list{list-style:none;padding:0;margin:0;border:1px solid var(--urm-line);border-radius:12px;background:var(--urm-surface)}',
      '.urm .urm-list li{display:flex;justify-content:space-between;gap:12px;padding:8px 12px;border-top:1px solid var(--urm-line);align-items:center;flex-wrap:wrap;font-size:13px}',
      '.urm .urm-list li:first-child{border-top:none}',
      '.urm .urm-notice{border-radius:12px;padding:10px 14px;margin:0 0 16px;font-size:13px;line-height:20px;background:var(--urm-accent-soft);color:var(--urm-fg);word-break:break-all}',
      '.urm .urm-card .urm-notice{margin:14px 0 0}',
      '.urm .urm-notice.bad{background:var(--urm-bad-soft);color:var(--urm-bad)}.urm .urm-notice.warn{background:var(--urm-warn-soft);color:var(--urm-warn)}.urm .urm-notice.ok{background:var(--urm-ok-soft);color:var(--urm-ok)}',
      '.urm .urm-foot{display:flex;align-items:center;justify-content:space-between;gap:10px 24px;flex-wrap:wrap;margin:20px -36px 0;padding:14px 36px 0;border-top:1px solid var(--urm-line);color:var(--urm-muted);font-size:12px;line-height:18px}',
      '.urm .urm-foot-meta{white-space:normal;word-break:break-word}',
      '.urm .urm-foot-links{display:flex;align-items:center;flex-wrap:wrap;gap:6px 18px}',
      '.urm .urm-foot-link{display:inline-flex;align-items:center;gap:4px;color:var(--urm-accent);text-decoration:none;white-space:nowrap}',
      '.urm .urm-foot-link:hover{text-decoration:underline;text-underline-offset:3px}',
      '.urm .urm-banner{border:1px solid var(--urm-line);border-radius:14px;padding:14px 16px;margin:0 0 16px;background:var(--urm-surface);font-size:13px;line-height:20px;word-break:break-word}',
      '.urm .urm-banner.info{border-color:var(--urm-accent-line);background:var(--urm-accent-soft)}',
      '.urm .urm-banner.warn{border-color:var(--urm-warn);background:var(--urm-warn-soft)}',
      '.urm .urm-banner.bad{border-color:var(--urm-bad-line);background:var(--urm-bad-soft)}',
      '.urm .urm-banner h2{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;line-height:22px;margin:0 0 4px}',
      '.urm .urm-banner p{margin:0 0 6px}',
      '.urm .urm-banner .urm-muted{color:var(--urm-muted);font-size:12.5px;line-height:18px}',
      '.urm .urm-banner .urm-row{margin-top:10px}',
      '.urm .urm-banner code{font-family:var(--dsw-font-mono,ui-monospace,Menlo,monospace);font-size:12px}',
      '.urm .urm-banner .urm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}',
      '.urm .urm-update-banner{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;padding:10px 12px;margin:0 0 12px;border-radius:12px}',
      '.urm .urm-update-main{display:flex;align-items:flex-start;gap:8px;flex:1 1 320px;min-width:0}',
      '.urm .urm-update-icon{flex:none;display:inline-flex;margin-top:1px;color:var(--urm-accent)}',
      '.urm .urm-update-banner.bad .urm-update-icon{color:var(--urm-bad)}',
      '.urm .urm-update-copy{min-width:0}',
      '.urm .urm-update-title{font-size:13px;font-weight:600;line-height:19px;color:var(--urm-fg)}',
      '.urm .urm-update-meta{margin-top:1px;font-size:12px;line-height:17px;color:var(--urm-muted);word-break:break-word}',
      '.urm .urm-update-meta code{font-family:var(--dsw-font-mono,ui-monospace,Menlo,monospace);font-size:11.5px}',
      '.urm .urm-update-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}',
      '.urm .urm-update-actions .urm-btn{height:28px;padding:0 10px;border-radius:8px;font-size:12px;gap:4px}',
      '.urm .urm-update-actions .urm-btn svg{width:13px;height:13px}',
      '.urm .urm-guide{border-color:var(--urm-accent-line);background:var(--urm-accent-soft)}',
      '.urm .urm-guide h2{margin-top:6px}',
      '.urm .urm-guide-steps{margin:10px 0 0;padding-left:20px;color:var(--urm-fg);font-size:13px;line-height:22px}',
      '.urm .urm-guide-steps li+li{margin-top:4px}',
      '.urm .urm-guide-steps b{font-weight:600}',
      '.urm .urm-guide .urm-pill{height:24px;padding:0 10px;font-size:12px;background:var(--urm-surface);color:var(--urm-accent)}',
      '.urm .urm-confirm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.25));border-radius:16px;z-index:2}',
      '.urm .urm-confirm-box{background:var(--urm-surface);border:1px solid var(--urm-line);border-radius:16px;box-shadow:var(--dsw-shadow-lv3,0 8px 24px rgba(0,0,0,.18));padding:20px 22px;max-width:380px;margin:16px}',
      '.urm .urm-confirm-box h2{font-size:16px;font-weight:600;margin:0 0 6px}',
      '.urm .urm-confirm-box .urm-row{justify-content:flex-end}',
      '.urm [hidden]{display:none!important}',
      // DSH 全局把圆角画成超椭圆（corner-shape），圆点、单选圈、胶囊按钮要和 DSH 自己的圆形控件一样改回正圆
      '.urm .urm-radio,.urm .urm-dot,.urm .urm-pill,.urm .urm-btn.urm-lg,.urm-trigger,.urm-trigger .urm-badge,.urm-close{corner-shape:round}',
      '@media (max-width:520px){.urm .urm-device{grid-template-columns:44px minmax(0,1fr);column-gap:14px}.urm .urm-tile{width:44px;height:44px;border-radius:12px}.urm .urm-card{padding:16px}}',
      // 侧栏入口与弹窗外壳（与参考插件和官方设置弹窗同一套几何与变量）
      '.urm-trigger{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border:none;border-radius:50%;padding:0;background:transparent;color:var(--dsw-alias-label-secondary,#656d76);cursor:pointer;transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease}',
      '.urm-trigger[data-wide=wide]{flex:1 1 auto;justify-content:flex-start;width:auto;min-width:0;border-radius:999px;gap:8px;padding:0 10px;color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}',
      '.urm-trigger:active{background:var(--dsw-alias-interactive-bg-active,rgba(0,0,0,.08))}',
      '.urm-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2,#fff),0 0 0 4px var(--dsw-alias-brand-primary,#0969da)}',
      '.urm-trigger .urm-badge{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-success-primary,#1a7f37);box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa)}',
      '.urm-trigger .urm-badge.warn{background:var(--dsw-alias-state-warn-primary,#d97706)}',
      '.urm-trigger .urm-badge.update,.urm-trigger .urm-badge.bad{top:-2px;right:-4px;width:auto;height:16px;padding:0 5px;display:inline-flex;align-items:center;border-radius:999px;background:var(--dsw-alias-state-error-primary,#dc2626);color:#fff;font-size:10px;font-weight:600;line-height:16px;white-space:nowrap;box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1,#f6f8fa);pointer-events:none}',
      '.urm-trigger[data-wide=wide] .urm-badge{left:21px;right:auto;top:8px}',
      '.urm-trigger[data-wide=wide] .urm-badge.update,.urm-trigger[data-wide=wide] .urm-badge.bad{left:auto;right:4px;top:3px;width:auto;height:16px;padding:0 5px;font-size:10px;line-height:16px;box-shadow:none}',
      '.urm-trigger .urm-label{font-size:14px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.urm-overlay{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center}',
      '.urm-mask{position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.3));backdrop-filter:var(--dsw-mask-blur,none)}',
      '.urm-panel{position:relative;z-index:1;display:flex;flex-direction:column;width:840px;max-width:calc(100vw - 48px);max-height:calc(100vh - 48px);border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:var(--dsw-shadow-lv3,0 16px 40px rgba(15,23,42,.18));color:var(--urm-fg)}',
      '.urm-head{display:flex;align-items:flex-start;gap:12px;padding:30px 36px 20px}',
      '.urm-titles{flex:1;min-width:0}',
      '.urm-head h1,.urm-standalone h1{margin:0;font-size:26px;font-weight:700;line-height:34px;letter-spacing:-.01em;color:var(--urm-title)}',
      '.urm-head p,.urm-standalone .sub{margin:4px 0 0;color:var(--urm-muted);font-size:14px;line-height:22px;font-weight:400}',
      '.urm-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:none;border-radius:50%;padding:0;background:transparent;color:var(--urm-muted);cursor:pointer}',
      '.urm-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--urm-fg)}',
      '.urm-body{overflow:auto;padding:0 36px 28px}',
      '.urm-standalone{max-width:840px;margin:40px auto;padding:32px 32px 24px;border-radius:20px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px rgba(15,23,42,.06);color:var(--urm-fg)}',
      '.urm-standalone .sub{margin-bottom:22px}',
      '@media (max-width:720px){.urm .urm-actions-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media (max-width:520px){.urm-head{padding:20px 18px 14px}.urm-body{padding:0 18px 18px}.urm-standalone{margin:0;border-radius:0;padding:24px 16px}.urm .urm-actions-grid{grid-template-columns:1fr}.urm .urm-foot{flex-direction:column;align-items:flex-start;margin:20px -18px 0;padding:14px 18px 0}}',
      '.urm-standalone .urm-foot{margin:20px 0 0;padding:14px 0 0}',
    ].join('\n')

    function ensureStyle() {
      if (typeof document === 'undefined') return
      var existing = document.getElementById(STYLE_ID)
      if (existing) {
        // 热更新时旧样式标签可能还在，内容有变化就刷新，避免沿用旧 CSS
        if (existing.textContent !== CSS) existing.textContent = CSS
        return
      }
      var tag = document.createElement('style')
      tag.id = STYLE_ID
      // 加载器卸载插件时会移除带自己 data-plugin 的样式
      tag.dataset.plugin = 'dsh-uumit-remote'
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    var TIER = {
      private: ['仅自己', '只有你登录 UUMit 后能打开'],
      granted: ['我和我邀请的人', '你和接受邀请、被你授权的人能打开'],
      public: ['所有人', '任何拿到网址的人都能打开，并以你的身份完整操作这个 DSH（终端、文件、设置）'],
      disabled: ['关闭', '谁都打不开'],
    }

    var TUNNEL = {
      online: ['ok', '在线'],
      connecting: ['warn', '正在连接'],
      offline: ['warn', '暂时离线'],
      revoked: ['bad', '已被移除'],
      stopped: ['', '未开启'],
    }
    var TUNNEL_REASON = {
      network_unavailable: '连不上 UUMit 通道，请检查网络',
      wrong_node: '正在切换通道节点',
      rejected: '通道拒绝了这台电脑，稍后自动重试',
      disconnected: '连接中断，正在重连',
      device_revoked: '这台电脑已在 UUMit 上被移除',
    }
    var ERROR_TEXT = {
      NETWORK_UNAVAILABLE: '连不上 UUMit，请检查网络后重试。',
      FEATURE_REQUIRED: '平台还没有开放在电脑上管理，请到 UUMit 网页管理。',
      VERIFICATION_REQUIRED: '需要先完成实名认证才能这样设置。',
      VISIBILITY_NOT_ALLOWED: '这个应用不允许设为这个范围。',
      SERVICE_NOT_PUBLISHED: '应用已在 UUMit 上被删除或停用。',
      DEVICE_REVOKED: '这台电脑已在 UUMit 上被移除，需要重新连接。',
      PAIRING_DENIED: '你在网页上选择了「不是我」，本次连接已取消。',
      PAIRING_EXPIRED: '确认请求已过期，请重新连接。',
      PAIR_CODE_INVALID: '配对码无效或已过期，请在网页重新生成。',
      PAIR_CODE_FORMAT: '配对码是 8 位字母或数字。',
      RATE_LIMITED: '操作太频繁，请稍后再试。',
      LOCAL_OWNER_REQUIRED: '只能在这台电脑上、已打开 DSH 的浏览器里操作。',
    }

    function el(tag, attrs) {
      var node = document.createElement(tag)
      var a = attrs || {}
      Object.keys(a).forEach(function (k) {
        var v = a[k]
        if (v === undefined || v === null || v === false) return
        if (k === 'text') node.textContent = v
        else if (k === 'class') node.className = v
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v)
        else if (v === true) node.setAttribute(k, '')
        else node.setAttribute(k, v)
      })
      for (var i = 2; i < arguments.length; i++) {
        var c = arguments[i]
        if (c === null || c === undefined || c === false) continue
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)
      }
      return node
    }

    var SVG_NS = 'http://www.w3.org/2000/svg'
    var ICONS = {
      refresh: ['M20 11a8 8 0 0 0-14.6-4.5', 'M5 3.5v4h4', 'M4 13a8 8 0 0 0 14.6 4.5', 'M19 20.5v-4h-4'],
      copy: ['M9.5 9h9a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 8 19.5v-9A1.5 1.5 0 0 1 9.5 9Z', 'M16 9V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8'],
      laptop: ['M5.5 5h13A1.5 1.5 0 0 1 20 6.5V15H4V6.5A1.5 1.5 0 0 1 5.5 5Z', 'M2.5 18.5h19'],
      globe: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M3 12h18', 'M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9', 'M12 3c-2.4 2.6-3.6 5.6-3.6 9s1.2 6.4 3.6 9'],
      external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10'],
      warning: ['M12 3.5 21 20H3L12 3.5Z', 'M12 9.5v5.5', 'M12 17.8h.01'],
      update: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M4.5 19.5h15'],
      edit: ['M4 20h4L18.5 9.5a2.121 2.121 0 0 0-3-3L5 17v3Z', 'M13.5 6.5l4 4'],
      users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
      help: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-.9.7-1.7 1.2-1.7 2.7', 'M12 17.2h.01'],
      info: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Z', 'M12 11v5', 'M12 7.5h.01'],
    }

    function icon(name, size, cls) {
      var svg = document.createElementNS(SVG_NS, 'svg')
      var attrs = { width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }
      Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, String(attrs[k])) })
      if (cls) svg.setAttribute('class', cls)
      ICONS[name].forEach(function (d) {
        var path = document.createElementNS(SVG_NS, 'path')
        path.setAttribute('d', d)
        svg.appendChild(path)
      })
      return svg
    }

    /** 连接码：优先 user_code（与客户端、网页一致），只保留字母数字；没有时退回 confirm_code。 */
    function pairingCode(p) {
      var raw = String((p && (p.user_code || p.confirm_code)) || '')
      return raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
    }

    var PLUGIN_NAME = 'dsh-uumit-remote'
    // 面板底部链接：关于插件（落地页）与官网
    var PLATFORM_LANDING_URL = 'https://uumit.com/dsh-remote/'
    var SITE_HOME_URL = 'https://uumit.com/'
    var GITHUB_URL = 'https://github.com/uumit-ai/dsh-uumit-remote'
    var UPDATE_DISMISS_KEY = 'uumit-remote.update-dismissed'
    var ONBOARDING_KEY = 'uumit-remote.onboarding-v2'
    var STATUS_POLL_MS = 30000
    var VERSION_CHECK_TTL_MS = 6 * 60 * 60 * 1000
    var VERSION_CHECK_RETRY_MS = 30 * 60 * 1000
    // 首次使用引导的两步说明（面板引导卡片与插件启用引导共用）
    var GUIDE_STEPS = [
      ['扫码连接', '：用微信扫码打开 UUMit，核对确认码后点确认；也可以点「浏览器登录」。'],
      ['打开应用网址', '：复制网址，在手机或其他电脑上打开这个 DSH。'],
    ]
    var memoryPrefs = {}

    function readPref(key) {
      try {
        if (window.localStorage) {
          var stored = window.localStorage.getItem(key)
          if (stored !== null && stored !== undefined && String(stored) !== '') return String(stored)
        }
      } catch (e) {}
      try {
        var m = new RegExp('(?:^|; )' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)').exec(document.cookie || '')
        if (m && m[1]) return decodeURIComponent(m[1])
      } catch (e) {}
      return memoryPrefs[key] || ''
    }

    function writePref(key, value) {
      memoryPrefs[key] = String(value)
      try {
        if (window.localStorage) {
          window.localStorage.setItem(key, String(value))
          return
        }
      } catch (e) {}
      try {
        document.cookie = key + '=' + encodeURIComponent(String(value)) + '; path=/; max-age=2592000; SameSite=Strict'
      } catch (e) {}
    }

    function readDismiss() {
      return readPref(UPDATE_DISMISS_KEY)
    }

    function writeDismiss(value) {
      writePref(UPDATE_DISMISS_KEY, value)
    }

    function hasSeenOnboarding() {
      return readPref(ONBOARDING_KEY) === '1'
    }

    function markOnboardingSeen() {
      writePref(ONBOARDING_KEY, '1')
    }

    function shouldAutoOpenOnboarding(status) {
      if (!status || status.state !== 'unpaired') return false
      if (status.compat && status.compat.level && status.compat.level !== 'ok') return false
      return !hasSeenOnboarding()
    }

    function updateFingerprint(s) {
      var u = s && s.update
      if (!u) return ''
      return [s.host_kind || '', s.dsh_version || '', s.plugin_version || '', u.state || '', u.target_version || u.latest || ''].join('|')
    }

    /**
     * 把 DSH 插件管理器的版本列表转成面板/角标使用的更新信息。
     * 选版本规则与 DSH 插件页一致：只提示可安装、未被弃用、非预发布的稳定版本。
     */
    function pluginUpdateFromVersionList(list, currentVersion) {
      if (!list || list.status !== 'listed' || !Array.isArray(list.versions)) return null
      var candidate = null
      for (var i = 0; i < list.versions.length; i++) {
        var v = list.versions[i]
        if (!v || !v.bundle || v.incompatible != null || v.deprecated != null || v.prerelease) continue
        candidate = v
        break
      }
      if (!candidate || !candidate.version) return null
      return {
        state: 'update_available',
        current: list.installed || currentVersion || null,
        latest: candidate.version,
        latest_compatible: candidate.version,
        min_supported: null,
        target_version: candidate.version,
        host_kind: null,
        message: null,
        changelog_url: null,
        command: null,
        published_at: typeof candidate.publishedAt === 'string' ? candidate.publishedAt : null,
        wait_seconds: 0,
      }
    }

    // 平台下发的更新/兼容提示优先；平台未配置时用 DSH 插件管理器自带版本检查兜底。
    function mergeStatusUpdate(status, localUpdate) {
      if (!status) return status
      var platform = status.update
      if (platform && (platform.state === 'update_required' || platform.state === 'unsupported' || platform.state === 'update_available')) return status
      if (localUpdate && localUpdate.state === 'update_available') {
        var merged = {}
        for (var k in status) if (Object.prototype.hasOwnProperty.call(status, k)) merged[k] = status[k]
        merged.update = localUpdate
        return merged
      }
      return status
    }

    function entryPresentation(status, localUpdate) {
      var s = mergeStatusUpdate(status, localUpdate)
      var c = s && s.compat
      if (c && c.level && c.level !== 'ok') return { tone: 'bad', title: 'UUMit 远程访问（需要更新）' }
      if (s && s.update && (s.update.state === 'update_required' || s.update.state === 'unsupported')) return { tone: 'bad', title: 'UUMit 远程访问（需要更新）' }
      if (s && s.update && s.update.state === 'update_available') {
        if (readDismiss() !== updateFingerprint(s)) return { tone: 'update', title: 'UUMit 远程访问（有可用更新）' }
      } else if (s && s.state === 'paired' && s.tunnel && s.tunnel.state === 'online' && s.service && s.service.tier !== 'disabled') {
        return { tone: 'ok', title: 'UUMit 远程访问（在线）' }
      }
      return { tone: '', title: 'UUMit 远程访问' }
    }

    function badgeLabel(tone) {
      if (tone === 'update') return '可更新'
      if (tone === 'bad') return '需更新'
      return ''
    }

    /** 自动检查更新：优先问 DSH 插件管理器的远程版本清单，带内存缓存与失败退避。 */
    function createUpdateProbe() {
      var fetcher = null
      var cached = null
      var lastChecked = 0
      var inflight = null
      var listeners = []
      function notify() {
        listeners.slice().forEach(function (fn) {
          try { fn() } catch (e) {}
        })
      }
      function run() {
        if (!fetcher) return Promise.resolve(null)
        var p
        try {
          p = fetcher()
        } catch (e) {
          p = null
        }
        return Promise.resolve(p).then(function (answer) {
          if (!answer || !answer.ok) return null
          return pluginUpdateFromVersionList(answer.value)
        }, function () { return null })
      }
      return {
        setFetcher: function (fn) {
          fetcher = fn
          cached = null
          lastChecked = 0
          inflight = null
          notify()
        },
        subscribe: function (fn) {
          listeners.push(fn)
          return function () {
            var i = listeners.indexOf(fn)
            if (i >= 0) listeners.splice(i, 1)
          }
        },
        check: function () {
          if (!fetcher) return Promise.resolve(null)
          if (inflight) return inflight
          var now = Date.now()
          if (lastChecked && now - lastChecked < (cached ? VERSION_CHECK_TTL_MS : VERSION_CHECK_RETRY_MS)) return Promise.resolve(cached)
          inflight = run().then(function (u) {
            cached = u
            lastChecked = Date.now()
            inflight = null
            return u
          }, function () {
            cached = null
            lastChecked = Date.now()
            inflight = null
            return null
          })
          return inflight
        },
      }
    }

    function diagnosticsText(s) {
      var c = s.compat || {}
      var u = s.update || {}
      var lines = [
        'plugin=' + (s.plugin_version || ''),
        'host=' + (s.host_kind || c.host_kind || 'unknown'),
        'dsh=' + (s.dsh_version || c.dsh_version || 'unknown'),
        'node=' + (s.node_version || c.node_version || 'unknown'),
        'compat=' + (c.level || 'unknown') + (c.reason ? ' / ' + c.reason : ''),
        'missing=' + ((c.missing || []).join(', ') || '-'),
        'update=' + (u.state || 'unknown') + (u.target_version ? ' -> ' + u.target_version : ''),
      ]
      if (s.last_error && s.last_error.error_code) lines.push('last_error=' + s.last_error.error_code)
      return lines.join('\n')
    }

    function hostLabel(kind) {
      return kind === 'desktop' ? 'DSH 桌面版' : kind === 'web' ? 'DSH Web 版' : '当前 DSH'
    }

    function updateInstruction(s) {
      var u = s.update || {}
      if (u.command) return String(u.command).split('@uumit-ai/dsh-uumit-remote').join(PLUGIN_NAME)
      if ((s.host_kind || '') === 'desktop') return ''
      var target = u.target_version || u.latest || ''
      return 'dsh plugin --profile web add ' + PLUGIN_NAME + (target ? '@' + target : '@beta')
    }

    function errorText(err) {
      if (!err) return ''
      return ERROR_TEXT[err.error_code] || err.message || '操作没有成功，请稍后再试。'
    }

    function api(method, path, body) {
      var opts = { method: method, headers: { accept: 'application/json' }, credentials: 'same-origin' }
      if (method === 'POST') {
        opts.headers['content-type'] = 'application/json'
        opts.headers['x-uumit-remote-ui'] = '1'
        opts.body = JSON.stringify(body || {})
      }
      return fetch(API + path, opts).then(function (r) {
        return r.json().catch(function () {
          return { ok: false, error: { error_code: 'HTTP_' + r.status, message: '请求失败（' + r.status + '）' } }
        })
      }, function () {
        return { ok: false, error: { error_code: 'NETWORK_UNAVAILABLE', message: '' } }
      })
    }

    /** 生成邀请好友注册 UUMit 的分享文案；链接需由平台返回（带个人邀请码与分享归因）。 */
    function shareInviteText(invite) {
      var url = invite && invite.invite_url ? String(invite.invite_url) : ''
      if (!url) return ''
      var reward = invite && invite.reward
      var amount = reward && reward.enabled ? Number(reward.invitee_amount_ut || 0) : 0
      var head = '邀请你加入 UUMit，一起用 DeepSeek Harness 远程访问插件，在手机或其他电脑上打开电脑里的 DSH。'
      if (amount > 0) return head + '用我的专属链接注册并连上电脑，可得 ' + reward.invitee_amount_ut + ' UT：' + url
      return head + '用我的专属链接注册：' + url
    }

    /**
     * 把管理界面挂到 root 下（全部数据经 textContent 写入，不拼接 HTML）。
     * @param {HTMLElement} root
     * @param {{onStatus?: (s: object) => void}} [opts]
     * @returns {() => void} 卸载：停止轮询并清空
     */
    function mountManager(root, opts) {
      ensureStyle()
      var o = opts || {}
      var state = { status: null, localUpdate: null, management: null, managementError: null, busy: false, message: null, lookup: null, invite: null, moreOpen: false, dismissed: readDismiss(), pairAutoTried: false, pairPaused: false, pairTrying: false, guide: !!o.guide }
      var pollTimer = null
      var disposed = false
      var lastRendered = ''
      var wrap = el('div', { class: 'urm' })
      var view = el('div')
      var foot = el('div', { class: 'urm-foot' })
      wrap.appendChild(view)
      wrap.appendChild(foot)
      root.appendChild(wrap)

      function webLink(path, text) {
        var base = state.status && state.status.web_base
        if (!base) return null
        return el('a', { class: 'urm-link', href: base + path, target: '_blank', rel: 'noopener', text: text })
      }

      function act(method, path, body, after) {
        if (state.busy) return
        state.busy = true
        state.message = null
        render(true)
        return api(method, path, body).then(function (r) {
          state.busy = false
          if (!r.ok) state.message = { kind: 'bad', text: errorText(r.error), error: r.error }
          if (r.ok && after) after(r.data)
          return refresh(true)
        })
      }

      function confirmDialog(title, body, okText, danger) {
        return new Promise(function (resolve) {
          var done = function (yes) {
            layer.remove()
            resolve(yes)
          }
          var layer = el('div', { class: 'urm-confirm', role: 'dialog', 'aria-modal': 'true' },
            el('div', { class: 'urm-confirm-box' },
              el('h2', { text: title }),
              el('p', { class: 'urm-muted', text: body }),
              el('div', { class: 'urm-row urm-mt' },
                el('button', { type: 'button', class: 'urm-btn', text: '取消', onclick: function () { done(false) } }),
                el('button', { type: 'button', class: 'urm-btn ' + (danger ? 'urm-danger-fill' : 'urm-primary'), text: okText || '确定', onclick: function () { done(true) } }))))
          wrap.appendChild(layer)
        })
      }

      function copy(text, btn, label) {
        if (!navigator.clipboard) return
        navigator.clipboard.writeText(text).then(function () {
          var span = btn && btn.querySelector('span')
          if (!span) {
            state.message = { kind: 'ok', text: '已复制' }
            render(true)
            return
          }
          span.textContent = '已复制'
          setTimeout(function () { span.textContent = label || '复制' }, 1500)
        })
      }

      function copyButton(text, label) {
        var btn = el('button', { type: 'button', class: 'urm-btn' }, icon('copy', 15), el('span', { text: label || '复制' }))
        btn.addEventListener('click', function () { copy(text, btn, label) })
        return btn
      }

      function card(cls) {
        var node = el('div', { class: 'urm-card' + (cls ? ' ' + cls : '') })
        for (var i = 1; i < arguments.length; i++) {
          var c = arguments[i]
          if (c) node.appendChild(c)
        }
        return node
      }

      function iconButton(name, label, onclick) {
        return el('button', { type: 'button', class: 'urm-btn urm-icon-btn', title: label, 'aria-label': label, onclick: onclick }, icon(name, 15))
      }

      function iconCopy(text, label) {
        var btn = iconButton('copy', label, function () {
          if (!navigator.clipboard) return
          navigator.clipboard.writeText(text).then(function () {
            btn.title = '已复制'
            btn.classList.add('urm-copied')
            setTimeout(function () { btn.title = label; btn.classList.remove('urm-copied') }, 1500)
          })
        })
        return btn
      }

      function noticeView() {
        var m = state.message
        var s = state.status
        var nodes = []
        if (m) {
          var extra = null
          if (m.error && m.error.error_code === 'FEATURE_REQUIRED') {
            var feature = m.error.data && m.error.data.feature_required
            extra = feature === 'feature_flag.agent_address_desktop_invite'
              ? webLink('/invite', '到网页邀请页')
              : webLink('/address/services', '到网页管理')
          }
          if (m.error && m.error.error_code === 'VERIFICATION_REQUIRED') extra = webLink('/settings/verification', '去实名认证')
          nodes.push(el('div', { class: 'urm-notice ' + (m.kind || '') }, m.text, extra ? ' ' : null, extra))
        }
        if (s && s.revoked && s.state === 'unpaired') nodes.push(el('div', { class: 'urm-notice bad', text: ERROR_TEXT.DEVICE_REVOKED }))
        else if (s && s.last_error && !m && s.state !== 'paired') nodes.push(el('div', { class: 'urm-notice warn', text: errorText(s.last_error) }))
        return nodes
      }

      function onboardingCard() {
        if (!state.guide) return null
        var steps = el('ol', { class: 'urm-guide-steps' })
        GUIDE_STEPS.forEach(function (step) {
          steps.appendChild(el('li', null, el('b', { text: step[0] }), step[1]))
        })
        return card('urm-guide',
          el('span', { class: 'urm-pill', text: '首次使用' }),
          el('h2', { text: '两步开启远程访问' }),
          steps,
          el('div', { class: 'urm-row urm-mt' },
            el('button', { type: 'button', class: 'urm-btn', text: '知道了', onclick: function () { state.guide = false; render(true) } })))
      }

      function unpairedView() {
        return card('',
          el('div', { class: 'urm-device urm-device-flush' },
            el('div', { class: 'urm-tile' }, icon('laptop', 28)),
            el('div', null,
              el('h2', { text: '扫码连接这台电脑' }),
              el('p', { class: 'urm-muted', text: '支持微信等 App' }),
              state.pairTrying
                ? el('div', { class: 'urm-row urm-mt' }, el('span', { class: 'urm-spinner' }), el('span', { class: 'urm-muted', text: '正在生成二维码…' }))
                : el('div', { class: 'urm-row urm-mt' },
                    el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy || updateBlocking(state.status), text: '重新生成二维码', onclick: function () { state.pairPaused = false; state.pairAutoTried = true; act('POST', '/pair/start') } })))))
      }

      function pairingView(p) {
        var expires = new Date(p.expires_at)
        var code = String(p.confirm_code || '').toUpperCase()
        var qr = el('div', { class: 'qr-frame' },
          p.qr_data_url
            ? el('img', { src: p.qr_data_url, alt: '扫码连接二维码' })
            : el('div', { class: 'qr-empty' }, el('span', { class: 'urm-muted', text: '二维码生成中' })))
        return card('',
          el('span', { class: 'urm-pill warn' }, el('span', { class: 'urm-dot warn' }), '等待确认'),
          el('div', { class: 'urm-device' },
            el('div', { class: 'urm-tile' }, icon('laptop', 28)),
            el('div', null,
              el('h2', { text: '扫码连接这台电脑' }),
              el('p', { class: 'urm-muted', text: '支持微信等 App' }))),
          el('div', { class: 'qr-layout' },
            qr,
            el('div', { class: 'qr-side' },
              el('div', { class: 'urm-code-label', text: '电脑上的确认码' }),
              el('div', { class: 'urm-code qr-code', text: code || '— — — —' }),
              el('p', { class: 'urm-hint', text: '小程序里显示的确认码应和这里一致' }))),
          el('div', { class: 'urm-row urm-mt' },
            el('a', { class: 'urm-btn', href: p.verification_url, target: '_blank', rel: 'noopener' }, icon('external', 15), '浏览器登录'),
            el('button', { type: 'button', class: 'urm-btn urm-icon-btn', title: '刷新二维码', 'aria-label': '刷新二维码', onclick: function () { act('POST', '/pair/start') } }, icon('refresh', 15))),
          el('p', { class: 'urm-muted urm-mt', text: '确认码在 ' + expires.toLocaleTimeString() + ' 前有效，过期会自动换一个。' }))
      }

      // 显示用：去掉协议与末尾斜杠，过长时保留开头和域名结尾，中间省略；复制、打开仍用完整网址
      function shortURL(url) {
        var host = String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
        return host.length > 56 ? host.slice(0, 30) + '…' + host.slice(-22) : host
      }

      // 把「电脑已连接」和「通道状态」合成一个对外状态：颜色、短词、补充说明
      function connectionStatus(s) {
        var t = s.tunnel || {}
        var svc = s.service
        if (s.paused) return ['warn', '已暂停', '地址已在 UUMit 上暂停']
        if (!svc) return ['warn', '正在登记', s.issue === 'limit_reached' ? '地址的应用数量已满，请到网页删除不用的应用' : s.issue === 'feature_unavailable' ? '平台暂未开放登记这类应用' : '正在把 DSH 登记到 UUMit']
        if (svc.tier === 'disabled') return ['', '已关闭', '应用在 UUMit 上已关闭']
        var proxy = s.device ? (t.proxies || {})[s.device.handle + '--' + svc.name] : null
        if (proxy && proxy.state === 'rejected') return ['bad', '被拒绝', '通道拒绝了这个应用：' + proxy.reason]
        var meta = TUNNEL[t.state || 'stopped'] || TUNNEL.stopped
        if ((t.state || 'stopped') === 'online') return ['ok', '在线', '手机或其他电脑现在可以打开']
        return [meta[0], meta[1], TUNNEL_REASON[t.reason] || '']
      }

      function actionCard(iconName, title, desc, href, action) {
        var attrs = {
          class: 'urm-action-card' + (action || href ? '' : ' is-disabled'),
          title: action || href ? title : undefined,
          'aria-disabled': action || href ? undefined : 'true',
        }
        if (action) {
          attrs.type = 'button'
          attrs.disabled = state.busy
          attrs.onclick = action
        } else {
          attrs.href = href || undefined
          attrs.target = href ? '_blank' : undefined
          attrs.rel = href ? 'noopener' : undefined
        }
        return el(action ? 'button' : href ? 'a' : 'div', attrs,
          el('span', { class: 'urm-action-icon' }, icon(iconName, 22)),
          el('span', { class: 'urm-action-text' }, el('b', { text: title }), el('span', { text: desc })))
      }

      function shareInvite() {
        if (state.busy) return
        state.busy = true
        state.message = null
        render(true)
        api('GET', '/share-invite').then(function (r) {
          state.busy = false
          if (!r.ok) {
            state.message = { kind: 'bad', text: errorText(r.error), error: r.error }
            return render(true)
          }
          var text = shareInviteText(r.data)
          if (!text) {
            state.message = { kind: 'bad', text: '没有拿到邀请链接，请稍后再试。' }
            return render(true)
          }
          if (!navigator.clipboard) {
            state.message = { kind: 'bad', text: '当前环境不支持自动复制，请打开 UUMit 邀请页。' }
            return render(true)
          }
          navigator.clipboard.writeText(text).then(function () {
            state.message = { kind: 'ok', text: '已经复制邀请链接，快发送给您的好友吧' }
            render(true)
          }, function () {
            state.message = { kind: 'bad', text: '复制失败，请打开 UUMit 邀请页重试。' }
            render(true)
          })
        })
      }

      function addressSection(s) {
        var d = s.device || {}
        var svc = s.service
        var t = s.tunnel || {}
        var st = connectionStatus(s)
        var head = el('div', { class: 'urm-head-row' },
          el('div', { class: 'urm-tile urm-tile-sm' }, icon('laptop', 24)),
          el('div', { class: 'urm-head-text' },
            el('div', { class: 'urm-title', title: d.device_name || '', text: d.device_name || '这台电脑' }),
            el('div', { class: 'urm-status' }, el('span', { class: 'urm-dot ' + st[0] }), el('b', { class: st[0], text: st[1] }), st[2] ? el('span', { title: st[2], text: ' · ' + st[2] }) : null)),
          el('button', { type: 'button', class: 'urm-btn urm-refresh-btn', title: '刷新状态并重新连接', disabled: state.busy, onclick: function () { act('POST', '/reconnect') } }, icon('refresh', 15), el('span', { text: '刷新' })))

        var c = card('urm-device-card', head)
        if (svc && svc.entry_url) {
          c.appendChild(el('div', { class: 'urm-field-label', text: '应用网址 · 在手机或其他电脑上用它打开' }))
          c.appendChild(el('div', { class: 'urm-linkbox' },
            el('a', { class: 'urm-link', href: svc.entry_url, target: '_blank', rel: 'noopener', title: svc.entry_url, text: shortURL(svc.entry_url) }),
            copyButton(svc.entry_url, '复制'),
            el('a', { class: 'urm-btn urm-link-action urm-link-open', href: svc.entry_url, target: '_blank', rel: 'noopener', title: '在浏览器中打开' }, icon('external', 15), el('span', { text: '在浏览器中打开' }))))
          if (!svc.full_access) c.appendChild(el('p', { class: 'urm-hint warn', text: '这是旧路径形式的网址，DSH 需要独立网址才能完整使用，请到 UUMit 网页为这个应用开启独立网址。' }))
        }

        var moreBody = el('div', { class: 'urm-more-body' },
          el('div', { class: 'urm-mini-row' }, el('span', { text: 'UUMit 地址' }),
            d.address ? el('a', { class: 'urm-link', href: d.address, target: '_blank', rel: 'noopener', title: d.address, text: shortURL(d.address) }) : el('span', { text: '—' }),
            d.address ? iconCopy(d.address, '复制地址') : el('span')),
          el('div', { class: 'urm-mini-row' }, el('span', { text: '连接方式' }),
            el('span', { text: t.state === 'online' ? (t.transport === 'wss' ? '经 443 端口（网络限制时自动切换）' : '加密直连') : '—' }), el('span')),
          el('div', { class: 'urm-mini-row' }, el('span', { text: '应用名' }), el('span', { text: svc ? svc.name : '—' }), el('span')))
        if (svc) {
          var tierNode = tierBlock(s)
          if (tierNode) moreBody.appendChild(tierNode)
          var stockNode = sharingBlock(s)
          if (stockNode) moreBody.appendChild(stockNode)
        }
        var more = el('details', { class: 'urm-more', open: state.moreOpen },
          el('summary', { text: '更多连接信息' }),
          moreBody)
        more.addEventListener('toggle', function () {
          state.moreOpen = more.open
          if (more.open && s.service && s.service.tier === 'granted' && !state.management && !state.managementError) {
            loadManagement().then(function () { render(true) })
          }
        })

        c.appendChild(more)
        return c
      }

      function moreActionsSection(s) {
        var base = s && s.web_base ? String(s.web_base).replace(/\/+$/, '') : ''
        return el('div', { class: 'urm-actions-section' },
          el('h2', { class: 'urm-section-title', text: '更多操作' }),
          el('div', { class: 'urm-actions-grid' },
            actionCard('users', '邀请分享', '把插件分享给好友', '', function () { shareInvite() }),
            actionCard('edit', '管理地址', '查看与管理我的地址', base ? base + '/address' : ''),
            actionCard('laptop', '管理设备', '查看与管理设备', base ? base + '/address/devices' : ''),
            actionCard('help', '使用帮助', '常见问题与教程', PLATFORM_LANDING_URL)))
      }

      function tierBlock(s) {
        var svc = s.service
        if (!svc) return null
        var list = el('div', { class: 'urm-tiers', role: 'radiogroup', 'aria-label': '谁能用' })
        ;['private', 'granted', 'public', 'disabled'].forEach(function (tier) {
          var on = svc.tier === tier
          var input = el('input', { type: 'radio', name: 'urm-tier', value: tier, checked: on, disabled: state.busy })
          var label = el('label', { class: 'urm-tier' + (on ? ' on' : ''), 'data-disabled': state.busy && !on },
            input, el('span', { class: 'urm-radio', 'aria-hidden': 'true' }),
            el('span', { class: 'urm-tier-text' }, el('b', { text: TIER[tier][0] }), el('small', { text: TIER[tier][1] })))
          input.addEventListener('change', function () {
            if (tier === 'public') {
              confirmDialog('让所有人都能打开？', '任何拿到网址的人都能以你的身份使用这个 DSH，包括终端、文件和设置。只在你清楚风险时选择。', '仍然选择所有人', true).then(function (yes) {
                if (yes) act('POST', '/exposure', { tier: 'public', confirm: true })
                else render(true)
              })
              return
            }
            act('POST', '/exposure', { tier: tier })
          })
          list.appendChild(label)
        })
        return el('div', { class: 'more-sub' },
          el('h3', { text: '谁能用' }),
          el('p', { class: 'urm-muted', text: '设置谁可以通过这个链接打开你的 DSH' }),
          list)
      }

      function sharingBlock(s) {
        var svc = s.service
        if (!svc || svc.tier !== 'granted') return null
        var m = state.management
        if (state.managementError) {
          var link = state.managementError.error_code === 'FEATURE_REQUIRED' ? webLink('/address/grants', '到网页管理邀请与授权') : null
          return el('div', { class: 'more-sub' },
            el('h3', { text: '邀请与授权' }),
            el('p', { class: 'urm-muted' }, errorText(state.managementError), link ? ' ' : null, link))
        }
        if (!m) {
          return el('div', { class: 'more-sub' },
            el('h3', { text: '邀请与授权' }),
            el('p', { class: 'urm-muted', text: '正在读取…' }))
        }
        var defs = m.invite_defaults || { expires_in_days: 7, max_expires_in_days: 30, max_uses: 1, max_uses_cap: 10 }
        var days = el('input', { type: 'number', min: '1', max: String(defs.max_expires_in_days), value: String(defs.expires_in_days), 'aria-label': '有效天数' })
        var uses = el('input', { type: 'number', min: '1', max: String(defs.max_uses_cap), value: String(defs.max_uses), 'aria-label': '可用次数' })
        var inviteBox = el('div', null,
          el('h3', { text: '邀请链接' }),
          el('div', { class: 'urm-row' }, '有效', days, '天，可用', uses, '次',
            el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: '生成邀请链接', onclick: function () {
              act('POST', '/invites', { expires_in_days: Number(days.value), max_uses: Number(uses.value) }, function (data) { state.invite = data })
            } })))
        if (state.invite && state.invite.invite_url) {
          inviteBox.appendChild(el('div', { class: 'urm-notice urm-mt' }, '把这个链接发给对方，对方登录 UUMit 后接受即可：',
            el('div', { class: 'urm-row urm-mt' }, el('span', { class: 'urm-link', text: state.invite.invite_url }), copyButton(state.invite.invite_url))))
        }
        var invites = el('ul', { class: 'urm-list' })
        ;(m.invites || []).filter(function (i) { return i.status === 'active' || i.status === 'pending' }).forEach(function (i) {
          invites.appendChild(el('li', null,
            el('span', null, (i.service_name ? '本应用' : '整个地址') + ' · 已用 ' + i.used_count + '/' + i.max_uses + ' · ' + new Date(i.expires_at).toLocaleDateString() + ' 到期'),
            i.service_name ? el('button', { class: 'urm-btn urm-danger', text: '撤销', onclick: function () { act('POST', '/invites/revoke', { invite_id: i.invite_id }) } }) : el('span', { class: 'urm-muted', text: '到网页撤销' })))
        })
        var grants = el('ul', { class: 'urm-list' })
        ;(m.grants || []).filter(function (g) { return g.status === 'active' }).forEach(function (g) {
          var p = g.grantee || {}
          grants.appendChild(el('li', null,
            el('span', null, (p.nickname || p.masked_phone || g.grantee_user_id) + (g.service_name ? '' : ' · 整个地址')),
            g.service_name ? el('button', { class: 'urm-btn urm-danger', text: '撤销授权', onclick: function () {
              confirmDialog('撤销授权？', '对方的下一次访问就会被拒绝。', '撤销', true).then(function (yes) { if (yes) act('POST', '/grants/revoke', { grant_id: g.grant_id }) })
            } }) : el('span', { class: 'urm-muted', text: '到网页撤销' })))
        })
        var byPhone = null
        if (m.features && m.features.grant_by_contact) {
          var phone = el('input', { type: 'tel', placeholder: '对方手机号', 'aria-label': '手机号' })
          var found = state.lookup
          byPhone = el('div', null, el('h3', { text: '按手机号授权' }),
            el('div', { class: 'urm-row' }, phone, el('button', { class: 'urm-btn', text: '查找', onclick: function () {
              act('POST', '/members/lookup', { phone: phone.value }, function (data) { state.lookup = data })
            } })),
            found ? (found.found && !found.is_self && found.person
              ? el('div', { class: 'urm-row urm-mt' }, (found.person.nickname || '') + ' ' + (found.person.masked_phone || ''),
                el('button', { class: 'urm-btn urm-primary', text: '授权使用', onclick: function () {
                  act('POST', '/grants', { user_id: found.person.user_id }, function () { state.lookup = null })
                } }))
              : el('p', { class: 'urm-muted urm-mt', text: found.is_self ? '这是你自己的账号。' : '没有找到这个手机号的 UUMit 账号，可以改用邀请链接。' })) : null)
        }
        return el('div', { class: 'more-sub' },
          el('h3', { text: '邀请与授权' }),
          el('p', { class: 'urm-muted', text: '把这个应用分给指定的人：发邀请链接，或按手机号直接授权。' }),
          inviteBox,
          el('h3', { text: '有效的邀请' }), invites.childNodes.length ? invites : el('p', { class: 'urm-muted', text: '暂无' }),
          byPhone,
          el('h3', { text: '已授权的人' }), grants.childNodes.length ? grants : el('p', { class: 'urm-muted', text: '暂无' }))
      }

      function dangerSection() {
        return el('div', { class: 'urm-info-banner' },
          el('div', { class: 'urm-info-main' },
            el('span', { class: 'urm-info-icon' }, icon('info', 18)),
            el('div', null,
              el('h2', { class: 'urm-info-title', text: '温馨提示' }),
              el('p', { class: 'urm-info-desc', text: '断开连接后，该设备将无法通过 UUMit 访问此 DSH。您可以稍后随时重新连接。' }))),
          el('button', { type: 'button', class: 'urm-btn urm-info-action', disabled: state.busy, text: '断开连接', onclick: function () {
            confirmDialog('断开连接？', '断开后，这台电脑会从你的 UUMit 设备中移除，之后需要重新连接才能远程使用。', '断开', true).then(function (yes) { if (yes) act('POST', '/unpair') })
          } }))
      }

      function updateBlocking(s) {
        var u = s && s.update
        return !!(u && (u.state === 'update_required' || u.state === 'unsupported'))
      }

      function openPlugin() {
        if (typeof o.openPluginPage === 'function') {
          try {
            if (o.openPluginPage()) return
          } catch (e) {}
        }
        state.message = { kind: 'warn', text: '请点击 DSH 左侧栏顶部的「插件」，找到 UUMit 远程访问并更新。' }
        render(true)
      }

      function compatBanner(s) {
        var c = s && s.compat
        if (!c || !c.level || c.level === 'ok') return null
        var bad = c.level === 'unsupported' || s.state === 'unavailable'
        var detail = ''
        if (c.reason === 'dsh-version') {
          detail = '当前 DSH ' + (c.dsh_version || '未知') + ' 不在插件声明的支持范围内（要求 ' + ((c.requirements && c.requirements.engines_dsh) || '未知') + '）。'
        } else if (c.missing && c.missing.length) {
          detail = '当前 DSH 缺少插件需要的接口：' + c.missing.join('、') + '。'
        } else if (c.reason) {
          detail = '兼容检查未通过：' + c.reason + '。'
        }
        var node = el('div', { class: 'urm-banner ' + (bad ? 'bad' : 'warn') },
          el('h2', null, icon('warning', 16), bad ? '当前 DSH 与远程访问插件不兼容' : '远程访问插件能力不完整'),
          el('p', { text: detail || '插件与当前 DSH 版本不兼容。' }),
          el('p', { class: 'urm-muted', text: '远程访问已暂停，已保存的配对和设置不会丢失。请更新插件后重试。' }))
        var actions = el('div', { class: 'urm-actions' },
          el('button', { type: 'button', class: 'urm-btn urm-primary', text: '打开插件页', onclick: openPlugin }))
        node.appendChild(actions)
        return node
      }

      function updateBanner(s) {
        var u = s && s.update
        if (!u || u.state === 'ok') return null
        var fp = updateFingerprint(s)
        var dismissible = u.state === 'update_available'
        if (dismissible && state.dismissed === fp) return null
        var tone = dismissible ? 'info' : 'bad'
        var titleBase = dismissible ? '远程访问插件有新版本' : u.state === 'update_required' ? '请更新远程访问插件' : '远程访问插件已停止支持当前版本'
        var target = u.target_version || u.latest_compatible || u.latest || ''
        var title = target ? titleBase + ' · ' + target : titleBase
        var hostKind = s.host_kind || u.host_kind || ''
        var dsh = s.dsh_version || (s.compat && s.compat.dsh_version) || ''
        var command = updateInstruction(s)
        var metaParts = []
        if (hostKind) metaParts.push(hostLabel(hostKind))
        if (dsh) metaParts.push('DSH ' + dsh)
        if (u.message) metaParts.push(u.message)
        if (u.wait_seconds > 0) metaParts.push('约 ' + Math.ceil(u.wait_seconds / 3600) + ' 小时后可更新')
        var meta = el('div', { class: 'urm-update-meta' })
        var summary = metaParts.join(' · ')
        if (command) {
          if (summary) meta.appendChild(el('span', { text: summary + ' · ' }))
          meta.appendChild(el('span', null, '命令行更新 ', el('code', { text: command, title: command })))
        } else if (hostKind === 'desktop') {
          meta.appendChild(el('span', { text: summary ? summary + ' · 在左侧栏顶部「插件」更新' : '在左侧栏顶部「插件」更新' }))
        } else if (summary) {
          meta.appendChild(el('span', { text: summary }))
        }
        var main = el('div', { class: 'urm-update-main' },
          el('span', { class: 'urm-update-icon' }, icon('update', 15)),
          el('div', { class: 'urm-update-copy' },
            el('div', { class: 'urm-update-title', text: title }),
            meta))
        var actions = el('div', { class: 'urm-update-actions' },
          el('button', { type: 'button', class: 'urm-btn urm-primary', text: '打开插件页', onclick: openPlugin }))
        if (command) actions.appendChild(copyButton(command, '复制命令'))
        if (u.changelog_url) actions.appendChild(el('a', { class: 'urm-btn', href: u.changelog_url, target: '_blank', rel: 'noopener' }, icon('external', 14), '更新日志'))
        if (dismissible) actions.appendChild(el('button', { type: 'button', class: 'urm-btn', text: '暂不提醒', onclick: function () { writeDismiss(fp); state.dismissed = fp; render(true) } }))
        return el('div', { class: 'urm-banner urm-update-banner ' + tone }, main, actions)
      }

      function activeElsewhereBanner(s) {
        if (!s || !s.active_elsewhere) return null
        var other = s.active_elsewhere
        var label = hostLabel(other.host_kind)
        var detail = other.plugin_version ? '（插件 ' + other.plugin_version + (other.dsh_version && other.dsh_version !== 'unknown' ? '，DSH ' + other.dsh_version : '') + '）' : ''
        return el('div', { class: 'urm-banner warn' },
          el('h2', null, icon('warning', 16), '当前由 ' + label + ' 连接'),
          el('p', { text: '同一台电脑的远程访问通道已由 ' + label + detail + ' 使用。为避免同一个网址指向不确定的 DSH，当前实例保持空闲。' }),
          el('div', { class: 'urm-actions' },
            el('button', { type: 'button', class: 'urm-btn urm-primary', disabled: state.busy, text: '在此 DSH 连接', onclick: function () { act('POST', '/reconnect') } })))
      }

      // 页脚：版本信息 + 平台落地页、官网、文档与隐私链接（新标签页打开）
      function footerLink(href, text) {
        return el('a', { class: 'urm-foot-link', href: href, target: '_blank', rel: 'noopener', title: href }, el('span', { text: text }), icon('external', 12))
      }

      function setFoot(text) {
        foot.replaceChildren(
          el('span', { class: 'urm-foot-meta', text: text }),
          el('span', { class: 'urm-foot-links' },
            footerLink(PLATFORM_LANDING_URL, '关于插件'),
            footerLink(SITE_HOME_URL, '官网'),
            footerLink(GITHUB_URL, 'GitHub 仓库')))
      }

      // 轮询结果与上次相同就不重画；用户正在输入时推迟，避免清掉手机号、天数等输入
      function render(force) {
        if (disposed) return
        var key = JSON.stringify([state.status, state.localUpdate, state.management, state.managementError, state.busy, state.message, state.lookup, state.invite, state.dismissed, state.pairAutoTried, state.pairTrying, state.guide])
        if (!force && key === lastRendered) return
        var active = document.activeElement
        if (!force && active && wrap.contains(active) && active.tagName === 'INPUT' && active.type !== 'radio') return
        lastRendered = key
        var s = mergeStatusUpdate(state.status, state.localUpdate)
        view.replaceChildren()
        if (!s) {
          var loading = state.message
            ? el('div', { class: 'urm-notice ' + (state.message.kind || 'bad'), text: state.message.text || '无法读取状态，请稍后重试。' })
            : el('p', { class: 'urm-muted', text: '正在读取状态…' })
          view.appendChild(card('', loading))
          return
        }
        noticeView().forEach(function (n) { view.appendChild(n) })
        var cb = compatBanner(s)
        if (cb) view.appendChild(cb)
        var ub = updateBanner(s)
        if (ub) view.appendChild(ub)
        if (s.compat && s.compat.level && s.compat.level !== 'ok') {
          // 兼容性问题时不展示常规配对/管理操作，只保留原因与诊断
          setFoot('插件 ' + s.plugin_version + ' · ' + hostLabel(s.host_kind || s.compat.host_kind) + (s.dsh_version && s.dsh_version !== 'unknown' ? ' · DSH ' + s.dsh_version : ''))
          return
        }
        if (s.state === 'unavailable') {
          view.appendChild(card('', el('p', { class: 'urm-muted', text: '当前 DSH 环境无法运行远程访问插件，请更新插件后重试。' })))
        } else if (s.state === 'unpaired') {
          var gd = onboardingCard()
          if (gd) view.appendChild(gd)
          view.appendChild(unpairedView())
        }
        else if (s.state === 'pairing') view.appendChild(pairingView(s.pairing))
        else {
          var ab = activeElsewhereBanner(s)
          if (ab) view.appendChild(ab)
          view.appendChild(addressSection(s))
          view.appendChild(moreActionsSection(s))
          view.appendChild(dangerSection())
        }
        var host = s.host_kind || (s.compat && s.compat.host_kind) || ''
        var dsh = s.dsh_version || (s.compat && s.compat.dsh_version) || ''
        setFoot('插件 ' + s.plugin_version + (host ? ' · ' + hostLabel(host) : '') + (dsh && dsh !== 'unknown' ? ' · DSH ' + dsh : ''))
      }

      function loadManagement() {
        var s = state.status
        if (!s || s.state !== 'paired' || !s.service || s.service.tier !== 'granted') {
          state.management = null
          state.managementError = null
          return Promise.resolve()
        }
        return api('GET', '/management').then(function (r) {
          state.management = r.ok ? r.data : null
          state.managementError = r.ok ? null : r.error
        })
      }

      function refreshLocalUpdate(force) {
        if (typeof o.probeUpdate !== 'function') return
        Promise.resolve()
          .then(function () { return o.probeUpdate() })
          .then(function (u) {
            if (disposed) return
            var next = u || null
            if (JSON.stringify(state.localUpdate) === JSON.stringify(next)) return
            state.localUpdate = next
            render(force)
          }, function () {})
      }

      function refresh(force) {
        refreshLocalUpdate(force)
        return api('GET', '/status').then(function (r) {
          if (disposed) return
          if (!r.ok) {
            state.message = { kind: 'bad', text: errorText(r.error), error: r.error }
            render(force)
            return
          }
          var prevTier = state.status && state.status.service && state.status.service.tier
          state.status = r.data
          if (o.onStatus) o.onStatus(r.data)
          var s = r.data
          var badCompat = s && s.compat && s.compat.level && s.compat.level !== 'ok'
          if (s && s.state === 'unpaired' && !state.pairAutoTried && !state.pairPaused && !badCompat && !updateBlocking(s)) {
            state.pairAutoTried = true
            state.pairTrying = true
            return api('POST', '/pair/start').then(function (started) {
              state.pairTrying = false
              if (!started.ok) {
                state.message = { kind: 'bad', text: errorText(started.error), error: started.error }
              }
              return refresh(true)
            })
          }
          var tier = s && s.service && s.service.tier
          var p = tier === 'granted' && (force || prevTier !== 'granted' || !state.management) ? loadManagement() : Promise.resolve()
          if (tier !== 'granted') {
            state.management = null
            state.managementError = null
          }
          return p.then(function () { render(force) })
        })
      }

      function schedule() {
        if (disposed) return
        clearTimeout(pollTimer)
        var s = state.status
        var fast = s && (s.state === 'pairing' || (s.tunnel && s.tunnel.state === 'connecting') || (s.state === 'paired' && !s.service))
        pollTimer = setTimeout(function () {
          if (document.visibilityState === 'visible') refresh(false).then(schedule)
          else schedule()
        }, fast ? 2000 : 10000)
      }

      render(true)
      refresh(true).then(schedule)
      return function dispose() {
        disposed = true
        clearTimeout(pollTimer)
        wrap.remove()
      }
    }

    // --- DSH 页面内的入口与弹窗 ---

    // 本机页面：回环地址，或 DSH 桌面客户端的主窗口 dsh-app://app。
    // 桌面版把该协议下的请求由主进程带 DSH 凭据代转到本机 Host，等价于在本机打开；
    // 远程页面经 UUMit 域名（http/https）打开，二者都不匹配，所以不会注册入口。
    function isLocalPage(loc) {
      var h = String((loc && loc.hostname) || '').replace(/^\[|\]$/g, '')
      if (loc && loc.protocol === 'dsh-app:' && h === 'app') return true
      return h === 'localhost' || h === '::1' || /^127\.\d+\.\d+\.\d+$/.test(h)
    }

    var ICON_PATH = 'M8 1.6a6.4 6.4 0 1 0 0 12.8A6.4 6.4 0 0 0 8 1.6Zm0 0c1.6 1.7 2.4 3.9 2.4 6.4S9.6 12.7 8 14.4M8 1.6C6.4 3.3 5.6 5.5 5.6 8s.8 4.7 2.4 6.4M2 6h12M2 10h12'
    // 供 DSH 插件页启用引导打开本插件的远程访问面板
    var entryOpeners = []
    var pendingOpenRequest = false

    function requestOpenRemotePanel() {
      for (var i = entryOpeners.length - 1; i >= 0; i--) {
        try {
          entryOpeners[i]()
          return true
        } catch (e) {}
      }
      pendingOpenRequest = true
      return false
    }

    function createActivationGuide(React, ReactDOM) {
      var h = React.createElement
      function CloseIcon() {
        return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
      }
      function guideSteps() {
        return h('ol', { className: 'urm-guide-steps' }, GUIDE_STEPS.map(function (step, i) {
          return h('li', { key: i }, h('b', null, step[0]), step[1])
        }))
      }
      return function UumitActivationGuide(props) {
        var packageName = props && props.packageName
        var dismiss = function (openPanel) {
          markOnboardingSeen()
          try {
            if (typeof props.onDismiss === 'function') props.onDismiss()
          } catch (e) {}
          if (openPanel) requestOpenRemotePanel()
        }
        React.useEffect(function () {
          var onKey = function (e) {
            if (e.key === 'Escape') dismiss(false)
          }
          window.addEventListener('keydown', onKey)
          return function () { window.removeEventListener('keydown', onKey) }
        }, [props.onDismiss])
        if (packageName && packageName !== PLUGIN_NAME) return null
        return ReactDOM.createPortal(
          h('div', { className: 'urm-overlay', role: 'presentation' },
            h('div', { className: 'urm-mask', 'aria-hidden': 'true', onClick: function () { dismiss(false) } }),
            h('div', { className: 'urm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'UUMit 远程访问引导' },
              h('div', { className: 'urm-head' },
                h('div', { className: 'urm-titles' }, h('h1', null, 'UUMit 远程访问已启用'), h('p', null, '两步开启这台电脑的远程访问')),
                h('button', { type: 'button', className: 'urm-close', 'aria-label': '关闭', onClick: function () { dismiss(false) } }, h(CloseIcon))),
              h('div', { className: 'urm-body' },
                h('div', { className: 'urm' },
                  h('div', { className: 'urm-card urm-guide' },
                    h('span', { className: 'urm-pill' }, '首次使用'),
                    h('h2', null, '两步开启远程访问'),
                    guideSteps()),
                  h('div', { className: 'urm-row urm-mt' },
                    h('button', { type: 'button', className: 'urm-btn urm-primary', onClick: function () { dismiss(true) } }, '开始连接')))))),
          document.body)
      }
    }

    function createEntry(React, ReactDOM, hostCtx, probe) {
      var h = React.createElement
      var openPluginPage = function () {
        try {
          var nav = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('pluginNavigation') : null
          if (nav && typeof nav.openBundle === 'function') {
            nav.openBundle(PLUGIN_NAME)
            return true
          }
        } catch (e) {}
        return false
      }
      var probeUpdate = probe && typeof probe.check === 'function'
        ? function () { return probe.check() }
        : undefined

      function Icon(props) {
        return h('svg', { width: props.size, height: props.size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: ICON_PATH, stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }

      function CloseIcon() {
        return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true' },
          h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }))
      }

      function Panel(props) {
        var bodyRef = React.useRef(null)
        React.useEffect(function () {
          if (!bodyRef.current) return undefined
          return mountManager(bodyRef.current, { onStatus: props.onStatus, openPluginPage: props.openPluginPage, guide: props.guide, probeUpdate: props.probeUpdate })
        }, [])
        React.useEffect(function () {
          var onKey = function (e) {
            if (e.key === 'Escape') props.onClose()
          }
          window.addEventListener('keydown', onKey)
          return function () { window.removeEventListener('keydown', onKey) }
        }, [props.onClose])
        return h('div', { className: 'urm-overlay', role: 'presentation' },
          h('div', { className: 'urm-mask', 'aria-hidden': 'true', onClick: props.onClose }),
          h('div', { className: 'urm-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'UUMit 远程访问' },
            h('div', { className: 'urm-head' },
              h('div', { className: 'urm-titles' }, h('h1', null, 'UUMit 远程访问'), h('p', null, '在手机或其他电脑上打开这个 DeepSeek Harness')),
              h('button', { type: 'button', className: 'urm-close', 'aria-label': '关闭', onClick: props.onClose }, h(CloseIcon))),
            h('div', { className: 'urm-body', ref: bodyRef })))
      }

      return function UumitRemoteEntry(props) {
        var wide = !!(props && props.wide)
        var s = React.useState(false)
        var open = s[0]
        var setOpen = s[1]
        var st = React.useState(null)
        var status = st[0]
        var setStatus = st[1]
        var lu = React.useState(null)
        var localUpdate = lu[0]
        var setLocalUpdate = lu[1]
        var g = React.useState(false)
        var guide = g[0]
        var setGuide = g[1]
        var autoChecked = React.useRef(false)
        var statusRef = React.useRef(null)
        var close = React.useCallback(function () { setOpen(false) }, [])
        var onStatus = React.useCallback(function (next) {
          if (!next) return
          statusRef.current = next
          setStatus(next)
        }, [])
        React.useEffect(function () {
          // 自动轮询状态和版本更新（面板关闭时也生效），首次安装且未连接时自动打开引导面板
          var alive = true
          var statusTimer = null
          var openTimer = null
          var lastStatusAt = 0
          function applyStatus(next) {
            if (!alive || !next) return
            statusRef.current = next
            lastStatusAt = Date.now()
            setStatus(next)
          }
          function refreshStatus() {
            return api('GET', '/status').then(function (r) {
              if (!alive || !r.ok || !r.data) return
              applyStatus(r.data)
              if (autoChecked.current) return
              autoChecked.current = true
              if (!shouldAutoOpenOnboarding(r.data)) return
              markOnboardingSeen()
              openTimer = setTimeout(function () {
                if (!alive) return
                setGuide(true)
                setOpen(true)
              }, 350)
            }, function () {})
          }
          function refreshUpdate() {
            if (!probeUpdate) return
            probeUpdate().then(function (u) {
              if (!alive) return
              setLocalUpdate(u || null)
            }, function () {})
          }
          function schedule() {
            if (!alive) return
            clearTimeout(statusTimer)
            statusTimer = setTimeout(function () {
              if (typeof document === 'undefined' || document.visibilityState === 'visible') {
                refreshStatus().then(function () { refreshUpdate(); schedule() })
              } else {
                schedule()
              }
            }, STATUS_POLL_MS)
          }
          function onVisible() {
            if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return
            if (Date.now() - lastStatusAt < 10000) return
            refreshStatus().then(function () { refreshUpdate(); schedule() })
          }
          var unsubscribeProbe = probe && typeof probe.subscribe === 'function'
            ? probe.subscribe(function () { refreshUpdate() })
            : null
          refreshStatus()
          refreshUpdate()
          schedule()
          if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
          if (typeof window !== 'undefined') window.addEventListener('focus', onVisible)
          return function () {
            alive = false
            clearTimeout(statusTimer)
            if (openTimer) clearTimeout(openTimer)
            if (unsubscribeProbe) unsubscribeProbe()
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
            if (typeof window !== 'undefined') window.removeEventListener('focus', onVisible)
          }
        }, [])
        React.useEffect(function () {
          // 注册外部打开面板的入口：DSH 插件页启用引导里的「开始连接」会调用
          var opener = function () {
            markOnboardingSeen()
            setGuide(false)
            setOpen(true)
          }
          entryOpeners.push(opener)
          if (pendingOpenRequest) {
            pendingOpenRequest = false
            opener()
          }
          return function () {
            var i = entryOpeners.indexOf(opener)
            if (i >= 0) entryOpeners.splice(i, 1)
          }
        }, [])
        var openFromUser = function () {
          var current = statusRef.current
          if (current && shouldAutoOpenOnboarding(current)) {
            markOnboardingSeen()
            setGuide(true)
          } else {
            setGuide(false)
          }
          setOpen(true)
        }
        var look = entryPresentation(status, localUpdate)
        var tone = look.tone
        var title = look.title
        var badgeText = badgeLabel(tone)
        return h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'urm-trigger',
            'data-wide': wide ? 'wide' : 'rail',
            title: title,
            'aria-label': title,
            'aria-expanded': open,
            onClick: openFromUser,
          }, h(Icon, { size: wide ? 16 : 18 }), wide ? h('span', { className: 'urm-label' }, '远程访问') : null, tone ? h('span', { className: 'urm-badge' + (tone === 'ok' ? '' : ' ' + tone), 'aria-hidden': 'true' }, badgeText || null) : null),
          open ? ReactDOM.createPortal(h(Panel, { onClose: close, onStatus: onStatus, openPluginPage: openPluginPage, guide: guide, probeUpdate: probeUpdate }), document.body) : null)
      }
    }

    // cordis 插件（浏览器端）：只在本机页面（回环地址或桌面客户端 dsh-app://app）显示入口；经 UUMit 打开的远程页面不显示
    module.exports.name = 'uumit-remote'
    module.exports.inject = ['slots']
    module.exports.apply = function apply(ctx) {
      if (!isLocalPage(window.location)) return
      ensureStyle()
      var probe = createUpdateProbe()
      if (typeof ctx.inject === 'function') {
        try {
          // 可选依赖：旧版 DSH 没有插件管理器时，仍由平台心跳提示兜底
          ctx.inject(['remote', 'remote.pluginManager'], function (scope) {
            var pm = scope && scope.remote && scope.remote.pluginManager
            if (pm && typeof pm.listVersions === 'function') {
              probe.setFetcher(function () { return pm.listVersions(PLUGIN_NAME, {}) })
            }
          })
        } catch (e) {}
      }
      var React = require('react')
      var ReactDOM = require('react-dom')
      var Entry = createEntry(React, ReactDOM, ctx, probe)
      var ActivationGuide = createActivationGuide(React, ReactDOM)
      ctx.slots.inject('sidebar.footer.action', function () {
        try {
          return ctx.slots.register({ name: 'sidebar.footer.action', id: 'uumit-remote' }, Entry)
        } catch (e) {
          return function () {}
        }
      })
      try {
        // DSH 插件页的启用引导：用户从插件列表开关启用本插件后展示两步引导
        ctx.slots.inject('plugins.bundle.activation', function () {
          try {
            return ctx.slots.register({ name: 'plugins.bundle.activation', key: PLUGIN_NAME }, ActivationGuide)
          } catch (e) {
            return function () {}
          }
        })
      } catch (e) {}
    }
    module.exports.mountManager = mountManager
    module.exports.isLocalPage = isLocalPage
    module.exports.pairingCode = pairingCode
    module.exports.updateFingerprint = updateFingerprint
    module.exports.pluginUpdateFromVersionList = pluginUpdateFromVersionList
    module.exports.mergeStatusUpdate = mergeStatusUpdate
    module.exports.entryPresentation = entryPresentation
    module.exports.badgeLabel = badgeLabel
    module.exports.createUpdateProbe = createUpdateProbe
    module.exports.diagnosticsText = diagnosticsText
    module.exports.shareInviteText = shareInviteText
    module.exports.updateInstruction = updateInstruction
    module.exports.readDismiss = readDismiss
    module.exports.writeDismiss = writeDismiss
    module.exports.hasSeenOnboarding = hasSeenOnboarding
    module.exports.markOnboardingSeen = markOnboardingSeen
    module.exports.shouldAutoOpenOnboarding = shouldAutoOpenOnboarding
    return module.exports
  },
})

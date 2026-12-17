/* global createGlobeEngine */
(() => {
  'use strict'

  const REGION_VIEWS = {
    WORLD: { lon: 18, lat: 20, zoom: 1.0 },
    EUR: { lon: 12, lat: 51, zoom: 2.75 },
    EU: { lon: 11, lat: 50, zoom: 2.9 },
    NORD: { lon: 15, lat: 63, zoom: 3.4 },
    BALKAN: { lon: 21, lat: 43, zoom: 5.0 },
    NORAM: { lon: -97, lat: 42, zoom: 2.0 },
    AMER: { lon: -82, lat: 12, zoom: 1.15 },
    LATAM: { lon: -64, lat: -14, zoom: 1.75 },
    CARIB: { lon: -70, lat: 18, zoom: 4.5 },
    MIDEAST: { lon: 43, lat: 29, zoom: 3.3 },
    MENA: { lon: 20, lat: 26, zoom: 2.2 },
    AFR: { lon: 19, lat: 3, zoom: 1.85 },
    ASIA: { lon: 92, lat: 31, zoom: 1.85 },
    EAS: { lon: 118, lat: 35, zoom: 2.7 },
    SAS: { lon: 79, lat: 22, zoom: 3.2 },
    SEA: { lon: 112, lat: 6, zoom: 2.9 },
    CAS: { lon: 66, lat: 45, zoom: 3.2 },
    OCE: { lon: 142, lat: -24, zoom: 2.25 }
  }

  const CAT_COLORS = {
    news: ['#4f9cf0', 'rgba(79,156,240,0.16)'],
    sports: ['#3cc49f', 'rgba(60,196,159,0.16)'],
    movies: ['#f0b443', 'rgba(240,180,67,0.16)'],
    series: ['#e59d3c', 'rgba(229,157,60,0.16)'],
    classic: ['#d4a156', 'rgba(212,161,86,0.16)'],
    music: ['#e87b64', 'rgba(232,123,100,0.16)'],
    kids: ['#52c4dc', 'rgba(82,196,220,0.16)'],
    animation: ['#4ab7d9', 'rgba(74,183,217,0.16)'],
    family: ['#63c7b2', 'rgba(99,199,178,0.16)'],
    documentary: ['#7cc47f', 'rgba(124,196,127,0.16)'],
    science: ['#69be8e', 'rgba(105,190,142,0.16)'],
    education: ['#6eb3d4', 'rgba(110,179,212,0.16)'],
    comedy: ['#f2a65a', 'rgba(242,166,90,0.16)'],
    entertainment: ['#e69553', 'rgba(230,149,83,0.16)'],
    cooking: ['#e3b354', 'rgba(227,179,84,0.16)'],
    lifestyle: ['#d9a266', 'rgba(217,162,102,0.16)'],
    travel: ['#50b8a8', 'rgba(80,184,168,0.16)'],
    culture: ['#d97d54', 'rgba(217,125,84,0.16)'],
    business: ['#7c9ec2', 'rgba(124,158,194,0.16)'],
    weather: ['#5bb0d6', 'rgba(91,176,214,0.16)'],
    outdoor: ['#62b884', 'rgba(98,184,132,0.16)'],
    relax: ['#72bfb5', 'rgba(114,191,181,0.16)'],
    auto: ['#b89d76', 'rgba(184,157,118,0.16)'],
    shop: ['#cf926e', 'rgba(207,146,110,0.16)'],
    legislative: ['#8da2b8', 'rgba(141,162,184,0.15)'],
    public: ['#89a6bf', 'rgba(137,166,191,0.15)'],
    religious: ['#a6a08e', 'rgba(166,160,142,0.15)'],
    general: ['#9eb1c4', 'rgba(158,177,196,0.14)']
  }

  const LAYOUT_SLOTS = { '1x2': 2, '2x1': 2, '2x2': 4, '1+3': 4, '3x2': 6 }
  const STORAGE_KEY = 'meridian_iptv_v2'
  const ROW_H_CHANNEL = 70
  const ROW_H_COUNTRY = 52
  const OVERSCAN = 6

  const $ = id => document.getElementById(id)
  const dom = {
    app: $('app'),
    loading: $('loading'),
    loadingText: $('loading-text'),
    tooltip: $('tooltip'),
    brandBtn: $('brand-btn'),
    brandStats: $('brand-stats'),
    omniTrigger: $('omni-trigger'),
    omniTriggerText: $('omni-trigger-text'),
    omniKbd: $('omni-kbd'),
    modeGroup: $('mode-group'),
    projGroup: $('proj-group'),
    mobileModeGroup: $('mobile-mode-group'),
    mobileProjGroup: $('mobile-proj-group'),
    themeGroup: $('theme-group'),
    filtersBtn: $('filters-btn'),
    filtersBadge: $('filters-badge'),
    filterPopover: $('filter-popover'),
    filterClose: $('filter-close'),
    filterReset: $('filter-reset'),
    filterSummary: $('filter-summary'),
    fRegion: $('f-region'),
    fCategory: $('f-category'),
    fLanguage: $('f-language'),
    fProvider: $('f-provider'),
    fQuality: $('f-quality'),
    fProtocol: $('f-protocol'),
    fBrowser: $('f-browser'),
    fNogeo: $('f-nogeo'),
    f247: $('f-247'),
    fCross: $('f-cross'),
    fDay: $('f-noday'),
    fPinned: $('f-pinned'),
    mvBtn: $('mv-btn'),
    mvBadge: $('mv-badge'),
    savedBtn: $('saved-btn'),
    savedBadge: $('saved-badge'),
    settingsBtn: $('settings-btn'),
    settingsPopover: $('settings-popover'),
    settingsClose: $('settings-close'),
    sResPref: $('s-res-pref'),
    sMvResPref: $('s-mv-res-pref'),
    sAutoskip: $('s-autoskip'),
    sTerminator: $('s-terminator'),
    sLights: $('s-lights'),
    sRotate: $('s-rotate'),
    mWander: $('m-wander'),
    mSurprise: $('m-surprise'),
    pickFolderBtn: $('pick-folder-btn'),
    pickFilesBtn: $('pick-files-btn'),
    inputFolder: $('input-folder'),
    inputFiles: $('input-files'),
    loadSourceMeta: $('load-source-meta'),
    restoreBundledBtn: $('restore-bundled-btn'),
    rendererMeta: $('renderer-meta'),
    drawer: $('drawer'),
    drawerBack: $('drawer-back'),
    drawerFlag: $('drawer-flag'),
    drawerTitle: $('drawer-title'),
    drawerSub: $('drawer-sub'),
    drawerMv: $('drawer-mv'),
    drawerShuffle: $('drawer-shuffle'),
    drawerExport: $('drawer-export'),
    drawerClose: $('drawer-close'),
    catMix: $('cat-mix'),
    drawerTabs: $('drawer-tabs'),
    drawerSearch: $('drawer-search'),
    drawerSort: $('drawer-sort'),
    drawerCatsWrap: $('drawer-cats-wrap'),
    drawerCats: $('drawer-cats'),
    catsPrev: $('cats-prev'),
    catsNext: $('cats-next'),
    drawerSubfilters: $('drawer-subfilters'),
    drawerProv: $('drawer-prov'),
    dBrowser: $('d-browser'),
    dNogeo: $('d-nogeo'),
    d247: $('d-247'),
    dPinned: $('d-pinned'),
    drawerListWrap: $('drawer-list-wrap'),
    drawerSpacer: $('drawer-spacer'),
    drawerItems: $('drawer-items'),
    drawerEmpty: $('drawer-empty'),
    drawerEmptyTitle: $('drawer-empty-title'),
    drawerEmptyCopy: $('drawer-empty-copy'),
    drawerEmptyBtn: $('drawer-empty-btn'),
    player: $('player'),
    playerIdentBtn: $('player-ident-btn'),
    playerFlag: $('player-flag'),
    playerTitle: $('player-title'),
    playerStatus: $('player-status'),
    playerSub: $('player-sub'),
    pPrev: $('p-prev'),
    pShuffle: $('p-shuffle'),
    pNext: $('p-next'),
    pPin: $('p-pin'),
    pFav: $('p-fav'),
    pAddMv: $('p-add-mv'),
    pPip: $('p-pip'),
    pTheater: $('p-theater'),
    pMin: $('p-min'),
    pClose: $('p-close'),
    video: $('video'),
    playerState: $('player-state'),
    playerStateTitle: $('player-state-title'),
    playerStateMsg: $('player-state-msg'),
    playerStateActions: $('player-state-actions'),
    autoskipBar: $('autoskip-bar'),
    autoskipText: $('autoskip-text'),
    autoskipStay: $('autoskip-stay'),
    playerMirrors: $('player-mirrors'),
    mPrevBtn: $('m-prev-btn'),
    mPickerBtn: $('m-picker-btn'),
    mPickerLabel: $('m-picker-label'),
    mNextBtn: $('m-next-btn'),
    mirrorPopover: $('mirror-popover'),
    mirrorSearchWrap: $('mirror-search-wrap'),
    mirrorSearch: $('mirror-search'),
    mirrorCount: $('mirror-count'),
    mirrorList: $('mirror-list'),
    pCopyUrl: $('p-copy-url'),
    pCopyMpv: $('p-copy-mpv'),
    pCopyVlc: $('p-copy-vlc'),
    pDlM3u: $('p-dl-m3u'),
    pInfoBtn: $('p-info-btn'),
    pInfoPanel: $('p-info-panel'),
    pLevel: $('p-level'),
    pResPin: $('p-res-pin'),
    pAudio: $('p-audio'),
    pTelemetry: $('p-telemetry'),
    pinnedDock: $('pinned-dock'),
    pinnedChips: $('pinned-chips'),
    pinnedOpenMv: $('pinned-open-mv'),
    legendMax: $('legend-max'),
    arcLegend: $('arc-legend'),
    arcsToggle: $('arcs-toggle'),
    regionJump: $('region-jump'),
    utcClock: $('utc-clock'),
    wanderBtn: $('wander-btn'),
    surpriseBtn: $('surprise-btn'),
    shuffleBtn: $('shuffle-btn'),
    browsePill: $('browse-pill'),
    zoomIn: $('zoom-in'),
    zoomOut: $('zoom-out'),
    zoomReset: $('zoom-reset'),
    keysBtn: $('keys-btn'),
    omniModal: $('omni-modal'),
    omniInput: $('omni-input'),
    omniModeTag: $('omni-mode-tag'),
    omniClear: $('omni-clear'),
    omniBody: $('omni-body'),
    omniStatus: $('omni-status'),
    keysModal: $('keys-modal'),
    keysClose: $('keys-close'),
    mvOverlay: $('mv-overlay'),
    mvCountLabel: $('mv-count-label'),
    mvLayoutGroup: $('mv-layout-group'),
    mvAddBtn: $('mv-add-btn'),
    mvPreset: $('mv-preset'),
    mvQuality: $('mv-quality'),
    mvMuteAll: $('mv-mute-all'),
    mvClear: $('mv-clear'),
    mvClose: $('mv-close'),
    mvGrid: $('mv-grid'),
    dropzone: $('dropzone'),
    toast: $('toast')
  }

  const state = {
    theme: 'dark',
    proj: '3d',
    mode: 'both',
    terminator: true,
    lights: true,
    autoRotate: true,
    showArcs: true,
    resPref: 'auto',
    mvResPref: '720',
    autoSkip: true,
    shuffle: false,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,

    filters: {
      region: '',
      category: -1,
      language: -1,
      provider: -1,
      quality: 0,
      protocol: 'any',
      browserOnly: false,
      noGeo: false,
      only247: false,
      crossOnly: false,
      dayOnly: false,
      pinnedOnly: false
    },

    rawPayload: null,
    isCustomCatalog: false,
    cats: [],
    langs: [],
    provs: [''],
    refs: [''],
    uas: [''],
    nets: [''],
    regs: [],
    regSets: new Map(),
    ctry: new Map(),
    streams: [],
    streamByUrl: new Map(),
    mirrorsByKey: new Map(),
    bundledMetaByChannel: new Map(),

    matchingTotal: 0,
    countryCounts: new Map(),
    activeCountries: 0,
    maxCountryCount: 1,

    selectedCode: null,
    drawerView: null, // null | 'country' | 'directory' | 'saved'
    drawerTab: 'all',
    drawerQuery: '',
    drawerSort: 'quality',
    drawerCat: -1,
    drawerProv: -1,
    drawerRows: [],
    drawerDiffs: new Map(),
    lastRenderRange: '',

    pinned: [], // ordered array of URLs
    pinnedSet: new Set(),
    favs: new Set(),
    recent: [],
    health: new Map(), // url -> 'ok' | 'fail'

    playing: null,
    playQueue: [],
    playQueueIdx: -1,
    shuffleHistory: [],
    consecutiveFails: 0,
    autoSkipTimer: null,
    playToken: 0,
    hls: null,
    hlsPromise: null,
    hlsTriedRecover: false,
    activeMirrors: [],
    activeMirrorDiffs: new Map(),
    currentResPolicy: 'auto',

    // Multi-View
    mvOpen: false,
    mvLayout: '2x2',
    mvUrls: [],
    mvAudioIdx: 0,
    mvTiles: [], // { slot, stream, hls, video, token, triedRecover, el }
    mvDragSrc: -1,
    mvAddTargetSlot: -1,

    // Omnisearch
    omniMode: 'global', // 'global' | 'mv'
    omniItems: [],
    omniActiveIdx: 0,
    omniExpandLimit: 32,

    toastTimer: null,
    tzFormatters: new Map()
  }

  let globe = null

  // --- Utilities ---
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }
  function fmtNum(n) { return n.toLocaleString('en-US') }
  function fmtCompact(n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n) }
  function normalizeCode(c) {
    if (!c) return ''
    const u = String(c).trim().toUpperCase()
    return u === 'GB' ? 'UK' : u
  }

  function formatProvider(raw) {
    if (!raw) return 'Direct'
    const map = {
      samsung: 'Samsung TV Plus', pluto: 'Pluto TV', rakuten: 'Rakuten TV', distro: 'DistroTV',
      amagi: 'Amagi', plex: 'Plex', roku: 'The Roku Channel', pbs: 'PBS', local: 'Local',
      tubi: 'Tubi', xumo: 'Xumo', lg: 'LG Channels', vizio: 'Vizio WatchFree+', firetv: 'Fire TV',
      cbsn: 'CBS News', abcnews: 'ABC News', cctv: 'CCTV', cgtn: 'CGTN', canelatv: 'Canela.TV',
      stingray: 'Stingray', fashiontv: 'FashionTV', klowdtv: 'KlowdTV', vix: 'ViX', bbc: 'BBC',
      glewedtv: 'GlewedTV', stirr: 'STIRR', redbox: 'Redbox', freecast: 'FreeCast', rtve: 'RTVE',
      rai: 'RAI', bfm: 'BFM', traceplus: 'TRACE+', groupecanalplus: 'Canal+', groupem6: 'M6',
      nhk: 'NHK', jiotv: 'JioTV', moveonjoy: 'MoveOnJoy', sling: 'Sling Freestream', '3abn': '3ABN', '30a': '30A'
    }
    return map[raw] || raw.replace(/_/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase())
  }

  function catStyle(catId) {
    return CAT_COLORS[catId] || CAT_COLORS.general
  }

  function initials(title) {
    const clean = title.replace(/[^A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\s]/g, '').trim()
    if (!clean) return 'TV'
    const parts = clean.split(/\s+/).filter(Boolean)
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : clean.slice(0, 2)).toUpperCase()
  }

  function shellQuote(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'" }

  function localTimeFor(tz) {
    if (!tz) return ''
    try {
      let fmt = state.tzFormatters.get(tz)
      if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
        state.tzFormatters.set(tz, fmt)
      }
      return fmt.format(new Date())
    } catch { return '' }
  }

  function countryInfo(code) {
    return state.ctry.get(code) || { code, name: code, flag: '', tz: 'UTC', centroid: null, feature: null, area: 0, hasPoly: false }
  }

  function showToast(msg) {
    dom.toast.textContent = msg
    dom.toast.hidden = false
    clearTimeout(state.toastTimer)
    state.toastTimer = setTimeout(() => { dom.toast.hidden = true }, 2500)
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text)
      else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      }
      showToast(label)
    } catch { showToast('Copy failed — check browser permissions') }
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function streamToM3uEntry(s) {
    let full = s.title
    if (s.res) full += ` (${s.res}${s.interlaced ? 'i' : 'p'})`
    if (s.isHevc) full += ' (HEVC)'
    const labels = []
    if (s.not247) labels.push('Not 24/7')
    if (s.geo) labels.push('Geo-blocked')
    if (labels.length) full += ` [${labels.join(';')}]`
    const catName = s.catNames[0] || ''
    let head = `#EXTINF:-1 tvg-id="${s.tvgId}"`
    if (catName) head += ` group-title="${catName}"`
    head += `,${full}`
    const lines = [head]
    if (s.ref) lines.push(`#EXTVLCOPT:http-referrer=${s.ref}`)
    if (s.ua) lines.push(`#EXTVLCOPT:http-user-agent=${s.ua}`)
    lines.push(s.url)
    return lines.join('\r\n')
  }

  function exportM3u(streams, filename) {
    if (!streams.length) { showToast('No streams to export'); return }
    downloadFile(filename, '#EXTM3U\r\n' + streams.map(streamToM3uEntry).join('\r\n') + '\r\n')
    showToast(`Downloaded ${filename} (${fmtNum(streams.length)} ${streams.length === 1 ? 'stream' : 'streams'})`)
  }

  function buildMpvCmd(s) {
    const parts = ['mpv']
    if (s.ref) parts.push(`--referrer=${shellQuote(s.ref)}`)
    if (s.ua) parts.push(`--user-agent=${shellQuote(s.ua)}`)
    parts.push(shellQuote(s.url))
    return parts.join(' ')
  }

  function buildVlcCmd(s) {
    const parts = ['vlc', shellQuote(s.url)]
    if (s.ref) parts.push(shellQuote(`:http-referrer=${s.ref}`))
    if (s.ua) parts.push(shellQuote(`:http-user-agent=${s.ua}`))
    return parts.join(' ')
  }

  function safeSlug(title) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'stream'
  }

  // --- URL Parsing & Smart Duplicate Disambiguation ---
  const GENERIC_FILES = new Set(['index.m3u8', 'playlist.m3u8', 'master.m3u8', 'live.m3u8', 'stream.m3u8', 'chunklist.m3u8', 'manifest.mpd', 'index.mpd', 'live.livx', 'hls', 'live', 'play', 'out', 'v1'])

  function parseUrlMeta(rawUrl) {
    try {
      const u = new URL(rawUrl)
      const host = u.hostname.replace(/^www\./, '')
      const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')
      const port = u.port && !((u.protocol === 'https:' && u.port === '443') || (u.protocol === 'http:' && u.port === '80')) ? `:${u.port}` : ''
      const hostPort = host + port
      let shortDomain = hostPort
      let sub = ''
      if (!isIp) {
        const parts = host.split('.')
        if (parts.length > 2) {
          const last2 = parts.slice(-2).join('.')
          const sld = new Set(['co.uk', 'com.au', 'com.br', 'co.il', 'co.jp', 'co.kr', 'com.mx', 'com.ar', 'com.tr', 'com.tw', 'com.hk', 'co.nz', 'co.za', 'com.co', 'com.pe', 'com.cn'])
          const keep = sld.has(last2) && parts.length > 3 ? 3 : 2
          shortDomain = parts.slice(-keep).join('.') + port
          sub = parts.slice(0, -keep).join('.')
        }
      }
      const segments = u.pathname.split('/').filter(Boolean)
      const query = u.search ? u.search.slice(1) : ''
      return { host, hostPort, shortDomain, sub, isIp, segments, query, scheme: u.protocol.replace(':', '').toUpperCase() }
    } catch {
      return { host: '', hostPort: '', shortDomain: '', sub: '', isIp: false, segments: [], query: '', scheme: '' }
    }
  }

  function formatPathHint(s, allSiblings) {
    const segs = s.um.segments
    if (segs.length) {
      // Find segments that vary across siblings sharing the same hostPort
      const sameHost = allSiblings.filter(x => x.um.hostPort === s.um.hostPort)
      const allSegSets = sameHost.map(x => new Set(x.um.segments))
      const uniqueSegs = segs.filter((seg, idx) => {
        if (GENERIC_FILES.has(seg.toLowerCase())) return false
        return allSegSets.some(set => !set.has(seg)) || sameHost.some(x => x.um.segments[idx] !== seg)
      })
      if (uniqueSegs.length) {
        // Detect Akamai-style "-b" backup when counterpart without "-b" exists
        const labels = []
        for (const seg of uniqueSegs) {
          const clean = seg.replace(/\.(m3u8|mpd|mp4|ts|flv)$/i, '')
          if (clean.endsWith('-b') && sameHost.some(x => x.um.segments.includes(clean.slice(0, -2)))) {
            labels.push('backup')
          } else if (sameHost.some(x => x.um.segments.includes(clean + '-b'))) {
            labels.push('primary')
          } else {
            const bm = clean.match(/^(?:master|index|playlist|stream)_(\d{3,5})$/i)
            if (bm) labels.push(`${bm[1]}k`)
            else if (clean.length <= 24) labels.push(clean)
            else labels.push(clean.slice(0, 10) + '…' + clean.slice(-6))
          }
          if (labels.length >= 2) break
        }
        return labels.join('/')
      }
      // Fallback: last non-generic segment
      for (let i = segs.length - 1; i >= 0; i--) {
        if (!GENERIC_FILES.has(segs[i].toLowerCase())) {
          const c = segs[i].replace(/\.(m3u8|mpd)$/i, '')
          return c.length > 22 ? c.slice(0, 12) + '…' + c.slice(-5) : c
        }
      }
    }
    if (s.um.query) {
      const q = s.um.query
      return q.length > 20 ? '?' + q.slice(0, 18) + '…' : '?' + q
    }
    return ''
  }

  function computeDisambiguators(list, groupByTitle = true) {
    const out = new Map() // stream.idx -> { short, full, count, rank }
    const groups = new Map()
    for (const s of list) {
      const key = groupByTitle ? s.title.toLowerCase().trim() : '__all__'
      let arr = groups.get(key)
      if (!arr) { arr = []; groups.set(key, arr) }
      arr.push(s)
    }

    for (const group of groups.values()) {
      if (groupByTitle && group.length < 2) continue
      const diffSet = fn => new Set(group.map(fn)).size > 1
      const vHost = diffSet(s => s.host)
      const vFeed = diffSet(s => s.feed || '')
      const vProv = diffSet(s => s.provIdx)
      const vRes = diffSet(s => `${s.res}${s.interlaced ? 'i' : 'p'}`)
      const vHevc = diffSet(s => s.isHevc)
      const vDom = diffSet(s => s.um.shortDomain)
      const vHostPort = diffSet(s => s.um.hostPort)
      const vFmt = diffSet(s => `${s.proto}:${s.isMpd ? 'mpd' : s.isHls ? 'hls' : s.isMp4 ? 'mp4' : 'raw'}`)
      const vHeaders = diffSet(s => s.hasHeaders)
      const vGeo = diffSet(s => s.geo)

      // Count collisions per domain to know when to expose subdomain or path hint
      const domCounts = new Map()
      const hpCounts = new Map()
      for (const s of group) {
        domCounts.set(s.um.shortDomain, (domCounts.get(s.um.shortDomain) || 0) + 1)
        hpCounts.set(s.um.hostPort, (hpCounts.get(s.um.hostPort) || 0) + 1)
      }

      const seenShort = new Map()
      group.forEach((s, i) => {
        const shortParts = []
        const fullParts = []

        if (!groupByTitle && vHost) {
          const ci = countryInfo(s.host)
          fullParts.push(`${ci.flag || ci.code} ${ci.code}`)
        }
        if (vFeed && s.feed && s.feed !== 'SD') {
          if (!s.title.toLowerCase().includes(s.feed.toLowerCase())) shortParts.push(s.feed)
          fullParts.push(`@${s.feed}`)
        }
        if (vProv) {
          const pl = s.provRaw ? s.provLabel : 'Direct'
          if (groupByTitle) shortParts.push(pl)
          fullParts.push(pl)
        }
        if (!groupByTitle && vRes) {
          fullParts.push(s.res >= 2160 ? '4K' : s.res ? `${s.res}${s.interlaced ? 'i' : 'p'}` : 'Auto')
        }
        if (!groupByTitle && vHevc && s.isHevc) fullParts.push('HEVC')

        if (vHostPort || !vProv) {
          const useFullHost = domCounts.get(s.um.shortDomain) > 1 && s.um.sub
          const hostLabel = useFullHost ? s.um.hostPort : s.um.shortDomain
          if (hostLabel) {
            const needHostInShort = !vProv || (vProv && domCounts.size > 1 && group.filter(x => x.provIdx === s.provIdx).length > 1) || !vFeed
            if (needHostInShort && (vDom || vHostPort || hpCounts.get(s.um.hostPort) > 1)) {
              const compactHost = useFullHost && s.um.sub.length > 18 ? s.um.sub.slice(0, 14) + '….' + s.um.shortDomain : hostLabel
              shortParts.push(compactHost)
            }
            fullParts.push(hostLabel)
          }
        }

        if (hpCounts.get(s.um.hostPort) > 1) {
          const hint = formatPathHint(s, group)
          if (hint) {
            shortParts.push(hint)
            fullParts.push(hint)
          }
        }

        if (vFmt) {
          const fmt = s.isMpd ? 'DASH' : s.isHls ? 'HLS' : s.isMp4 ? 'MP4' : s.um.scheme
          if (fmt && (s.isMpd || s.proto !== 'https')) fullParts.push(`${s.proto.toUpperCase()} ${fmt}`)
          else if (!groupByTitle && fmt) fullParts.push(fmt)
        }
        if (vHeaders && s.hasHeaders && !groupByTitle) fullParts.push('Headers')
        if (vGeo && s.geo && !groupByTitle) fullParts.push('Geo')

        let short = shortParts.filter(Boolean).slice(0, 2).join(' · ')
        if (!short) short = fullParts[0] || `Mirror #${i + 1}`
        let full = fullParts.filter(Boolean).join(' · ') || `Mirror #${i + 1}`

        const prev = seenShort.get(short) || 0
        seenShort.set(short, prev + 1)
        out.set(s.idx, { short, full, count: group.length, rank: i + 1, _dupKey: short })
      })

      // Append #1/#2 only when two siblings ended up with identical short labels
      const running = new Map()
      for (const s of group) {
        const entry = out.get(s.idx)
        if ((seenShort.get(entry._dupKey) || 0) > 1) {
          const n = (running.get(entry._dupKey) || 0) + 1
          running.set(entry._dupKey, n)
          entry.short = `${entry.short} #${n}`
          entry.full = `${entry.full} #${n}`
        }
      }
    }
    return out
  }

  function streamTooltip(s, diff) {
    const lines = [s.title]
    if (diff) lines.push(`Stream: ${diff.full}`)
    lines.push(`File: streams/${s.srcFile}`)
    if (s.tvgId) lines.push(`ID: ${s.tvgId}`)
    lines.push(`Host: ${s.um.hostPort || s.url}`)
    if (s.net) lines.push(`Network: ${s.net}`)
    if (s.ref) lines.push(`Referer: ${s.ref}`)
    if (s.ua) lines.push('Custom User-Agent set')
    return lines.join('\n')
  }

  // --- Preferences ---
  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('meridian_iptv_v1')
      if (!raw) return
      const p = JSON.parse(raw)
      if (p.theme === 'light' || p.theme === 'dark') state.theme = p.theme
      if (p.proj === '2d' || p.proj === '3d') state.proj = p.proj
      if (p.mode === 'host' || p.mode === 'origin' || p.mode === 'both') state.mode = p.mode
      if (typeof p.terminator === 'boolean') state.terminator = p.terminator
      if (typeof p.lights === 'boolean') state.lights = p.lights
      if (typeof p.autoRotate === 'boolean') state.autoRotate = p.autoRotate
      if (typeof p.autoSkip === 'boolean') state.autoSkip = p.autoSkip
      if (typeof p.resPref === 'string') state.resPref = p.resPref
      if (typeof p.mvResPref === 'string') state.mvResPref = p.mvResPref
      if (Array.isArray(p.pinned)) {
        state.pinned = [...new Set(p.pinned)]
        state.pinnedSet = new Set(state.pinned)
      }
      if (Array.isArray(p.favs)) state.favs = new Set(p.favs)
      if (Array.isArray(p.recent)) state.recent = p.recent.slice(0, 30)
      if (Array.isArray(p.mvUrls)) state.mvUrls = p.mvUrls.slice(0, 6)
      if (LAYOUT_SLOTS[p.mvLayout]) state.mvLayout = p.mvLayout
    } catch { /* ignore */ }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        theme: state.theme,
        proj: state.proj,
        mode: state.mode,
        terminator: state.terminator,
        lights: state.lights,
        autoRotate: state.autoRotate,
        autoSkip: state.autoSkip,
        resPref: state.resPref,
        mvResPref: state.mvResPref,
        pinned: state.pinned,
        favs: [...state.favs],
        recent: state.recent.slice(0, 30),
        mvUrls: state.mvUrls.slice(0, 6),
        mvLayout: state.mvLayout
      }))
    } catch { /* ignore */ }
  }

  // --- Offline Gzip Loader ---
  async function gunzipElement(id) {
    const el = $(id)
    if (!el) return null
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Requires a modern browser with DecompressionStream (Chrome 80+, Edge 80+, Firefox 113+, Safari 16.4+).')
    }
    const b64 = el.textContent.replace(/\s+/g, '')
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  }

  function ensureHls() {
    if (window.Hls) return Promise.resolve(window.Hls)
    if (!state.hlsPromise) {
      state.hlsPromise = gunzipElement('atlas-hls-gz').then(code => {
        const script = document.createElement('script')
        script.textContent = code
        document.head.appendChild(script)
        return window.Hls
      })
    }
    return state.hlsPromise
  }

  // --- Catalog Hydration ---
  function buildStreamObject(idx, row, payload) {
    const host = row[0]
    const origin = row[1] || host
    const title = row[2]
    const url = row[3]
    const tvgId = row[4] || ''
    const provIdx = row[5] || 0
    const res = row[6] || 0
    const flags = row[7] || 0
    const catMask = row[8] || 0
    const langPack = row[9]
    const ref = payload.refs[row[10] || 0] || ''
    const ua = payload.uas[row[11] || 0] || ''
    const net = payload.nets[row[12] || 0] || ''
    const web = row[13] || ''

    const at = tvgId.indexOf('@')
    const channelId = at >= 0 ? tvgId.slice(0, at) : tvgId
    const feed = at >= 0 ? tvgId.slice(at + 1) : ''

    const catIds = []
    if (catMask) {
      for (let i = 0; i < payload.cats.length; i++) {
        if (catMask & (1 << i)) catIds.push(i)
      }
    }
    const langIds = langPack === -1 || langPack == null ? [] : Array.isArray(langPack) ? langPack : [langPack]
    const provRaw = payload.provs[provIdx] || ''
    const provLabel = formatProvider(provRaw)
    const protoBits = flags & 96
    const proto = protoBits === 32 ? 'http' : protoBits === 64 ? 'other' : 'https'
    const isHls = Boolean(flags & 128)
    const isMpd = Boolean(flags & 256)
    const isMp4 = Boolean(flags & 512)
    const isHevc = Boolean(flags & 2048)

    const hostName = payload.ctry[host]?.[0] || host
    const originName = origin === host ? hostName : (payload.ctry[origin]?.[0] || origin)
    const catSlugs = catIds.map(i => payload.cats[i]?.[0] || '').filter(Boolean)
    const catNames = catIds.map(i => payload.cats[i]?.[1] || '').filter(Boolean)
    const langNames = langIds.map(i => payload.langs[i]?.[1] || '').filter(Boolean)
    const um = parseUrlMeta(url)
    const resStr = res >= 2160 ? '4k 2160p' : res ? `${res}${flags & 4 ? 'i' : 'p'}` : ''

    const search = [
      title, channelId, feed, host, origin, hostName, originName,
      provRaw, provLabel, net, um.hostPort, resStr,
      isHevc ? 'hevc h265' : '', isMpd ? 'dash mpd' : isHls ? 'hls' : '',
      proto, catNames.join(' '), langNames.join(' ')
    ].join(' ').toLowerCase()

    const mirrorKey = channelId || `t:${host}:${title.toLowerCase().trim()}`

    return {
      idx, host, origin, cross: host !== origin,
      title, url, tvgId, channelId, feed, mirrorKey,
      provIdx, provRaw, provLabel, res,
      interlaced: Boolean(flags & 4),
      geo: Boolean(flags & 1),
      not247: Boolean(flags & 2),
      isNsfw: Boolean(flags & 8),
      hasHeaders: Boolean(flags & 16),
      isHevc, proto, isHls, isMpd, isMp4,
      browserReady: Boolean(flags & 1024),
      catMask, catIds, catSlugs, catNames, langIds, langNames,
      ref, ua, net, web, um, search,
      srcFile: provRaw ? `${host.toLowerCase()}_${provRaw}.m3u` : `${host.toLowerCase()}.m3u`
    }
  }

  function hydrateStreams(payload, rememberMeta, instantGlobe = false) {
    state.cats = payload.cats || []
    state.langs = payload.langs || []
    state.provs = payload.provs || ['']
    state.refs = payload.refs || ['']
    state.uas = payload.uas || ['']
    state.nets = payload.nets || ['']
    state.regs = payload.regs || []
    state.regSets = new Map(state.regs.map(r => [r[0], new Set(r[2])]))

    const list = new Array(payload.s.length)
    const byUrl = new Map()
    const mirrors = new Map()

    for (let i = 0; i < payload.s.length; i++) {
      const s = buildStreamObject(i, payload.s[i], payload)
      list[i] = s
      if (!byUrl.has(s.url)) byUrl.set(s.url, s)
      let arr = mirrors.get(s.mirrorKey)
      if (!arr) { arr = []; mirrors.set(s.mirrorKey, arr) }
      arr.push(s)
      if (rememberMeta && s.channelId && !state.bundledMetaByChannel.has(s.channelId)) {
        state.bundledMetaByChannel.set(s.channelId, {
          origin: s.origin, catMask: s.catMask, langIds: s.langIds, net: s.net, web: s.web
        })
      }
    }

    state.streams = list
    state.streamByUrl = byUrl
    state.mirrorsByKey = mirrors

    populateFilterDropdowns()
    recomputeCounts(instantGlobe)
    syncPinnedUI()
    updateMvBadge()
  }

  function populateFilterDropdowns() {
    dom.fRegion.innerHTML =
      '<option value="">All regions</option>' +
      state.regs.map(r => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('')

    const catT = new Array(state.cats.length).fill(0)
    const langT = new Array(state.langs.length).fill(0)
    const provT = new Array(state.provs.length).fill(0)
    for (const s of state.streams) {
      for (const ci of s.catIds) catT[ci]++
      for (const li of s.langIds) langT[li]++
      provT[s.provIdx]++
    }

    dom.fCategory.innerHTML =
      '<option value="-1">All categories</option>' +
      state.cats.map((c, i) => ({ i, name: c[1], n: catT[i] })).filter(x => x.n > 0).sort((a, b) => b.n - a.n)
        .map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')

    dom.fLanguage.innerHTML =
      '<option value="-1">All languages</option>' +
      state.langs.map((l, i) => ({ i, name: l[1], n: langT[i] })).filter(x => x.n > 0).sort((a, b) => b.n - a.n)
        .map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')

    dom.fProvider.innerHTML =
      '<option value="-1">All services</option>' +
      `<option value="0">Direct / main playlists (${fmtNum(provT[0])})</option>` +
      state.provs.map((p, i) => ({ i, name: formatProvider(p), n: provT[i] })).filter(x => x.i > 0 && x.n > 0).sort((a, b) => b.n - a.n)
        .map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')
  }

  // --- Filtering ---
  function matchesTokens(searchStr, tokens) {
    for (let i = 0; i < tokens.length; i++) {
      if (!searchStr.includes(tokens[i])) return false
    }
    return true
  }

  function passesGlobalFilters(s) {
    const f = state.filters
    if (f.category >= 0 && !(s.catMask & (1 << f.category))) return false
    if (f.language >= 0 && !s.langIds.includes(f.language)) return false
    if (f.provider >= 0 && s.provIdx !== f.provider) return false
    if (f.quality > 0 && s.res < f.quality) return false
    if (f.protocol !== 'any' && s.proto !== f.protocol) return false
    if (f.browserOnly && !s.browserReady) return false
    if (f.noGeo && s.geo) return false
    if (f.only247 && s.not247) return false
    if (f.crossOnly && !s.cross) return false
    if (f.pinnedOnly && !state.pinnedSet.has(s.url)) return false
    if (f.dayOnly && globe) {
      const info = countryInfo(state.mode === 'origin' ? s.origin : s.host)
      if (!globe.isDaytime(info.centroid)) return false
    }
    if (f.region) {
      const set = state.regSets.get(f.region)
      if (set) {
        if (state.mode === 'host' && !set.has(s.host)) return false
        if (state.mode === 'origin' && !set.has(s.origin)) return false
        if (state.mode === 'both' && !set.has(s.host) && !set.has(s.origin)) return false
      }
    }
    return true
  }

  function activeFilterCount() {
    const f = state.filters
    return (
      (f.region ? 1 : 0) + (f.category >= 0 ? 1 : 0) + (f.language >= 0 ? 1 : 0) +
      (f.provider >= 0 ? 1 : 0) + (f.quality > 0 ? 1 : 0) + (f.protocol !== 'any' ? 1 : 0) +
      (f.browserOnly ? 1 : 0) + (f.noGeo ? 1 : 0) + (f.only247 ? 1 : 0) +
      (f.crossOnly ? 1 : 0) + (f.dayOnly ? 1 : 0) + (f.pinnedOnly ? 1 : 0)
    )
  }

  function recomputeCounts(instant = false) {
    const counts = new Map()
    const ensure = code => {
      let o = counts.get(code)
      if (!o) {
        o = { total: 0, all: 0, host: 0, origin: 0, cross: 0, browser: 0, catCounts: new Map() }
        counts.set(code, o)
      }
      return o
    }
    const mode = state.mode
    const regSet = state.filters.region ? state.regSets.get(state.filters.region) : null
    let matching = 0

    for (const s of state.streams) {
      if (!passesGlobalFilters(s)) continue
      matching++
      const inHost = !regSet || regSet.has(s.host)
      const inOrigin = !regSet || regSet.has(s.origin)

      if (inHost) {
        const o = ensure(s.host)
        o.all++
        o.host++
        if (!s.cross) o.origin++
        else o.cross++
        if (mode === 'host' || mode === 'both') {
          o.total++
          if (s.browserReady) o.browser++
          for (const ci of s.catIds) o.catCounts.set(ci, (o.catCounts.get(ci) || 0) + 1)
        }
      }
      if (inOrigin) {
        const o = ensure(s.origin)
        if (s.cross) { o.all++; o.origin++; o.cross++ }
        if (mode === 'origin' || (mode === 'both' && s.cross)) {
          o.total++
          if (s.browserReady) o.browser++
          for (const ci of s.catIds) o.catCounts.set(ci, (o.catCounts.get(ci) || 0) + 1)
        }
      }
    }

    let maxC = 1
    let activeC = 0
    for (const o of counts.values()) {
      if (o.total > 0) {
        activeC++
        if (o.total > maxC) maxC = o.total
      }
    }

    state.matchingTotal = matching
    state.countryCounts = counts
    state.activeCountries = activeC
    state.maxCountryCount = maxC

    const nf = activeFilterCount()
    dom.filtersBadge.textContent = String(nf)
    dom.filtersBadge.hidden = nf === 0
    dom.legendMax.textContent = fmtCompact(maxC)
    dom.brandStats.textContent = `${fmtNum(matching)} ${nf > 0 ? 'matching' : 'streams'} · ${activeC} ${activeC === 1 ? 'country' : 'countries'}`
    dom.filterSummary.textContent = `${fmtNum(matching)} streams · ${activeC} countries`
    dom.browsePill.querySelector('span').textContent = `Browse ${activeC} ${activeC === 1 ? 'country' : 'countries'}`

    // Sync filter pills
    const syncP = (el, val) => el.setAttribute('aria-pressed', String(val))
    syncP(dom.fBrowser, state.filters.browserOnly)
    syncP(dom.dBrowser, state.filters.browserOnly)
    syncP(dom.fNogeo, state.filters.noGeo)
    syncP(dom.dNogeo, state.filters.noGeo)
    syncP(dom.f247, state.filters.only247)
    syncP(dom.d247, state.filters.only247)
    syncP(dom.fCross, state.filters.crossOnly)
    syncP(dom.fDay, state.filters.dayOnly)
    syncP(dom.fPinned, state.filters.pinnedOnly)
    syncP(dom.dPinned, state.filters.pinnedOnly)

    if (globe) {
      globe.setCounts(counts, maxC, instant)
      if (state.selectedCode) globe.setSelection(state.selectedCode, computeArcs(state.selectedCode))
    }
    if (state.drawerView) refreshDrawerData()
  }

  function computeArcs(code) {
    const src = countryInfo(code)
    if (!src.centroid) { dom.arcLegend.hidden = true; return [] }
    const inbound = new Map()
    const outbound = new Map()
    for (const s of state.streams) {
      if (!s.cross || !passesGlobalFilters(s)) continue
      if (s.host === code) inbound.set(s.origin, (inbound.get(s.origin) || 0) + 1)
      else if (s.origin === code) outbound.set(s.host, (outbound.get(s.host) || 0) + 1)
    }
    const arcs = []
    let phase = 0
    for (const [other, count] of [...inbound.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)) {
      const o = countryInfo(other)
      if (o.centroid) arcs.push({ from: o.centroid, to: src.centroid, count, dir: 'in', other, phase: (phase += 0.17) % 1 })
    }
    for (const [other, count] of [...outbound.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)) {
      const o = countryInfo(other)
      if (o.centroid) arcs.push({ from: src.centroid, to: o.centroid, count, dir: 'out', other, phase: (phase += 0.23) % 1 })
    }
    dom.arcLegend.hidden = arcs.length === 0
    return arcs
  }

  // --- Tooltip ---
  function handleHover(code, x, y) {
    if (!code) { dom.tooltip.hidden = true; return }
    const info = countryInfo(code)
    const st = state.countryCounts.get(code)
    const total = st?.total || 0
    const time = localTimeFor(info.tz)
    const icon = globe ? globe.dayIcon(info.centroid) : ''
    let split = ''
    if (st && st.cross > 0) split = ` <span class="muted">(${fmtCompact(st.host)} host · ${fmtCompact(st.origin)} origin)</span>`
    let topCats = ''
    if (st && st.catCounts.size) {
      topCats = [...st.catCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([ci]) => state.cats[ci]?.[1]).filter(Boolean).join(' · ')
    }
    dom.tooltip.innerHTML =
      `<div class="tt-head">${info.flag ? `<span class="tt-flag">${info.flag}</span>` : ''}<span class="tt-name">${esc(info.name)}</span>` +
      `${time ? `<span class="tt-time">${icon ? icon + ' ' : ''}${esc(time)}</span>` : ''}</div>` +
      `<div class="tt-count">${total > 0 ? `<strong>${fmtNum(total)}</strong> ${total === 1 ? 'stream' : 'streams'}${split}` : '<span class="muted">No matching streams</span>'}</div>` +
      (topCats ? `<div class="tt-cats">${esc(topCats)}</div>` : '')
    dom.tooltip.hidden = false
    const rect = dom.tooltip.getBoundingClientRect()
    const pad = 14
    let tx = x + 16
    let ty = y - 14
    if (tx + rect.width + pad > window.innerWidth) tx = x - rect.width - 16
    if (ty + rect.height + pad > window.innerHeight) ty = window.innerHeight - rect.height - pad
    if (ty < pad) ty = pad
    dom.tooltip.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`
  }

  // --- Popovers & Modals ---
  function closePopovers(except = null) {
    const pairs = [
      [dom.filterPopover, dom.filtersBtn],
      [dom.settingsPopover, dom.settingsBtn],
      [dom.mirrorPopover, dom.mPickerBtn]
    ]
    for (const [pop, btn] of pairs) {
      if (pop === except) continue
      pop.hidden = true
      if (btn) btn.setAttribute('aria-expanded', 'false')
    }
  }

  function togglePopover(pop, btn) {
    const willOpen = pop.hidden
    closePopovers(willOpen ? pop : null)
    pop.hidden = !willOpen
    btn.setAttribute('aria-expanded', String(willOpen))
  }

  // --- Drawer ---
  function setDrawerOpen(open) {
    dom.app.setAttribute('data-drawer', open ? 'open' : 'closed')
    dom.drawer.setAttribute('aria-hidden', String(!open))
    if (globe) globe.setDrawerOpen(open)
  }

  function selectCountry(code, opts = {}) {
    const info = countryInfo(code)
    state.selectedCode = code
    state.drawerView = 'country'
    state.drawerTab = state.mode === 'host' ? 'host' : state.mode === 'origin' ? 'origin' : 'all'
    state.drawerQuery = ''
    state.drawerCat = -1
    state.drawerProv = -1
    if (!['quality', 'browser', 'live', 'name', 'feeds'].includes(state.drawerSort)) state.drawerSort = 'quality'
    dom.drawerSearch.value = ''

    const arcs = computeArcs(code)
    if (globe) globe.setSelection(code, arcs)
    setDrawerOpen(true)
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0

    if (opts.fly !== false && globe && info.centroid) {
      globe.flyTo(info.centroid[0], info.centroid[1], opts.zoom ?? globe.idealZoomFor(info))
    }
  }

  function openDirectory() {
    closePopovers()
    state.drawerView = 'directory'
    state.drawerQuery = ''
    if (!['count', 'name', 'browser', 'cross'].includes(state.drawerSort)) state.drawerSort = 'count'
    dom.drawerSearch.value = ''
    setDrawerOpen(true)
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0
  }

  function openSaved(tab = null) {
    closePopovers()
    state.drawerView = 'saved'
    state.drawerTab = tab || (state.pinned.length ? 'pinned' : 'favs')
    state.drawerQuery = ''
    dom.drawerSearch.value = ''
    setDrawerOpen(true)
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0
  }

  function closeDrawer() {
    state.drawerView = null
    state.selectedCode = null
    dom.arcLegend.hidden = true
    if (globe) globe.setSelection(null, [])
    setDrawerOpen(false)
  }

  function refreshDrawerChrome(catCounts = null) {
    const v = state.drawerView
    if (v === 'country') {
      const info = countryInfo(state.selectedCode)
      const time = localTimeFor(info.tz)
      const icon = globe ? globe.dayIcon(info.centroid) : ''
      const st = state.countryCounts.get(state.selectedCode) || { total: 0, all: 0, host: 0, origin: 0, cross: 0, browser: 0 }
      dom.drawerBack.hidden = false
      dom.drawerFlag.textContent = info.flag
      dom.drawerTitle.textContent = info.name
      const regName = state.regs.find(r => ['EUR', 'AMER', 'ASIA', 'AFR', 'OCE', 'MIDEAST', 'CARIB'].includes(r[0]) && state.regSets.get(r[0])?.has(info.code))?.[1] || ''
      dom.drawerSub.textContent = [info.code, time ? `${icon ? icon + ' ' : ''}${time}` : '', regName].filter(Boolean).join(' · ')
      dom.drawerSub.title = [info.name, time ? `${time} (${info.tz})` : '', `${fmtNum(st.all)} total streams`].filter(Boolean).join(' · ')
      dom.drawerMv.hidden = false
      dom.drawerShuffle.hidden = false
      dom.drawerExport.hidden = false
      dom.drawerTabs.hidden = false
      dom.drawerTabs.innerHTML = [
        ['all', 'All', st.all], ['host', 'Hosted', st.host], ['origin', 'Origin', st.origin], ['cross', 'Cross-border', st.cross]
      ].filter(([id, , n]) => id === 'all' || n > 0)
        .map(([id, label, n]) => `<button class="dtab" type="button" role="tab" data-tab="${id}" aria-selected="${state.drawerTab === id}">${label} <span class="dtab-n">${fmtCompact(n)}</span></button>`)
        .join('')

      // Proportional category mix bar
      if (catCounts && catCounts.size > 1) {
        const sorted = [...catCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7)
        const sum = sorted.reduce((a, b) => a + b[1], 0)
        dom.catMix.hidden = false
        dom.catMix.innerHTML = sorted.map(([ci, n]) => {
          const slug = state.cats[ci]?.[0] || 'general'
          const name = state.cats[ci]?.[1] || ''
          const [fg] = catStyle(slug)
          return `<span class="cat-mix-seg" data-cat="${ci}" style="flex:${n / sum};background:${fg}" title="${esc(name)}: ${n} streams (click to filter)"></span>`
        }).join('')
      } else {
        dom.catMix.hidden = true
      }

      dom.drawerSearch.placeholder = `Search in ${info.name}…`
      dom.drawerSort.hidden = false
      dom.drawerSort.innerHTML =
        '<option value="quality">Best quality</option>' +
        '<option value="browser">Browser-ready</option>' +
        '<option value="live">24/7 first</option>' +
        '<option value="feeds">Most feeds</option>' +
        '<option value="name">Name A–Z</option>'
      dom.drawerSort.value = state.drawerSort
      dom.drawerSubfilters.hidden = false
    } else if (v === 'directory') {
      dom.drawerBack.hidden = true
      dom.drawerFlag.textContent = ''
      dom.drawerTitle.textContent = 'All Countries'
      dom.drawerSub.textContent = `${state.activeCountries} active · ${fmtNum(state.matchingTotal)} streams (${state.mode})`
      dom.drawerSub.title = ''
      dom.drawerMv.hidden = true
      dom.drawerShuffle.hidden = true
      dom.drawerExport.hidden = true
      dom.catMix.hidden = true
      dom.drawerTabs.hidden = true
      dom.drawerCatsWrap.hidden = true
      dom.drawerSubfilters.hidden = true
      dom.drawerSearch.placeholder = 'Filter countries…'
      dom.drawerSort.hidden = false
      dom.drawerSort.innerHTML =
        '<option value="count">Most streams</option>' +
        '<option value="name">Name A–Z</option>' +
        '<option value="browser">Browser-ready</option>' +
        '<option value="cross">Cross-border</option>'
      dom.drawerSort.value = state.drawerSort
    } else if (v === 'saved') {
      dom.drawerBack.hidden = false
      dom.drawerFlag.textContent = ''
      dom.drawerTitle.textContent = 'Saved Streams'
      dom.drawerSub.textContent = 'Stored locally in your browser'
      dom.drawerSub.title = ''
      dom.drawerMv.hidden = false
      dom.drawerShuffle.hidden = false
      dom.drawerExport.hidden = false
      dom.catMix.hidden = true
      dom.drawerTabs.hidden = false
      dom.drawerTabs.innerHTML =
        `<button class="dtab" type="button" role="tab" data-tab="pinned" aria-selected="${state.drawerTab === 'pinned'}">Pinned <span class="dtab-n">${state.pinned.length}</span></button>` +
        `<button class="dtab" type="button" role="tab" data-tab="favs" aria-selected="${state.drawerTab === 'favs'}">Favorites <span class="dtab-n">${state.favs.size}</span></button>` +
        `<button class="dtab" type="button" role="tab" data-tab="recent" aria-selected="${state.drawerTab === 'recent'}">Recent <span class="dtab-n">${state.recent.length}</span></button>`
      dom.drawerCatsWrap.hidden = true
      dom.drawerSubfilters.hidden = true
      dom.drawerSearch.placeholder = 'Filter saved…'
      dom.drawerSort.hidden = true
    }
  }

  function refreshDrawerData() {
    const v = state.drawerView
    const tokens = state.drawerQuery.trim().toLowerCase().split(/\s+/).filter(Boolean)

    if (v === 'country') {
      const code = state.selectedCode
      const base = []
      const catCounts = new Map()
      const provCounts = new Map()
      for (const s of state.streams) {
        if (!passesGlobalFilters(s)) continue
        const ok =
          (state.drawerTab === 'all' && (s.host === code || s.origin === code)) ||
          (state.drawerTab === 'host' && s.host === code) ||
          (state.drawerTab === 'origin' && s.origin === code) ||
          (state.drawerTab === 'cross' && s.cross && (s.host === code || s.origin === code))
        if (!ok) continue
        base.push(s)
        for (const ci of s.catIds) catCounts.set(ci, (catCounts.get(ci) || 0) + 1)
        provCounts.set(s.provIdx, (provCounts.get(s.provIdx) || 0) + 1)
      }
      refreshDrawerChrome(catCounts)

      if (catCounts.size > 1) {
        const sorted = [...catCounts.entries()].sort((a, b) => b[1] - a[1])
        dom.drawerCatsWrap.hidden = false
        dom.drawerCats.innerHTML =
          `<button class="cat-pill${state.drawerCat === -1 ? ' is-active' : ''}" type="button" data-cat="-1">All <span>${base.length}</span></button>` +
          sorted.map(([ci, n]) => `<button class="cat-pill${state.drawerCat === ci ? ' is-active' : ''}" type="button" data-cat="${ci}">${esc(state.cats[ci]?.[1] || '')} <span>${n}</span></button>`).join('')
      } else {
        dom.drawerCatsWrap.hidden = true
        state.drawerCat = -1
      }

      if (provCounts.size > 1) {
        const sortedP = [...provCounts.entries()].sort((a, b) => b[1] - a[1])
        dom.drawerProv.hidden = false
        dom.drawerProv.innerHTML =
          '<option value="-1">All sources</option>' +
          sortedP.map(([pi, n]) => `<option value="${pi}">${esc(formatProvider(state.provs[pi]))} (${n})</option>`).join('')
        if (!provCounts.has(state.drawerProv)) state.drawerProv = -1
        dom.drawerProv.value = String(state.drawerProv)
      } else {
        dom.drawerProv.hidden = true
        state.drawerProv = -1
      }

      let rows = base
      if (state.drawerCat >= 0) rows = rows.filter(s => s.catMask & (1 << state.drawerCat))
      if (state.drawerProv >= 0) rows = rows.filter(s => s.provIdx === state.drawerProv)
      if (tokens.length) rows = rows.filter(s => matchesTokens(s.search, tokens))

      // Always float pinned streams to the very top of their country list
      const pinRank = s => (state.pinnedSet.has(s.url) ? state.pinned.indexOf(s.url) : 999999)
      const feedCount = s => state.mirrorsByKey.get(s.mirrorKey)?.length || 1
      if (state.drawerSort === 'quality') {
        rows.sort((a, b) => pinRank(a) - pinRank(b) || b.res - a.res || b.browserReady - a.browserReady || a.geo - b.geo || a.title.localeCompare(b.title))
      } else if (state.drawerSort === 'browser') {
        rows.sort((a, b) => pinRank(a) - pinRank(b) || b.browserReady - a.browserReady || a.geo - b.geo || b.res - a.res || a.title.localeCompare(b.title))
      } else if (state.drawerSort === 'live') {
        rows.sort((a, b) => pinRank(a) - pinRank(b) || a.not247 - b.not247 || a.geo - b.geo || b.res - a.res || a.title.localeCompare(b.title))
      } else if (state.drawerSort === 'feeds') {
        rows.sort((a, b) => pinRank(a) - pinRank(b) || feedCount(b) - feedCount(a) || b.res - a.res || a.title.localeCompare(b.title))
      } else {
        rows.sort((a, b) => pinRank(a) - pinRank(b) || a.title.localeCompare(b.title))
      }

      state.drawerRows = rows
      state.drawerDiffs = computeDisambiguators(rows, true)
    } else if (v === 'directory') {
      refreshDrawerChrome()
      const rows = []
      for (const [code, st] of state.countryCounts.entries()) {
        if (st.total <= 0) continue
        const info = countryInfo(code)
        const hay = `${info.name} ${code}`.toLowerCase()
        if (tokens.length && !matchesTokens(hay, tokens)) continue
        rows.push({ code, info, st })
      }
      if (state.drawerSort === 'name') rows.sort((a, b) => a.info.name.localeCompare(b.info.name))
      else if (state.drawerSort === 'browser') rows.sort((a, b) => b.st.browser - a.st.browser || b.st.total - a.st.total)
      else if (state.drawerSort === 'cross') rows.sort((a, b) => b.st.cross - a.st.cross || b.st.total - a.st.total)
      else rows.sort((a, b) => b.st.total - a.st.total || a.info.name.localeCompare(b.info.name))
      state.drawerRows = rows
      state.drawerDiffs = new Map()
    } else if (v === 'saved') {
      refreshDrawerChrome()
      const urls = state.drawerTab === 'pinned' ? state.pinned : state.drawerTab === 'favs' ? [...state.favs] : state.recent
      let rows = urls.map(u => state.streamByUrl.get(u)).filter(Boolean)
      if (tokens.length) rows = rows.filter(s => matchesTokens(s.search, tokens))
      state.drawerRows = rows
      state.drawerDiffs = computeDisambiguators(rows, true)
    }

    const rowH = v === 'directory' ? ROW_H_COUNTRY : ROW_H_CHANNEL
    dom.drawerSpacer.style.height = `${state.drawerRows.length * rowH}px`
    state.lastRenderRange = ''

    if (!state.drawerRows.length) {
      dom.drawerItems.innerHTML = ''
      dom.drawerEmpty.hidden = false
      if (v === 'saved' && state.drawerTab === 'pinned') {
        dom.drawerEmptyTitle.textContent = 'No pinned streams yet'
        dom.drawerEmptyCopy.textContent = 'Pin your go-to channels to float them to the top of lists, quick-dial with keys 1–9, and highlight them on the globe.'
        dom.drawerEmptyBtn.hidden = true
      } else if (v === 'saved' && state.drawerTab === 'favs') {
        dom.drawerEmptyTitle.textContent = 'No favorites yet'
        dom.drawerEmptyCopy.textContent = 'Star channels to collect and export them as a custom offline .m3u playlist.'
        dom.drawerEmptyBtn.hidden = true
      } else if (v === 'saved' && state.drawerTab === 'recent') {
        dom.drawerEmptyTitle.textContent = 'No recent streams'
        dom.drawerEmptyCopy.textContent = 'Streams you tune into appear here for quick return.'
        dom.drawerEmptyBtn.hidden = true
      } else {
        dom.drawerEmptyTitle.textContent = v === 'directory' ? 'No matching countries' : 'No matching streams'
        dom.drawerEmptyCopy.textContent = 'Try adjusting your search or clearing active catalog filters.'
        dom.drawerEmptyBtn.hidden = false
      }
    } else {
      dom.drawerEmpty.hidden = true
      renderVisibleRows(true)
    }
  }

  function renderChannelRowHtml(s, i, ctxCode) {
    const isPlaying = state.playing && state.playing.idx === s.idx
    const isPin = state.pinnedSet.has(s.url)
    const isFav = state.favs.has(s.url)
    const inMv = state.mvUrls.includes(s.url)
    const health = state.health.get(s.url)
    const diff = state.drawerDiffs.get(s.idx)
    const [bFg, bBg] = catStyle(s.catSlugs[0] || 'general')
    const resLabel = s.res >= 2160 ? '4K' : s.res ? `${s.res}${s.interlaced ? 'i' : 'p'}` : ''
    const resCls = s.res >= 1080 ? 'tag tag-hd' : 'tag'

    let crossTag = ''
    if (s.cross) {
      if (ctxCode && s.host === ctxCode) {
        const o = countryInfo(s.origin)
        crossTag = `<span class="tag tag-link" data-jump="${o.code}" title="Originates in ${esc(o.name)} — click to view">from ${o.flag || o.code}</span>`
      } else if (ctxCode && s.origin === ctxCode) {
        const h = countryInfo(s.host)
        crossTag = `<span class="tag tag-teal tag-link" data-jump="${h.code}" title="Hosted in ${esc(h.name)} — click to view">in ${h.flag || h.code}</span>`
      } else {
        const o = countryInfo(s.origin)
        const h = countryInfo(s.host)
        crossTag = `<span class="tag">${o.flag || o.code}→${h.flag || h.code}</span>`
      }
    } else if (!ctxCode) {
      const h = countryInfo(s.host)
      crossTag = `<span class="tag">${h.flag || h.code}</span>`
    }

    const mirrorsLen = state.mirrorsByKey.get(s.mirrorKey)?.length || 1
    const metaParts = []
    if (s.catNames[0]) metaParts.push(s.catNames[0])
    if (s.langNames[0]) metaParts.push(s.langNames[0])
    if (s.provRaw && (!diff || !diff.short.includes(s.provLabel))) metaParts.push(s.provLabel)

    const fmtTag = s.isMpd ? 'DASH' : s.proto === 'other' ? s.um.scheme : s.proto === 'http' ? 'HTTP' : ''
    const diffHtml = diff ? `<span class="tag tag-diff" title="${esc(diff.full)}">${esc(diff.short)}</span>` : ''
    const flagsHtml =
      (s.isHevc ? '<span class="tag" title="HEVC / H.265 codec (may require Safari or external player)">HEVC</span>' : '') +
      (s.geo ? '<span class="tag tag-warn" title="Geo-blocked outside broadcast region">Geo</span>' : '') +
      (s.not247 ? '<span class="tag" title="Not 24/7">Part-time</span>' : '') +
      (s.hasHeaders ? '<span class="tag" title="Requires custom HTTP User-Agent/Referer">Headers</span>' : '') +
      (fmtTag ? `<span class="tag">${esc(fmtTag)}</span>` : '')

    const healthHtml = health ? `<span class="health-dot ${health === 'ok' ? 'is-ok' : 'is-fail'}" title="${health === 'ok' ? 'Played cleanly this session' : 'Failed to load this session'}"></span>` : ''

    return (
      `<div class="ch-row${isPlaying ? ' is-playing' : ''}${health === 'fail' ? ' is-dead' : ''}" data-row="${i}" role="button" tabindex="0" title="${esc(streamTooltip(s, diff))}">` +
      `<div class="ch-badge" style="--badge-bg:${bBg};--badge-fg:${bFg}" aria-hidden="true">${isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : esc(initials(s.title))}${healthHtml}</div>` +
      `<div class="ch-body">` +
      `<div class="ch-top">${isPin ? '<span class="ch-pin-mark" aria-hidden="true">●</span>' : ''}<span class="ch-name">${esc(s.title)}</span>${resLabel ? `<span class="${resCls}">${resLabel}</span>` : ''}${crossTag}${mirrorsLen > 1 ? `<span class="tag" title="${mirrorsLen} streams available for this channel">×${mirrorsLen}</span>` : ''}</div>` +
      `<div class="ch-sub">${diffHtml}<span class="ch-sub-text">${esc(metaParts.join(' · ') || (diff ? '' : 'Live stream'))}</span>${flagsHtml}</div>` +
      `</div>` +
      `<div class="ch-actions">` +
      `<button class="ch-act${inMv ? ' is-in-mv' : ''}" type="button" data-act="mv" data-row="${i}" title="${inMv ? 'In Multi-View — click to open' : 'Add to Multi-View'}" aria-label="Add to Multi-View"><svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="7.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="7.5" height="6.5" rx="1.2"/><rect x="3" y="13.5" width="7.5" height="6.5" rx="1.2"/><path d="${inMv ? 'm14.5 16.8 1.8 1.8 3.6-3.6' : 'M17.25 14v5.5M14.5 16.75H20'}" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` +
      `<button class="ch-act${isPin ? ' is-pin' : ''}" type="button" data-act="pin" data-row="${i}" title="${isPin ? 'Unpin stream' : 'Pin stream (float to top & quick-dial)'}" aria-label="${isPin ? 'Unpin' : 'Pin'}" aria-pressed="${isPin}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1v3.76Z" stroke-linejoin="round"/></svg></button>` +
      `<button class="ch-act${isFav ? ' is-fav' : ''}" type="button" data-act="fav" data-row="${i}" title="${isFav ? 'Remove favorite' : 'Favorite'}" aria-label="${isFav ? 'Remove favorite' : 'Favorite'}" aria-pressed="${isFav}"><svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3.4 2.65 5.38 5.93.86-4.29 4.18 1.01 5.9L12 16.93l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86L12 3.4Z" stroke-linejoin="round"/></svg></button>` +
      `</div>` +
      `</div>`
    )
  }

  function renderCountryRowHtml(item) {
    const { code, info, st } = item
    const pct = Math.max(2, Math.round((Math.log1p(st.total) / Math.log1p(state.maxCountryCount)) * 100))
    const time = localTimeFor(info.tz)
    const icon = globe ? globe.dayIcon(info.centroid) : ''
    return (
      `<div class="ct-row${code === state.selectedCode ? ' is-selected' : ''}" data-code="${code}" role="button" tabindex="0">` +
      `<span class="ct-flag">${info.flag || '🏳️'}</span>` +
      `<div class="ct-info">` +
      `<div class="ct-line"><span class="ct-name">${esc(info.name)}</span><span class="ct-count">${time ? `<span class="muted">${icon ? icon + ' ' : ''}${esc(time)} · </span>` : ''}${fmtNum(st.total)}</span></div>` +
      `<div class="ct-bar-track"><div class="ct-bar-fill" style="width:${pct}%"></div></div>` +
      `</div>` +
      `</div>`
    )
  }

  function renderVisibleRows(force = false) {
    const v = state.drawerView
    if (!v || !state.drawerRows.length) return
    const rowH = v === 'directory' ? ROW_H_COUNTRY : ROW_H_CHANNEL
    const scrollTop = dom.drawerListWrap.scrollTop
    const viewH = dom.drawerListWrap.clientHeight || 520
    const start = Math.max(0, Math.floor(scrollTop / rowH) - OVERSCAN)
    const end = Math.min(state.drawerRows.length, Math.ceil((scrollTop + viewH) / rowH) + OVERSCAN)
    const key = `${v}:${start}:${end}:${state.playing?.idx ?? -1}`
    if (!force && key === state.lastRenderRange) return
    state.lastRenderRange = key

    dom.drawerItems.style.transform = `translateY(${start * rowH}px)`
    const ctxCode = v === 'country' ? state.selectedCode : null
    const parts = []
    for (let i = start; i < end; i++) {
      parts.push(v === 'directory' ? renderCountryRowHtml(state.drawerRows[i]) : renderChannelRowHtml(state.drawerRows[i], i, ctxCode))
    }
    dom.drawerItems.innerHTML = parts.join('')
  }

  // --- Pinning, Favorites & Recent ---
  function syncPinnedUI() {
    const pinnedStreams = state.pinned.map(u => state.streamByUrl.get(u)).filter(Boolean)
    const codes = new Set(pinnedStreams.map(s => s.host))
    if (globe) globe.setPinnedCodes(codes)

    const totalSaved = state.pinned.length + state.favs.size
    dom.savedBadge.textContent = String(totalSaved)
    dom.savedBadge.hidden = totalSaved === 0

    if (pinnedStreams.length && !state.mvOpen) {
      dom.pinnedDock.hidden = false
      dom.pinnedChips.innerHTML = pinnedStreams.slice(0, 9).map((s, i) => {
        const h = countryInfo(s.host)
        const active = state.playing && state.playing.url === s.url
        return `<button class="pin-chip${active ? ' is-playing' : ''}" type="button" data-pidx="${i}" title="Pinned #${i + 1}: ${esc(s.title)} (key ${i + 1})"><span class="pin-chip-num">${i + 1}</span><span>${h.flag || ''}</span><span class="pin-chip-name">${esc(s.title)}</span></button>`
      }).join('')
    } else {
      dom.pinnedDock.hidden = true
    }

    if (state.playing) {
      dom.pPin.setAttribute('aria-pressed', String(state.pinnedSet.has(state.playing.url)))
      dom.pFav.setAttribute('aria-pressed', String(state.favs.has(state.playing.url)))
    }
  }

  function togglePin(s) {
    if (!s) return
    if (state.pinnedSet.has(s.url)) {
      state.pinnedSet.delete(s.url)
      state.pinned = state.pinned.filter(u => u !== s.url)
      showToast(`Unpinned ${s.title}`)
    } else {
      state.pinned.push(s.url)
      state.pinnedSet.add(s.url)
      showToast(`Pinned ${s.title}${state.pinned.length <= 9 ? ` (press ${state.pinned.length})` : ''}`)
    }
    savePrefs()
    syncPinnedUI()
    if (state.filters.pinnedOnly) recomputeCounts()
    else if (state.drawerView === 'country' || state.drawerView === 'saved') refreshDrawerData()
  }

  function toggleFavorite(s) {
    if (!s) return
    if (state.favs.has(s.url)) {
      state.favs.delete(s.url)
      showToast(`Removed ${s.title} from favorites`)
    } else {
      state.favs.add(s.url)
      showToast(`Favorited ${s.title}`)
    }
    savePrefs()
    syncPinnedUI()
    if (state.drawerView === 'saved') refreshDrawerData()
    else if (state.drawerView === 'country') renderVisibleRows(true)
  }

  function pushRecent(s) {
    state.recent = [s.url, ...state.recent.filter(u => u !== s.url)].slice(0, 30)
    savePrefs()
    if (state.drawerView === 'saved' && state.drawerTab === 'recent') refreshDrawerData()
  }

  function markHealth(url, status) {
    if (state.health.get(url) === status) return
    state.health.set(url, status)
    if (state.drawerView === 'country' || state.drawerView === 'saved') renderVisibleRows(true)
  }

  // --- Resolution Pinning ---
  function resolveHlsLevel(levels, pref) {
    if (!levels || !levels.length || pref === 'auto') return -1
    const indexed = levels.map((lv, i) => ({ i, h: lv.height || 0, br: lv.bitrate || 0 }))
    if (pref === 'max') {
      indexed.sort((a, b) => b.h - a.h || b.br - a.br)
      return indexed[0].i
    }
    if (pref === 'min') {
      indexed.sort((a, b) => (a.h || 99999) - (b.h || 99999) || a.br - b.br)
      return indexed[0].i
    }
    const target = parseInt(pref, 10)
    if (!target) return -1
    const below = indexed.filter(x => x.h > 0 && x.h <= target).sort((a, b) => b.h - a.h || b.br - a.br)
    if (below.length) return below[0].i
    const above = indexed.filter(x => x.h > target).sort((a, b) => a.h - b.h || a.br - b.br)
    return above.length ? above[0].i : -1
  }

  function applyResPolicy(hls, pref) {
    if (!hls || !hls.levels || !hls.levels.length) return -1
    const idx = resolveHlsLevel(hls.levels, pref)
    hls.currentLevel = idx
    return idx
  }

  function resPrefLabel(pref) {
    if (pref === 'auto') return 'Auto (ABR)'
    if (pref === 'max') return 'Highest available'
    if (pref === 'min') return 'Lowest (data saver)'
    return `Up to ${pref}p`
  }

  function populatePlayerLevelSelect(levels = []) {
    const policies = [
      ['policy:auto', 'Auto (ABR)'],
      ['policy:max', 'Highest available'],
      ['policy:2160', 'Up to 4K'],
      ['policy:1080', 'Up to 1080p'],
      ['policy:720', 'Up to 720p'],
      ['policy:480', 'Up to 480p'],
      ['policy:360', 'Up to 360p'],
      ['policy:min', 'Lowest']
    ]
    let html = ''
    if (levels.length > 1) {
      const sorted = levels.map((lv, i) => ({ i, h: lv.height || 0, br: lv.bitrate || 0 })).sort((a, b) => b.h - a.h || b.br - a.br)
      html += '<optgroup label="This stream">' +
        sorted.map(lv => `<option value="lvl:${lv.i}">${lv.h ? lv.h + 'p' : 'Level ' + (lv.i + 1)}${lv.br ? ` (${(lv.br / 1e6).toFixed(1)}M)` : ''}</option>`).join('') +
        '</optgroup>'
    }
    html += '<optgroup label="Policy">' + policies.map(([v, l]) => `<option value="${v}">${l}</option>`).join('') + '</optgroup>'
    dom.pLevel.innerHTML = html
    dom.pLevel.value = `policy:${state.currentResPolicy}`
    syncResPinButton()
  }

  function syncResPinButton() {
    const isPinned = state.resPref !== 'auto' && state.currentResPolicy === state.resPref
    dom.pResPin.setAttribute('aria-pressed', String(isPinned))
    dom.pResPin.title = isPinned
      ? `Pinned default: ${resPrefLabel(state.resPref)} (click to unpin back to Auto)`
      : `Pin "${resPrefLabel(state.currentResPolicy)}" as default for all future streams`
  }

  function setResPref(pref, announce = true) {
    state.resPref = pref
    state.currentResPolicy = pref
    dom.sResPref.value = pref
    if (dom.pLevel.querySelector(`option[value="policy:${pref}"]`)) dom.pLevel.value = `policy:${pref}`
    syncResPinButton()
    savePrefs()
    if (state.hls) applyResPolicy(state.hls, pref)
    if (announce) showToast(`Default resolution: ${resPrefLabel(pref)}`)
  }

  function setMvResPref(pref) {
    state.mvResPref = pref
    dom.sMvResPref.value = pref
    dom.mvQuality.value = pref
    savePrefs()
    for (const tile of state.mvTiles) {
      if (tile.hls) applyResPolicy(tile.hls, pref)
    }
    showToast(`Multi-View resolution: ${resPrefLabel(pref)}`)
  }

  // --- Feed / Mirror Picker (ALL feeds reachable, zero truncation!) ---
  function updateMirrorBar(s) {
    const mirrors = state.mirrorsByKey.get(s.mirrorKey) || [s]
    state.activeMirrors = mirrors
    if (mirrors.length <= 1) {
      dom.playerMirrors.hidden = true
      dom.mirrorPopover.hidden = true
      state.activeMirrorDiffs = new Map()
      return
    }
    state.activeMirrorDiffs = computeDisambiguators(mirrors, false)
    const pos = Math.max(0, mirrors.findIndex(m => m.idx === s.idx))
    const diff = state.activeMirrorDiffs.get(s.idx)
    dom.playerMirrors.hidden = false
    dom.mPickerLabel.textContent = `Feed ${pos + 1} of ${mirrors.length}${diff ? ` · ${diff.full}` : ''}`
    dom.mPickerBtn.title = `Switch between all ${mirrors.length} available streams for this channel`
  }

  function openMirrorPopover() {
    if (!state.activeMirrors.length) return
    const willOpen = dom.mirrorPopover.hidden
    closePopovers(willOpen ? dom.mirrorPopover : null)
    if (!willOpen) return

    dom.mirrorSearch.value = ''
    dom.mirrorSearchWrap.hidden = state.activeMirrors.length <= 6
    renderMirrorList('')
    dom.mirrorPopover.hidden = false
    dom.mPickerBtn.setAttribute('aria-expanded', 'true')

    // Anchor cleanly above (or below) the mirror button
    const rect = dom.mPickerBtn.getBoundingClientRect()
    const pw = Math.min(440, window.innerWidth - 24)
    dom.mirrorPopover.style.width = `${pw}px`
    const left = Math.max(12, Math.min(rect.left - 28, window.innerWidth - pw - 12))
    const spaceAbove = rect.top - 16
    const spaceBelow = window.innerHeight - rect.bottom - 16
    const maxH = Math.min(340, Math.max(spaceAbove, spaceBelow))
    dom.mirrorPopover.style.maxHeight = `${maxH}px`
    dom.mirrorPopover.style.left = `${Math.round(left)}px`
    if (spaceAbove >= 180 || spaceAbove >= spaceBelow) {
      dom.mirrorPopover.style.top = 'auto'
      dom.mirrorPopover.style.bottom = `${Math.round(window.innerHeight - rect.top + 6)}px`
    } else {
      dom.mirrorPopover.style.bottom = 'auto'
      dom.mirrorPopover.style.top = `${Math.round(rect.bottom + 6)}px`
    }

    const activeEl = dom.mirrorList.querySelector('.mirror-opt.is-active')
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' })
    if (!dom.mirrorSearchWrap.hidden) dom.mirrorSearch.focus()
  }

  function renderMirrorList(query) {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const curIdx = state.playing?.idx ?? -1
    const items = []
    state.activeMirrors.forEach((m, i) => {
      const diff = state.activeMirrorDiffs.get(m.idx)
      const hay = `${i + 1} ${m.title} ${diff?.full || ''} ${m.url} ${m.srcFile} ${m.feed}`.toLowerCase()
      if (tokens.length && !matchesTokens(hay, tokens)) return
      items.push({ m, i, diff })
    })
    dom.mirrorCount.textContent = `${items.length}/${state.activeMirrors.length}`
    if (!items.length) {
      dom.mirrorList.innerHTML = '<div class="omni-empty">No matching feeds</div>'
      return
    }
    dom.mirrorList.innerHTML = items.map(({ m, i, diff }) => {
      const active = m.idx === curIdx
      const h = countryInfo(m.host)
      const res = m.res >= 2160 ? '4K' : m.res ? `${m.res}${m.interlaced ? 'i' : 'p'}` : ''
      const hl = state.health.get(m.url)
      const tags =
        (res ? `<span class="tag${m.res >= 1080 ? ' tag-hd' : ''}">${res}</span>` : '') +
        (m.isHevc ? '<span class="tag">HEVC</span>' : '') +
        (m.geo ? '<span class="tag tag-warn">Geo</span>' : '') +
        (m.hasHeaders ? '<span class="tag">Headers</span>' : '') +
        (hl === 'ok' ? '<span class="tag tag-ok">OK</span>' : hl === 'fail' ? '<span class="tag tag-warn">Failed</span>' : '')
      const label = diff ? diff.full : (m.um.hostPort || `Feed ${i + 1}`)
      return (
        `<button class="mirror-opt${active ? ' is-active' : ''}" type="button" role="option" aria-selected="${active}" data-midx="${m.idx}" title="${esc(m.url)}">` +
        `<span class="mirror-opt-num">#${i + 1}</span>` +
        `<span class="mirror-opt-main">` +
        `<span class="mirror-opt-top"><span class="mirror-opt-title">${h.flag || ''} ${esc(m.title !== state.playing?.title ? m.title : label)}</span>${tags}</span>` +
        `<span class="mirror-opt-sub">${esc(m.title !== state.playing?.title ? label : `streams/${m.srcFile} · ${m.um.hostPort}`)}</span>` +
        `</span>` +
        `</button>`
      )
    }).join('')
  }

  function stepMirror(delta) {
    if (!state.playing || state.activeMirrors.length <= 1) return
    const pos = state.activeMirrors.findIndex(m => m.idx === state.playing.idx)
    const next = state.activeMirrors[(pos + delta + state.activeMirrors.length) % state.activeMirrors.length]
    if (next) playStream(next)
  }

  // --- Single Stream Player ---
  function clearAutoSkip() {
    clearInterval(state.autoSkipTimer)
    state.autoSkipTimer = null
    dom.autoskipBar.hidden = true
  }

  function scheduleAutoSkip(s) {
    if (!state.shuffle || !state.autoSkip) return
    if (state.consecutiveFails >= 8) {
      showToast('Paused shuffle after 8 unavailable streams in a row')
      return
    }
    let left = 3
    dom.autoskipText.textContent = `Unavailable — skipping in ${left}s…`
    dom.autoskipBar.hidden = false
    clearInterval(state.autoSkipTimer)
    state.autoSkipTimer = setInterval(() => {
      if (!state.playing || state.playing.idx !== s.idx || !state.shuffle) { clearAutoSkip(); return }
      left--
      if (left <= 0) {
        clearAutoSkip()
        stepQueue(1, true)
      } else {
        dom.autoskipText.textContent = `Unavailable — skipping in ${left}s…`
      }
    }, 1000)
  }

  function destroyPlayerEngine() {
    clearAutoSkip()
    if (state.hls) {
      try { state.hls.destroy() } catch { /* ignore */ }
      state.hls = null
    }
    dom.video.pause()
    dom.video.removeAttribute('src')
    dom.video.load()
    dom.pAudio.hidden = true
    dom.pTelemetry.textContent = ''
  }

  function setPlayerStatus(text, cls = '') {
    dom.playerStatus.textContent = text
    dom.playerStatus.className = 'status-tag' + (cls ? ' ' + cls : '')
  }

  function showPlayerState(title, msg, buttons = []) {
    dom.playerStateTitle.textContent = title
    dom.playerStateMsg.textContent = msg
    dom.playerStateActions.innerHTML = ''
    for (const b of buttons) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'btn btn-sm' + (b.primary ? ' btn-primary' : '')
      btn.textContent = b.label
      btn.addEventListener('click', b.onClick)
      dom.playerStateActions.appendChild(btn)
    }
    dom.playerState.hidden = false
  }

  function renderInfoPanel(s) {
    const h = countryInfo(s.host)
    const o = countryInfo(s.origin)
    const rows = [
      ['URL', esc(s.url)],
      ['Source', `streams/${esc(s.srcFile)}${s.provRaw ? ` (${esc(s.provLabel)})` : ''}`],
      ['Stream ID', esc(s.tvgId || '—')],
      ['Country', s.cross ? `Origin: ${esc(o.name)} → Host: ${esc(h.name)}` : esc(h.name)]
    ]
    if (s.catNames.length) rows.push(['Category', esc(s.catNames.join(', '))])
    if (s.langNames.length) rows.push(['Language', esc(s.langNames.join(', '))])
    if (s.net) rows.push(['Network', esc(s.net)])
    if (s.ref) rows.push(['Referer', esc(s.ref)])
    if (s.ua) rows.push(['User-Agent', esc(s.ua)])
    if (s.web) rows.push(['Website', `<a href="${esc(s.web)}" target="_blank" rel="noopener noreferrer">${esc(s.web)} ↗</a>`])
    dom.pInfoPanel.innerHTML = rows.map(([k, v]) => `<div class="info-kv"><span class="info-k">${k}</span><span class="info-v">${v}</span></div>`).join('')
  }

  async function playStream(s, queue = null, forceAttempt = false, fromHistory = false) {
    if (!s) return
    const token = ++state.playToken
    state.hlsTriedRecover = false
    const prevStream = state.playing
    destroyPlayerEngine()

    if (prevStream && !fromHistory && prevStream.idx !== s.idx) {
      state.shuffleHistory.push(prevStream.idx)
      if (state.shuffleHistory.length > 40) state.shuffleHistory.shift()
    }

    state.playing = s
    state.currentResPolicy = state.resPref
    if (queue) {
      state.playQueue = queue
      state.playQueueIdx = queue.findIndex(x => x.idx === s.idx)
    } else if (state.playQueue.length) {
      const idx = state.playQueue.findIndex(x => x.idx === s.idx)
      if (idx >= 0) state.playQueueIdx = idx
    }

    pushRecent(s)

    const h = countryInfo(s.host)
    const o = countryInfo(s.origin)
    dom.app.setAttribute('data-player', 'open')
    dom.player.hidden = false
    dom.player.classList.remove('is-minimized')
    dom.playerFlag.textContent = h.flag || '📺'
    dom.playerTitle.textContent = s.title
    const subParts = [s.cross ? `${o.name} → ${h.name}` : h.name]
    if (s.provRaw) subParts.push(s.provLabel)
    else if (s.catNames[0]) subParts.push(s.catNames[0])
    dom.playerSub.textContent = subParts.join(' · ')
    dom.playerSub.title = streamTooltip(s, null)
    dom.pPin.setAttribute('aria-pressed', String(state.pinnedSet.has(s.url)))
    dom.pFav.setAttribute('aria-pressed', String(state.favs.has(s.url)))
    dom.pShuffle.setAttribute('aria-pressed', String(state.shuffle))
    populatePlayerLevelSelect([])
    updateMirrorBar(s)
    if (!dom.pInfoPanel.hidden) renderInfoPanel(s)
    syncPinnedUI()
    renderVisibleRows(true)
    if (globe) globe.setPlaying(s)

    const slug = safeSlug(s.title)
    const extButtons = (includeRetry = false) => {
      const btns = []
      if (includeRetry) btns.push({ label: 'Retry', onClick: () => playStream(s, null, true, true) })
      if (state.activeMirrors.length > 1) btns.push({ label: 'Next feed', primary: true, onClick: () => stepMirror(1) })
      btns.push({ label: 'Download .m3u', primary: state.activeMirrors.length <= 1, onClick: () => exportM3u([s], `${slug}.m3u`) })
      btns.push({ label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') })
      if (state.playQueue.length > 1 || state.shuffle) btns.push({ label: 'Next →', onClick: () => stepQueue(1, false) })
      return btns
    }

    const onFail = (status, title, msg, retry = true) => {
      markHealth(s.url, 'fail')
      state.consecutiveFails++
      setPlayerStatus(status, 'is-err')
      showPlayerState(title, msg, extButtons(retry))
      scheduleAutoSkip(s)
    }

    if (!navigator.onLine) {
      setPlayerStatus('OFFLINE', 'is-err')
      showPlayerState('You are offline', 'Browsing, filtering, pinning, and .m3u export work offline; live video requires internet.', extButtons(true))
      return
    }
    if (s.proto === 'other') {
      onFail(s.um.scheme || 'EXT', `${s.um.scheme} requires an external player`, `Browsers cannot play ${s.um.scheme} directly. Open the .m3u file in VLC, IINA, or mpv.`, false)
      return
    }
    if (s.isMpd) {
      onFail('DASH', 'MPEG-DASH stream', 'This feed uses .mpd (MPEG-DASH), best opened in VLC, mpv, or Kodi.', false)
      return
    }
    if (window.location.protocol === 'https:' && s.proto === 'http') {
      onFail('HTTP', 'Blocked by mixed content', 'This stream uses plain HTTP while the page is HTTPS. Open web/index.html directly from disk (file://) or play in VLC/mpv.', false)
      return
    }
    if (s.hasHeaders && !forceAttempt) {
      setPlayerStatus('HEADERS', 'is-err')
      showPlayerState(
        'Custom HTTP headers required',
        'This entry specifies an #EXTVLCOPT User-Agent or Referer that browsers forbid overriding. Download .m3u or copy the mpv command to keep headers intact.',
        [
          { label: 'Download .m3u', primary: true, onClick: () => exportM3u([s], `${slug}.m3u`) },
          { label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') },
          { label: 'Try anyway', onClick: () => playStream(s, null, true, true) }
        ]
      )
      return
    }

    setPlayerStatus('CONNECTING', 'is-loading')
    showPlayerState('Tuning stream…', s.geo ? 'Tagged as geo-blocked outside its broadcast region.' : 'Loading live manifest…', [])

    if (s.isMp4) {
      dom.video.src = s.url
      dom.video.play().catch(() => {})
      return
    }

    try {
      const Hls = await ensureHls()
      if (token !== state.playToken) return
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: false,
          lowLatencyMode: true,
          maxBufferLength: 20,
          manifestLoadingTimeOut: 10000,
          manifestLoadingMaxRetry: 1,
          levelLoadingTimeOut: 10000
        })
        state.hls = hls

        hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
          if (token !== state.playToken) return
          populatePlayerLevelSelect(data.levels || [])
          if (state.currentResPolicy !== 'auto' && data.levels?.length > 1) {
            applyResPolicy(hls, state.currentResPolicy)
          }
          dom.video.play().catch(() => {
            setPlayerStatus('READY', '')
            dom.playerState.hidden = true
          })
        })

        hls.on(Hls.Events.LEVEL_SWITCHED, (_ev, data) => {
          if (token !== state.playToken) return
          const lv = hls.levels[data.level]
          if (lv) {
            const parts = []
            if (lv.height) parts.push(`${lv.height}p`)
            if (lv.bitrate) parts.push(`${(lv.bitrate / 1e6).toFixed(1)} Mbps`)
            dom.pTelemetry.textContent = parts.join(' · ')
          }
        })

        hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_ev, data) => {
          if (token !== state.playToken) return
          if (data.audioTracks?.length > 1) {
            dom.pAudio.hidden = false
            dom.pAudio.innerHTML = data.audioTracks.map((tr, i) => `<option value="${i}">${esc(tr.name || tr.lang || `Audio ${i + 1}`)}</option>`).join('')
            dom.pAudio.value = String(hls.audioTrack)
          }
        })

        hls.on(Hls.Events.ERROR, (_ev, data) => {
          if (token !== state.playToken || !data.fatal) return
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !state.hlsTriedRecover) {
            state.hlsTriedRecover = true
            hls.recoverMediaError()
            return
          }
          const code = data.response?.code
          let reason = 'The stream did not respond or blocks cross-origin (CORS) playback in web browsers.'
          if (code === 403 || code === 451 || s.geo) reason = `Access denied${code ? ` (HTTP ${code})` : ''}. Likely geo-blocked or region-restricted.`
          else if (code === 404 || code === 410) reason = `Endpoint returned HTTP ${code} — temporarily offline${s.not247 ? ' (part-time)' : ''}.`
          else if (data.details === 'manifestLoadTimeOut') reason = 'Timed out waiting for the stream manifest.'
          else if (data.details === 'manifestParsingError') reason = 'Endpoint did not return a valid HLS playlist — try VLC or mpv.'
          try { hls.destroy() } catch { /* ignore */ }
          state.hls = null
          onFail('UNAVAILABLE', 'Unable to preview in browser', reason, true)
        })

        hls.loadSource(s.url)
        hls.attachMedia(dom.video)
        return
      }
    } catch (err) {
      if (token !== state.playToken) return
      onFail('ERROR', 'Player engine error', err.message, false)
      return
    }

    if (dom.video.canPlayType('application/vnd.apple.mpegurl')) {
      dom.video.src = s.url
      dom.video.play().catch(() => {})
    } else {
      onFail('UNSUPPORTED', 'HLS not supported', 'Open this stream via VLC, IINA, or mpv instead.', false)
    }
  }

  function closePlayer() {
    state.playToken++
    destroyPlayerEngine()
    state.playing = null
    dom.app.removeAttribute('data-player')
    dom.player.hidden = true
    dom.player.classList.remove('is-theater', 'is-minimized')
    dom.mirrorPopover.hidden = true
    dom.pInfoPanel.hidden = true
    syncPinnedUI()
    renderVisibleRows(true)
    if (globe) globe.setPlaying(null)
  }

  // --- Discovery: Fly Random, Surprise Channel & Shuffle ---
  function getPlayablePool(preferClean = true, sourceList = null) {
    const base = sourceList || state.streams.filter(passesGlobalFilters)
    if (!preferClean) return base
    const clean = base.filter(s => s.browserReady && !s.geo && !s.not247 && state.health.get(s.url) !== 'fail')
    if (clean.length) return clean
    const ready = base.filter(s => s.browserReady && state.health.get(s.url) !== 'fail')
    return ready.length ? ready : base
  }

  function shuffleArray(arr) {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = a[i]
      a[i] = a[j]
      a[j] = tmp
    }
    return a
  }

  function wanderRandomCountry() {
    const active = []
    for (const [code, st] of state.countryCounts.entries()) {
      if (st.total > 0 && code !== state.selectedCode && countryInfo(code).centroid) active.push(code)
    }
    if (!active.length) { showToast('No countries match current filters'); return }
    const pick = active[Math.floor(Math.random() * active.length)]
    selectCountry(pick)
    const info = countryInfo(pick)
    showToast(`Flew to ${info.flag} ${info.name}`)
  }

  function surpriseChannel() {
    const pool = getPlayablePool(true)
    if (!pool.length) { showToast('No streams match current filters'); return }
    // Weight toward distinct countries so US/IN don't dominate every single spin
    const byCountry = new Map()
    for (const s of pool) {
      let arr = byCountry.get(s.host)
      if (!arr) { arr = []; byCountry.set(s.host, arr) }
      arr.push(s)
    }
    const codes = [...byCountry.keys()].filter(c => c !== state.playing?.host || byCountry.size === 1)
    const chosenCode = codes[Math.floor(Math.random() * codes.length)]
    const cPool = byCountry.get(chosenCode)
    const pick = cPool[Math.floor(Math.random() * cPool.length)]
    const info = countryInfo(pick.host)
    if (globe && info.centroid) globe.flyTo(info.centroid[0], info.centroid[1], Math.min(globe.idealZoomFor(info), 3.4))
    playStream(pick, shuffleArray(pool).slice(0, 120))
    showToast(`Surprise: ${info.flag} ${pick.title}`)
  }

  function setShuffle(on, sourceList = null, startIfIdle = false) {
    state.shuffle = on
    dom.shuffleBtn.setAttribute('aria-pressed', String(on))
    dom.pShuffle.setAttribute('aria-pressed', String(on))
    if (!on) {
      clearAutoSkip()
      showToast('Shuffle off')
      return
    }
    state.consecutiveFails = 0
    const pool = getPlayablePool(true, sourceList)
    if (!pool.length) {
      state.shuffle = false
      dom.shuffleBtn.setAttribute('aria-pressed', 'false')
      dom.pShuffle.setAttribute('aria-pressed', 'false')
      showToast('No streams to shuffle')
      return
    }
    const shuffled = shuffleArray(pool)
    state.playQueue = shuffled
    state.playQueueIdx = 0
    showToast(`Shuffle on (${fmtNum(shuffled.length)} streams)`)
    if (startIfIdle || !state.playing) {
      const first = shuffled[0]
      const info = countryInfo(first.host)
      if (globe && info.centroid) globe.flyTo(info.centroid[0], info.centroid[1], Math.min(globe.idealZoomFor(info), 3.2))
      playStream(first, shuffled)
    }
  }

  function stepQueue(delta, keepFailCount = false) {
    if (!keepFailCount) state.consecutiveFails = 0
    if (delta < 0 && state.shuffle && state.shuffleHistory.length) {
      const prevIdx = state.shuffleHistory.pop()
      const prev = state.streams[prevIdx]
      if (prev) { playStream(prev, null, false, true); return }
    }
    if (state.shuffle && state.playQueue.length <= 1) {
      const pool = getPlayablePool(true)
      if (pool.length) { state.playQueue = shuffleArray(pool); state.playQueueIdx = -1 }
    }
    if (!state.playQueue.length) return
    const nextIdx = (state.playQueueIdx + delta + state.playQueue.length) % state.playQueue.length
    state.playQueueIdx = nextIdx
    const next = state.playQueue[nextIdx]
    if (next) {
      if (state.shuffle && globe) {
        const info = countryInfo(next.host)
        if (info.centroid) globe.flyTo(info.centroid[0], info.centroid[1], Math.min(globe.idealZoomFor(info), 3.0))
      }
      playStream(next)
    }
  }

  // --- Multi-View Studio ---
  function updateMvBadge() {
    dom.mvBadge.textContent = String(state.mvUrls.length)
    dom.mvBadge.hidden = state.mvUrls.length === 0
    const slots = LAYOUT_SLOTS[state.mvLayout] || 4
    dom.mvCountLabel.textContent = `${state.mvUrls.length} / ${slots}`
    for (const btn of dom.mvLayoutGroup.querySelectorAll('.seg-btn')) {
      btn.classList.toggle('is-active', btn.dataset.layout === state.mvLayout)
    }
    if (state.drawerView === 'country' || state.drawerView === 'saved') renderVisibleRows(true)
  }

  function addToMultiView(s, openAfter = false) {
    if (!s) return
    if (state.mvUrls.includes(s.url)) {
      if (openAfter || !state.mvOpen) openMultiView()
      else showToast(`${s.title} is already in Multi-View`)
      return
    }
    if (state.mvUrls.length >= 6) {
      showToast('Multi-View is full (max 6 streams)')
      return
    }
    if (state.mvAddTargetSlot >= 0 && state.mvAddTargetSlot < state.mvUrls.length) {
      state.mvUrls[state.mvAddTargetSlot] = s.url
    } else {
      state.mvUrls.push(s.url)
    }
    state.mvAddTargetSlot = -1
    if (state.mvUrls.length > (LAYOUT_SLOTS[state.mvLayout] || 4)) {
      state.mvLayout = state.mvUrls.length <= 2 ? '1x2' : state.mvUrls.length <= 4 ? '2x2' : '3x2'
    }
    savePrefs()
    updateMvBadge()
    if (state.mvOpen) renderMultiViewGrid()
    else if (openAfter) openMultiView()
    else showToast(`Added ${s.title} to Multi-View (${state.mvUrls.length})`)
  }

  function destroyMvTiles() {
    for (const t of state.mvTiles) {
      t.destroyed = true
      if (t.hls) { try { t.hls.destroy() } catch { /* ignore */ } }
      if (t.video) { t.video.pause(); t.video.removeAttribute('src'); t.video.load() }
    }
    state.mvTiles = []
  }

  function openMultiView() {
    closePopovers()
    if (state.mvOpen) return
    state.mvOpen = true
    if (globe) globe.setPaused(true)
    if (state.playing && !dom.video.paused) dom.video.pause()
    dom.mvOverlay.hidden = false
    dom.mvQuality.value = state.mvResPref
    updateMvBadge()
    syncPinnedUI()
    renderMultiViewGrid()
  }

  function closeMultiView() {
    if (!state.mvOpen) return
    state.mvOpen = false
    destroyMvTiles()
    dom.mvGrid.innerHTML = ''
    dom.mvOverlay.hidden = true
    if (globe) globe.setPaused(false)
    syncPinnedUI()
  }

  function setMvAudio(slotIdx) {
    state.mvAudioIdx = state.mvAudioIdx === slotIdx ? -1 : slotIdx
    for (const t of state.mvTiles) {
      const on = t.slot === state.mvAudioIdx
      if (t.video) t.video.muted = !on
      if (t.el) {
        t.el.classList.toggle('is-audio', on)
        const btn = t.el.querySelector('[data-mact="audio"]')
        if (btn) {
          btn.classList.toggle('is-on', on)
          btn.title = on ? 'Mute tile' : `Solo audio (key ${t.slot + 1})`
          btn.innerHTML = on
            ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14" stroke-linecap="round"/></svg>'
            : '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="m22 9-6 6M16 9l6 6" stroke-linecap="round"/></svg>'
        }
      }
    }
  }

  async function mountMvTile(tile) {
    const s = tile.stream
    const video = tile.video
    const msgEl = tile.el.querySelector('.mv-msg')
    const statEl = tile.el.querySelector('.mv-stat')
    const showMsg = (title, body, canMirror) => {
      msgEl.hidden = false
      msgEl.innerHTML = `<strong>${esc(title)}</strong><p>${esc(body)}</p><div class="mv-msg-btns">` +
        (canMirror ? '<button class="btn btn-xs" type="button" data-mact="mirror">Next feed</button>' : '') +
        '<button class="btn btn-xs btn-primary" type="button" data-mact="rand">Try random</button>' +
        '<button class="btn btn-xs" type="button" data-mact="m3u">.m3u</button></div>'
    }
    const mirrors = state.mirrorsByKey.get(s.mirrorKey) || []
    const canMirror = mirrors.length > 1

    if (!navigator.onLine) { showMsg('Offline', 'Live playback needs internet.', false); return }
    if (s.proto === 'other' || s.isMpd || s.hasHeaders || (window.location.protocol === 'https:' && s.proto === 'http')) {
      showMsg('Needs external player', s.hasHeaders ? 'Requires custom HTTP headers.' : 'Format/protocol not playable in browser.', canMirror)
      return
    }

    statEl.textContent = '…'
    if (s.isMp4) {
      video.src = s.url
      video.play().catch(() => {})
      return
    }
    try {
      const Hls = await ensureHls()
      if (!state.mvOpen || tile.destroyed) return
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: false, lowLatencyMode: true, maxBufferLength: 14,
          manifestLoadingTimeOut: 9000, manifestLoadingMaxRetry: 1
        })
        tile.hls = hls
        hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
          if (tile.destroyed) return
          if (data.levels?.length > 1) applyResPolicy(hls, state.mvResPref)
          video.play().catch(() => {})
        })
        hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
          const lv = hls.levels[data.level]
          if (lv?.height) statEl.textContent = `${lv.height}p`
        })
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (tile.destroyed || !data.fatal) return
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !tile.triedRecover) {
            tile.triedRecover = true
            hls.recoverMediaError()
            return
          }
          markHealth(s.url, 'fail')
          statEl.textContent = 'ERR'
          showMsg('Unavailable', s.geo ? 'Likely geo-blocked.' : 'Blocked by CORS or offline.', canMirror)
          try { hls.destroy() } catch { /* ignore */ }
          tile.hls = null
        })
        hls.loadSource(s.url)
        hls.attachMedia(video)
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = s.url
        video.play().catch(() => {})
      }
    } catch (err) {
      showMsg('Error', err.message, false)
    }
  }

  function renderMultiViewGrid() {
    destroyMvTiles()
    const slots = LAYOUT_SLOTS[state.mvLayout] || 4
    dom.mvGrid.setAttribute('data-layout', state.mvLayout)
    dom.mvGrid.innerHTML = ''
    updateMvBadge()

    const validUrls = state.mvUrls.filter(u => state.streamByUrl.has(u))
    if (validUrls.length !== state.mvUrls.length) { state.mvUrls = validUrls; savePrefs() }
    if (state.mvAudioIdx >= validUrls.length) state.mvAudioIdx = validUrls.length ? 0 : -1

    for (let i = 0; i < slots; i++) {
      const url = validUrls[i]
      if (!url) {
        const empty = document.createElement('div')
        empty.className = 'mv-empty mv-tile'
        empty.dataset.slot = String(i)
        empty.innerHTML = `<span class="mono-xs">Slot ${i + 1}</span><div class="inline-actions"><button class="btn btn-xs btn-primary" type="button" data-mact="add">+ Add channel</button><button class="btn btn-xs" type="button" data-mact="rand">Surprise</button></div>`
        dom.mvGrid.appendChild(empty)
        continue
      }
      const s = state.streamByUrl.get(url)
      const h = countryInfo(s.host)
      const mirrors = state.mirrorsByKey.get(s.mirrorKey) || []
      const el = document.createElement('div')
      el.className = 'mv-tile'
      el.dataset.slot = String(i)
      el.draggable = true
      el.innerHTML =
        `<video class="mv-video" playsinline autoplay muted></video>` +
        `<div class="mv-msg" hidden></div>` +
        `<div class="mv-hud">` +
        `<div class="mv-hud-left"><span class="mv-slot-num">${i + 1}</span><span>${h.flag || ''}</span><span class="mv-tile-name" title="${esc(s.title)}">${esc(s.title)}</span><span class="tag mv-stat"></span></div>` +
        `<div class="mv-hud-btns">` +
        `<button class="mv-ib" type="button" data-mact="audio" title="Solo audio (key ${i + 1})"></button>` +
        (mirrors.length > 1 ? `<button class="mv-ib" type="button" data-mact="mirror" title="Cycle feed (${mirrors.length} available)"><svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : '') +
        `<button class="mv-ib" type="button" data-mact="solo" title="Open in single player"><svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` +
        `<button class="mv-ib" type="button" data-mact="fs" title="Fullscreen tile"><svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" stroke-linecap="round"/></svg></button>` +
        `<button class="mv-ib" type="button" data-mact="remove" title="Remove tile"><svg viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12" stroke-linecap="round"/></svg></button>` +
        `</div></div>`

      const video = el.querySelector('video')
      const tile = { slot: i, stream: s, hls: null, video, el, triedRecover: false, destroyed: false }
      video.addEventListener('playing', () => {
        el.classList.add('is-live')
        el.querySelector('.mv-msg').hidden = true
        markHealth(s.url, 'ok')
        if (!el.querySelector('.mv-stat').textContent || el.querySelector('.mv-stat').textContent === '…') {
          el.querySelector('.mv-stat').textContent = video.videoHeight ? `${video.videoHeight}p` : 'LIVE'
        }
      })
      state.mvTiles.push(tile)
      dom.mvGrid.appendChild(el)
      mountMvTile(tile)
    }

    // Apply initial audio solo state without toggling off
    const targetAudio = state.mvAudioIdx
    state.mvAudioIdx = -1
    if (targetAudio >= 0) setMvAudio(targetAudio)
    else setMvAudio(-1)
  }

  function applyMvPreset(preset) {
    const slots = LAYOUT_SLOTS[state.mvLayout] || 4
    const pickRandomUnique = (pool, count, existing, distinctCountry = false) => {
      const usedUrls = new Set(existing)
      const usedCountries = new Set(distinctCountry ? existing.map(u => state.streamByUrl.get(u)?.host).filter(Boolean) : [])
      const out = []
      for (const s of shuffleArray(pool)) {
        if (usedUrls.has(s.url)) continue
        if (distinctCountry && usedCountries.has(s.host)) continue
        usedUrls.add(s.url)
        usedCountries.add(s.host)
        out.push(s.url)
        if (out.length >= count) break
      }
      return out
    }

    if (preset === 'fill') {
      const need = Math.max(0, slots - state.mvUrls.length)
      if (!need) { showToast('All slots in this layout are already filled'); return }
      state.mvUrls.push(...pickRandomUnique(getPlayablePool(true), need, state.mvUrls, true))
    } else if (preset === 'news') {
      const newsIdx = state.cats.findIndex(c => c[0] === 'news')
      const pool = getPlayablePool(true).filter(s => newsIdx >= 0 && (s.catMask & (1 << newsIdx)))
      state.mvLayout = '2x2'
      state.mvUrls = pickRandomUnique(pool, 4, [], true)
      showToast('Loaded Global News Desk')
    } else if (preset === 'world') {
      const regs = ['EUR', 'AMER', 'ASIA', 'OCE', 'AFR', 'MIDEAST']
      const pool = getPlayablePool(true)
      const out = []
      for (const rc of regs) {
        const set = state.regSets.get(rc)
        if (!set) continue
        const rp = pool.filter(s => set.has(s.host) && !out.includes(s.url))
        if (rp.length) out.push(rp[Math.floor(Math.random() * rp.length)].url)
        if (out.length >= 4) break
      }
      state.mvLayout = '2x2'
      state.mvUrls = out
      showToast('Loaded Around the World wall')
    } else if (preset === 'pinned') {
      if (!state.pinned.length) { showToast('No pinned streams yet'); return }
      state.mvUrls = state.pinned.slice(0, 6)
      state.mvLayout = state.mvUrls.length <= 2 ? '1x2' : state.mvUrls.length <= 4 ? '2x2' : '3x2'
      showToast(`Loaded ${state.mvUrls.length} pinned streams`)
    } else if (preset === 'country') {
      const code = state.selectedCode || state.playing?.host
      if (!code) { showToast('Select a country first'); return }
      const pool = getPlayablePool(true, state.streams.filter(s => s.host === code || s.origin === code))
      state.mvUrls = pickRandomUnique(pool, Math.min(slots, 4), [], false)
      showToast(`Loaded ${countryInfo(code).name} wall`)
    }
    savePrefs()
    if (state.mvOpen) renderMultiViewGrid()
    else openMultiView()
  }

  // --- Omnisearch Command Palette (Ctrl/Cmd+K) ---
  function getCommands() {
    return [
      { id: 'surprise', icon: '✦', name: 'Surprise me — random live channel', meta: 'Pick a random stream and fly there', kbd: 'S', run: surpriseChannel },
      { id: 'wander', icon: '◎', name: 'Fly somewhere random', meta: 'Jump to a random active country', kbd: 'W', run: wanderRandomCountry },
      { id: 'shuffle', icon: '⇄', name: state.shuffle ? 'Turn shuffle off' : 'Start shuffled surfing', meta: 'Shuffle matching streams with auto-skip', kbd: 'H', run: () => setShuffle(!state.shuffle, null, true) },
      { id: 'mv', icon: '⊞', name: state.mvOpen ? 'Close Multi-View studio' : 'Open Multi-View studio', meta: 'Watch up to 6 live streams side by side', kbd: 'M', run: () => (state.mvOpen ? closeMultiView() : openMultiView()) },
      { id: 'mv-news', icon: '⊞', name: 'Multi-View: Global News Desk', meta: '4 live news channels from 4 countries', kbd: '', run: () => applyMvPreset('news') },
      { id: 'mv-world', icon: '⊞', name: 'Multi-View: Around the World', meta: '4 live streams across 4 continents', kbd: '', run: () => applyMvPreset('world') },
      { id: 'dir', icon: '☰', name: 'Browse all countries', meta: `${state.activeCountries} active countries ranked by stream count`, kbd: '', run: openDirectory },
      { id: 'saved', icon: '★', name: 'Open pinned & favorites', meta: `${state.pinned.length} pinned · ${state.favs.size} favorites`, kbd: '', run: () => openSaved() },
      { id: 'proj', icon: '◐', name: `Switch to ${state.proj === '3d' ? '2D Natural Earth Atlas' : '3D Orbital Globe'}`, meta: 'Toggle projection', kbd: 'G', run: () => setProj(state.proj === '3d' ? '2d' : '3d') },
      { id: 'theme', icon: '◑', name: `Switch to ${state.theme === 'dark' ? 'Daylight' : 'Night'} theme`, meta: 'Toggle color palette', kbd: 'T', run: () => setTheme(state.theme === 'dark' ? 'light' : 'dark') },
      { id: 'res-max', icon: '⬆', name: 'Pin resolution: Highest available', meta: 'Always select best HLS quality', kbd: '', run: () => setResPref('max') },
      { id: 'res-auto', icon: '⚙', name: 'Pin resolution: Auto (ABR)', meta: 'Let player adapt automatically', kbd: '', run: () => setResPref('auto') },
      { id: 'res-720', icon: '▣', name: 'Pin resolution: Up to 720p', meta: 'Cap adaptive quality at 720p', kbd: '', run: () => setResPref('720') },
      { id: 'term', icon: '☾', name: 'Toggle day/night terminator', meta: 'Show live solar shadow & twilight', kbd: 'N', run: toggleTerminator },
      { id: 'spin', icon: '↻', name: 'Toggle gentle globe spin', meta: 'Auto-rotate when idle', kbd: 'R', run: toggleRotate },
      { id: 'reset-f', icon: '×', name: 'Reset all filters', meta: `Show all ${fmtNum(state.streams.length)} streams`, kbd: '', run: () => { resetFilters(); showToast('Cleared all filters') } },
      { id: 'keys', icon: '?', name: 'Keyboard shortcuts', meta: 'View all hotkeys', kbd: '?', run: () => { dom.keysModal.hidden = false } }
    ]
  }

  function openOmnisearch(mode = 'global', initial = '') {
    closePopovers()
    dom.keysModal.hidden = true
    state.omniMode = mode
    state.omniExpandLimit = 32
    dom.omniModeTag.hidden = mode !== 'mv'
    dom.omniInput.placeholder = mode === 'mv'
      ? 'Search a channel to add to Multi-View (e.g. bbc, jp news, france 24)…'
      : 'Search countries, channels (e.g. uk news), or type > for commands…'
    dom.omniInput.value = initial
    dom.omniModal.hidden = false
    renderOmnisearch()
    dom.omniInput.focus()
    dom.omniInput.select()
  }

  function closeOmnisearch() {
    dom.omniModal.hidden = true
    state.mvAddTargetSlot = -1
  }

  function renderOmnisearch() {
    const raw = dom.omniInput.value
    const trimmed = raw.trim()
    dom.omniClear.hidden = !raw
    const cmdOnly = trimmed.startsWith('>')
    const q = (cmdOnly ? trimmed.slice(1) : trimmed).trim().toLowerCase()
    const tokens = q.split(/\s+/).filter(Boolean)
    const isMv = state.omniMode === 'mv'

    const sections = []

    if (!tokens.length && !cmdOnly) {
      if (!isMv) {
        sections.push({
          label: 'Quick Actions',
          items: getCommands().slice(0, 7).map(c => ({ type: 'cmd', cmd: c }))
        })
      }
      const pinnedS = state.pinned.map(u => state.streamByUrl.get(u)).filter(Boolean).slice(0, 6)
      if (pinnedS.length) {
        sections.push({ label: 'Pinned Streams', items: pinnedS.map(s => ({ type: 'stream', s })) })
      }
      const recentS = state.recent.map(u => state.streamByUrl.get(u)).filter(Boolean).filter(s => !state.pinnedSet.has(s.url)).slice(0, 6)
      if (recentS.length) {
        sections.push({ label: 'Recently Played', items: recentS.map(s => ({ type: 'stream', s })) })
      }
      if (isMv && !pinnedS.length && !recentS.length) {
        const sample = getPlayablePool(true).slice(0, 10)
        sections.push({ label: 'Popular Browser-Ready Streams', items: sample.map(s => ({ type: 'stream', s })) })
      }
    } else if (cmdOnly) {
      const cmds = getCommands().filter(c => !tokens.length || matchesTokens(`${c.name} ${c.meta}`.toLowerCase(), tokens))
      if (cmds.length) sections.push({ label: 'Commands', items: cmds.map(c => ({ type: 'cmd', cmd: c })) })
    } else {
      // Countries
      if (!isMv) {
        const cm = []
        for (const [code, info] of state.ctry.entries()) {
          const hay = `${info.name} ${code}`.toLowerCase()
          if (matchesTokens(hay, tokens)) {
            const count = state.countryCounts.get(code)?.total || 0
            const score = code.toLowerCase() === q ? 0 : info.name.toLowerCase().startsWith(q) ? 1 : 2
            cm.push({ type: 'country', code, info, count, score })
          }
        }
        cm.sort((a, b) => a.score - b.score || b.count - a.count)
        if (cm.length) sections.push({ label: 'Countries', items: cm.slice(0, 6) })
      }

      // Channels (multi-token AND)
      const exact = []
      const starts = []
      const rest = []
      let totalCh = 0
      for (let i = 0; i < state.streams.length; i++) {
        const s = state.streams[i]
        if (!passesGlobalFilters(s)) continue
        if (!matchesTokens(s.search, tokens)) continue
        totalCh++
        const tl = s.title.toLowerCase()
        if (tl === q) exact.push(s)
        else if (tl.startsWith(q)) starts.push(s)
        else if (rest.length < 250) rest.push(s)
      }
      const sortS = (a, b) => b.browserReady - a.browserReady || b.res - a.res || a.title.localeCompare(b.title)
      exact.sort(sortS)
      starts.sort(sortS)
      rest.sort(sortS)
      const combined = [...exact, ...starts, ...rest]
      const shown = combined.slice(0, state.omniExpandLimit)
      if (shown.length) {
        const diffs = computeDisambiguators(shown, true)
        const chItems = shown.map(s => ({ type: 'stream', s, diff: diffs.get(s.idx) }))
        if (totalCh > shown.length && shown.length < 200) {
          chItems.push({ type: 'expand', total: totalCh })
        }
        sections.push({ label: `Channels (${fmtNum(totalCh)})`, items: chItems })
      }

      // Filter shortcuts (categories, languages, providers)
      if (!isMv) {
        const fItems = []
        state.cats.forEach((c, i) => {
          if (matchesTokens(c[1].toLowerCase(), tokens)) fItems.push({ type: 'filter', kind: 'category', val: i, label: `Filter category: ${c[1]}` })
        })
        state.langs.forEach((l, i) => {
          if (fItems.length < 6 && matchesTokens(l[1].toLowerCase(), tokens)) fItems.push({ type: 'filter', kind: 'language', val: i, label: `Filter language: ${l[1]}` })
        })
        state.provs.forEach((p, i) => {
          if (i > 0 && fItems.length < 8 && matchesTokens(`${p} ${formatProvider(p)}`.toLowerCase(), tokens)) {
            fItems.push({ type: 'filter', kind: 'provider', val: i, label: `Filter service: ${formatProvider(p)}` })
          }
        })
        if (fItems.length) sections.push({ label: 'Quick Filters', items: fItems.slice(0, 5) })

        const cmds = getCommands().filter(c => matchesTokens(`${c.name} ${c.meta}`.toLowerCase(), tokens)).slice(0, 4)
        if (cmds.length) sections.push({ label: 'Commands', items: cmds.map(c => ({ type: 'cmd', cmd: c })) })
      }
    }

    const flat = []
    let html = ''
    for (const sec of sections) {
      html += `<div class="omni-group">${esc(sec.label)}</div>`
      for (const it of sec.items) {
        const idx = flat.length
        flat.push(it)
        const act = idx === 0 ? ' is-active' : ''
        if (it.type === 'cmd') {
          html += `<div class="omni-item${act}" data-oi="${idx}" role="option"><span class="omni-lead">${it.cmd.icon}</span><span class="omni-main"><span class="omni-name"><span class="omni-name-t">${esc(it.cmd.name)}</span></span><span class="omni-meta">${esc(it.cmd.meta)}</span></span><span class="omni-right">${it.cmd.kbd ? `<kbd class="kbd">${it.cmd.kbd}</kbd>` : ''}</span></div>`
        } else if (it.type === 'country') {
          const time = localTimeFor(it.info.tz)
          const icon = globe ? globe.dayIcon(it.info.centroid) : ''
          html += `<div class="omni-item${act}" data-oi="${idx}" role="option"><span class="omni-lead">${it.info.flag || '🏳️'}</span><span class="omni-main"><span class="omni-name"><span class="omni-name-t">${esc(it.info.name)}</span></span><span class="omni-meta">${it.code}${time ? ` · ${icon ? icon + ' ' : ''}${esc(time)}` : ''}</span></span><span class="omni-right">${fmtNum(it.count)}</span></div>`
        } else if (it.type === 'stream') {
          const s = it.s
          const h = countryInfo(s.host)
          const res = s.res >= 2160 ? '4K' : s.res ? `${s.res}p` : ''
          const diffTag = it.diff ? `<span class="tag tag-diff">${esc(it.diff.short)}</span>` : ''
          const sub = [h.name, s.catNames[0], s.provRaw ? s.provLabel : ''].filter(Boolean).join(' · ')
          html +=
            `<div class="omni-item${act}" data-oi="${idx}" role="option">` +
            `<span class="omni-lead">${h.flag || '📺'}</span>` +
            `<span class="omni-main"><span class="omni-name"><span class="omni-name-t">${esc(s.title)}</span>${res ? `<span class="tag${s.res >= 1080 ? ' tag-hd' : ''}">${res}</span>` : ''}${diffTag}</span><span class="omni-meta">${esc(sub)}</span></span>` +
            `<span class="omni-right">${isMv ? '<span class="omni-mini-btn">+ Add</span>' : `<button class="omni-mini-btn" type="button" data-oact="mv" data-oi="${idx}" title="Add to Multi-View">+ Multi</button><button class="omni-mini-btn" type="button" data-oact="pin" data-oi="${idx}" title="Pin">${state.pinnedSet.has(s.url) ? 'Pinned' : 'Pin'}</button>`}</span>` +
            `</div>`
        } else if (it.type === 'filter') {
          html += `<div class="omni-item${act}" data-oi="${idx}" role="option"><span class="omni-lead">⫶</span><span class="omni-main"><span class="omni-name"><span class="omni-name-t">${esc(it.label)}</span></span><span class="omni-meta">Apply to live globe</span></span></div>`
        } else if (it.type === 'expand') {
          html += `<div class="omni-item${act}" data-oi="${idx}" role="option"><span class="omni-lead">↓</span><span class="omni-main"><span class="omni-name"><span class="omni-name-t">Show more results (${fmtNum(it.total)} total matching)</span></span></span></div>`
        }
      }
    }

    state.omniItems = flat
    state.omniActiveIdx = flat.length ? 0 : -1
    dom.omniBody.innerHTML = html || '<div class="omni-empty">No matching countries, channels, or commands</div>'
    dom.omniStatus.textContent = tokens.length ? `${flat.length} shown` : `${fmtNum(state.matchingTotal)} streams ready`
  }

  function activateOmniItem(idx, subAct = null) {
    const it = state.omniItems[idx]
    if (!it) return
    if (it.type === 'expand') {
      state.omniExpandLimit = Math.min(200, state.omniExpandLimit + 60)
      renderOmnisearch()
      return
    }
    if (it.type === 'stream' && (subAct === 'mv' || state.omniMode === 'mv')) {
      addToMultiView(it.s, false)
      if (state.omniMode === 'mv') closeOmnisearch()
      else renderOmnisearch()
      return
    }
    if (it.type === 'stream' && subAct === 'pin') {
      togglePin(it.s)
      renderOmnisearch()
      return
    }
    closeOmnisearch()
    if (it.type === 'cmd') it.cmd.run()
    else if (it.type === 'country') selectCountry(it.code)
    else if (it.type === 'stream') {
      const target = state.mode === 'origin' ? it.s.origin : it.s.host
      selectCountry(target)
      playStream(it.s, state.drawerRows.length ? state.drawerRows : [it.s])
    } else if (it.type === 'filter') {
      state.filters[it.kind] = it.val
      if (it.kind === 'category') dom.fCategory.value = String(it.val)
      if (it.kind === 'language') dom.fLanguage.value = String(it.val)
      if (it.kind === 'provider') dom.fProvider.value = String(it.val)
      recomputeCounts()
      showToast(it.label)
    }
  }

  // --- Local M3U Loader ---
  function parseNameLocal(rawName) {
    let title = rawName.trim()
    const labels = []
    let quality = ''
    let codec = ''
    while (true) {
      const m = title.match(/ \[([^\]]*)\]$/)
      if (!m) break
      const parts = m[1].split(';').map(x => x.trim()).filter(Boolean)
      if (!parts.every(p => p === 'Geo-blocked' || p === 'Not 24/7') && labels.length === 0) break
      labels.push(...parts)
      title = title.slice(0, -m[0].length).trimEnd()
    }
    const cm = title.match(/ \((HEVC|H\.?265|AV1)\)$/i)
    if (cm) { codec = cm[1].toUpperCase(); title = title.slice(0, -cm[0].length).trimEnd() }
    const qm = title.match(/ \(([0-9]+)([pi])\)$/)
    if (qm) { quality = qm[1] + qm[2]; title = title.slice(0, -qm[0].length).trimEnd() }
    return { title, labels, quality, codec }
  }

  async function loadLocalFiles(fileList) {
    const files = [...fileList].filter(f => /\.m3u8?$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name))
    if (!files.length) { showToast('No .m3u files found'); return }
    const provs = [''], pM = new Map([['', 0]])
    const refs = [''], rM = new Map([['', 0]])
    const uas = [''], uM = new Map([['', 0]])
    const nets = [''], nM = new Map([['', 0]])
    const intern = (list, map, v) => {
      const s = v || ''
      if (!map.has(s)) { map.set(s, list.length); list.push(s) }
      return map.get(s)
    }

    const rows = []
    for (const file of files) {
      const base = file.name.replace(/\.m3u8?$/i, '')
      const us = base.indexOf('_')
      const rawPrefix = us >= 0 ? base.slice(0, us) : base
      const host = /^[a-zA-Z]{2}$/.test(rawPrefix) ? normalizeCode(rawPrefix) : ''
      const prov = us >= 0 && host ? base.slice(us + 1) : host ? '' : base
      const provIdx = intern(provs, pM, prov)
      const lines = (await file.text()).replace(/^\uFEFF/, '').split(/\r?\n/)
      let cur = null
      for (const rawLine of lines) {
        const line = rawLine.trim()
        if (!line) continue
        if (line.startsWith('#EXTINF:')) {
          const ci = line.indexOf(',')
          const meta = ci >= 0 ? line.slice(8, ci) : line.slice(8)
          const rawName = ci >= 0 ? line.slice(ci + 1) : ''
          const idm = meta.match(/tvg-id="([^"]*)"/i)
          cur = { tvgId: idm ? idm[1].trim() : '', rawName: rawName.trim(), ref: '', ua: '' }
        } else if (line.startsWith('#EXTVLCOPT:') && cur) {
          const eq = line.indexOf('=', 11)
          if (eq > 0) {
            const k = line.slice(11, eq).trim().toLowerCase()
            const v = line.slice(eq + 1).trim()
            if (k === 'http-referrer') cur.ref = v
            else if (k === 'http-user-agent') cur.ua = v
          }
        } else if (!line.startsWith('#') && cur) {
          const { title, labels, quality, codec } = parseNameLocal(cur.rawName)
          const at = cur.tvgId.indexOf('@')
          const cid = at >= 0 ? cur.tvgId.slice(0, at) : cur.tvgId
          const cached = cid ? state.bundledMetaByChannel.get(cid) : null
          let origin = cached?.origin || ''
          if (!origin && cid.includes('.')) origin = normalizeCode(cid.slice(cid.lastIndexOf('.') + 1))
          const finalHost = host || origin || 'US'
          if (!origin) origin = finalHost
          const res = quality ? parseInt(quality, 10) || 0 : 0
          const low = line.toLowerCase()
          const cp = low.split('?')[0]
          const isHttps = low.startsWith('https://')
          const isHttp = low.startsWith('http://')
          const isHls = cp.endsWith('.m3u8') || cp.endsWith('.m3u') || low.includes('.m3u8?')
          const isMpd = cp.endsWith('.mpd')
          const isMp4 = cp.endsWith('.mp4')
          const isHevc = codec === 'HEVC' || codec === 'H265' || codec === 'H.265'
          const hasH = Boolean(cur.ref || cur.ua)
          let flags = 0
          if (labels.includes('Geo-blocked')) flags |= 1
          if (labels.includes('Not 24/7')) flags |= 2
          if (quality.endsWith('i')) flags |= 4
          if (hasH) flags |= 16
          if (isHttp) flags |= 32
          else if (!isHttps) flags |= 64
          if (isHls) flags |= 128
          if (isMpd) flags |= 256
          if (isMp4) flags |= 512
          if (isHttps && (isHls || isMp4) && !hasH && !isHevc) flags |= 1024
          if (isHevc) flags |= 2048
          const lIds = cached?.langIds || []
          rows.push([
            finalHost, origin === finalHost ? '' : origin, title || cur.rawName, line, cur.tvgId,
            provIdx, res, flags, cached?.catMask || 0,
            lIds.length === 0 ? -1 : lIds.length === 1 ? lIds[0] : lIds,
            intern(refs, rM, cur.ref), intern(uas, uM, cur.ua), intern(nets, nM, cached?.net || ''), cached?.web || ''
          ])
          cur = null
        }
      }
    }
    if (!rows.length) { showToast('No streams found in selected files'); return }
    state.isCustomCatalog = true
    dom.loadSourceMeta.textContent = `Local import: ${files.length} files · ${fmtNum(rows.length)} streams`
    dom.restoreBundledBtn.hidden = false
    hydrateStreams({ ...state.rawPayload, provs, refs, uas, nets, s: rows }, false)
    closePopovers()
    showToast(`Loaded ${fmtNum(rows.length)} streams from ${files.length} ${files.length === 1 ? 'file' : 'files'}`)
  }

  async function collectDroppedFiles(dt) {
    const out = []
    const walk = entry => new Promise(resolve => {
      if (!entry) return resolve()
      if (entry.isFile) entry.file(f => { out.push(f); resolve() }, () => resolve())
      else if (entry.isDirectory) {
        const reader = entry.createReader()
        const readAll = () => reader.readEntries(async entries => {
          if (!entries.length) return resolve()
          for (const e of entries) await walk(e)
          readAll()
        }, () => resolve())
        readAll()
      } else resolve()
    })
    if (dt.items) {
      const entries = [...dt.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean)
      if (entries.length) { for (const e of entries) await walk(e); return out }
    }
    return [...(dt.files || [])]
  }

  // --- Controls ---
  function setTheme(theme) {
    state.theme = theme
    document.documentElement.setAttribute('data-theme', theme)
    for (const btn of dom.themeGroup.querySelectorAll('.seg-btn')) {
      btn.classList.toggle('is-active', btn.dataset.theme === theme)
    }
    if (globe) globe.setTheme(theme)
    savePrefs()
  }

  function setMode(mode) {
    state.mode = mode
    for (const g of [dom.modeGroup, dom.mobileModeGroup]) {
      for (const btn of g.querySelectorAll('.seg-btn')) {
        const on = btn.dataset.mode === mode
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-pressed', String(on))
      }
    }
    if (state.drawerView === 'country') state.drawerTab = mode === 'host' ? 'host' : mode === 'origin' ? 'origin' : 'all'
    recomputeCounts()
    savePrefs()
  }

  function setProj(proj) {
    state.proj = proj
    dom.app.setAttribute('data-view', proj)
    for (const g of [dom.projGroup, dom.mobileProjGroup]) {
      for (const btn of g.querySelectorAll('.seg-btn')) {
        const on = btn.dataset.proj === proj
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-pressed', String(on))
      }
    }
    if (globe) {
      globe.setProj(proj)
      if (state.selectedCode && countryInfo(state.selectedCode).centroid) {
        const info = countryInfo(state.selectedCode)
        globe.flyTo(info.centroid[0], info.centroid[1], globe.idealZoomFor(info), 0)
      }
    }
    savePrefs()
  }

  function toggleTerminator() {
    state.terminator = !state.terminator
    dom.sTerminator.setAttribute('aria-checked', String(state.terminator))
    if (globe) globe.setOptions({ terminator: state.terminator })
    savePrefs()
  }

  function toggleLights() {
    state.lights = !state.lights
    dom.sLights.setAttribute('aria-checked', String(state.lights))
    if (globe) globe.setOptions({ lights: state.lights })
    savePrefs()
  }

  function toggleRotate() {
    state.autoRotate = !state.autoRotate
    dom.sRotate.setAttribute('aria-checked', String(state.autoRotate))
    if (globe) globe.setOptions({ autoRotate: state.autoRotate })
    savePrefs()
  }

  function resetFilters() {
    state.filters = {
      region: '', category: -1, language: -1, provider: -1, quality: 0, protocol: 'any',
      browserOnly: false, noGeo: false, only247: false, crossOnly: false, dayOnly: false, pinnedOnly: false
    }
    dom.fRegion.value = ''
    dom.fCategory.value = '-1'
    dom.fLanguage.value = '-1'
    dom.fProvider.value = '-1'
    dom.fQuality.value = '0'
    dom.fProtocol.value = 'any'
    state.drawerCat = -1
    state.drawerProv = -1
    state.drawerQuery = ''
    dom.drawerSearch.value = ''
    recomputeCounts()
  }

  function updateClocks() {
    const now = new Date()
    dom.utcClock.textContent = `${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')} UTC`
    if (globe) globe.updateSun()
    if (state.drawerView === 'country') refreshDrawerData()
  }

  function updateResponsiveCopy() {
    const w = window.innerWidth
    dom.omniTriggerText.textContent = w < 680 ? 'Search atlas…' : w < 1080 ? 'Search countries, channels…' : 'Search countries, channels, commands…'
  }

  function updateBundledMetaLabel() {
    const p = state.rawPayload
    if (!p) return
    const d = p.builtAt ? p.builtAt.slice(0, 10) : ''
    dom.loadSourceMeta.textContent = `Embedded: ${p.files} playlists · ${fmtNum(p.s.length)} streams${d ? ` · ${d}` : ''}`
  }

  // --- Event Binding ---
  function bindEvents() {
    window.addEventListener('resize', () => {
      updateResponsiveCopy()
      if (globe) globe.resize()
      if (state.drawerView) renderVisibleRows(true)
    })

    document.addEventListener('visibilitychange', () => {
      if (globe) globe.setPaused(document.hidden || state.mvOpen)
    })

    dom.brandBtn.addEventListener('click', () => {
      closeDrawer()
      dom.regionJump.value = 'WORLD'
      const v = REGION_VIEWS.WORLD
      if (globe) globe.flyTo(v.lon, v.lat, v.zoom)
    })

    dom.omniTrigger.addEventListener('click', () => openOmnisearch('global'))

    for (const g of [dom.modeGroup, dom.mobileModeGroup]) {
      g.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode) })
    }
    for (const g of [dom.projGroup, dom.mobileProjGroup]) {
      g.addEventListener('click', e => { const b = e.target.closest('[data-proj]'); if (b) setProj(b.dataset.proj) })
    }
    dom.themeGroup.addEventListener('click', e => { const b = e.target.closest('[data-theme]'); if (b) setTheme(b.dataset.theme) })

    dom.filtersBtn.addEventListener('click', () => togglePopover(dom.filterPopover, dom.filtersBtn))
    dom.filterClose.addEventListener('click', () => closePopovers())
    dom.settingsBtn.addEventListener('click', () => togglePopover(dom.settingsPopover, dom.settingsBtn))
    dom.settingsClose.addEventListener('click', () => closePopovers())
    dom.savedBtn.addEventListener('click', () => openSaved())
    dom.browsePill.addEventListener('click', openDirectory)
    dom.mvBtn.addEventListener('click', () => (state.mvOpen ? closeMultiView() : openMultiView()))

    // Discovery
    dom.wanderBtn.addEventListener('click', wanderRandomCountry)
    dom.surpriseBtn.addEventListener('click', surpriseChannel)
    dom.shuffleBtn.addEventListener('click', () => setShuffle(!state.shuffle, null, true))
    dom.mWander.addEventListener('click', () => { closePopovers(); wanderRandomCountry() })
    dom.mSurprise.addEventListener('click', () => { closePopovers(); surpriseChannel() })

    // Settings
    dom.sResPref.addEventListener('change', () => setResPref(dom.sResPref.value))
    dom.sMvResPref.addEventListener('change', () => setMvResPref(dom.sMvResPref.value))
    dom.sAutoskip.addEventListener('click', () => {
      state.autoSkip = !state.autoSkip
      dom.sAutoskip.setAttribute('aria-checked', String(state.autoSkip))
      savePrefs()
    })
    dom.sTerminator.addEventListener('click', toggleTerminator)
    dom.sLights.addEventListener('click', toggleLights)
    dom.sRotate.addEventListener('click', toggleRotate)

    // Filters
    dom.fRegion.addEventListener('change', () => {
      state.filters.region = dom.fRegion.value
      recomputeCounts()
      const v = REGION_VIEWS[state.filters.region] || REGION_VIEWS.WORLD
      if (globe) globe.flyTo(v.lon, v.lat, v.zoom)
    })
    dom.fCategory.addEventListener('change', () => { state.filters.category = Number(dom.fCategory.value); recomputeCounts() })
    dom.fLanguage.addEventListener('change', () => { state.filters.language = Number(dom.fLanguage.value); recomputeCounts() })
    dom.fProvider.addEventListener('change', () => { state.filters.provider = Number(dom.fProvider.value); recomputeCounts() })
    dom.fQuality.addEventListener('change', () => { state.filters.quality = Number(dom.fQuality.value); recomputeCounts() })
    dom.fProtocol.addEventListener('change', () => { state.filters.protocol = dom.fProtocol.value; recomputeCounts() })
    const bt = (el, k) => el.addEventListener('click', () => { state.filters[k] = !state.filters[k]; recomputeCounts() })
    bt(dom.fBrowser, 'browserOnly'); bt(dom.dBrowser, 'browserOnly')
    bt(dom.fNogeo, 'noGeo'); bt(dom.dNogeo, 'noGeo')
    bt(dom.f247, 'only247'); bt(dom.d247, 'only247')
    bt(dom.fCross, 'crossOnly'); bt(dom.fDay, 'dayOnly')
    bt(dom.fPinned, 'pinnedOnly'); bt(dom.dPinned, 'pinnedOnly')
    dom.filterReset.addEventListener('click', resetFilters)

    // Legend & zoom
    dom.arcsToggle.addEventListener('click', () => {
      state.showArcs = !state.showArcs
      dom.arcsToggle.classList.toggle('is-on', state.showArcs)
      dom.arcsToggle.setAttribute('aria-pressed', String(state.showArcs))
      if (globe) globe.setOptions({ showArcs: state.showArcs })
    })
    dom.regionJump.addEventListener('change', () => {
      const v = REGION_VIEWS[dom.regionJump.value] || REGION_VIEWS.WORLD
      if (globe) globe.flyTo(v.lon, v.lat, v.zoom)
    })
    dom.zoomIn.addEventListener('click', () => globe && globe.zoomBy(1.45))
    dom.zoomOut.addEventListener('click', () => globe && globe.zoomBy(1 / 1.45))
    dom.zoomReset.addEventListener('click', () => {
      dom.regionJump.value = 'WORLD'
      if (state.selectedCode && countryInfo(state.selectedCode).centroid) {
        const info = countryInfo(state.selectedCode)
        globe.flyTo(info.centroid[0], info.centroid[1], globe.idealZoomFor(info))
      } else {
        const v = REGION_VIEWS.WORLD
        globe.flyTo(v.lon, v.lat, v.zoom)
      }
    })
    dom.keysBtn.addEventListener('click', () => { closePopovers(); dom.keysModal.hidden = false })
    dom.keysClose.addEventListener('click', () => { dom.keysModal.hidden = true })
    dom.keysModal.addEventListener('click', e => { if (e.target === dom.keysModal) dom.keysModal.hidden = true })

    // Pinned quick-dial dock
    dom.pinnedChips.addEventListener('click', e => {
      const btn = e.target.closest('[data-pidx]')
      if (!btn) return
      const s = state.streamByUrl.get(state.pinned[Number(btn.dataset.pidx)])
      if (s) playStream(s, state.pinned.map(u => state.streamByUrl.get(u)).filter(Boolean))
    })
    dom.pinnedOpenMv.addEventListener('click', () => applyMvPreset('pinned'))

    // Drawer
    dom.drawerClose.addEventListener('click', closeDrawer)
    dom.drawerBack.addEventListener('click', openDirectory)
    dom.drawerExport.addEventListener('click', () => {
      if (state.drawerView === 'country') exportM3u(state.drawerRows, `${(state.selectedCode || 'streams').toLowerCase()}-streams.m3u`)
      else if (state.drawerView === 'saved') exportM3u(state.drawerRows, `meridian-${state.drawerTab}.m3u`)
    })
    dom.drawerShuffle.addEventListener('click', () => {
      if (!state.drawerRows.length) return
      setShuffle(true, state.drawerRows, true)
    })
    dom.drawerMv.addEventListener('click', () => {
      if (!state.drawerRows.length) return
      const pool = getPlayablePool(true, state.drawerRows)
      const list = (pool.length ? pool : state.drawerRows).slice(0, 4).map(s => s.url)
      state.mvUrls = list
      state.mvLayout = list.length <= 2 ? '1x2' : '2x2'
      savePrefs()
      openMultiView()
    })
    dom.catMix.addEventListener('click', e => {
      const seg = e.target.closest('[data-cat]')
      if (!seg) return
      const ci = Number(seg.dataset.cat)
      state.drawerCat = state.drawerCat === ci ? -1 : ci
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerTabs.addEventListener('click', e => {
      const b = e.target.closest('[data-tab]')
      if (!b) return
      state.drawerTab = b.dataset.tab
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerSearch.addEventListener('input', () => { state.drawerQuery = dom.drawerSearch.value; dom.drawerListWrap.scrollTop = 0; refreshDrawerData() })
    dom.drawerSort.addEventListener('change', () => { state.drawerSort = dom.drawerSort.value; dom.drawerListWrap.scrollTop = 0; refreshDrawerData() })
    dom.drawerCats.addEventListener('click', e => {
      const b = e.target.closest('[data-cat]')
      if (!b) return
      state.drawerCat = Number(b.dataset.cat)
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.catsPrev.addEventListener('click', () => { dom.drawerCats.scrollLeft -= 160 })
    dom.catsNext.addEventListener('click', () => { dom.drawerCats.scrollLeft += 160 })
    dom.drawerProv.addEventListener('change', () => { state.drawerProv = Number(dom.drawerProv.value); dom.drawerListWrap.scrollTop = 0; refreshDrawerData() })
    dom.drawerEmptyBtn.addEventListener('click', resetFilters)
    dom.drawerListWrap.addEventListener('scroll', () => renderVisibleRows(false), { passive: true })

    dom.drawerItems.addEventListener('click', e => {
      const jump = e.target.closest('[data-jump]')
      if (jump) { e.stopPropagation(); selectCountry(jump.dataset.jump); return }
      const act = e.target.closest('[data-act]')
      if (act) {
        e.stopPropagation()
        const s = state.drawerRows[Number(act.dataset.row)]
        if (!s) return
        if (act.dataset.act === 'mv') addToMultiView(s, state.mvUrls.includes(s.url))
        else if (act.dataset.act === 'pin') togglePin(s)
        else if (act.dataset.act === 'fav') toggleFavorite(s)
        return
      }
      const ct = e.target.closest('.ct-row')
      if (ct) { selectCountry(ct.dataset.code); return }
      const ch = e.target.closest('.ch-row')
      if (ch) {
        const s = state.drawerRows[Number(ch.dataset.row)]
        if (s) {
          state.consecutiveFails = 0
          playStream(s, state.shuffle ? shuffleArray(state.drawerRows) : state.drawerRows)
        }
      }
    })
    dom.drawerItems.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const row = e.target.closest('.ch-row, .ct-row')
        if (row) { e.preventDefault(); row.click() }
      }
    })

    // Player
    dom.playerIdentBtn.addEventListener('click', () => {
      if (state.playing) selectCountry(state.playing.host)
    })
    dom.pPrev.addEventListener('click', () => stepQueue(-1))
    dom.pNext.addEventListener('click', () => stepQueue(1))
    dom.pShuffle.addEventListener('click', () => setShuffle(!state.shuffle, state.drawerView === 'country' ? state.drawerRows : null, false))
    dom.pPin.addEventListener('click', () => togglePin(state.playing))
    dom.pFav.addEventListener('click', () => toggleFavorite(state.playing))
    dom.pAddMv.addEventListener('click', () => state.playing && addToMultiView(state.playing, true))
    if (document.pictureInPictureEnabled && dom.video.requestPictureInPicture) {
      dom.pPip.hidden = false
      dom.pPip.addEventListener('click', () => {
        if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {})
        else dom.video.requestPictureInPicture().catch(() => {})
      })
    }
    dom.pTheater.addEventListener('click', () => { dom.player.classList.remove('is-minimized'); dom.player.classList.toggle('is-theater') })
    dom.pMin.addEventListener('click', () => dom.player.classList.toggle('is-minimized'))
    dom.pClose.addEventListener('click', closePlayer)
    dom.autoskipStay.addEventListener('click', clearAutoSkip)

    dom.mPrevBtn.addEventListener('click', () => stepMirror(-1))
    dom.mNextBtn.addEventListener('click', () => stepMirror(1))
    dom.mPickerBtn.addEventListener('click', openMirrorPopover)
    dom.mirrorSearch.addEventListener('input', () => renderMirrorList(dom.mirrorSearch.value))
    dom.mirrorList.addEventListener('click', e => {
      const opt = e.target.closest('[data-midx]')
      if (!opt) return
      closePopovers()
      const m = state.streams[Number(opt.dataset.midx)]
      if (m) playStream(m)
    })

    dom.pCopyUrl.addEventListener('click', () => state.playing && copyText(state.playing.url, 'Copied stream URL'))
    dom.pCopyMpv.addEventListener('click', () => state.playing && copyText(buildMpvCmd(state.playing), 'Copied mpv command'))
    dom.pCopyVlc.addEventListener('click', () => state.playing && copyText(buildVlcCmd(state.playing), 'Copied VLC command'))
    dom.pDlM3u.addEventListener('click', () => state.playing && exportM3u([state.playing], `${safeSlug(state.playing.title)}.m3u`))
    dom.pInfoBtn.addEventListener('click', () => {
      const open = dom.pInfoPanel.hidden
      if (open && state.playing) renderInfoPanel(state.playing)
      dom.pInfoPanel.hidden = !open
      dom.pInfoBtn.setAttribute('aria-expanded', String(open))
    })

    dom.pLevel.addEventListener('change', () => {
      const val = dom.pLevel.value
      if (val.startsWith('policy:')) {
        const pref = val.slice(7)
        state.currentResPolicy = pref
        if (state.hls) applyResPolicy(state.hls, pref)
        syncResPinButton()
      } else if (val.startsWith('lvl:')) {
        const idx = Number(val.slice(4))
        if (state.hls) {
          state.hls.currentLevel = idx
          const h = state.hls.levels[idx]?.height
          if (h) state.currentResPolicy = String(h)
          syncResPinButton()
        }
      }
    })
    dom.pResPin.addEventListener('click', () => {
      const isPinned = state.resPref !== 'auto' && state.currentResPolicy === state.resPref
      if (isPinned) setResPref('auto')
      else setResPref(state.currentResPolicy === 'auto' ? 'max' : state.currentResPolicy)
    })
    dom.pAudio.addEventListener('change', () => { if (state.hls) state.hls.audioTrack = Number(dom.pAudio.value) })

    dom.video.addEventListener('playing', () => {
      clearAutoSkip()
      dom.playerState.hidden = true
      setPlayerStatus('LIVE', 'is-live')
      state.consecutiveFails = 0
      if (state.playing) markHealth(state.playing.url, 'ok')
    })
    dom.video.addEventListener('waiting', () => {
      if (state.playing && dom.playerState.hidden) setPlayerStatus('BUFFERING', 'is-loading')
    })
    dom.video.addEventListener('pause', () => {
      if (state.playing && dom.playerState.hidden) setPlayerStatus('PAUSED', '')
    })
    dom.video.addEventListener('resize', () => {
      if (dom.video.videoHeight && !dom.pTelemetry.textContent.includes('Mbps')) {
        dom.pTelemetry.textContent = `${dom.video.videoWidth}×${dom.video.videoHeight}`
      }
    })
    dom.video.addEventListener('error', () => {
      if (!state.playing || state.hls || !dom.video.getAttribute('src')) return
      markHealth(state.playing.url, 'fail')
      state.consecutiveFails++
      setPlayerStatus('UNAVAILABLE', 'is-err')
      const s = state.playing
      showPlayerState('Unable to preview in browser', 'Stream failed to load natively (offline, geo-blocked, or unsupported codec).', [
        { label: 'Retry', onClick: () => playStream(s, null, true, true) },
        { label: 'Download .m3u', primary: true, onClick: () => exportM3u([s], `${safeSlug(s.title)}.m3u`) },
        { label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') }
      ])
      scheduleAutoSkip(s)
    })

    // Omnisearch modal
    dom.omniModal.addEventListener('click', e => { if (e.target === dom.omniModal) closeOmnisearch() })
    dom.omniInput.addEventListener('input', () => { state.omniExpandLimit = 32; renderOmnisearch() })
    dom.omniClear.addEventListener('click', () => { dom.omniInput.value = ''; renderOmnisearch(); dom.omniInput.focus() })
    dom.omniInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeOmnisearch(); return }
      if (!state.omniItems.length) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        state.omniActiveIdx = (state.omniActiveIdx + 1) % state.omniItems.length
        syncOmniHighlight()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        state.omniActiveIdx = (state.omniActiveIdx - 1 + state.omniItems.length) % state.omniItems.length
        syncOmniHighlight()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        activateOmniItem(state.omniActiveIdx >= 0 ? state.omniActiveIdx : 0)
      }
    })
    dom.omniBody.addEventListener('click', e => {
      const sub = e.target.closest('[data-oact]')
      if (sub) { e.stopPropagation(); activateOmniItem(Number(sub.dataset.oi), sub.dataset.oact); return }
      const item = e.target.closest('[data-oi]')
      if (item) activateOmniItem(Number(item.dataset.oi))
    })

    // Multi-View Studio
    dom.mvClose.addEventListener('click', closeMultiView)
    dom.mvAddBtn.addEventListener('click', () => openOmnisearch('mv'))
    dom.mvLayoutGroup.addEventListener('click', e => {
      const b = e.target.closest('[data-layout]')
      if (!b) return
      state.mvLayout = b.dataset.layout
      savePrefs()
      renderMultiViewGrid()
    })
    dom.mvPreset.addEventListener('change', () => {
      const v = dom.mvPreset.value
      dom.mvPreset.value = ''
      if (v) applyMvPreset(v)
    })
    dom.mvQuality.addEventListener('change', () => setMvResPref(dom.mvQuality.value))
    dom.mvMuteAll.addEventListener('click', () => {
      state.mvAudioIdx = -1
      setMvAudio(-1)
      showToast('Muted all Multi-View tiles')
    })
    dom.mvClear.addEventListener('click', () => {
      state.mvUrls = []
      savePrefs()
      renderMultiViewGrid()
    })
    dom.mvGrid.addEventListener('click', e => {
      const tileEl = e.target.closest('.mv-tile')
      if (!tileEl) return
      const slot = Number(tileEl.dataset.slot)
      const actBtn = e.target.closest('[data-mact]')
      if (!actBtn) {
        if (e.target.tagName === 'VIDEO' && slot < state.mvUrls.length) setMvAudio(slot)
        return
      }
      const act = actBtn.dataset.mact
      if (act === 'add') {
        state.mvAddTargetSlot = slot < state.mvUrls.length ? slot : -1
        openOmnisearch('mv')
      } else if (act === 'audio') {
        setMvAudio(slot)
      } else if (act === 'remove') {
        state.mvUrls.splice(slot, 1)
        savePrefs()
        renderMultiViewGrid()
      } else if (act === 'rand') {
        const pool = getPlayablePool(true).filter(s => !state.mvUrls.includes(s.url))
        if (!pool.length) { showToast('No alternate streams available'); return }
        const pick = pool[Math.floor(Math.random() * pool.length)]
        if (slot < state.mvUrls.length) state.mvUrls[slot] = pick.url
        else state.mvUrls.push(pick.url)
        savePrefs()
        renderMultiViewGrid()
      } else if (act === 'mirror') {
        const s = state.streamByUrl.get(state.mvUrls[slot])
        if (!s) return
        const mirrors = state.mirrorsByKey.get(s.mirrorKey) || []
        if (mirrors.length <= 1) return
        const pos = mirrors.findIndex(m => m.idx === s.idx)
        state.mvUrls[slot] = mirrors[(pos + 1) % mirrors.length].url
        savePrefs()
        renderMultiViewGrid()
      } else if (act === 'solo') {
        const s = state.streamByUrl.get(state.mvUrls[slot])
        closeMultiView()
        if (s) { selectCountry(s.host); playStream(s) }
      } else if (act === 'fs') {
        const vid = tileEl.querySelector('video')
        if (vid?.requestFullscreen) vid.requestFullscreen().catch(() => {})
      } else if (act === 'm3u') {
        const s = state.streamByUrl.get(state.mvUrls[slot])
        if (s) exportM3u([s], `${safeSlug(s.title)}.m3u`)
      }
    })
    dom.mvGrid.addEventListener('dragstart', e => {
      const tileEl = e.target.closest('.mv-tile')
      if (!tileEl || tileEl.classList.contains('mv-empty')) return
      state.mvDragSrc = Number(tileEl.dataset.slot)
      e.dataTransfer.effectAllowed = 'move'
    })
    dom.mvGrid.addEventListener('dragover', e => {
      if (state.mvDragSrc < 0) return
      const tileEl = e.target.closest('.mv-tile')
      if (!tileEl) return
      e.preventDefault()
      tileEl.classList.add('is-drag-over')
    })
    dom.mvGrid.addEventListener('dragleave', e => {
      const tileEl = e.target.closest('.mv-tile')
      if (tileEl) tileEl.classList.remove('is-drag-over')
    })
    dom.mvGrid.addEventListener('drop', e => {
      if (state.mvDragSrc < 0) return
      const tileEl = e.target.closest('.mv-tile')
      if (!tileEl) return
      e.preventDefault()
      tileEl.classList.remove('is-drag-over')
      const dst = Number(tileEl.dataset.slot)
      const src = state.mvDragSrc
      state.mvDragSrc = -1
      if (src === dst || src >= state.mvUrls.length) return
      if (dst < state.mvUrls.length) {
        const tmp = state.mvUrls[src]
        state.mvUrls[src] = state.mvUrls[dst]
        state.mvUrls[dst] = tmp
      } else {
        const [moved] = state.mvUrls.splice(src, 1)
        state.mvUrls.push(moved)
      }
      savePrefs()
      renderMultiViewGrid()
    })

    // Local file picker & drag-and-drop
    dom.pickFolderBtn.addEventListener('click', () => dom.inputFolder.click())
    dom.pickFilesBtn.addEventListener('click', () => dom.inputFiles.click())
    dom.inputFolder.addEventListener('change', e => { if (e.target.files?.length) loadLocalFiles(e.target.files); e.target.value = '' })
    dom.inputFiles.addEventListener('change', e => { if (e.target.files?.length) loadLocalFiles(e.target.files); e.target.value = '' })
    dom.restoreBundledBtn.addEventListener('click', () => {
      if (!state.rawPayload) return
      state.isCustomCatalog = false
      dom.restoreBundledBtn.hidden = true
      updateBundledMetaLabel()
      hydrateStreams(state.rawPayload, false)
      closePopovers()
      showToast('Restored embedded repository catalog')
    })

    let dragDepth = 0
    window.addEventListener('dragenter', e => {
      if (!e.dataTransfer?.types?.includes('Files') || state.mvDragSrc >= 0) return
      dragDepth++
      dom.dropzone.hidden = false
    })
    window.addEventListener('dragover', e => {
      if (e.dataTransfer?.types?.includes('Files') && state.mvDragSrc < 0) e.preventDefault()
    })
    window.addEventListener('dragleave', () => {
      if (dragDepth <= 0) return
      dragDepth--
      if (dragDepth === 0) dom.dropzone.hidden = true
    })
    window.addEventListener('drop', async e => {
      if (state.mvDragSrc >= 0) { state.mvDragSrc = -1; return }
      if (!e.dataTransfer?.types?.includes('Files')) return
      e.preventDefault()
      dragDepth = 0
      dom.dropzone.hidden = true
      const files = await collectDroppedFiles(e.dataTransfer)
      if (files.length) loadLocalFiles(files)
    })

    // Outside click dismiss popovers
    document.addEventListener('pointerdown', e => {
      if (
        !e.target.closest('.popover') &&
        !e.target.closest('.mirror-popover') &&
        !e.target.closest('#filters-btn') &&
        !e.target.closest('#settings-btn') &&
        !e.target.closest('#m-picker-btn')
      ) closePopovers()
    })

    // Global keyboard shortcuts
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!dom.omniModal.hidden) closeOmnisearch()
        else openOmnisearch(state.mvOpen ? 'mv' : 'global')
        return
      }
      const tag = document.activeElement?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape') {
        if (!dom.omniModal.hidden) { closeOmnisearch(); return }
        if (!dom.keysModal.hidden) { dom.keysModal.hidden = true; return }
        if ([dom.filterPopover, dom.settingsPopover, dom.mirrorPopover].some(p => !p.hidden)) { closePopovers(); return }
        if (state.mvOpen) { closeMultiView(); return }
        if (dom.player.classList.contains('is-theater')) { dom.player.classList.remove('is-theater'); return }
        if (state.drawerView) { closeDrawer(); return }
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (e.key === '/') { e.preventDefault(); openOmnisearch(state.mvOpen ? 'mv' : 'global') }
      else if (e.key === '?') { e.preventDefault(); dom.keysModal.hidden = !dom.keysModal.hidden }
      else if (k === 'm') { state.mvOpen ? closeMultiView() : openMultiView() }
      else if (state.mvOpen && e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1
        if (idx < state.mvUrls.length) setMvAudio(idx)
      } else if (!state.mvOpen && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1
        const s = state.streamByUrl.get(state.pinned[idx])
        if (s) playStream(s)
      } else if (k === 's') surpriseChannel()
      else if (k === 'w') wanderRandomCountry()
      else if (k === 'h') setShuffle(!state.shuffle, state.drawerView === 'country' ? state.drawerRows : null, true)
      else if (k === 'g') setProj(state.proj === '3d' ? '2d' : '3d')
      else if (k === 't') setTheme(state.theme === 'dark' ? 'light' : 'dark')
      else if (k === 'n') toggleTerminator()
      else if (k === 'r') toggleRotate()
      else if (e.key === '[') stepQueue(-1)
      else if (e.key === ']') stepQueue(1)
      else if (e.key === ',') stepMirror(-1)
      else if (e.key === '.') stepMirror(1)
      else if (k === 'p' && state.playing) togglePin(state.playing)
      else if (k === 'f' && state.playing) toggleFavorite(state.playing)
      else if (k === 'b' && state.playing) addToMultiView(state.playing, false)
      else if (k === 'z' && state.playing) { dom.player.classList.remove('is-minimized'); dom.player.classList.toggle('is-theater') }
      else if (k === 'v' && state.playing) { dom.video.muted = !dom.video.muted; showToast(dom.video.muted ? 'Muted' : 'Unmuted') }
      else if (e.key === ' ' && state.playing && !state.mvOpen) {
        e.preventDefault()
        if (dom.video.paused) dom.video.play().catch(() => {})
        else dom.video.pause()
      }
    })
  }

  function syncOmniHighlight() {
    const els = dom.omniBody.querySelectorAll('.omni-item')
    els.forEach((el, i) => {
      const on = i === state.omniActiveIdx
      el.classList.toggle('is-active', on)
      if (on) el.scrollIntoView({ block: 'nearest' })
    })
  }

  // --- Bootstrap ---
  async function boot() {
    loadPrefs()
    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
    dom.omniKbd.textContent = isMac ? '⌘K' : 'Ctrl K'
    dom.sResPref.value = state.resPref
    dom.sMvResPref.value = state.mvResPref
    dom.mvQuality.value = state.mvResPref
    dom.sAutoskip.setAttribute('aria-checked', String(state.autoSkip))
    dom.sTerminator.setAttribute('aria-checked', String(state.terminator))
    dom.sLights.setAttribute('aria-checked', String(state.lights))
    dom.sRotate.setAttribute('aria-checked', String(state.autoRotate))
    setTheme(state.theme)
    dom.app.setAttribute('data-view', state.proj)
    for (const g of [dom.projGroup, dom.mobileProjGroup]) {
      for (const b of g.querySelectorAll('.seg-btn')) b.classList.toggle('is-active', b.dataset.proj === state.proj)
    }
    for (const g of [dom.modeGroup, dom.mobileModeGroup]) {
      for (const b of g.querySelectorAll('.seg-btn')) b.classList.toggle('is-active', b.dataset.mode === state.mode)
    }
    updateResponsiveCopy()
    bindEvents()

    try {
      const [topo50Text, topo110Text, dataText] = await Promise.all([
        gunzipElement('atlas-topo-gz'),
        gunzipElement('atlas-topo110-gz'),
        gunzipElement('atlas-data-gz')
      ])
      dom.loadingText.textContent = 'Building orbital atlas…'
      const topo50 = JSON.parse(topo50Text)
      const topo110 = topo110Text ? JSON.parse(topo110Text) : null
      const payload = JSON.parse(dataText)
      state.rawPayload = payload

      for (const [code, info] of Object.entries(payload.ctry || {})) {
        state.ctry.set(code, {
          code, name: info[0] || code, flag: info[1] || '', tz: info[2] || 'UTC',
          centroid: Array.isArray(info[3]) ? info[3] : null, feature: null, area: 0, hasPoly: false
        })
      }

      globe = createGlobeEngine({
        glCanvas: $('map-gl'),
        fbCanvas: $('map-2d-fallback'),
        overlayCanvas: $('map-overlay'),
        callbacks: {
          onHover: handleHover,
          onClick: code => {
            closePopovers()
            if (code) selectCountry(code)
          }
        }
      })

      globe.init({
        topo50, topo110, numToCode: payload.numToCode || {}, ctry: state.ctry,
        reducedMotion: state.reducedMotion
      })
      globe.setTheme(state.theme)
      globe.setOptions({ terminator: state.terminator, lights: state.lights, autoRotate: state.autoRotate, showArcs: state.showArcs })
      if (state.proj === '2d') globe.setProj('2d')

      dom.rendererMeta.textContent = `Renderer: ${globe.getRendererLabel()}`
      hydrateStreams(payload, true, true)
      updateBundledMetaLabel()
      updateClocks()
      setInterval(updateClocks, 30000)

      dom.loading.classList.add('is-done')
      setTimeout(() => { dom.loading.hidden = true }, 280)
    } catch (err) {
      dom.loading.innerHTML = `<div style="max-width:360px;text-align:center;padding:20px"><p style="margin:0 0 6px;font-weight:600">Failed to load atlas</p><p class="muted" style="margin:0;font-size:12px">${esc(err.message)}</p></div>`
      console.error(err)
    }
  }

  boot()
})()

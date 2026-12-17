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

  const THEMES = {
    dark: {
      oceanHi: '#203344',
      oceanMid: '#12202d',
      oceanLo: '#091019',
      atmoInner: 'rgba(78, 126, 168, 0.22)',
      atmoOuter: 'rgba(18, 32, 48, 0)',
      graticule: 'rgba(205, 224, 242, 0.05)',
      equator: 'rgba(205, 224, 242, 0.11)',
      landZero: '#1a242f',
      borderInner: 'rgba(7, 11, 16, 0.65)',
      borderCoast: 'rgba(190, 210, 228, 0.18)',
      rim: 'rgba(196, 218, 240, 0.22)',
      hoverFill: 'rgba(255, 220, 150, 0.42)',
      hoverStroke: 'rgba(255, 232, 184, 0.9)',
      selFill: 'rgba(255, 222, 156, 0.62)',
      selStroke: '#fff2d2',
      nightStep: 0.029,
      nightColor: '2, 5, 10',
      ramp: [
        [39, 50, 58],
        [68, 68, 59],
        [115, 87, 49],
        [180, 124, 46],
        [239, 176, 69]
      ],
      arcIn: [240, 176, 68],
      arcOut: [88, 194, 183],
      pinBg: '#0b1118',
      labelBg: 'rgba(10, 15, 22, 0.86)',
      labelText: '#f4f6f8',
      labelBorder: 'rgba(255, 255, 255, 0.16)',
      flatBg: '#0b121a'
    },
    light: {
      oceanHi: '#dce6ec',
      oceanMid: '#c6d5df',
      oceanLo: '#a9becd',
      atmoInner: 'rgba(92, 126, 152, 0.18)',
      atmoOuter: 'rgba(160, 186, 204, 0)',
      graticule: 'rgba(28, 48, 68, 0.065)',
      equator: 'rgba(28, 48, 68, 0.14)',
      landZero: '#ddd6c7',
      borderInner: 'rgba(248, 244, 236, 0.82)',
      borderCoast: 'rgba(38, 52, 66, 0.22)',
      rim: 'rgba(34, 48, 62, 0.22)',
      hoverFill: 'rgba(184, 88, 29, 0.28)',
      hoverStroke: 'rgba(116, 44, 12, 0.92)',
      selFill: 'rgba(184, 88, 29, 0.44)',
      selStroke: '#5d2107',
      nightStep: 0.019,
      nightColor: '18, 28, 42',
      ramp: [
        [215, 199, 169],
        [211, 169, 108],
        [199, 125, 57],
        [165, 78, 29],
        [117, 45, 13]
      ],
      arcIn: [184, 88, 29],
      arcOut: [24, 112, 106],
      pinBg: '#f8f4ec',
      labelBg: 'rgba(250, 247, 240, 0.92)',
      labelText: '#161b21',
      labelBorder: 'rgba(22, 28, 36, 0.18)',
      flatBg: '#cfdce4'
    }
  }

  const STORAGE_KEY = 'meridian_iptv_v1'
  const ROW_H_CHANNEL = 64
  const ROW_H_COUNTRY = 52
  const OVERSCAN = 6

  const $ = id => document.getElementById(id)
  const dom = {
    app: $('app'),
    stage: $('stage'),
    baseCanvas: $('map-base'),
    overlayCanvas: $('map-overlay'),
    loading: $('loading'),
    tooltip: $('tooltip'),
    brandBtn: $('brand-btn'),
    brandStats: $('brand-stats'),
    searchWrap: $('search-wrap'),
    globalSearch: $('global-search'),
    searchClear: $('search-clear'),
    searchKbd: $('search-kbd'),
    searchResults: $('search-results'),
    modeGroup: $('mode-group'),
    projGroup: $('proj-group'),
    mobileModeGroup: $('mobile-mode-group'),
    mobileProjGroup: $('mobile-proj-group'),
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
    savedBtn: $('saved-btn'),
    savedBadge: $('saved-badge'),
    directoryBtn: $('directory-btn'),
    surpriseBtn: $('surprise-btn'),
    terminatorBtn: $('terminator-btn'),
    rotateBtn: $('rotate-btn'),
    themeBtn: $('theme-btn'),
    themeSun: $('theme-icon-sun'),
    themeMoon: $('theme-icon-moon'),
    loadBtn: $('load-btn'),
    loadPopover: $('load-popover'),
    loadClose: $('load-close'),
    pickFolderBtn: $('pick-folder-btn'),
    pickFilesBtn: $('pick-files-btn'),
    inputFolder: $('input-folder'),
    inputFiles: $('input-files'),
    loadSourceMeta: $('load-source-meta'),
    restoreBundledBtn: $('restore-bundled-btn'),
    mobileMenuBtn: $('mobile-menu-btn'),
    mobileMenu: $('mobile-menu'),
    keysBtn: $('keys-btn'),
    keysPopover: $('keys-popover'),
    keysClose: $('keys-close'),
    drawer: $('drawer'),
    drawerBack: $('drawer-back'),
    drawerFlag: $('drawer-flag'),
    drawerTitle: $('drawer-title'),
    drawerSub: $('drawer-sub'),
    drawerExport: $('drawer-export'),
    drawerShuffle: $('drawer-shuffle'),
    drawerClose: $('drawer-close'),
    drawerTabs: $('drawer-tabs'),
    drawerControls: $('drawer-controls'),
    drawerSearch: $('drawer-search'),
    drawerSort: $('drawer-sort'),
    drawerCats: $('drawer-cats'),
    drawerSubfilters: $('drawer-subfilters'),
    drawerProv: $('drawer-prov'),
    dBrowser: $('d-browser'),
    dNogeo: $('d-nogeo'),
    d247: $('d-247'),
    drawerListWrap: $('drawer-list-wrap'),
    drawerSpacer: $('drawer-spacer'),
    drawerItems: $('drawer-items'),
    drawerEmpty: $('drawer-empty'),
    drawerEmptyTitle: $('drawer-empty-title'),
    drawerEmptyCopy: $('drawer-empty-copy'),
    drawerEmptyBtn: $('drawer-empty-btn'),
    legendMax: $('legend-max'),
    arcLegend: $('arc-legend'),
    arcsToggle: $('arcs-toggle'),
    regionJump: $('region-jump'),
    utcClock: $('utc-clock'),
    browsePill: $('browse-pill'),
    zoomIn: $('zoom-in'),
    zoomOut: $('zoom-out'),
    zoomReset: $('zoom-reset'),
    dropzone: $('dropzone'),
    toast: $('toast'),
    player: $('player'),
    playerFlag: $('player-flag'),
    playerTitle: $('player-title'),
    playerStatus: $('player-status'),
    playerSub: $('player-sub'),
    pPrev: $('p-prev'),
    pNext: $('p-next'),
    pFav: $('p-fav'),
    pTheater: $('p-theater'),
    pMin: $('p-min'),
    pClose: $('p-close'),
    video: $('video'),
    playerState: $('player-state'),
    playerStateTitle: $('player-state-title'),
    playerStateMsg: $('player-state-msg'),
    playerStateActions: $('player-state-actions'),
    pCopyUrl: $('p-copy-url'),
    pCopyMpv: $('p-copy-mpv'),
    pCopyVlc: $('p-copy-vlc'),
    pDlM3u: $('p-dl-m3u'),
    pWebsite: $('p-website'),
    pLevel: $('p-level'),
    pAudio: $('p-audio'),
    pTelemetry: $('p-telemetry'),
    playerMirrors: $('player-mirrors')
  }

  const baseCtx = dom.baseCanvas.getContext('2d')
  const overlayCtx = dom.overlayCanvas.getContext('2d')

  // Application state
  const state = {
    theme: 'dark',
    proj: '3d',
    mode: 'both', // 'host' | 'origin' | 'both'
    terminator: true,
    autoRotate: true,
    showArcs: true,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,

    // Filters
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
      crossOnly: false
    },

    // Catalog
    rawPayload: null,
    isCustomCatalog: false,
    sourceLabel: '',
    cats: [],
    langs: [],
    provs: [''],
    refs: [''],
    uas: [''],
    nets: [''],
    regs: [],
    regSets: new Map(),
    ctry: new Map(), // code -> { code, name, flag, tz, centroid, feature, area, hasPoly }
    features: [],
    innerMesh: null,
    coastMesh: null,
    streams: [],
    streamByUrl: new Map(),
    mirrorsByChannel: new Map(),
    bundledMetaByChannel: new Map(),

    // Filtered aggregates
    matchingTotal: 0,
    countryCounts: new Map(), // code -> { total, host, origin, cross, browser, catCounts: Map }
    activeCountries: 0,
    maxCountryCount: 1,
    activeArcs: [], // { from, to, count, dir: 'in'|'out', other, phase }

    // Selection & drawer
    hoveredCode: null,
    selectedCode: null,
    drawerView: null, // null | 'country' | 'directory' | 'saved'
    drawerTab: 'all', // country: 'all'|'host'|'origin'|'cross' ; saved: 'favs'|'recent'
    drawerQuery: '',
    drawerSort: 'quality',
    drawerCat: -1,
    drawerProv: -1,
    drawerRows: [],
    lastRenderRange: '',

    // Favorites & recent (URL strings)
    favs: new Set(),
    recent: [],

    // Search
    searchItems: [],
    searchActiveIdx: -1,

    // Player
    playing: null,
    playQueue: [],
    playQueueIdx: -1,
    playToken: 0,
    hls: null,
    hlsPromise: null,
    hlsTriedRecover: false,

    // Camera & animation
    width: 1280,
    height: 720,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    rot: [-20, -24, 0],
    zoom3d: 1.0,
    pan2d: [0, 0],
    zoom2d: 1.0,
    offsetX: 0,
    targetOffsetX: 0,
    flyAnim: null,
    vel3d: [0, 0],
    isDragging: false,
    dragMoved: false,
    pointers: new Map(),
    pinchStartDist: 0,
    pinchStartZoom: 1,
    lastPointer: null,
    baseDirty: true,
    overlayDirty: true,
    lastFrame: 0,
    toastTimer: null,
    tzFormatters: new Map()
  }

  // Utilities
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function fmtNum(n) {
    return n.toLocaleString('en-US')
  }

  function fmtCompact(n) {
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k'
    return String(n)
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v
  }

  function normalizeCode(code) {
    if (!code) return ''
    const up = String(code).trim().toUpperCase()
    return up === 'GB' ? 'UK' : up
  }

  function formatProvider(raw) {
    if (!raw) return 'Direct'
    const map = {
      samsung: 'Samsung TV Plus',
      pluto: 'Pluto TV',
      rakuten: 'Rakuten TV',
      distro: 'DistroTV',
      amagi: 'Amagi',
      plex: 'Plex',
      roku: 'The Roku Channel',
      pbs: 'PBS',
      local: 'Local',
      tubi: 'Tubi',
      xumo: 'Xumo',
      lg: 'LG Channels',
      vizio: 'Vizio WatchFree+',
      firetv: 'Fire TV',
      cbsn: 'CBS News',
      abcnews: 'ABC News',
      cctv: 'CCTV',
      cgtn: 'CGTN',
      canelatv: 'Canela.TV',
      stingray: 'Stingray',
      fashiontv: 'FashionTV',
      klowdtv: 'KlowdTV',
      vix: 'ViX',
      glewedtv: 'GlewedTV',
      stirr: 'STIRR',
      redbox: 'Redbox',
      freecast: 'FreeCast',
      rtve: 'RTVE',
      rai: 'RAI',
      bfm: 'BFM',
      traceplus: 'TRACE+',
      groupecanalplus: 'Canal+',
      groupem6: 'M6',
      nhk: 'NHK',
      jiotv: 'JioTV',
      moveonjoy: 'MoveOnJoy',
      sling: 'Sling Freestream',
      youtube: 'YouTube',
      '3abn': '3ABN',
      '30a': '30A'
    }
    if (map[raw]) return map[raw]
    return raw.replace(/_/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase())
  }

  function initials(title) {
    const clean = title.replace(/[^A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF\s]/g, '').trim()
    if (!clean) return 'TV'
    const parts = clean.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    return clean.slice(0, 2).toUpperCase()
  }

  function shellQuote(s) {
    return "'" + String(s).replace(/'/g, "'\\''") + "'"
  }

  function localTimeFor(tz) {
    if (!tz) return ''
    try {
      let fmt = state.tzFormatters.get(tz)
      if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        })
        state.tzFormatters.set(tz, fmt)
      }
      return fmt.format(new Date())
    } catch {
      return ''
    }
  }

  function countryInfo(code) {
    const c = state.ctry.get(code)
    if (c) return c
    return { code, name: code, flag: '', tz: 'UTC', centroid: null, feature: null, area: 0, hasPoly: false }
  }

  function showToast(msg) {
    dom.toast.textContent = msg
    dom.toast.hidden = false
    clearTimeout(state.toastTimer)
    state.toastTimer = setTimeout(() => {
      dom.toast.hidden = true
    }, 2400)
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      }
      showToast(label)
    } catch {
      showToast('Copy failed — check browser permissions')
    }
  }

  function downloadFile(filename, content, mime = 'audio/x-mpegurl;charset=utf-8') {
    const blob = new Blob([content], { type: mime })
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
    const labels = []
    if (s.not247) labels.push('Not 24/7')
    if (s.geo) labels.push('Geo-blocked')
    if (labels.length) full += ` [${labels.join(';')}]`

    const catName = s.catIds.length ? (state.cats[s.catIds[0]]?.[1] || '') : ''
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
    if (!streams.length) {
      showToast('No streams to export')
      return
    }
    const body = '#EXTM3U\r\n' + streams.map(streamToM3uEntry).join('\r\n') + '\r\n'
    downloadFile(filename, body)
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

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const p = JSON.parse(raw)
      if (p.theme === 'light' || p.theme === 'dark') state.theme = p.theme
      if (p.proj === '2d' || p.proj === '3d') state.proj = p.proj
      if (p.mode === 'host' || p.mode === 'origin' || p.mode === 'both') state.mode = p.mode
      if (typeof p.terminator === 'boolean') state.terminator = p.terminator
      if (Array.isArray(p.favs)) state.favs = new Set(p.favs)
      if (Array.isArray(p.recent)) state.recent = p.recent.slice(0, 24)
    } catch {
      // ignore storage errors on restricted origins
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          proj: state.proj,
          mode: state.mode,
          terminator: state.terminator,
          favs: [...state.favs],
          recent: state.recent.slice(0, 24)
        })
      )
    } catch {
      // ignore storage errors
    }
  }

  // Offline gzip decompression
  async function gunzipElement(id) {
    const el = $(id)
    if (!el) throw new Error(`Missing embedded payload #${id}`)
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('This browser lacks DecompressionStream (requires Chrome 80+, Edge 80+, Firefox 113+, or Safari 16.4+).')
    }
    const b64 = el.textContent.replace(/\s+/g, '')
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const ds = new DecompressionStream('gzip')
    const stream = new Blob([bytes]).stream().pipeThrough(ds)
    return new Response(stream).text()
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

  // Catalog setup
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

    const hostName = payload.ctry[host]?.[0] || host
    const originName = origin === host ? hostName : (payload.ctry[origin]?.[0] || origin)
    const catNames = catIds.map(i => payload.cats[i]?.[1] || '').filter(Boolean)
    const langNames = langIds.map(i => payload.langs[i]?.[1] || '').filter(Boolean)

    const search = [
      title,
      channelId,
      feed,
      provRaw,
      provLabel,
      net,
      hostName,
      originName,
      catNames.join(' '),
      langNames.join(' ')
    ]
      .join(' ')
      .toLowerCase()

    return {
      idx,
      host,
      origin,
      cross: host !== origin,
      title,
      url,
      tvgId,
      channelId,
      feed,
      provIdx,
      provRaw,
      provLabel,
      res,
      interlaced: Boolean(flags & 4),
      geo: Boolean(flags & 1),
      not247: Boolean(flags & 2),
      hasHeaders: Boolean(flags & 16),
      proto,
      isHls,
      isMpd,
      isMp4,
      browserReady: Boolean(flags & 1024),
      catMask,
      catIds,
      catNames,
      langIds,
      langNames,
      ref,
      ua,
      net,
      web,
      search,
      srcFile: provRaw ? `${host.toLowerCase()}_${provRaw}.m3u` : `${host.toLowerCase()}.m3u`
    }
  }

  function hydrateStreams(payload, rememberBundledMeta) {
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
      if (s.channelId) {
        let arr = mirrors.get(s.channelId)
        if (!arr) {
          arr = []
          mirrors.set(s.channelId, arr)
        }
        arr.push(s)
        if (rememberBundledMeta && !state.bundledMetaByChannel.has(s.channelId)) {
          state.bundledMetaByChannel.set(s.channelId, {
            origin: s.origin,
            catMask: s.catMask,
            langIds: s.langIds,
            net: s.net,
            web: s.web
          })
        }
      }
    }

    state.streams = list
    state.streamByUrl = byUrl
    state.mirrorsByChannel = mirrors

    populateFilterDropdowns()
    recomputeCounts()
    updateSavedBadge()
  }

  function populateFilterDropdowns() {
    // Regions
    dom.fRegion.innerHTML =
      '<option value="">All regions</option>' +
      state.regs.map(r => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('')

    // Categories sorted by count
    const catTotals = new Array(state.cats.length).fill(0)
    const langTotals = new Array(state.langs.length).fill(0)
    const provTotals = new Array(state.provs.length).fill(0)
    for (const s of state.streams) {
      for (const ci of s.catIds) catTotals[ci]++
      for (const li of s.langIds) langTotals[li]++
      provTotals[s.provIdx]++
    }

    const sortedCats = state.cats
      .map((c, i) => ({ i, name: c[1], n: catTotals[i] }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n - a.n)
    dom.fCategory.innerHTML =
      '<option value="-1">All categories</option>' +
      sortedCats.map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')

    const sortedLangs = state.langs
      .map((l, i) => ({ i, name: l[1], n: langTotals[i] }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n - a.n)
    dom.fLanguage.innerHTML =
      '<option value="-1">All languages</option>' +
      sortedLangs.map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')

    const sortedProvs = state.provs
      .map((p, i) => ({ i, raw: p, name: formatProvider(p), n: provTotals[i] }))
      .filter(x => x.i > 0 && x.n > 0)
      .sort((a, b) => b.n - a.n)
    dom.fProvider.innerHTML =
      '<option value="-1">All services</option>' +
      `<option value="0">Direct / main playlists (${fmtNum(provTotals[0])})</option>` +
      sortedProvs.map(x => `<option value="${x.i}">${esc(x.name)} (${fmtNum(x.n)})</option>`).join('')
  }

  function initGeography(topo, payload) {
    const numToCode = payload.numToCode || {}
    const fc = topojson.feature(topo, topo.objects.countries)
    state.innerMesh = topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b)
    state.coastMesh = topojson.mesh(topo, topo.objects.countries, (a, b) => a === b)

    // Initialize country map from payload.ctry
    for (const [code, info] of Object.entries(payload.ctry || {})) {
      state.ctry.set(code, {
        code,
        name: info[0] || code,
        flag: info[1] || '',
        tz: info[2] || 'UTC',
        centroid: Array.isArray(info[3]) ? info[3] : null,
        feature: null,
        area: 0,
        hasPoly: false
      })
    }

    const features = []
    for (const f of fc.features) {
      let code = ''
      if (f.id != null) {
        const key = String(f.id).padStart(3, '0')
        code = numToCode[key] || ''
      }
      const propName = f.properties?.name || ''
      if (!code && propName === 'Kosovo') code = 'XK'
      if (!code && propName === 'N. Cyprus') code = '' // distinct uncoded border

      const area = d3.geoArea(f)
      const bounds = d3.geoBounds(f)
      f._code = code
      f._area = area
      f._bounds = bounds
      f._name = propName
      features.push(f)

      if (code) {
        let entry = state.ctry.get(code)
        if (!entry) {
          entry = { code, name: propName || code, flag: '', tz: 'UTC', centroid: null, feature: null, area: 0, hasPoly: false }
          state.ctry.set(code, entry)
        }
        entry.feature = f
        entry.area = area
        entry.hasPoly = true
        if (!entry.centroid) {
          const c = d3.geoCentroid(f)
          if (Number.isFinite(c[0]) && Number.isFinite(c[1])) entry.centroid = c
        }
      }
    }
    state.features = features
  }

  // Filtering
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
    let n = 0
    if (f.region) n++
    if (f.category >= 0) n++
    if (f.language >= 0) n++
    if (f.provider >= 0) n++
    if (f.quality > 0) n++
    if (f.protocol !== 'any') n++
    if (f.browserOnly) n++
    if (f.noGeo) n++
    if (f.only247) n++
    if (f.crossOnly) n++
    return n
  }

  function recomputeCounts() {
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
        if (s.cross) {
          o.all++
          o.origin++
          o.cross++
        }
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

    // Update UI summaries
    const nFilters = activeFilterCount()
    dom.filtersBadge.textContent = String(nFilters)
    dom.filtersBadge.hidden = nFilters === 0
    dom.legendMax.textContent = fmtCompact(maxC)

    const suffix = nFilters > 0 ? 'matching' : 'streams'
    dom.brandStats.textContent = `${fmtNum(matching)} ${suffix} · ${activeC} ${activeC === 1 ? 'country' : 'countries'}`
    dom.filterSummary.textContent = `${fmtNum(matching)} streams · ${activeC} countries`
    dom.browsePill.querySelector('span').textContent = `Browse ${activeC} ${activeC === 1 ? 'country' : 'countries'}`

    // Sync drawer quick filter pills with global flags
    dom.dBrowser.setAttribute('aria-pressed', String(state.filters.browserOnly))
    dom.dNogeo.setAttribute('aria-pressed', String(state.filters.noGeo))
    dom.d247.setAttribute('aria-pressed', String(state.filters.only247))
    dom.fBrowser.setAttribute('aria-pressed', String(state.filters.browserOnly))
    dom.fNogeo.setAttribute('aria-pressed', String(state.filters.noGeo))
    dom.f247.setAttribute('aria-pressed', String(state.filters.only247))
    dom.fCross.setAttribute('aria-pressed', String(state.filters.crossOnly))

    if (state.selectedCode) recomputeArcs(state.selectedCode)
    state.baseDirty = true
    state.overlayDirty = true

    if (state.drawerView) refreshDrawerData()
  }

  function recomputeArcs(code) {
    const src = countryInfo(code)
    if (!src.centroid) {
      state.activeArcs = []
      dom.arcLegend.hidden = true
      return
    }
    const inbound = new Map()
    const outbound = new Map()
    for (const s of state.streams) {
      if (!s.cross || !passesGlobalFilters(s)) continue
      if (s.host === code) inbound.set(s.origin, (inbound.get(s.origin) || 0) + 1)
      else if (s.origin === code) outbound.set(s.host, (outbound.get(s.host) || 0) + 1)
    }
    const arcs = []
    const topIn = [...inbound.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)
    const topOut = [...outbound.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14)
    let phase = 0
    for (const [other, count] of topIn) {
      const o = countryInfo(other)
      if (!o.centroid) continue
      arcs.push({ from: o.centroid, to: src.centroid, count, dir: 'in', other, phase: (phase += 0.17) % 1 })
    }
    for (const [other, count] of topOut) {
      const o = countryInfo(other)
      if (!o.centroid) continue
      arcs.push({ from: src.centroid, to: o.centroid, count, dir: 'out', other, phase: (phase += 0.23) % 1 })
    }
    state.activeArcs = arcs
    dom.arcLegend.hidden = arcs.length === 0
  }

  // Solar terminator subsolar point [lon, lat]
  function subsolarPoint(date) {
    const rad = Math.PI / 180
    const d = (date.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000
    const g = (357.529 + 0.98560028 * d) * rad
    const q = (280.459 + 0.98564736 * d) % 360
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
    const e = (23.439 - 0.00000036 * d) * rad
    const dec = Math.asin(Math.sin(e) * Math.sin(L)) / rad
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad
    const gmst = (18.697374558 + 24.06570982441908 * d) * 15
    const lon = ((ra - gmst + 540) % 360) - 180
    return [lon, dec]
  }

  // Color ramp interpolation
  function rampColor(t, palette) {
    const stops = palette.ramp
    const u = clamp(t, 0, 1) * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(u))
    const f = u - i
    const a = stops[i]
    const b = stops[i + 1]
    const r = Math.round(a[0] + (b[0] - a[0]) * f)
    const g = Math.round(a[1] + (b[1] - a[1]) * f)
    const bl = Math.round(a[2] + (b[2] - a[2]) * f)
    return `rgb(${r},${g},${bl})`
  }

  // Projection builders
  function baseRadius3d() {
    const availW = Math.max(240, state.width + state.offsetX * 2)
    const availH = state.height - 110
    return Math.max(120, Math.min(availW, availH) * 0.44)
  }

  function baseScale2d() {
    const availW = Math.max(240, state.width + state.offsetX * 2)
    return Math.max(100, Math.min(availW / 6.0, (state.height - 116) / 3.05))
  }

  function makeProjection() {
    const cx = state.width / 2 + state.offsetX
    const cy = state.height / 2 + (state.height > 680 ? 8 : 0)
    if (state.proj === '3d') {
      const r = baseRadius3d() * state.zoom3d
      return d3.geoOrthographic().translate([cx, cy]).scale(r).clipAngle(90).rotate(state.rot).precision(0.45)
    }
    const s = baseScale2d() * state.zoom2d
    return d3
      .geoNaturalEarth1()
      .translate([cx + state.pan2d[0], cy + state.pan2d[1]])
      .scale(s)
      .precision(0.45)
  }

  function isVisible3d(lonLat) {
    return d3.geoDistance(lonLat, [-state.rot[0], -state.rot[1]]) <= Math.PI / 2 - 0.005
  }

  // Project a [lon, lat] lifted to altitude factor (1 = surface) on the orthographic globe
  function projectElevated3d(lonLat, alt, cx, cy, r) {
    const rad = Math.PI / 180
    const lam = (lonLat[0] + state.rot[0]) * rad
    const phi = lonLat[1] * rad
    const phi0 = -state.rot[1] * rad
    const cosPhi = Math.cos(phi)
    const sinPhi = Math.sin(phi)
    const cosLam = Math.cos(lam)
    const sinLam = Math.sin(lam)
    const cosPhi0 = Math.cos(phi0)
    const sinPhi0 = Math.sin(phi0)

    const x = cosPhi * sinLam
    const y = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosLam
    const z = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosLam
    const sr = r * alt
    return [cx + x * sr, cy - y * sr, z]
  }

  const graticule10 = d3.geoGraticule().step([20, 20])()
  const equatorLine = { type: 'LineString', coordinates: [[-180, 0], [-90, 0], [0, 0], [90, 0], [180, 0]] }
  const sphereObj = { type: 'Sphere' }

  function renderBase() {
    const ctx = baseCtx
    const pal = THEMES[state.theme]
    const w = state.width
    const h = state.height
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const proj = makeProjection()
    const path = d3.geoPath(proj, ctx)
    const [cx, cy] = proj.translate()
    const r = proj.scale()

    if (state.proj === '3d') {
      // Soft atmospheric limb halo
      const atmo = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.18)
      atmo.addColorStop(0, pal.atmoInner)
      atmo.addColorStop(1, pal.atmoOuter)
      ctx.fillStyle = atmo
      ctx.beginPath()
      ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2)
      ctx.fill()

      // Drop shadow grounding the globe
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      const ocean = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.34, r * 0.08, cx, cy, r * 1.04)
      ocean.addColorStop(0, pal.oceanHi)
      ocean.addColorStop(0.58, pal.oceanMid)
      ocean.addColorStop(1, pal.oceanLo)
      ctx.fillStyle = ocean
      ctx.fill()
      ctx.clip()
    } else {
      ctx.save()
      ctx.beginPath()
      path(sphereObj)
      ctx.fillStyle = pal.flatBg
      ctx.fill()
      ctx.clip()
    }

    // Graticule
    ctx.beginPath()
    path(graticule10)
    ctx.strokeStyle = pal.graticule
    ctx.lineWidth = 0.7
    ctx.stroke()

    // Equator hairline
    ctx.beginPath()
    path(equatorLine)
    ctx.strokeStyle = pal.equator
    ctx.lineWidth = 0.85
    ctx.stroke()

    // Countries choropleth
    const logMax = Math.log1p(Math.max(1, state.maxCountryCount))
    for (let i = 0; i < state.features.length; i++) {
      const f = state.features[i]
      const code = f._code
      const count = code ? (state.countryCounts.get(code)?.total || 0) : 0
      ctx.beginPath()
      path(f)
      ctx.fillStyle = count > 0 ? rampColor(Math.pow(Math.log1p(count) / logMax, 0.88), pal) : pal.landZero
      ctx.fill()
    }

    // Borders (skip inner mesh during fast drag on low-zoom 3D for fluid framerate)
    if (state.coastMesh) {
      ctx.beginPath()
      path(state.coastMesh)
      ctx.strokeStyle = pal.borderCoast
      ctx.lineWidth = state.proj === '3d' ? clamp(0.45 * Math.sqrt(state.zoom3d), 0.4, 1.0) : 0.6
      ctx.stroke()
    }
    if (state.innerMesh && !state.isDragging) {
      ctx.beginPath()
      path(state.innerMesh)
      ctx.strokeStyle = pal.borderInner
      ctx.lineWidth = state.proj === '3d' ? clamp(0.55 * Math.sqrt(state.zoom3d), 0.45, 1.1) : 0.65
      ctx.stroke()
    }

    // Live solar day/night terminator (smooth 14-band twilight falloff)
    if (state.terminator) {
      const sun = subsolarPoint(new Date())
      const anti = [sun[0] > 0 ? sun[0] - 180 : sun[0] + 180, -sun[1]]
      const steps = 14
      const circle = d3.geoCircle().center(anti)
      ctx.fillStyle = `rgba(${pal.nightColor}, ${pal.nightStep})`
      for (let i = 0; i < steps; i++) {
        const radius = 98 - (20 * i) / (steps - 1)
        ctx.beginPath()
        path(circle.radius(radius)())
        ctx.fill()
      }
    }

    ctx.restore()

    // Subtle crisp outer rim
    ctx.beginPath()
    if (state.proj === '3d') {
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
    } else {
      path(sphereObj)
    }
    ctx.strokeStyle = pal.rim
    ctx.lineWidth = 1
    ctx.stroke()

    state.baseDirty = false
  }

  function getSmallPins(proj) {
    const zoom = state.proj === '3d' ? state.zoom3d : state.zoom2d
    const areaThresh = 0.00038 / (zoom * zoom)
    const center = [-state.rot[0], -state.rot[1]]
    const pins = []
    for (const [code, info] of state.ctry.entries()) {
      const count = state.countryCounts.get(code)?.total || 0
      const pinned = code === state.selectedCode || code === state.hoveredCode
      if (count <= 0 && !pinned) continue
      if (!info.centroid) continue
      if (info.hasPoly && info.area >= areaThresh) continue
      let alpha = 1
      if (state.proj === '3d') {
        const dist = d3.geoDistance(info.centroid, center)
        if (dist > Math.PI / 2 - 0.015) continue
        const cosA = Math.cos(dist)
        if (!pinned && cosA < 0.14) continue
        alpha = pinned ? 1 : clamp((cosA - 0.14) / 0.22, 0.25, 1)
      }
      const pt = proj(info.centroid)
      if (!pt || !Number.isFinite(pt[0])) continue
      pins.push({ code, x: pt[0], y: pt[1], count, info, alpha })
    }
    return pins
  }

  function drawArc(ctx, arc, proj, pal, now, emphasis) {
    const interp = d3.geoInterpolate(arc.from, arc.to)
    const dist = d3.geoDistance(arc.from, arc.to)
    if (dist < 0.005) return
    const rgb = arc.dir === 'in' ? pal.arcIn : pal.arcOut
    const steps = 40
    const weight = emphasis ? 2.2 : clamp(0.85 + Math.log1p(arc.count) * 0.32, 0.9, 2.2)
    const alpha = emphasis ? 0.88 : clamp(0.28 + Math.log1p(arc.count) * 0.1, 0.3, 0.68)

    if (state.proj === '3d') {
      const [cx, cy] = proj.translate()
      const r = proj.scale()
      const peak = clamp(0.05 + (dist / Math.PI) * 0.24, 0.06, 0.28)
      const pts = []
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const alt = 1 + peak * Math.sin(Math.PI * t)
        pts.push(projectElevated3d(interp(t), alt, cx, cy, r))
      }
      ctx.beginPath()
      let started = false
      for (let i = 0; i <= steps; i++) {
        const [x, y, z] = pts[i]
        // Visible if in front hemisphere OR lifted above the horizon limb
        const d2 = (x - cx) ** 2 + (y - cy) ** 2
        const vis = z >= 0 || d2 >= r * r
        if (vis) {
          if (!started) {
            ctx.moveTo(x, y)
            started = true
          } else {
            ctx.lineTo(x, y)
          }
        } else {
          started = false
        }
      }
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`
      ctx.lineWidth = weight
      ctx.stroke()

      // Traveling pulse dot
      if (!state.reducedMotion) {
        const speed = emphasis ? 0.00038 : 0.00024
        const t = (now * speed + arc.phase) % 1
        const alt = 1 + peak * Math.sin(Math.PI * t)
        const [px, py, pz] = projectElevated3d(interp(t), alt, cx, cy, r)
        const d2 = (px - cx) ** 2 + (py - cy) ** 2
        if (pz >= 0 || d2 >= r * r) {
          const fade = Math.sin(Math.PI * t)
          ctx.beginPath()
          ctx.arc(px, py, emphasis ? 3.2 : 2.2, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.35 + fade * 0.65})`
          ctx.fill()
        }
      }
    } else {
      const lift = clamp(dist * 26 * Math.sqrt(state.zoom2d), 10, 72)
      const pts = []
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const p = proj(interp(t))
        if (!p) {
          pts.push(null)
        } else {
          pts.push([p[0], p[1] - lift * Math.sin(Math.PI * t)])
        }
      }
      ctx.beginPath()
      let prev = null
      for (let i = 0; i <= steps; i++) {
        const p = pts[i]
        if (!p) {
          prev = null
          continue
        }
        if (!prev || Math.abs(p[0] - prev[0]) > state.width * 0.4) {
          ctx.moveTo(p[0], p[1])
        } else {
          ctx.lineTo(p[0], p[1])
        }
        prev = p
      }
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`
      ctx.lineWidth = weight
      ctx.stroke()

      if (!state.reducedMotion) {
        const speed = emphasis ? 0.00038 : 0.00024
        const t = (now * speed + arc.phase) % 1
        const idx = Math.floor(t * steps)
        const p = pts[idx]
        if (p) {
          ctx.beginPath()
          ctx.arc(p[0], p[1], emphasis ? 3.1 : 2.1, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`
          ctx.fill()
        }
      }
    }
  }

  function drawMapLabel(ctx, text, x, y, pal) {
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    const padX = 7
    const h = 21
    const w = ctx.measureText(text).width + padX * 2
    const lx = clamp(x - w / 2, 12, state.width - w - 12)
    const ly = clamp(y - h - 10, 68, state.height - h - 12)
    ctx.fillStyle = pal.labelBg
    ctx.strokeStyle = pal.labelBorder
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(lx, ly, w, h, 6)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = pal.labelText
    ctx.textBaseline = 'middle'
    ctx.fillText(text, lx + padX, ly + h / 2 + 0.5)
  }

  function renderOverlay(now) {
    const ctx = overlayCtx
    const pal = THEMES[state.theme]
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0)
    ctx.clearRect(0, 0, state.width, state.height)

    const proj = makeProjection()
    const path = d3.geoPath(proj, ctx)

    // Hovered polygon highlight
    if (state.hoveredCode && state.hoveredCode !== state.selectedCode) {
      const hInfo = state.ctry.get(state.hoveredCode)
      if (hInfo?.feature) {
        ctx.beginPath()
        path(hInfo.feature)
        ctx.fillStyle = pal.hoverFill
        ctx.fill()
        ctx.strokeStyle = pal.hoverStroke
        ctx.lineWidth = 1.25
        ctx.stroke()
      }
    }

    // Selected polygon highlight
    if (state.selectedCode) {
      const sInfo = state.ctry.get(state.selectedCode)
      if (sInfo?.feature) {
        ctx.beginPath()
        path(sInfo.feature)
        ctx.fillStyle = pal.selFill
        ctx.fill()
        ctx.strokeStyle = pal.selStroke
        ctx.lineWidth = 1.65
        ctx.stroke()
      }
    }

    // Small territory clickable signal pins
    const pins = getSmallPins(proj)
    for (const p of pins) {
      const isSel = p.code === state.selectedCode
      const isHov = p.code === state.hoveredCode
      const rad = isSel ? 4.8 : isHov ? 4.4 : clamp(1.9 + Math.log1p(p.count) * 0.36, 2.0, 3.4)
      ctx.save()
      ctx.globalAlpha = p.alpha
      ctx.beginPath()
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2)
      ctx.fillStyle = isSel ? pal.selStroke : `rgb(${pal.arcIn.join(',')})`
      ctx.fill()
      ctx.strokeStyle = pal.pinBg
      ctx.lineWidth = isSel || isHov ? 1.5 : 1.0
      ctx.stroke()
      ctx.restore()
    }

    // Cross-border broadcast arcs for selected country
    if (state.showArcs && state.activeArcs.length) {
      for (const arc of state.activeArcs) {
        drawArc(ctx, arc, proj, pal, now, false)
        const endpoint = arc.dir === 'in' ? arc.from : arc.to
        if (state.proj === '2d' || isVisible3d(endpoint)) {
          const ep = proj(endpoint)
          if (ep) {
            const rgb = arc.dir === 'in' ? pal.arcIn : pal.arcOut
            ctx.beginPath()
            ctx.arc(ep[0], ep[1], 2.2, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`
            ctx.fill()
          }
        }
      }
    }

    // Active playing stream dedicated arc & beacon
    if (state.playing) {
      const hInfo = countryInfo(state.playing.host)
      const oInfo = countryInfo(state.playing.origin)
      if (state.playing.cross && hInfo.centroid && oInfo.centroid) {
        drawArc(ctx, { from: oInfo.centroid, to: hInfo.centroid, count: 99, dir: 'in', phase: 0 }, proj, pal, now, true)
        if (state.proj === '2d' || isVisible3d(oInfo.centroid)) {
          const op = proj(oInfo.centroid)
          if (op) {
            ctx.beginPath()
            ctx.arc(op[0], op[1], 4, 0, Math.PI * 2)
            ctx.fillStyle = `rgb(${pal.arcOut.join(',')})`
            ctx.fill()
            ctx.strokeStyle = pal.pinBg
            ctx.lineWidth = 1.5
            ctx.stroke()
          }
        }
      }
      if (hInfo.centroid && (state.proj === '2d' || isVisible3d(hInfo.centroid))) {
        const hp = proj(hInfo.centroid)
        if (hp) {
          if (!state.reducedMotion) {
            const pulse = (now % 1800) / 1800
            ctx.beginPath()
            ctx.arc(hp[0], hp[1], 4 + pulse * 14, 0, Math.PI * 2)
            ctx.strokeStyle = `rgba(${pal.arcIn.join(',')},${(1 - pulse) * 0.75})`
            ctx.lineWidth = 1.5
            ctx.stroke()
          }
          ctx.beginPath()
          ctx.arc(hp[0], hp[1], 4.2, 0, Math.PI * 2)
          ctx.fillStyle = pal.selStroke
          ctx.fill()
          ctx.strokeStyle = pal.pinBg
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
      }
    }

    // Selected country label
    if (state.selectedCode) {
      const sInfo = state.ctry.get(state.selectedCode)
      if (sInfo?.centroid && (state.proj === '2d' || isVisible3d(sInfo.centroid))) {
        const pt = proj(sInfo.centroid)
        if (pt) {
          const n = state.countryCounts.get(sInfo.code)?.total || 0
          drawMapLabel(ctx, `${sInfo.name} · ${fmtCompact(n)}`, pt[0], pt[1], pal)
        }
      }
    }

    state.overlayDirty = false
  }

  // Hit testing
  function pickCountryAt(x, y) {
    const proj = makeProjection()

    // 1. Check small-territory marker pins first with generous hit radius
    const pins = getSmallPins(proj)
    let bestPin = null
    let bestD2 = 12 * 12
    for (const p of pins) {
      const d2 = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d2 < bestD2) {
        bestD2 = d2
        bestPin = p.code
      }
    }
    if (bestPin) return bestPin

    // 2. Check inside globe disk in 3D
    if (state.proj === '3d') {
      const [cx, cy] = proj.translate()
      const r = proj.scale()
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) return null
    }

    const lonLat = proj.invert([x, y])
    if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) return null
    if (lonLat[0] < -180 || lonLat[0] > 180 || lonLat[1] < -90 || lonLat[1] > 90) return null

    // 3. Test country polygons (smallest bounding matches first handles enclaves like Vatican/Lesotho/San Marino)
    const [lon, lat] = lonLat
    const candidates = []
    for (let i = 0; i < state.features.length; i++) {
      const f = state.features[i]
      if (!f._code) continue
      const [[w, s], [e, n]] = f._bounds
      if (lat < s - 0.1 || lat > n + 0.1) continue
      if (w <= e) {
        if (lon < w - 0.1 || lon > e + 0.1) continue
      } else {
        // crosses antimeridian
        if (lon < w - 0.1 && lon > e + 0.1) continue
      }
      candidates.push(f)
    }
    if (candidates.length > 1) candidates.sort((a, b) => a._area - b._area)
    for (const f of candidates) {
      if (d3.geoContains(f, lonLat)) return f._code
    }
    return null
  }

  function updateTooltip(x, y) {
    if (!state.hoveredCode || state.isDragging) {
      dom.tooltip.hidden = true
      return
    }
    const info = countryInfo(state.hoveredCode)
    const stats = state.countryCounts.get(state.hoveredCode)
    const total = stats?.total || 0
    const time = localTimeFor(info.tz)
    let split = ''
    if (stats && stats.cross > 0) {
      split = ` <span class="muted">(${fmtCompact(stats.host)} host · ${fmtCompact(stats.origin)} origin)</span>`
    }
    let topCats = ''
    if (stats && stats.catCounts.size) {
      topCats = [...stats.catCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([ci]) => state.cats[ci]?.[1])
        .filter(Boolean)
        .join(' · ')
    }

    dom.tooltip.innerHTML =
      `<div class="tt-head">` +
      (info.flag ? `<span class="tt-flag">${info.flag}</span>` : '') +
      `<span class="tt-name">${esc(info.name)}</span>` +
      (time ? `<span class="tt-time">${esc(time)}</span>` : '') +
      `</div>` +
      `<div class="tt-count">${total > 0 ? `<strong>${fmtNum(total)}</strong> ${total === 1 ? 'stream' : 'streams'}${split}` : '<span class="muted">No matching streams</span>'}</div>` +
      (topCats ? `<div class="tt-cats">${esc(topCats)}</div>` : '')

    dom.tooltip.hidden = false
    const rect = dom.tooltip.getBoundingClientRect()
    const pad = 14
    let tx = x + 16
    let ty = y - 14
    if (tx + rect.width + pad > state.width) tx = x - rect.width - 16
    if (ty + rect.height + pad > state.height) ty = state.height - rect.height - pad
    if (ty < pad) ty = pad
    dom.tooltip.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(ty)}px, 0)`
  }

  // Camera navigation
  function flyTo(lon, lat, zoom, duration = 680) {
    state.vel3d = [0, 0]
    if (state.reducedMotion || duration <= 0) {
      if (state.proj === '3d') {
        state.rot = [-lon, clamp(-lat, -82, 82), 0]
        state.zoom3d = clamp(zoom, 0.85, 12)
      } else {
        state.zoom2d = clamp(zoom, 0.95, 14)
        const ref = d3.geoNaturalEarth1().translate([0, 0]).scale(baseScale2d() * state.zoom2d)
        const p = ref([lon, lat])
        state.pan2d = p ? [-p[0], -p[1]] : [0, 0]
      }
      state.baseDirty = true
      state.overlayDirty = true
      return
    }

    if (state.proj === '3d') {
      const startLon = -state.rot[0]
      const startLat = -state.rot[1]
      const dLon = ((lon - startLon + 540) % 360) - 180
      state.flyAnim = {
        proj: '3d',
        t0: performance.now(),
        dur: duration,
        sLon: startLon,
        dLon,
        sLat: startLat,
        eLat: clamp(lat, -82, 82),
        sZoom: state.zoom3d,
        eZoom: clamp(zoom, 0.85, 12)
      }
    } else {
      const endZoom = clamp(zoom, 0.95, 14)
      const ref = d3.geoNaturalEarth1().translate([0, 0]).scale(baseScale2d() * endZoom)
      const p = ref([lon, lat])
      state.flyAnim = {
        proj: '2d',
        t0: performance.now(),
        dur: duration,
        sPan: [...state.pan2d],
        ePan: p ? [-p[0], -p[1]] : [0, 0],
        sZoom: state.zoom2d,
        eZoom: endZoom
      }
    }
  }

  function idealZoomFor(info) {
    if (!info.hasPoly || info.area <= 0) return state.proj === '3d' ? 4.8 : 5.5
    if (info.area > 0.25) return 1.65 // Russia, Canada, US, China, Brazil, Australia
    if (info.area > 0.08) return 2.15 // India, Argentina, Kazakhstan, Algeria
    if (info.area > 0.025) return 2.85 // France, Spain, Sweden, Japan, Germany, Ukraine
    if (info.area > 0.006) return 3.6 // UK, Italy, Poland, Norway, Philippines, Vietnam
    if (info.area > 0.0015) return 4.6 // Israel, Belgium, Netherlands, Switzerland, Austria
    return 5.8 // microstates, Malta, Singapore, Lebanon, Cyprus
  }

  function updateTargetOffset() {
    const dw = state.width <= 1120 ? 368 : 416
    state.targetOffsetX = state.width > 680 && state.drawerView ? -(dw + 24) / 2 : 0
  }

  function resize() {
    state.width = window.innerWidth
    state.height = window.innerHeight
    state.dpr = Math.min(window.devicePixelRatio || 1, 2)
    for (const c of [dom.baseCanvas, dom.overlayCanvas]) {
      c.width = Math.round(state.width * state.dpr)
      c.height = Math.round(state.height * state.dpr)
    }
    updateTargetOffset()
    state.offsetX = state.targetOffsetX
    dom.globalSearch.placeholder =
      state.width < 680 ? 'Search atlas…' : state.width < 1040 ? 'Search countries, channels…' : 'Search countries, channels, languages…'
    state.baseDirty = true
    state.overlayDirty = true
    if (state.drawerView) renderVisibleRows(true)
  }

  // Main animation loop
  function tick(now) {
    const dt = state.lastFrame ? Math.min(now - state.lastFrame, 50) : 16
    state.lastFrame = now

    // Smooth offsetX glide when drawer opens/closes
    if (Math.abs(state.offsetX - state.targetOffsetX) > 0.35) {
      const k = state.reducedMotion ? 1 : 1 - Math.pow(0.0005, dt / 1000)
      state.offsetX += (state.targetOffsetX - state.offsetX) * k
      state.baseDirty = true
      state.overlayDirty = true
    } else if (state.offsetX !== state.targetOffsetX) {
      state.offsetX = state.targetOffsetX
      state.baseDirty = true
      state.overlayDirty = true
    }

    // Fly-to animation
    if (state.flyAnim) {
      const a = state.flyAnim
      if (a.proj !== state.proj) {
        state.flyAnim = null
      } else {
        const raw = clamp((now - a.t0) / a.dur, 0, 1)
        const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
        if (a.proj === '3d') {
          const lon = a.sLon + a.dLon * e
          const lat = a.sLat + (a.eLat - a.sLat) * e
          state.rot = [-lon, -lat, 0]
          state.zoom3d = a.sZoom + (a.eZoom - a.sZoom) * e
        } else {
          state.zoom2d = a.sZoom + (a.eZoom - a.sZoom) * e
          state.pan2d = [a.sPan[0] + (a.ePan[0] - a.sPan[0]) * e, a.sPan[1] + (a.ePan[1] - a.sPan[1]) * e]
        }
        state.baseDirty = true
        state.overlayDirty = true
        if (raw >= 1) state.flyAnim = null
      }
    } else if (!state.isDragging && state.proj === '3d') {
      // Drag inertia
      if (Math.abs(state.vel3d[0]) > 0.008 || Math.abs(state.vel3d[1]) > 0.008) {
        state.rot[0] += state.vel3d[0] * (dt / 16)
        state.rot[1] = clamp(state.rot[1] + state.vel3d[1] * (dt / 16), -82, 82)
        const decay = Math.pow(0.88, dt / 16)
        state.vel3d[0] *= decay
        state.vel3d[1] *= decay
        state.baseDirty = true
        state.overlayDirty = true
      } else if (state.autoRotate && !state.selectedCode && !state.hoveredCode && !state.reducedMotion) {
        state.rot[0] = (state.rot[0] + 0.032 * (dt / 16)) % 360
        state.baseDirty = true
        state.overlayDirty = true
      }
    }

    // Continuous subtle pulse when arcs or active stream beacon are visible
    if (!state.reducedMotion && ((state.showArcs && state.activeArcs.length > 0) || state.playing)) {
      state.overlayDirty = true
    }

    if (state.baseDirty) renderBase()
    if (state.overlayDirty) renderOverlay(now)

    requestAnimationFrame(tick)
  }

  // Selection & Drawer
  function setDrawerOpen(open) {
    dom.app.setAttribute('data-drawer', open ? 'open' : 'closed')
    dom.drawer.setAttribute('aria-hidden', String(!open))
    updateTargetOffset()
  }

  function closePopovers(except = null) {
    const pairs = [
      [dom.filterPopover, dom.filtersBtn],
      [dom.loadPopover, dom.loadBtn],
      [dom.keysPopover, dom.keysBtn],
      [dom.mobileMenu, dom.mobileMenuBtn]
    ]
    for (const [pop, btn] of pairs) {
      if (pop === except) continue
      pop.hidden = true
      btn.setAttribute('aria-expanded', 'false')
    }
  }

  function togglePopover(pop, btn) {
    const willOpen = pop.hidden
    closePopovers(willOpen ? pop : null)
    pop.hidden = !willOpen
    btn.setAttribute('aria-expanded', String(willOpen))
  }

  function selectCountry(code, opts = {}) {
    const info = countryInfo(code)
    state.selectedCode = code
    state.drawerView = 'country'
    state.drawerTab = state.mode === 'host' ? 'host' : state.mode === 'origin' ? 'origin' : 'all'
    state.drawerQuery = ''
    state.drawerCat = -1
    state.drawerProv = -1
    if (!['quality', 'name', 'browser', 'live'].includes(state.drawerSort)) state.drawerSort = 'quality'
    dom.drawerSearch.value = ''

    recomputeArcs(code)
    setDrawerOpen(true)
    refreshDrawerChrome()
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0

    if (opts.fly !== false && info.centroid) {
      flyTo(info.centroid[0], info.centroid[1], opts.zoom ?? idealZoomFor(info))
    }
    state.overlayDirty = true
  }

  function openDirectory() {
    closePopovers()
    state.drawerView = 'directory'
    state.drawerQuery = ''
    state.drawerSort = 'count'
    dom.drawerSearch.value = ''
    setDrawerOpen(true)
    refreshDrawerChrome()
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0
  }

  function openSaved(tab = 'favs') {
    closePopovers()
    state.drawerView = 'saved'
    state.drawerTab = tab
    state.drawerQuery = ''
    dom.drawerSearch.value = ''
    setDrawerOpen(true)
    refreshDrawerChrome()
    refreshDrawerData()
    dom.drawerListWrap.scrollTop = 0
  }

  function closeDrawer() {
    state.drawerView = null
    state.selectedCode = null
    state.activeArcs = []
    dom.arcLegend.hidden = true
    setDrawerOpen(false)
    state.overlayDirty = true
  }

  function refreshDrawerChrome() {
    const v = state.drawerView
    if (v === 'country') {
      const info = countryInfo(state.selectedCode)
      const time = localTimeFor(info.tz)
      const stats = state.countryCounts.get(state.selectedCode) || { total: 0, all: 0, host: 0, origin: 0, cross: 0, browser: 0 }
      dom.drawerBack.hidden = false
      dom.drawerFlag.textContent = info.flag
      dom.drawerTitle.textContent = info.name
      const regNames = state.regs
        .filter(r => ['EUR', 'AMER', 'ASIA', 'AFR', 'OCE', 'MIDEAST', 'CARIB'].includes(r[0]) && state.regSets.get(r[0])?.has(info.code))
        .map(r => r[1])
        .slice(0, 1)
      const shortSub = [info.code, time || '', regNames[0] || ''].filter(Boolean).join(' · ')
      dom.drawerSub.textContent = shortSub
      dom.drawerSub.title = [info.name, time ? `${time} (${info.tz})` : '', `${fmtNum(stats.all)} total streams`].filter(Boolean).join(' · ')
      dom.drawerExport.hidden = false
      dom.drawerShuffle.hidden = false
      dom.drawerTabs.hidden = false
      dom.drawerTabs.innerHTML = [
        ['all', 'All', stats.all],
        ['host', 'Hosted', stats.host],
        ['origin', 'Origin', stats.origin],
        ['cross', 'Cross-border', stats.cross]
      ]
        .filter(([id, , n]) => id === 'all' || n > 0)
        .map(
          ([id, label, n]) =>
            `<button class="dtab" type="button" role="tab" data-tab="${id}" aria-selected="${state.drawerTab === id}">${label} <span class="dtab-n">${fmtCompact(n)}</span></button>`
        )
        .join('')
      dom.drawerSearch.placeholder = `Search in ${info.name}…`
      dom.drawerSort.hidden = false
      dom.drawerSort.innerHTML =
        '<option value="quality">Best quality</option>' +
        '<option value="browser">Browser-ready</option>' +
        '<option value="live">24/7 first</option>' +
        '<option value="name">Name A–Z</option>'
      dom.drawerSort.value = state.drawerSort
      dom.drawerSubfilters.hidden = false
    } else if (v === 'directory') {
      dom.drawerBack.hidden = true
      dom.drawerFlag.textContent = ''
      dom.drawerTitle.textContent = 'All Countries'
      dom.drawerSub.textContent = `${state.activeCountries} active · ${fmtNum(state.matchingTotal)} streams (${state.mode})`
      dom.drawerExport.hidden = true
      dom.drawerShuffle.hidden = true
      dom.drawerTabs.hidden = true
      dom.drawerCats.hidden = true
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
      dom.drawerExport.hidden = false
      dom.drawerShuffle.hidden = false
      dom.drawerTabs.hidden = false
      dom.drawerTabs.innerHTML =
        `<button class="dtab" type="button" role="tab" data-tab="favs" aria-selected="${state.drawerTab === 'favs'}">Favorites <span class="dtab-n">${state.favs.size}</span></button>` +
        `<button class="dtab" type="button" role="tab" data-tab="recent" aria-selected="${state.drawerTab === 'recent'}">Recent <span class="dtab-n">${state.recent.length}</span></button>`
      dom.drawerCats.hidden = true
      dom.drawerSubfilters.hidden = true
      dom.drawerSearch.placeholder = 'Filter saved…'
      dom.drawerSort.hidden = true
    }
  }

  function refreshDrawerData() {
    const v = state.drawerView
    const q = state.drawerQuery.trim().toLowerCase()

    if (v === 'country') {
      refreshDrawerChrome()
      const code = state.selectedCode
      const base = []
      const catCounts = new Map()
      const provCounts = new Map()

      for (const s of state.streams) {
        if (!passesGlobalFilters(s)) continue
        const matchesTab =
          (state.drawerTab === 'all' && (s.host === code || s.origin === code)) ||
          (state.drawerTab === 'host' && s.host === code) ||
          (state.drawerTab === 'origin' && s.origin === code) ||
          (state.drawerTab === 'cross' && s.cross && (s.host === code || s.origin === code))
        if (!matchesTab) continue
        base.push(s)
        for (const ci of s.catIds) catCounts.set(ci, (catCounts.get(ci) || 0) + 1)
        provCounts.set(s.provIdx, (provCounts.get(s.provIdx) || 0) + 1)
      }

      // Render category pill strip
      if (catCounts.size > 1) {
        const sorted = [...catCounts.entries()].sort((a, b) => b[1] - a[1])
        dom.drawerCats.hidden = false
        dom.drawerCats.innerHTML =
          `<button class="cat-pill${state.drawerCat === -1 ? ' is-active' : ''}" type="button" data-cat="-1">All <span>${base.length}</span></button>` +
          sorted
            .map(
              ([ci, n]) =>
                `<button class="cat-pill${state.drawerCat === ci ? ' is-active' : ''}" type="button" data-cat="${ci}">${esc(state.cats[ci]?.[1] || '')} <span>${n}</span></button>`
            )
            .join('')
      } else {
        dom.drawerCats.hidden = true
        state.drawerCat = -1
      }

      // Render local provider dropdown if >1 provider exists in this country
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
      if (q) rows = rows.filter(s => s.search.includes(q))

      if (state.drawerSort === 'quality') {
        rows.sort((a, b) => b.res - a.res || b.browserReady - a.browserReady || a.geo - b.geo || a.title.localeCompare(b.title))
      } else if (state.drawerSort === 'browser') {
        rows.sort((a, b) => b.browserReady - a.browserReady || a.geo - b.geo || b.res - a.res || a.title.localeCompare(b.title))
      } else if (state.drawerSort === 'live') {
        rows.sort((a, b) => a.not247 - b.not247 || a.geo - b.geo || b.res - a.res || a.title.localeCompare(b.title))
      } else {
        rows.sort((a, b) => a.title.localeCompare(b.title))
      }
      state.drawerRows = rows
    } else if (v === 'directory') {
      refreshDrawerChrome()
      let rows = []
      for (const [code, stats] of state.countryCounts.entries()) {
        if (stats.total <= 0) continue
        const info = countryInfo(code)
        if (q && !info.name.toLowerCase().includes(q) && !code.toLowerCase().includes(q)) continue
        rows.push({ code, info, stats })
      }
      if (state.drawerSort === 'name') rows.sort((a, b) => a.info.name.localeCompare(b.info.name))
      else if (state.drawerSort === 'browser') rows.sort((a, b) => b.stats.browser - a.stats.browser || b.stats.total - a.stats.total)
      else if (state.drawerSort === 'cross') rows.sort((a, b) => b.stats.cross - a.stats.cross || b.stats.total - a.stats.total)
      else rows.sort((a, b) => b.stats.total - a.stats.total || a.info.name.localeCompare(b.info.name))
      state.drawerRows = rows
    } else if (v === 'saved') {
      refreshDrawerChrome()
      const urls = state.drawerTab === 'favs' ? [...state.favs] : state.recent
      let rows = urls.map(u => state.streamByUrl.get(u)).filter(Boolean)
      if (q) rows = rows.filter(s => s.search.includes(q))
      state.drawerRows = rows
    }

    const rowH = v === 'directory' ? ROW_H_COUNTRY : ROW_H_CHANNEL
    dom.drawerSpacer.style.height = `${state.drawerRows.length * rowH}px`
    state.lastRenderRange = ''

    if (state.drawerRows.length === 0) {
      dom.drawerItems.innerHTML = ''
      dom.drawerEmpty.hidden = false
      if (v === 'saved' && state.drawerTab === 'favs') {
        dom.drawerEmptyTitle.textContent = 'No favorites yet'
        dom.drawerEmptyCopy.textContent = 'Star any channel to build a custom playlist you can export to .m3u offline.'
        dom.drawerEmptyBtn.hidden = true
      } else if (v === 'saved' && state.drawerTab === 'recent') {
        dom.drawerEmptyTitle.textContent = 'No recently played streams'
        dom.drawerEmptyCopy.textContent = 'Channels you preview appear here for quick return.'
        dom.drawerEmptyBtn.hidden = true
      } else {
        dom.drawerEmptyTitle.textContent = v === 'directory' ? 'No matching countries' : 'No matching streams'
        dom.drawerEmptyCopy.textContent = 'Try loosening your search query or active catalog filters.'
        dom.drawerEmptyBtn.hidden = false
      }
    } else {
      dom.drawerEmpty.hidden = true
      renderVisibleRows(true)
    }
  }

  function renderChannelRowHtml(s, i, contextCode) {
    const isPlaying = state.playing && state.playing.idx === s.idx
    const isFav = state.favs.has(s.url)
    const resLabel = s.res >= 2160 ? '4K' : s.res ? `${s.res}${s.interlaced ? 'i' : 'p'}` : ''
    const resCls = s.res >= 1080 ? 'tag tag-hd' : 'tag'

    let crossTag = ''
    if (s.cross) {
      if (contextCode && s.host === contextCode) {
        const o = countryInfo(s.origin)
        crossTag = `<span class="tag tag-link" data-jump="${o.code}" title="Channel originates in ${esc(o.name)} — click to view">from ${o.flag || o.code}</span>`
      } else if (contextCode && s.origin === contextCode) {
        const h = countryInfo(s.host)
        crossTag = `<span class="tag tag-teal tag-link" data-jump="${h.code}" title="Hosted in ${esc(h.name)} playlist — click to view">in ${h.flag || h.code}</span>`
      } else {
        const o = countryInfo(s.origin)
        const h = countryInfo(s.host)
        crossTag = `<span class="tag" title="Origin ${esc(o.name)} → Host ${esc(h.name)}">${o.flag || o.code}→${h.flag || h.code}</span>`
      }
    } else if (!contextCode) {
      const h = countryInfo(s.host)
      crossTag = `<span class="tag">${h.flag || h.code}</span>`
    }

    const metaParts = []
    if (s.catNames.length) metaParts.push(s.catNames[0])
    if (s.langNames.length) metaParts.push(s.langNames[0])
    if (s.provRaw) metaParts.push(s.provLabel)
    if (s.feed && s.feed !== 'SD' && s.feed !== 'HD' && !s.title.includes(s.feed)) metaParts.push(s.feed)
    const fmtTag = s.isMpd ? 'DASH' : s.proto === 'other' ? s.url.split('://')[0].toUpperCase() : s.proto === 'http' ? 'HTTP' : ''

    const flagsHtml =
      (s.geo ? '<span class="tag tag-warn" title="May require a connection inside the broadcast region">Geo</span>' : '') +
      (s.not247 ? '<span class="tag" title="Not always broadcasting">Part-time</span>' : '') +
      (s.hasHeaders ? '<span class="tag" title="Requires custom HTTP User-Agent or Referer — best via .m3u / VLC / mpv">Headers</span>' : '') +
      (fmtTag ? `<span class="tag">${esc(fmtTag)}</span>` : '')

    return (
      `<div class="ch-row${isPlaying ? ' is-playing' : ''}" data-row="${i}" role="button" tabindex="0">` +
      `<div class="ch-badge" aria-hidden="true">${isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : esc(initials(s.title))}</div>` +
      `<div class="ch-body">` +
      `<div class="ch-top"><span class="ch-name" title="${esc(s.title)}">${esc(s.title)}</span>${resLabel ? `<span class="${resCls}">${resLabel}</span>` : ''}${crossTag}</div>` +
      `<div class="ch-sub"><span>${esc(metaParts.join(' · ') || 'Live stream')}</span>${flagsHtml}</div>` +
      `</div>` +
      `<div class="ch-actions">` +
      `<button class="ch-act" type="button" data-act="copy" data-row="${i}" title="Copy stream URL" aria-label="Copy stream URL"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>` +
      `<button class="ch-act${isFav ? ' is-fav' : ''}" type="button" data-act="fav" data-row="${i}" title="${isFav ? 'Remove favorite' : 'Add to favorites'}" aria-label="${isFav ? 'Remove favorite' : 'Add to favorites'}" aria-pressed="${isFav}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m12 3.4 2.65 5.38 5.93.86-4.29 4.18 1.01 5.9L12 16.93l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86L12 3.4Z" stroke-linejoin="round"/></svg></button>` +
      `</div>` +
      `</div>`
    )
  }

  function renderCountryRowHtml(item, i) {
    const { code, info, stats } = item
    const pct = Math.max(2, Math.round((Math.log1p(stats.total) / Math.log1p(state.maxCountryCount)) * 100))
    const isSel = code === state.selectedCode
    const time = localTimeFor(info.tz)
    return (
      `<div class="ct-row${isSel ? ' is-selected' : ''}" data-code="${code}" role="button" tabindex="0">` +
      `<span class="ct-flag">${info.flag || '🏳️'}</span>` +
      `<div class="ct-info">` +
      `<div class="ct-line"><span class="ct-name">${esc(info.name)}</span><span class="ct-count">${time ? `<span class="muted">${esc(time)} · </span>` : ''}${fmtNum(stats.total)}</span></div>` +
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
    const viewH = dom.drawerListWrap.clientHeight || 500
    const start = Math.max(0, Math.floor(scrollTop / rowH) - OVERSCAN)
    const end = Math.min(state.drawerRows.length, Math.ceil((scrollTop + viewH) / rowH) + OVERSCAN)
    const key = `${v}:${start}:${end}:${state.playing?.idx ?? -1}`
    if (!force && key === state.lastRenderRange) return
    state.lastRenderRange = key

    dom.drawerItems.style.transform = `translateY(${start * rowH}px)`
    const ctxCode = v === 'country' ? state.selectedCode : null
    const parts = []
    for (let i = start; i < end; i++) {
      parts.push(v === 'directory' ? renderCountryRowHtml(state.drawerRows[i], i) : renderChannelRowHtml(state.drawerRows[i], i, ctxCode))
    }
    dom.drawerItems.innerHTML = parts.join('')
  }

  // Global search
  function runGlobalSearch() {
    const raw = dom.globalSearch.value
    const q = raw.trim().toLowerCase()
    dom.searchClear.hidden = !raw
    dom.searchKbd.hidden = Boolean(raw)

    if (!q) {
      dom.searchResults.hidden = true
      dom.globalSearch.setAttribute('aria-expanded', 'false')
      state.searchItems = []
      state.searchActiveIdx = -1
      return
    }

    // Match countries
    const cMatches = []
    for (const [code, info] of state.ctry.entries()) {
      const stats = state.countryCounts.get(code)
      const count = stats?.total || 0
      const nameL = info.name.toLowerCase()
      const codeL = code.toLowerCase()
      if (nameL.includes(q) || codeL === q) {
        const score = codeL === q ? 0 : nameL.startsWith(q) ? 1 : 2
        cMatches.push({ type: 'country', code, info, count, score })
      }
    }
    cMatches.sort((a, b) => a.score - b.score || b.count - a.count)
    const topCountries = cMatches.slice(0, 6)

    // Match channels (cap scan neatly by ranking startsWith > includes)
    const chStarts = []
    const chContains = []
    const chMeta = []
    for (let i = 0; i < state.streams.length; i++) {
      const s = state.streams[i]
      if (!passesGlobalFilters(s)) continue
      const tL = s.title.toLowerCase()
      if (tL.startsWith(q)) {
        chStarts.push(s)
        if (chStarts.length >= 14) continue
      } else if (tL.includes(q)) {
        if (chContains.length < 18) chContains.push(s)
      } else if (q.length >= 2 && s.search.includes(q)) {
        if (chMeta.length < 14) chMeta.push(s)
      }
      if (chStarts.length >= 14 && chContains.length >= 12) break
    }
    const sortCh = (a, b) => b.browserReady - a.browserReady || b.res - a.res || a.title.localeCompare(b.title)
    chStarts.sort(sortCh)
    chContains.sort(sortCh)
    chMeta.sort(sortCh)
    const topChannels = [...chStarts, ...chContains, ...chMeta].slice(0, 12).map(s => ({ type: 'stream', s }))

    const items = [...topCountries, ...topChannels]
    state.searchItems = items
    state.searchActiveIdx = items.length ? 0 : -1

    if (!items.length) {
      dom.searchResults.innerHTML = '<div class="sr-empty">No matching countries or channels</div>'
    } else {
      let html = ''
      let idx = 0
      if (topCountries.length) {
        html += '<div class="sr-group-label">Countries</div>'
        for (const it of topCountries) {
          html +=
            `<button class="sr-item${idx === 0 ? ' is-active' : ''}" type="button" role="option" data-si="${idx}">` +
            `<span class="sr-flag">${it.info.flag || '🏳️'}</span>` +
            `<span class="sr-main"><span class="sr-name">${esc(it.info.name)}</span><span class="sr-meta">${it.code}${it.info.tz ? ' · ' + esc(localTimeFor(it.info.tz)) : ''}</span></span>` +
            `<span class="sr-right">${fmtNum(it.count)}</span>` +
            `</button>`
          idx++
        }
      }
      if (topChannels.length) {
        html += '<div class="sr-group-label">Channels</div>'
        for (const it of topChannels) {
          const s = it.s
          const h = countryInfo(s.host)
          const res = s.res >= 2160 ? '4K' : s.res ? `${s.res}p` : ''
          const sub = [h.name, s.catNames[0], s.provRaw ? s.provLabel : ''].filter(Boolean).join(' · ')
          html +=
            `<button class="sr-item${idx === 0 ? ' is-active' : ''}" type="button" role="option" data-si="${idx}">` +
            `<span class="sr-flag">${h.flag || '📺'}</span>` +
            `<span class="sr-main"><span class="sr-name">${esc(s.title)}</span><span class="sr-meta">${esc(sub)}</span></span>` +
            `<span class="sr-right">${res}</span>` +
            `</button>`
          idx++
        }
      }
      dom.searchResults.innerHTML = html
    }
    dom.searchResults.hidden = false
    dom.globalSearch.setAttribute('aria-expanded', 'true')
  }

  function closeSearch() {
    dom.searchResults.hidden = true
    dom.globalSearch.setAttribute('aria-expanded', 'false')
  }

  function activateSearchItem(idx) {
    const it = state.searchItems[idx]
    if (!it) return
    closeSearch()
    dom.globalSearch.blur()
    if (it.type === 'country') {
      selectCountry(it.code)
    } else {
      const s = it.s
      const target = state.mode === 'origin' ? s.origin : s.host
      selectCountry(target)
      playStream(s, state.drawerRows.length ? state.drawerRows : [s])
    }
  }

  // Favorites & recent
  function updateSavedBadge() {
    dom.savedBadge.textContent = String(state.favs.size)
    dom.savedBadge.hidden = state.favs.size === 0
  }

  function toggleFavorite(s) {
    if (!s) return
    if (state.favs.has(s.url)) {
      state.favs.delete(s.url)
      showToast(`Removed ${s.title} from favorites`)
    } else {
      state.favs.add(s.url)
      showToast(`Saved ${s.title} to favorites`)
    }
    savePrefs()
    updateSavedBadge()
    if (state.playing && state.playing.url === s.url) {
      dom.pFav.setAttribute('aria-pressed', String(state.favs.has(s.url)))
    }
    if (state.drawerView === 'saved') refreshDrawerData()
    else if (state.drawerView === 'country') renderVisibleRows(true)
  }

  function pushRecent(s) {
    state.recent = [s.url, ...state.recent.filter(u => u !== s.url)].slice(0, 24)
    savePrefs()
    if (state.drawerView === 'saved' && state.drawerTab === 'recent') refreshDrawerData()
  }

  // Player
  function destroyPlayerEngine() {
    if (state.hls) {
      try {
        state.hls.destroy()
      } catch {
        // ignore
      }
      state.hls = null
    }
    dom.video.pause()
    dom.video.removeAttribute('src')
    dom.video.load()
    dom.pLevel.hidden = true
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

  function hidePlayerState() {
    dom.playerState.hidden = true
  }

  function renderMirrors(s) {
    const mirrors = s.channelId ? (state.mirrorsByChannel.get(s.channelId) || []) : []
    if (mirrors.length <= 1) {
      dom.playerMirrors.hidden = true
      dom.playerMirrors.innerHTML = ''
      return
    }
    dom.playerMirrors.hidden = false
    dom.playerMirrors.innerHTML =
      '<span>Feeds:</span>' +
      mirrors
        .slice(0, 10)
        .map((m, i) => {
          const h = countryInfo(m.host)
          const label = [
            m.host !== s.host ? h.flag || m.host : '',
            m.feed && m.feed !== 'SD' ? m.feed : '',
            m.provRaw ? formatProvider(m.provRaw) : '',
            m.res ? `${m.res}p` : `Feed ${i + 1}`
          ]
            .filter(Boolean)
            .join(' ')
          return `<button class="mirror-btn${m.idx === s.idx ? ' is-active' : ''}" type="button" data-midx="${m.idx}">${esc(label)}</button>`
        })
        .join('')
  }

  async function playStream(s, queue = null, forceAttempt = false) {
    if (!s) return
    const token = ++state.playToken
    state.hlsTriedRecover = false
    destroyPlayerEngine()

    state.playing = s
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
    dom.player.hidden = false
    dom.player.classList.remove('is-minimized')
    dom.playerFlag.textContent = h.flag || '📺'
    dom.playerTitle.textContent = s.title
    const subParts = []
    if (s.cross) subParts.push(`${o.name} → ${h.name}`)
    else subParts.push(h.name)
    if (s.provRaw) subParts.push(s.provLabel)
    if (s.catNames[0]) subParts.push(s.catNames[0])
    dom.playerSub.textContent = subParts.join(' · ')
    dom.playerSub.title = [...subParts, s.srcFile ? `streams/${s.srcFile}` : '', s.tvgId].filter(Boolean).join(' · ')
    dom.pFav.setAttribute('aria-pressed', String(state.favs.has(s.url)))
    if (s.web) {
      dom.pWebsite.href = s.web
      dom.pWebsite.hidden = false
    } else {
      dom.pWebsite.hidden = true
    }
    renderMirrors(s)
    renderVisibleRows(true)
    state.overlayDirty = true

    const safeFile = s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'stream'
    const extButtons = (includeRetry = false) => {
      const btns = [
        { label: 'Download .m3u', primary: true, onClick: () => exportM3u([s], `${safeFile}.m3u`) },
        { label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') },
        { label: 'Copy URL', onClick: () => copyText(s.url, 'Copied stream URL') }
      ]
      if (includeRetry) {
        btns.unshift({ label: 'Retry', onClick: () => playStream(s, null, true) })
      }
      if (state.playQueue.length > 1) {
        btns.push({ label: 'Next →', onClick: () => stepQueue(1) })
      }
      return btns
    }

    // Pre-flight compatibility checks
    if (!navigator.onLine) {
      setPlayerStatus('OFFLINE', 'is-err')
      showPlayerState(
        'You are offline',
        'Browsing, filtering, and exporting playlists work offline, while live video requires an internet connection.',
        extButtons(true)
      )
      return
    }

    if (s.proto === 'other') {
      const scheme = (s.url.split('://')[0] || 'stream').toUpperCase()
      setPlayerStatus(scheme, 'is-err')
      showPlayerState(
        `${scheme} requires an external player`,
        `Web browsers cannot play ${scheme} streams directly. Open the downloaded .m3u file in VLC, IINA, or mpv.`,
        extButtons(false)
      )
      return
    }

    if (s.isMpd) {
      setPlayerStatus('DASH', 'is-err')
      showPlayerState(
        'MPEG-DASH stream',
        'This feed uses .mpd (MPEG-DASH), which is best opened in VLC, mpv, or Kodi.',
        extButtons(false)
      )
      return
    }

    if (window.location.protocol === 'https:' && s.proto === 'http') {
      setPlayerStatus('HTTP', 'is-err')
      showPlayerState(
        'Blocked by mixed content',
        'This stream is served over plain HTTP while this page is HTTPS. Open web/index.html directly from disk (file://) or play it in VLC/mpv.',
        extButtons(false)
      )
      return
    }

    if (s.hasHeaders && !forceAttempt) {
      setPlayerStatus('HEADERS', 'is-err')
      showPlayerState(
        'Custom HTTP headers required',
        'This playlist entry sets an #EXTVLCOPT User-Agent or Referer that browsers forbid overriding. Download the .m3u or copy the mpv/VLC command to keep headers intact.',
        [
          { label: 'Download .m3u', primary: true, onClick: () => exportM3u([s], `${safeFile}.m3u`) },
          { label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') },
          { label: 'Try anyway', onClick: () => playStream(s, null, true) }
        ]
      )
      return
    }

    setPlayerStatus('CONNECTING', 'is-loading')
    showPlayerState('Tuning stream…', s.geo ? 'Note: this channel is tagged as geo-blocked outside its broadcast area.' : 'Loading live manifest…', [])

    if (s.isMp4) {
      dom.video.src = s.url
      dom.video.play().catch(() => {})
      return
    }

    // Load HLS.js lazily
    try {
      const Hls = await ensureHls()
      if (token !== state.playToken) return
      if (Hls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: false, // avoids worker blob restrictions on strict file:// origins
          lowLatencyMode: true,
          maxBufferLength: 20,
          manifestLoadingTimeOut: 10000,
          manifestLoadingMaxRetry: 1,
          levelLoadingTimeOut: 10000
        })
        state.hls = hls

        hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
          if (token !== state.playToken) return
          if (data.levels && data.levels.length > 1) {
            dom.pLevel.hidden = false
            dom.pLevel.innerHTML =
              '<option value="-1">Auto</option>' +
              data.levels
                .map((lv, i) => ({ i, h: lv.height, br: lv.bitrate }))
                .sort((a, b) => b.h - a.h || b.br - a.br)
                .map(lv => `<option value="${lv.i}">${lv.h ? lv.h + 'p' : 'Level ' + (lv.i + 1)}</option>`)
                .join('')
            dom.pLevel.value = '-1'
          }
          dom.video.play().catch(() => {
            setPlayerStatus('READY', '')
            hidePlayerState()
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
          if (data.audioTracks && data.audioTracks.length > 1) {
            dom.pAudio.hidden = false
            dom.pAudio.innerHTML = data.audioTracks
              .map((tr, i) => `<option value="${i}">${esc(tr.name || tr.lang || `Audio ${i + 1}`)}</option>`)
              .join('')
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
          if (code === 403 || code === 451 || s.geo) {
            reason = `Access denied${code ? ` (HTTP ${code})` : ''}. This feed is likely geo-blocked or restricted to its home region.`
          } else if (code === 404 || code === 410) {
            reason = `Stream endpoint returned HTTP ${code} — it may be temporarily offline${s.not247 ? ' (part-time broadcast)' : ''}.`
          } else if (data.details === 'manifestLoadTimeOut') {
            reason = 'Connection timed out while waiting for the stream manifest.'
          } else if (data.details === 'manifestParsingError') {
            reason = 'The endpoint did not return a valid HLS playlist — try opening it directly in VLC or mpv.'
          }
          setPlayerStatus('UNAVAILABLE', 'is-err')
          showPlayerState('Unable to preview in browser', reason, extButtons(true))
          try {
            hls.destroy()
          } catch {
            // ignore
          }
          state.hls = null
        })

        hls.loadSource(s.url)
        hls.attachMedia(dom.video)
        return
      }
    } catch (err) {
      if (token !== state.playToken) return
      setPlayerStatus('ERROR', 'is-err')
      showPlayerState('Player engine error', err.message, extButtons(false))
      return
    }

    if (dom.video.canPlayType('application/vnd.apple.mpegurl')) {
      dom.video.src = s.url
      dom.video.play().catch(() => {})
    } else {
      setPlayerStatus('UNSUPPORTED', 'is-err')
      showPlayerState('HLS not supported in this browser', 'Open this stream via VLC, IINA, or mpv instead.', extButtons(false))
    }
  }

  function stepQueue(delta) {
    if (!state.playQueue.length) return
    const nextIdx = (state.playQueueIdx + delta + state.playQueue.length) % state.playQueue.length
    state.playQueueIdx = nextIdx
    playStream(state.playQueue[nextIdx])
  }

  function closePlayer() {
    state.playToken++
    destroyPlayerEngine()
    state.playing = null
    dom.player.hidden = true
    dom.player.classList.remove('is-theater', 'is-minimized')
    renderVisibleRows(true)
    state.overlayDirty = true
  }

  // Local M3U / folder loader (client-side parity with build.mjs)
  function parseNameLocal(rawName) {
    let title = rawName.trim()
    const labels = []
    let quality = ''
    while (true) {
      const m = title.match(/ \[([^\]]*)\]$/)
      if (!m) break
      const parts = m[1].split(';').map(x => x.trim()).filter(Boolean)
      if (!parts.every(p => p === 'Geo-blocked' || p === 'Not 24/7') && labels.length === 0) break
      labels.push(...parts)
      title = title.slice(0, -m[0].length).trimEnd()
    }
    const qm = title.match(/ \(([0-9]+)([pi])\)$/)
    if (qm) {
      quality = qm[1] + qm[2]
      title = title.slice(0, -qm[0].length).trimEnd()
    }
    return { title, labels, quality }
  }

  async function loadLocalFiles(fileList) {
    const files = [...fileList].filter(f => /\.m3u8?$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name))
    if (!files.length) {
      showToast('No .m3u files found')
      return
    }
    const provs = ['']
    const provMap = new Map([['', 0]])
    const refs = ['']
    const refMap = new Map([['', 0]])
    const uas = ['']
    const uaMap = new Map([['', 0]])
    const nets = ['']
    const netMap = new Map([['', 0]])
    const intern = (list, map, v) => {
      const s = v || ''
      if (!map.has(s)) {
        map.set(s, list.length)
        list.push(s)
      }
      return map.get(s)
    }

    const rows = []
    for (const file of files) {
      const base = file.name.replace(/\.m3u8?$/i, '')
      const us = base.indexOf('_')
      const rawPrefix = us >= 0 ? base.slice(0, us) : base
      const host = /^[a-zA-Z]{2}$/.test(rawPrefix) ? normalizeCode(rawPrefix) : ''
      const prov = us >= 0 && host ? base.slice(us + 1) : host ? '' : base
      const provIdx = intern(provs, provMap, prov)

      const text = (await file.text()).replace(/^\uFEFF/, '')
      const lines = text.split(/\r?\n/)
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
          const { title, labels, quality } = parseNameLocal(cur.rawName)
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
          if (isHttps && (isHls || isMp4) && !hasH) flags |= 1024

          const lIds = cached?.langIds || []
          const langPack = lIds.length === 0 ? -1 : lIds.length === 1 ? lIds[0] : lIds
          rows.push([
            finalHost,
            origin === finalHost ? '' : origin,
            title || cur.rawName,
            line,
            cur.tvgId,
            provIdx,
            res,
            flags,
            cached?.catMask || 0,
            langPack,
            intern(refs, refMap, cur.ref),
            intern(uas, uaMap, cur.ua),
            intern(nets, netMap, cached?.net || ''),
            cached?.web || ''
          ])
          cur = null
        }
      }
    }

    if (!rows.length) {
      showToast('No streams found in selected files')
      return
    }

    const customPayload = {
      ...state.rawPayload,
      provs,
      refs,
      uas,
      nets,
      s: rows
    }
    state.isCustomCatalog = true
    state.sourceLabel = `Local import: ${files.length} ${files.length === 1 ? 'file' : 'files'} · ${fmtNum(rows.length)} streams`
    dom.loadSourceMeta.textContent = state.sourceLabel
    dom.restoreBundledBtn.hidden = false
    hydrateStreams(customPayload, false)
    closePopovers()
    showToast(`Loaded ${fmtNum(rows.length)} streams from ${files.length} ${files.length === 1 ? 'file' : 'files'}`)
  }

  async function collectDroppedFiles(dataTransfer) {
    const out = []
    const walk = entry =>
      new Promise(resolve => {
        if (!entry) return resolve()
        if (entry.isFile) {
          entry.file(f => {
            out.push(f)
            resolve()
          }, () => resolve())
        } else if (entry.isDirectory) {
          const reader = entry.createReader()
          const readAll = () => {
            reader.readEntries(async entries => {
              if (!entries.length) return resolve()
              for (const e of entries) await walk(e)
              readAll()
            }, () => resolve())
          }
          readAll()
        } else {
          resolve()
        }
      })

    if (dataTransfer.items) {
      const entries = [...dataTransfer.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean)
      if (entries.length) {
        for (const e of entries) await walk(e)
        return out
      }
    }
    return [...(dataTransfer.files || [])]
  }

  // Control syncing
  function setTheme(theme) {
    state.theme = theme
    document.documentElement.setAttribute('data-theme', theme)
    dom.themeSun.hidden = theme === 'light'
    dom.themeMoon.hidden = theme === 'dark'
    state.baseDirty = true
    state.overlayDirty = true
    savePrefs()
  }

  function setMode(mode) {
    state.mode = mode
    for (const group of [dom.modeGroup, dom.mobileModeGroup]) {
      for (const btn of group.querySelectorAll('.seg-btn')) {
        const on = btn.dataset.mode === mode
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-pressed', String(on))
      }
    }
    if (state.drawerView === 'country') {
      state.drawerTab = mode === 'host' ? 'host' : mode === 'origin' ? 'origin' : 'all'
    }
    recomputeCounts()
    savePrefs()
  }

  function setProj(proj) {
    if (state.proj === proj) {
      syncProjButtons()
      return
    }
    // Preserve approximate center lon/lat across projection switches
    let center = null
    const oldProj = makeProjection()
    if (state.proj === '3d') {
      center = [-state.rot[0], -state.rot[1]]
    } else if (oldProj.invert) {
      center = oldProj.invert([state.width / 2 + state.offsetX, state.height / 2])
    }
    state.proj = proj
    state.flyAnim = null
    state.vel3d = [0, 0]
    updateTargetOffset()
    state.offsetX = state.targetOffsetX
    syncProjButtons()
    dom.app.setAttribute('data-view', proj)
    dom.rotateBtn.style.opacity = proj === '3d' ? '1' : '0.4'

    if (state.selectedCode && countryInfo(state.selectedCode).centroid) {
      const info = countryInfo(state.selectedCode)
      flyTo(info.centroid[0], info.centroid[1], idealZoomFor(info), 0)
    } else if (proj === '2d') {
      state.zoom2d = 1.0
      state.pan2d = [0, 0]
    } else if (center && Number.isFinite(center[0])) {
      state.rot = [-center[0], clamp(-center[1], -80, 80), 0]
      state.zoom3d = 1.0
    }
    state.baseDirty = true
    state.overlayDirty = true
    savePrefs()
  }

  function syncProjButtons() {
    for (const group of [dom.projGroup, dom.mobileProjGroup]) {
      for (const btn of group.querySelectorAll('.seg-btn')) {
        const on = btn.dataset.proj === state.proj
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-pressed', String(on))
      }
    }
  }

  function surpriseMe() {
    const active = []
    for (const [code, stats] of state.countryCounts.entries()) {
      if (stats.total > 0 && code !== state.selectedCode && countryInfo(code).centroid) {
        active.push(code)
      }
    }
    if (!active.length) {
      showToast('No countries match current filters')
      return
    }
    const pick = active[Math.floor(Math.random() * active.length)]
    selectCountry(pick)
    showToast(`Tuned to ${countryInfo(pick).flag} ${countryInfo(pick).name}`)
  }

  function playRandomFromDrawer() {
    const list = state.drawerRows
    if (!list.length) return
    const clean = list.filter(s => s.browserReady && !s.geo)
    const pool = clean.length ? clean : list
    const pick = pool[Math.floor(Math.random() * pool.length)]
    playStream(pick, list)
  }

  function resetFilters() {
    state.filters = {
      region: '',
      category: -1,
      language: -1,
      provider: -1,
      quality: 0,
      protocol: 'any',
      browserOnly: false,
      noGeo: false,
      only247: false,
      crossOnly: false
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
    const hh = String(now.getUTCHours()).padStart(2, '0')
    const mm = String(now.getUTCMinutes()).padStart(2, '0')
    dom.utcClock.textContent = `${hh}:${mm} UTC`
    if (state.terminator) state.baseDirty = true
    if (state.drawerView === 'country') refreshDrawerChrome()
  }

  // Event wiring
  function bindEvents() {
    window.addEventListener('resize', resize)

    // Pointer drag + pinch zoom + hover + click on map
    const canvas = dom.overlayCanvas
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      canvas.setPointerCapture(e.pointerId)
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      state.flyAnim = null
      state.vel3d = [0, 0]
      if (state.pointers.size === 1) {
        state.isDragging = true
        state.dragMoved = false
        state.lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }
        canvas.classList.add('is-dragging')
        dom.tooltip.hidden = true
      } else if (state.pointers.size === 2) {
        const [a, b] = [...state.pointers.values()]
        state.pinchStartDist = Math.hypot(b.x - a.x, b.y - a.y)
        state.pinchStartZoom = state.proj === '3d' ? state.zoom3d : state.zoom2d
        state.dragMoved = true
      }
    })

    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      if (state.pointers.has(e.pointerId)) {
        state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (state.pointers.size === 2) {
          const [a, b] = [...state.pointers.values()]
          const dist = Math.hypot(b.x - a.x, b.y - a.y)
          if (state.pinchStartDist > 0) {
            const factor = dist / state.pinchStartDist
            if (state.proj === '3d') state.zoom3d = clamp(state.pinchStartZoom * factor, 0.85, 12)
            else state.zoom2d = clamp(state.pinchStartZoom * factor, 0.95, 14)
            state.baseDirty = true
            state.overlayDirty = true
          }
          return
        }

        if (state.isDragging && state.lastPointer) {
          const dx = e.clientX - state.lastPointer.x
          const dy = e.clientY - state.lastPointer.y
          if (Math.hypot(dx, dy) > 2.5) state.dragMoved = true
          if (state.proj === '3d') {
            const sens = 0.28 / Math.sqrt(state.zoom3d)
            const dl = dx * sens
            const dp = -dy * sens
            state.rot[0] = (state.rot[0] + dl) % 360
            state.rot[1] = clamp(state.rot[1] + dp, -82, 82)
            state.vel3d = [dl * 0.72, dp * 0.72]
          } else {
            const maxX = baseScale2d() * state.zoom2d * 2.4
            const maxY = baseScale2d() * state.zoom2d * 1.25
            state.pan2d = [clamp(state.pan2d[0] + dx, -maxX, maxX), clamp(state.pan2d[1] + dy, -maxY, maxY)]
          }
          state.lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }
          state.baseDirty = true
          state.overlayDirty = true
        }
        return
      }

      // Hover hit test
      if (e.pointerType === 'mouse') {
        const hit = pickCountryAt(x, y)
        if (hit !== state.hoveredCode) {
          state.hoveredCode = hit
          canvas.classList.toggle('is-hovering', Boolean(hit))
          state.overlayDirty = true
        }
        updateTooltip(e.clientX, e.clientY)
      }
    })

    const endPointer = e => {
      if (!state.pointers.has(e.pointerId)) return
      state.pointers.delete(e.pointerId)
      if (state.pointers.size === 0) {
        const wasClick = state.isDragging && !state.dragMoved
        state.isDragging = false
        canvas.classList.remove('is-dragging')
        if (wasClick) {
          closePopovers()
          closeSearch()
          const rect = canvas.getBoundingClientRect()
          const hit = pickCountryAt(e.clientX - rect.left, e.clientY - rect.top)
          if (hit) {
            selectCountry(hit)
          }
        } else {
          // Draw full inner borders once drag completes
          state.baseDirty = true
        }
      }
    }
    canvas.addEventListener('pointerup', endPointer)
    canvas.addEventListener('pointercancel', endPointer)
    canvas.addEventListener('pointerleave', () => {
      if (!state.isDragging && state.hoveredCode) {
        state.hoveredCode = null
        canvas.classList.remove('is-hovering')
        dom.tooltip.hidden = true
        state.overlayDirty = true
      }
    })

    // Wheel zoom
    canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault()
        state.flyAnim = null
        const factor = Math.exp(-e.deltaY * 0.0014)
        if (state.proj === '3d') {
          state.zoom3d = clamp(state.zoom3d * factor, 0.85, 12)
        } else {
          const rect = canvas.getBoundingClientRect()
          const mx = e.clientX - rect.left - (state.width / 2 + state.offsetX)
          const my = e.clientY - rect.top - (state.height / 2 + (state.height > 680 ? 8 : 0))
          const prev = state.zoom2d
          const next = clamp(prev * factor, 0.95, 14)
          const ratio = next / prev
          state.pan2d = [mx - (mx - state.pan2d[0]) * ratio, my - (my - state.pan2d[1]) * ratio]
          state.zoom2d = next
        }
        state.baseDirty = true
        state.overlayDirty = true
      },
      { passive: false }
    )

    // Topbar controls
    dom.brandBtn.addEventListener('click', () => {
      closeDrawer()
      dom.regionJump.value = 'WORLD'
      const v = REGION_VIEWS.WORLD
      flyTo(v.lon, v.lat, v.zoom)
    })

    for (const g of [dom.modeGroup, dom.mobileModeGroup]) {
      g.addEventListener('click', e => {
        const btn = e.target.closest('[data-mode]')
        if (btn) setMode(btn.dataset.mode)
      })
    }

    for (const g of [dom.projGroup, dom.mobileProjGroup]) {
      g.addEventListener('click', e => {
        const btn = e.target.closest('[data-proj]')
        if (btn) setProj(btn.dataset.proj)
      })
    }

    dom.filtersBtn.addEventListener('click', () => togglePopover(dom.filterPopover, dom.filtersBtn))
    dom.filterClose.addEventListener('click', () => closePopovers())
    dom.loadBtn.addEventListener('click', () => togglePopover(dom.loadPopover, dom.loadBtn))
    dom.loadClose.addEventListener('click', () => closePopovers())
    dom.keysBtn.addEventListener('click', () => togglePopover(dom.keysPopover, dom.keysBtn))
    dom.keysClose.addEventListener('click', () => closePopovers())
    dom.mobileMenuBtn.addEventListener('click', () => togglePopover(dom.mobileMenu, dom.mobileMenuBtn))

    dom.mobileMenu.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]')
      if (!btn) return
      const act = btn.dataset.action
      closePopovers()
      if (act === 'directory') openDirectory()
      else if (act === 'saved') openSaved('favs')
      else if (act === 'surprise') surpriseMe()
      else if (act === 'terminator') dom.terminatorBtn.click()
      else if (act === 'rotate') dom.rotateBtn.click()
      else if (act === 'theme') setTheme(state.theme === 'dark' ? 'light' : 'dark')
      else if (act === 'load') togglePopover(dom.loadPopover, dom.loadBtn)
    })

    dom.savedBtn.addEventListener('click', () => openSaved('favs'))
    dom.directoryBtn.addEventListener('click', openDirectory)
    dom.browsePill.addEventListener('click', openDirectory)
    dom.surpriseBtn.addEventListener('click', surpriseMe)

    dom.terminatorBtn.addEventListener('click', () => {
      state.terminator = !state.terminator
      dom.terminatorBtn.classList.toggle('is-on', state.terminator)
      dom.terminatorBtn.setAttribute('aria-pressed', String(state.terminator))
      state.baseDirty = true
      savePrefs()
    })

    dom.rotateBtn.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate
      dom.rotateBtn.classList.toggle('is-on', state.autoRotate)
      dom.rotateBtn.setAttribute('aria-pressed', String(state.autoRotate))
    })

    dom.themeBtn.addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'))

    dom.arcsToggle.addEventListener('click', () => {
      state.showArcs = !state.showArcs
      dom.arcsToggle.classList.toggle('is-on', state.showArcs)
      dom.arcsToggle.setAttribute('aria-pressed', String(state.showArcs))
      state.overlayDirty = true
    })

    // Global search
    dom.globalSearch.addEventListener('input', runGlobalSearch)
    dom.globalSearch.addEventListener('focus', () => {
      if (dom.globalSearch.value.trim()) runGlobalSearch()
    })
    dom.globalSearch.addEventListener('keydown', e => {
      if (!state.searchItems.length) {
        if (e.key === 'Escape') {
          dom.globalSearch.value = ''
          runGlobalSearch()
          dom.globalSearch.blur()
        }
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        state.searchActiveIdx = (state.searchActiveIdx + 1) % state.searchItems.length
        syncSearchHighlight()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        state.searchActiveIdx = (state.searchActiveIdx - 1 + state.searchItems.length) % state.searchItems.length
        syncSearchHighlight()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        activateSearchItem(state.searchActiveIdx >= 0 ? state.searchActiveIdx : 0)
      } else if (e.key === 'Escape') {
        closeSearch()
        dom.globalSearch.blur()
      }
    })
    dom.searchClear.addEventListener('click', () => {
      dom.globalSearch.value = ''
      runGlobalSearch()
      dom.globalSearch.focus()
    })
    dom.searchResults.addEventListener('click', e => {
      const btn = e.target.closest('[data-si]')
      if (btn) activateSearchItem(Number(btn.dataset.si))
    })

    // Filters
    dom.fRegion.addEventListener('change', () => {
      state.filters.region = dom.fRegion.value
      recomputeCounts()
      const preset = REGION_VIEWS[state.filters.region] || REGION_VIEWS.WORLD
      flyTo(preset.lon, preset.lat, preset.zoom)
    })
    dom.fCategory.addEventListener('change', () => {
      state.filters.category = Number(dom.fCategory.value)
      recomputeCounts()
    })
    dom.fLanguage.addEventListener('change', () => {
      state.filters.language = Number(dom.fLanguage.value)
      recomputeCounts()
    })
    dom.fProvider.addEventListener('change', () => {
      state.filters.provider = Number(dom.fProvider.value)
      recomputeCounts()
    })
    dom.fQuality.addEventListener('change', () => {
      state.filters.quality = Number(dom.fQuality.value)
      recomputeCounts()
    })
    dom.fProtocol.addEventListener('change', () => {
      state.filters.protocol = dom.fProtocol.value
      recomputeCounts()
    })
    const bindToggle = (el, key) =>
      el.addEventListener('click', () => {
        state.filters[key] = !state.filters[key]
        recomputeCounts()
      })
    bindToggle(dom.fBrowser, 'browserOnly')
    bindToggle(dom.fNogeo, 'noGeo')
    bindToggle(dom.f247, 'only247')
    bindToggle(dom.fCross, 'crossOnly')
    bindToggle(dom.dBrowser, 'browserOnly')
    bindToggle(dom.dNogeo, 'noGeo')
    bindToggle(dom.d247, 'only247')
    dom.filterReset.addEventListener('click', resetFilters)

    // Region jump & zoom
    dom.regionJump.addEventListener('change', () => {
      const v = REGION_VIEWS[dom.regionJump.value] || REGION_VIEWS.WORLD
      flyTo(v.lon, v.lat, v.zoom)
    })
    dom.zoomIn.addEventListener('click', () => {
      if (state.proj === '3d') flyTo(-state.rot[0], -state.rot[1], state.zoom3d * 1.45, 220)
      else {
        state.zoom2d = clamp(state.zoom2d * 1.45, 0.95, 14)
        state.baseDirty = true
        state.overlayDirty = true
      }
    })
    dom.zoomOut.addEventListener('click', () => {
      if (state.proj === '3d') flyTo(-state.rot[0], -state.rot[1], state.zoom3d / 1.45, 220)
      else {
        state.zoom2d = clamp(state.zoom2d / 1.45, 0.95, 14)
        if (state.zoom2d <= 1.02) state.pan2d = [0, 0]
        state.baseDirty = true
        state.overlayDirty = true
      }
    })
    dom.zoomReset.addEventListener('click', () => {
      dom.regionJump.value = 'WORLD'
      if (state.selectedCode && countryInfo(state.selectedCode).centroid) {
        const info = countryInfo(state.selectedCode)
        flyTo(info.centroid[0], info.centroid[1], idealZoomFor(info))
      } else {
        const v = REGION_VIEWS.WORLD
        flyTo(v.lon, v.lat, v.zoom)
      }
    })

    // Drawer controls
    dom.drawerClose.addEventListener('click', closeDrawer)
    dom.drawerBack.addEventListener('click', openDirectory)
    dom.drawerExport.addEventListener('click', () => {
      if (state.drawerView === 'country') {
        const code = (state.selectedCode || 'streams').toLowerCase()
        exportM3u(state.drawerRows, `${code}-streams.m3u`)
      } else if (state.drawerView === 'saved') {
        exportM3u(state.drawerRows, `meridian-${state.drawerTab}.m3u`)
      }
    })
    dom.drawerShuffle.addEventListener('click', playRandomFromDrawer)
    dom.drawerTabs.addEventListener('click', e => {
      const btn = e.target.closest('[data-tab]')
      if (!btn) return
      state.drawerTab = btn.dataset.tab
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerSearch.addEventListener('input', () => {
      state.drawerQuery = dom.drawerSearch.value
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerSort.addEventListener('change', () => {
      state.drawerSort = dom.drawerSort.value
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerCats.addEventListener('click', e => {
      const btn = e.target.closest('[data-cat]')
      if (!btn) return
      state.drawerCat = Number(btn.dataset.cat)
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerProv.addEventListener('change', () => {
      state.drawerProv = Number(dom.drawerProv.value)
      dom.drawerListWrap.scrollTop = 0
      refreshDrawerData()
    })
    dom.drawerEmptyBtn.addEventListener('click', resetFilters)
    dom.drawerListWrap.addEventListener('scroll', () => renderVisibleRows(false), { passive: true })

    dom.drawerItems.addEventListener('click', e => {
      const jump = e.target.closest('[data-jump]')
      if (jump) {
        e.stopPropagation()
        selectCountry(jump.dataset.jump)
        return
      }
      const actBtn = e.target.closest('[data-act]')
      if (actBtn) {
        e.stopPropagation()
        const s = state.drawerRows[Number(actBtn.dataset.row)]
        if (!s) return
        if (actBtn.dataset.act === 'copy') copyText(s.url, 'Copied stream URL')
        else if (actBtn.dataset.act === 'fav') toggleFavorite(s)
        return
      }
      const ct = e.target.closest('.ct-row')
      if (ct) {
        selectCountry(ct.dataset.code)
        return
      }
      const ch = e.target.closest('.ch-row')
      if (ch) {
        const s = state.drawerRows[Number(ch.dataset.row)]
        if (s) playStream(s, state.drawerRows)
      }
    })

    dom.drawerItems.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      const row = e.target.closest('.ch-row, .ct-row')
      if (row) {
        e.preventDefault()
        row.click()
      }
    })

    // Player controls
    dom.pPrev.addEventListener('click', () => stepQueue(-1))
    dom.pNext.addEventListener('click', () => stepQueue(1))
    dom.pFav.addEventListener('click', () => toggleFavorite(state.playing))
    dom.pTheater.addEventListener('click', () => {
      dom.player.classList.remove('is-minimized')
      dom.player.classList.toggle('is-theater')
    })
    dom.pMin.addEventListener('click', () => dom.player.classList.toggle('is-minimized'))
    dom.pClose.addEventListener('click', closePlayer)
    dom.pCopyUrl.addEventListener('click', () => state.playing && copyText(state.playing.url, 'Copied stream URL'))
    dom.pCopyMpv.addEventListener('click', () => state.playing && copyText(buildMpvCmd(state.playing), 'Copied mpv command'))
    dom.pCopyVlc.addEventListener('click', () => state.playing && copyText(buildVlcCmd(state.playing), 'Copied VLC command'))
    dom.pDlM3u.addEventListener('click', () => {
      if (!state.playing) return
      const safe = state.playing.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'stream'
      exportM3u([state.playing], `${safe}.m3u`)
    })
    dom.pLevel.addEventListener('change', () => {
      if (state.hls) state.hls.currentLevel = Number(dom.pLevel.value)
    })
    dom.pAudio.addEventListener('change', () => {
      if (state.hls) state.hls.audioTrack = Number(dom.pAudio.value)
    })
    dom.playerMirrors.addEventListener('click', e => {
      const btn = e.target.closest('[data-midx]')
      if (!btn) return
      const m = state.streams[Number(btn.dataset.midx)]
      if (m) playStream(m)
    })

    dom.video.addEventListener('playing', () => {
      hidePlayerState()
      setPlayerStatus('LIVE', 'is-live')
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
      const s = state.playing
      const safe = s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'stream'
      setPlayerStatus('UNAVAILABLE', 'is-err')
      showPlayerState(
        'Unable to preview in browser',
        'The stream failed to load natively (it may be offline, geo-blocked, or using an unsupported codec).',
        [
          { label: 'Retry', onClick: () => playStream(s, null, true) },
          { label: 'Download .m3u', primary: true, onClick: () => exportM3u([s], `${safe}.m3u`) },
          { label: 'Copy mpv', onClick: () => copyText(buildMpvCmd(s), 'Copied mpv command') }
        ]
      )
    })

    // Local file picker & drag-and-drop
    dom.pickFolderBtn.addEventListener('click', () => dom.inputFolder.click())
    dom.pickFilesBtn.addEventListener('click', () => dom.inputFiles.click())
    dom.inputFolder.addEventListener('change', e => {
      if (e.target.files?.length) loadLocalFiles(e.target.files)
      e.target.value = ''
    })
    dom.inputFiles.addEventListener('change', e => {
      if (e.target.files?.length) loadLocalFiles(e.target.files)
      e.target.value = ''
    })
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
      if (!e.dataTransfer?.types?.includes('Files')) return
      dragDepth++
      dom.dropzone.hidden = false
    })
    window.addEventListener('dragover', e => {
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault()
    })
    window.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1)
      if (dragDepth === 0) dom.dropzone.hidden = true
    })
    window.addEventListener('drop', async e => {
      e.preventDefault()
      dragDepth = 0
      dom.dropzone.hidden = true
      const files = await collectDroppedFiles(e.dataTransfer)
      if (files.length) loadLocalFiles(files)
    })

    // Outside clicks dismiss popovers & search
    document.addEventListener('pointerdown', e => {
      if (!e.target.closest('.topbar-center')) closeSearch()
      if (
        !e.target.closest('.popover') &&
        !e.target.closest('#filters-btn') &&
        !e.target.closest('#load-btn') &&
        !e.target.closest('#keys-btn') &&
        !e.target.closest('#mobile-menu-btn')
      ) {
        closePopovers()
      }
    })

    // Global keyboard shortcuts
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        dom.globalSearch.focus()
        dom.globalSearch.select()
        return
      }
      const tag = document.activeElement?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape') {
        const hadPopover = [dom.filterPopover, dom.loadPopover, dom.keysPopover, dom.mobileMenu].some(p => !p.hidden)
        if (hadPopover) closePopovers()
        else if (!dom.searchResults.hidden) closeSearch()
        else if (dom.player.classList.contains('is-theater')) dom.player.classList.remove('is-theater')
        else if (state.drawerView) closeDrawer()
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (e.key === '/') {
        e.preventDefault()
        dom.globalSearch.focus()
      } else if (k === 'g') {
        setProj(state.proj === '3d' ? '2d' : '3d')
      } else if (k === 'r') {
        dom.rotateBtn.click()
      } else if (k === 'n') {
        dom.terminatorBtn.click()
      } else if (k === 's') {
        surpriseMe()
      } else if (e.key === '[') {
        stepQueue(-1)
      } else if (e.key === ']') {
        stepQueue(1)
      } else if (k === 'f' && state.playing) {
        toggleFavorite(state.playing)
      } else if (e.key === ' ' && state.playing) {
        e.preventDefault()
        if (dom.video.paused) dom.video.play().catch(() => {})
        else dom.video.pause()
      }
    })
  }

  function syncSearchHighlight() {
    const els = dom.searchResults.querySelectorAll('.sr-item')
    els.forEach((el, i) => {
      const on = i === state.searchActiveIdx
      el.classList.toggle('is-active', on)
      if (on) el.scrollIntoView({ block: 'nearest' })
    })
  }

  function updateBundledMetaLabel() {
    const p = state.rawPayload
    if (!p) return
    const dateStr = p.builtAt ? p.builtAt.slice(0, 10) : ''
    dom.loadSourceMeta.textContent = `Embedded: ${p.files} playlists · ${fmtNum(p.s.length)} streams${dateStr ? ` · built ${dateStr}` : ''}`
  }

  // Bootstrap
  async function boot() {
    loadPrefs()
    setTheme(state.theme)
    dom.app.setAttribute('data-view', state.proj)
    syncProjButtons()
    dom.terminatorBtn.classList.toggle('is-on', state.terminator)
    dom.terminatorBtn.setAttribute('aria-pressed', String(state.terminator))
    dom.rotateBtn.style.opacity = state.proj === '3d' ? '1' : '0.4'
    for (const g of [dom.modeGroup, dom.mobileModeGroup]) {
      for (const btn of g.querySelectorAll('.seg-btn')) {
        const on = btn.dataset.mode === state.mode
        btn.classList.toggle('is-active', on)
        btn.setAttribute('aria-pressed', String(on))
      }
    }

    resize()
    bindEvents()

    try {
      const [topoText, dataText] = await Promise.all([
        gunzipElement('atlas-topo-gz'),
        gunzipElement('atlas-data-gz')
      ])
      const topo = JSON.parse(topoText)
      const payload = JSON.parse(dataText)
      state.rawPayload = payload
      initGeography(topo, payload)
      hydrateStreams(payload, true)
      updateBundledMetaLabel()
      updateClocks()
      setInterval(updateClocks, 30000)

      dom.loading.classList.add('is-done')
      setTimeout(() => {
        dom.loading.hidden = true
      }, 260)

      requestAnimationFrame(tick)
    } catch (err) {
      dom.loading.innerHTML = `<div style="max-width:340px;text-align:center;padding:20px"><p style="margin:0 0 6px;font-weight:600">Failed to load atlas</p><p class="muted" style="margin:0;font-size:12px">${esc(err.message)}</p></div>`
      console.error(err)
    }
  }

  boot()
})()

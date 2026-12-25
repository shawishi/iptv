window.createEpgEngine = function createEpgEngine(opts) {
  'use strict'
  opts = opts || {}

  const MJH_BASE = 'https://raw.githubusercontent.com/matthuisman/i.mjh.nz/master'
  const DB_NAME = 'meridian_epg_v1'
  const STORE_NAME = 'sources'
  const REM_KEY = 'meridian_reminders_v1'

  let epgMap = { v: 1, sites: [], best: {}, mjh: {}, mjhPacks: [], community: [], esTags: [] }
  let mjhShort = new Map() // unique siteId (after #) -> streamId
  let streams = []
  let streamByIdx = []
  // Lookup tables built from active catalog
  let byTid = new Map()
  let byCid = new Map()
  let byCidNorm = new Map()
  let byPluto = new Map()
  let byPbs = new Map()
  let byProvCountryName = new Map() // "prov:CC:normTitle" -> stream[]
  let byCountryName = new Map()     // "CC:normTitle" -> stream[]

  // Loaded sources: Map<id, { id, name, url, kind, pack, cc, prov, at, channels, programs, raw: { resolvedKey -> rows[] } }>
  const sources = new Map()
  // Merged index: Map<resolvedKey, Array<[start, stop, title, sub, desc, cat, ep]>>
  let merged = new Map()
  // Direct cache: stream.idx -> resolvedKey (rebuilt on merge/catalog load)
  let streamKey = new Map()
  // Count of streams with live/upcoming guide per country
  let countryGuideCounts = new Map()
  let scheduledStreamIdxs = []
  let loadingIds = new Set()
  let dbPromise = null
  let reminders = new Map() // `${url}|${start}` -> { url, start, title, chTitle, fired }

  const onChange = opts.onChange || (() => {})
  const onReminder = opts.onReminder || (() => {})

  function normCode(c) {
    const u = String(c || '').trim().toUpperCase()
    return u === 'GB' ? 'UK' : u
  }

  function normId(id) {
    return String(id || '')
      .toLowerCase()
      .replace(/\.(f?hd|sd|uhd|4k)(?=\.[a-z]{2}$)/g, '')
      .replace(/[^a-z0-9.]/g, '')
  }

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
      .replace(/\b(tv|hd|sd|fhd|uhd|4k|plus|channel|live)\b/g, m => (s.length > m.length + 3 ? '' : m))
      .replace(/[^a-z0-9\u00c0-\u024f\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u3040-\u9fff]+/g, '')
  }

  function normNameStrict(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
      .replace(/[^a-z0-9\u00c0-\u024f\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u3040-\u9fff]+/g, '')
  }

  function escXml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  }

  function decodeXml(s) {
    if (!s || !s.includes('&')) return s || ''
    return s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (_m, e) => {
      if (e === 'amp') return '&'
      if (e === 'lt') return '<'
      if (e === 'gt') return '>'
      if (e === 'quot') return '"'
      if (e === 'apos') return "'"
      if (e[0] === '#') {
        const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
        return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '
      }
      return ' '
    })
  }

  function parseDate(str) {
    if (typeof str === 'number') return str > 1e12 ? Math.floor(str / 1000) : Math.floor(str)
    if (!str) return 0
    const m = String(str).trim().match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?\s*([+-]\d{2}:?\d{2}|Z)?/)
    if (m) {
      const [, Y, M, D, h, mi, s = '00', tz = ''] = m
      let offSec = 0
      if (tz && tz !== 'Z') {
        const clean = tz.replace(':', '')
        const sign = clean[0] === '-' ? -1 : 1
        offSec = sign * (parseInt(clean.slice(1, 3), 10) * 3600 + parseInt(clean.slice(3, 5), 10) * 60)
      }
      return Math.floor(Date.UTC(+Y, +M - 1, +D, +h, +mi, +s) / 1000) - offSec
    }
    const ms = Date.parse(str)
    return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0
  }

  function formatEp(raw, sys) {
    if (!raw) return ''
    const s = raw.trim()
    if (sys === 'xmltv_ns') {
      const parts = s.split('.')
      const sn = parseInt(parts[0], 10)
      const ep = parseInt(parts[1], 10)
      if (Number.isFinite(sn) && Number.isFinite(ep)) {
        return `S${String(sn + 1).padStart(2, '0')}E${String(ep + 1).padStart(2, '0')}`
      }
      if (Number.isFinite(ep)) return `E${String(ep + 1).padStart(2, '0')}`
      return ''
    }
    return s.length <= 16 ? s : ''
  }

  function firstTag(block, tag) {
    const open = `<${tag}`
    let i = block.indexOf(open)
    while (i !== -1) {
      const ch = block[i + open.length]
      if (ch === '>' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') break
      i = block.indexOf(open, i + open.length)
    }
    if (i === -1) return null
    const gt = block.indexOf('>', i)
    if (gt === -1 || block[gt - 1] === '/') return null
    const close = block.indexOf(`</${tag}>`, gt + 1)
    if (close === -1) return null
    const attrs = block.slice(i + open.length, gt)
    let val = block.slice(gt + 1, close).trim()
    if (val.startsWith('<![CDATA[') && val.endsWith(']]>')) val = val.slice(9, -3)
    else val = decodeXml(val)
    return { val: val.trim(), attrs }
  }

  function attrVal(attrs, name) {
    const idx = attrs.indexOf(name)
    if (idx === -1) return ''
    const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)
    const m = attrs.match(re)
    return m ? decodeXml(m[1] ?? m[2] ?? '') : ''
  }

  function parseXmltv(xml) {
    const nowSec = Math.floor(Date.now() / 1000)
    const minStop = nowSec - 7200
    const maxStart = nowSec + 72 * 3600
    const channels = new Map()
    const programs = new Map()

    let pos = 0
    while (true) {
      const s = xml.indexOf('<channel', pos)
      if (s === -1) break
      const nxt = xml[s + 8]
      if (nxt !== ' ' && nxt !== '\t' && nxt !== '\n' && nxt !== '\r') { pos = s + 8; continue }
      const gt = xml.indexOf('>', s + 8)
      if (gt === -1) break
      const selfClose = xml[gt - 1] === '/'
      const end = selfClose ? gt + 1 : xml.indexOf('</channel>', gt + 1)
      if (end === -1) break
      const id = attrVal(xml.slice(s + 8, gt), 'id')
      if (id && !selfClose) {
        const body = xml.slice(gt + 1, end)
        const names = []
        let np = 0
        while (true) {
          const ns = body.indexOf('<display-name', np)
          if (ns === -1) break
          const ngt = body.indexOf('>', ns + 13)
          const ne = ngt >= 0 ? body.indexOf('</display-name>', ngt + 1) : -1
          if (ne === -1) break
          const nm = decodeXml(body.slice(ngt + 1, ne)).trim()
          if (nm) names.push(nm)
          np = ne + 15
        }
        if (names.length) channels.set(id, names)
      }
      pos = selfClose ? end : end + 10
    }

    pos = 0
    while (true) {
      const s = xml.indexOf('<programme', pos)
      if (s === -1) break
      const nxt = xml[s + 10]
      if (nxt !== ' ' && nxt !== '\t' && nxt !== '\n' && nxt !== '\r') { pos = s + 10; continue }
      const gt = xml.indexOf('>', s + 10)
      if (gt === -1) break
      const end = xml.indexOf('</programme>', gt + 1)
      if (end === -1) break
      const attrs = xml.slice(s + 10, gt)
      const ch = attrVal(attrs, 'channel')
      const start = parseDate(attrVal(attrs, 'start'))
      let stop = parseDate(attrVal(attrs, 'stop'))
      pos = end + 12
      if (!ch || !start) continue
      if (!stop || stop <= start) stop = start + 1800
      if (stop < minStop || start > maxStart) continue

      const body = xml.slice(gt + 1, end)
      const t = firstTag(body, 'title')
      if (!t || !t.val) continue
      const sub = firstTag(body, 'sub-title')?.val || ''
      let desc = firstTag(body, 'desc')?.val || ''
      if (desc.length > 360) desc = desc.slice(0, 357).trimEnd() + '…'
      const cat = firstTag(body, 'category')?.val || ''
      const epTag = firstTag(body, 'episode-num')
      const ep = epTag ? formatEp(epTag.val, attrVal(epTag.attrs, 'system')) : ''

      const row = [start, stop, t.val]
      if (sub || desc || cat || ep) row.push(sub)
      if (desc || cat || ep) row.push(desc)
      if (cat || ep) row.push(cat)
      if (ep) row.push(ep)

      let arr = programs.get(ch)
      if (!arr) { arr = []; programs.set(ch, arr) }
      arr.push(row)
    }

    return { channels, programs }
  }

  function parseJson(text) {
    const obj = JSON.parse(text)
    if (obj && obj.v === 1 && obj.p && typeof obj.p === 'object') {
      return {
        channels: new Map(Object.entries(obj.c || {})),
        programs: new Map(Object.entries(obj.p)),
        embeddedSources: Array.isArray(obj.sources) ? obj.sources : null
      }
    }
    const nowSec = Math.floor(Date.now() / 1000)
    const minStop = nowSec - 7200
    const maxStart = nowSec + 72 * 3600
    const channels = new Map()
    const programs = new Map()
    for (const ch of (obj.channels || [])) {
      const id = ch.xmltv_id || ch.id || ch.site_id
      const nm = ch.display_name || ch.name || (Array.isArray(ch.displayName) ? ch.displayName.map(x => x.value || x) : [])
      if (id) channels.set(id, Array.isArray(nm) ? nm : nm ? [String(nm)] : [])
    }
    const pickTxt = v => (Array.isArray(v) ? (v[0]?.value || v[0] || '') : (v?.value || v || ''))
    const list = Array.isArray(obj) ? obj : (obj.programs || obj.programmes || [])
    for (const p of list) {
      const ch = p.channel || p.xmltv_id || ''
      const start = parseDate(p.start)
      let stop = parseDate(p.stop || p.end)
      const title = pickTxt(p.title)
      if (!ch || !start || !title) continue
      if (!stop || stop <= start) stop = start + 1800
      if (stop < minStop || start > maxStart) continue
      const sub = pickTxt(p.sub_title || p.subTitle || p.subtitle)
      let desc = pickTxt(p.desc || p.description)
      if (desc.length > 360) desc = desc.slice(0, 357).trimEnd() + '…'
      const cat = pickTxt(p.category || p.categories)
      const row = [start, stop, String(title)]
      if (sub || desc || cat) row.push(String(sub))
      if (desc || cat) row.push(String(desc))
      if (cat) row.push(String(cat))
      let arr = programs.get(ch)
      if (!arr) { arr = []; programs.set(ch, arr) }
      arr.push(row)
    }
    return { channels, programs }
  }

  async function decodeBytes(buf) {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
    const isGz = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
    if (isGz) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Browser does not support DecompressionStream for .gz files.')
      }
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
    }
    return new TextDecoder('utf-8').decode(bytes)
  }

  // Pack catalog helpers
  function packMeta(pack) {
    const labels = {
      'PBS/all': ['PBS Stations · US', 'US', 'pbs'],
      'Roku/all': ['The Roku Channel · US', 'US', 'roku'],
      'MeTV/epg': ['MeTV · US', 'US', ''],
      'hgtv_go/epg': ['HGTV Go · US', 'US', ''],
      'Binge/epg': ['Binge · AU', 'AU', ''],
      'Foxtel/epg': ['Foxtel · AU', 'AU', ''],
      'Kayo/epg': ['Kayo · AU', 'AU', ''],
      'Flash/epg': ['Flash News · AU', 'AU', ''],
      'nz/epg': ['New Zealand Free-to-Air', 'NZ', ''],
      'SkyGo/epg': ['Sky Go · NZ', 'NZ', ''],
      'SkySportNow/epg': ['Sky Sport Now · NZ', 'NZ', ''],
      'DStv/za': ['DStv · South Africa', 'ZA', ''],
      'Singtel/epg': ['Singtel · Singapore', 'SG', '']
    }
    if (labels[pack]) return { pack, label: labels[pack][0], cc: labels[pack][1], prov: labels[pack][2] }
    const au = pack.match(/^au\/([^/]+)\/epg$/)
    if (au) return { pack, label: `Australia Free-to-Air · ${au[1]}`, cc: 'AU', prov: '' }
    const svc = pack.match(/^(SamsungTVPlus|PlutoTV|Plex)\/([a-z]{2})$/i)
    if (svc) {
      const sName = svc[1] === 'SamsungTVPlus' ? 'Samsung TV Plus' : svc[1] === 'PlutoTV' ? 'Pluto TV' : 'Plex'
      const prov = svc[1] === 'SamsungTVPlus' ? 'samsung' : svc[1] === 'PlutoTV' ? 'pluto' : 'plex'
      const cc = normCode(svc[2])
      return { pack, label: `${sName} · ${cc}`, cc, prov }
    }
    return { pack, label: pack, cc: '', prov: '' }
  }

  function getAllInstantPacks() {
    const out = []
    for (const [p, total, matched] of epgMap.mjhPacks || []) {
      const m = packMeta(p)
      out.push({ ...m, total, matched, url: `${MJH_BASE}/${p}.xml.gz`, loaded: sources.has(`mjh:${p}`), loading: loadingIds.has(`mjh:${p}`) })
    }
    return out
  }

  function getInstantPacksForCountry(cc, primaryOnly = true) {
    const all = getAllInstantPacks().filter(p => p.cc === cc)
    if (!primaryOnly) return all
    // For AU, pick Sydney by default instead of all 8 cities
    if (cc === 'AU') {
      return all.filter(p => ['au/Sydney/epg', 'Plex/au'].includes(p.pack))
    }
    return all.filter(p => !['MeTV/epg', 'hgtv_go/epg'].includes(p.pack))
  }

  function getCountrySites(cc) {
    const counts = new Map()
    for (const s of streams) {
      if (s.host !== cc && s.origin !== cc) continue
      if (!s.tvgId) continue
      const entry = epgMap.best[s.tvgId] || (s.channelId && epgMap.best[s.channelId])
      if (!entry) continue
      const site = epgMap.sites[entry[0]]
      if (site) counts.set(site, (counts.get(site) || 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([site, n]) => ({ site, n }))
  }

  function getEpgShareTagsForCountry(cc) {
    const re = new RegExp(`^${cc.toUpperCase()}\\d+$`)
    return (epgMap.esTags || []).filter(t => re.test(t))
  }

  // Stream index binding
  function pushMap(map, key, val) {
    let arr = map.get(key)
    if (!arr) { arr = []; map.set(key, arr) }
    arr.push(val)
  }

  function bindStreams(list) {
    streams = list
    streamByIdx = list
    byTid = new Map()
    byCid = new Map()
    byCidNorm = new Map()
    byPluto = new Map()
    byPbs = new Map()
    byProvCountryName = new Map()
    byCountryName = new Map()

    for (const s of list) {
      if (s.tvgId) pushMap(byTid, s.tvgId, s)
      if (s.channelId) {
        pushMap(byCid, s.channelId, s)
        pushMap(byCidNorm, normId(s.channelId), s)
        if (s.channelId === 'PBS.us' && s.feed) pushMap(byPbs, s.feed.toUpperCase(), s)
      }
      const pm = s.url.match(/plu-([0-9a-f]{24})\.m3u8/i)
      if (pm) pushMap(byPluto, pm[1].toLowerCase(), s)

      const ns = normNameStrict(s.title)
      if (ns.length >= 2) {
        if (s.provRaw) pushMap(byProvCountryName, `${s.provRaw}:${s.host}:${ns}`, s)
        pushMap(byCountryName, `${s.host}:${ns}`, s)
      }
      const nl = normName(s.title)
      if (nl.length >= 3 && nl !== ns) {
        if (s.provRaw) pushMap(byProvCountryName, `${s.provRaw}:${s.host}:${nl}`, s)
      }
    }
    rebuildMerged()
  }

  function resolveXmlKey(xmlId, names, hint) {
    if (byTid.has(xmlId)) return xmlId
    if (byCid.has(xmlId)) return xmlId
    const base = xmlId.includes('@') ? xmlId.split('@')[0] : xmlId
    if (byCid.has(base)) return base

    if (hint.pack && epgMap.mjh) {
      const m = epgMap.mjh[`${hint.pack}#${xmlId}`]
      if (m) return byTid.has(m) ? m : (m.split('@')[0] && byCid.has(m.split('@')[0]) ? m.split('@')[0] : null)
    } else if (mjhShort.has(xmlId)) {
      const m = mjhShort.get(xmlId)
      if (byTid.has(m)) return m
      const mb = m.split('@')[0]
      if (byCid.has(mb)) return mb
    }

    const low = xmlId.toLowerCase()
    if (byPluto.has(low)) return byPluto.get(low)[0].tvgId || `plu:${low}`
    if (xmlId.startsWith('plu:') && byPluto.has(xmlId.slice(4))) return xmlId
    if (xmlId.startsWith('n:') && byCountryName.has(xmlId.slice(2))) return xmlId

    if (byPbs.has(xmlId.toUpperCase()) && (!hint.pack || hint.pack.startsWith('PBS/'))) {
      return byPbs.get(xmlId.toUpperCase())[0].tvgId
    }

    if (base.includes('.')) {
      const ni = normId(base)
      if (byCidNorm.has(ni)) return byCidNorm.get(ni)[0].channelId
    }

    if (hint.cc && names?.length) {
      for (const nm of names) {
        const ns = normNameStrict(nm)
        if (hint.prov && byProvCountryName.has(`${hint.prov}:${hint.cc}:${ns}`)) {
          const hit = byProvCountryName.get(`${hint.prov}:${hint.cc}:${ns}`)[0]
          return hit.tvgId || `n:${hint.cc}:${ns}`
        }
        if (byCountryName.has(`${hint.cc}:${ns}`)) {
          const hit = byCountryName.get(`${hint.cc}:${ns}`)[0]
          return hit.tvgId || `n:${hint.cc}:${ns}`
        }
        const nl = normName(nm)
        if (hint.prov && nl.length >= 3 && byProvCountryName.has(`${hint.prov}:${hint.cc}:${nl}`)) {
          const hit = byProvCountryName.get(`${hint.prov}:${hint.cc}:${nl}`)[0]
          return hit.tvgId || `n:${hint.cc}:${normNameStrict(hit.title)}`
        }
      }
    }
    return null
  }

  function rebuildMerged() {
    const nowSec = Math.floor(Date.now() / 1000)
    const minStop = nowSec - 7200
    const next = new Map()

    for (const src of sources.values()) {
      for (const [key, rows] of Object.entries(src.raw || {})) {
        let bucket = next.get(key)
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i]
          if (r[1] < minStop) continue
          if (!bucket) { bucket = new Map(); next.set(key, bucket) }
          if (!bucket.has(r[0])) bucket.set(r[0], r)
        }
      }
    }

    merged = new Map()
    for (const [key, bucket] of next.entries()) {
      merged.set(key, [...bucket.values()].sort((a, b) => a[0] - b[0]))
    }

    // Bind each stream.idx -> best available merged key
    streamKey = new Map()
    countryGuideCounts = new Map()
    scheduledStreamIdxs = []
    for (const s of streams) {
      let k = null
      if (s.tvgId && merged.has(s.tvgId)) k = s.tvgId
      else if (s.channelId && merged.has(s.channelId)) k = s.channelId
      else if (s.channelId === 'PBS.us' && s.feed && merged.has(`PBS.us@${s.feed}`)) k = `PBS.us@${s.feed}`
      else {
        const pm = s.url.match(/plu-([0-9a-f]{24})\.m3u8/i)
        if (pm && merged.has(`plu:${pm[1].toLowerCase()}`)) k = `plu:${pm[1].toLowerCase()}`
        else {
          const nk = `n:${s.host}:${normNameStrict(s.title)}`
          if (merged.has(nk)) k = nk
        }
      }
      if (k) {
        streamKey.set(s.idx, k)
        scheduledStreamIdxs.push(s.idx)
        countryGuideCounts.set(s.host, (countryGuideCounts.get(s.host) || 0) + 1)
        if (s.cross) countryGuideCounts.set(s.origin, (countryGuideCounts.get(s.origin) || 0) + 1)
      }
    }
    onChange()
  }

  // Binary search for current & next programme
  function getNowNext(stream, nowSec = Math.floor(Date.now() / 1000)) {
    if (!stream) return null
    const k = streamKey.get(stream.idx)
    if (!k) return null
    const list = merged.get(k)
    if (!list || !list.length) return null

    let lo = 0
    let hi = list.length - 1
    let idx = -1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (list[mid][0] <= nowSec) { idx = mid; lo = mid + 1 }
      else hi = mid - 1
    }

    let now = null
    let next = null
    if (idx >= 0 && list[idx][1] > nowSec) {
      now = list[idx]
      if (idx + 1 < list.length) next = list[idx + 1]
    } else if (idx + 1 < list.length) {
      next = list[idx + 1]
    }
    if (!now && !next) return null
    const dur = now ? Math.max(1, now[1] - now[0]) : 1
    const progress = now ? Math.max(0, Math.min(1, (nowSec - now[0]) / dur)) : 0
    const remMin = now ? Math.max(1, Math.ceil((now[1] - nowSec) / 60)) : 0
    return { now, next, progress, remMin, list, key: k }
  }

  function hasGuide(stream) {
    return Boolean(stream && streamKey.has(stream.idx))
  }

  function searchPrograms(tokens, nowSec = Math.floor(Date.now() / 1000), limit = 16) {
    if (!tokens.length || !merged.size) return []
    const hits = []
    const maxStart = nowSec + 24 * 3600
    // Map each merged key to its best representative stream (prefer browser-ready, highest res)
    const repByKey = new Map()
    for (const sIdx of scheduledStreamIdxs) {
      const k = streamKey.get(sIdx)
      const s = streamByIdx[sIdx]
      const prev = repByKey.get(k)
      if (!prev || (s.browserReady - prev.browserReady) || (s.res - prev.res)) repByKey.set(k, s)
    }
    for (const [k, s] of repByKey.entries()) {
      const list = merged.get(k)
      if (!list) continue
      for (let i = 0; i < list.length; i++) {
        const p = list[i]
        if (p[1] <= nowSec) continue
        if (p[0] > maxStart) break
        const hay = `${p[2]} ${p[3] || ''} ${p[5] || ''} ${p[4] || ''}`.toLowerCase()
        let ok = true
        for (let t = 0; t < tokens.length; t++) {
          if (!hay.includes(tokens[t])) { ok = false; break }
        }
        if (ok) {
          const isLive = p[0] <= nowSec && p[1] > nowSec
          hits.push({ s, p, isLive })
          break // 1 top match per channel to keep results diverse
        }
      }
      if (hits.length >= limit * 3) break
    }
    hits.sort((a, b) => (b.isLive - a.isLive) || (a.p[0] - b.p[0]) || (b.s.browserReady - a.s.browserReady))
    return hits.slice(0, limit)
  }

  // IndexedDB persistence
  function openDb() {
    if (dbPromise) return dbPromise
    dbPromise = new Promise(resolve => {
      try {
        if (typeof indexedDB === 'undefined') return resolve(null)
        const req = indexedDB.open(DB_NAME, 1)
        req.onupgradeneeded = () => {
          const db = req.result
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch { resolve(null) }
    })
    return dbPromise
  }

  async function saveSourceDb(src) {
    const db = await openDb()
    if (!db) return
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        tx.objectStore(STORE_NAME).put(src)
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      } catch { resolve() }
    })
  }

  async function deleteSourceDb(id) {
    const db = await openDb()
    if (!db) return
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        tx.objectStore(STORE_NAME).delete(id)
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      } catch { resolve() }
    })
  }

  async function clearDb() {
    const db = await openDb()
    if (!db) return
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        tx.objectStore(STORE_NAME).clear()
        tx.oncomplete = () => resolve()
        tx.onerror = () => resolve()
      } catch { resolve() }
    })
  }

  async function loadCachedDb() {
    const db = await openDb()
    if (!db) return
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly')
        const req = tx.objectStore(STORE_NAME).getAll()
        req.onsuccess = () => {
          const nowSec = Math.floor(Date.now() / 1000)
          const minStop = nowSec - 7200
          for (const src of (req.result || [])) {
            // Keep only non-expired programmes
            const fresh = {}
            let cN = 0
            let pN = 0
            for (const [k, rows] of Object.entries(src.raw || {})) {
              const kept = rows.filter(r => r[1] >= minStop)
              if (kept.length) { fresh[k] = kept; cN++; pN += kept.length }
            }
            if (pN > 0) sources.set(src.id, { ...src, channels: cN, programs: pN, raw: fresh })
          }
          resolve()
        }
        req.onerror = () => resolve()
      } catch { resolve() }
    })
  }

  function inferHintFromName(name) {
    const low = String(name || '').toLowerCase()
    const es = low.match(/epg_ripper_([a-z]{2})\d+/)
    if (es) return { cc: normCode(es[1]) }
    const mjh = String(name || '').match(/(SamsungTVPlus|PlutoTV|Plex)\/([a-z]{2})/i)
    if (mjh) return packMeta(`${mjh[1]}/${mjh[2]}`)
    return {}
  }

  async function ingestText(text, meta, persist = true) {
    const trimmed = text.replace(/^\uFEFF/, '').trimStart()
    const parsed = (trimmed.startsWith('{') || trimmed.startsWith('[')) ? parseJson(trimmed) : parseXmltv(trimmed)
    const hint = { ...inferHintFromName(meta.name || meta.url || ''), ...meta }

    const raw = {}
    let cN = 0
    let pN = 0
    let totalXmlCh = parsed.programs.size
    for (const [xmlId, rows] of parsed.programs.entries()) {
      const names = parsed.channels.get(xmlId)
      const key = resolveXmlKey(xmlId, names, hint)
      if (!key) continue
      if (!raw[key]) { raw[key] = []; cN++ }
      const seen = new Set(raw[key].map(r => r[0]))
      for (const r of rows) {
        if (!seen.has(r[0])) { raw[key].push(r); seen.add(r[0]); pN++ }
      }
    }
    const src = {
      id: meta.id || `file:${meta.name}:${Date.now()}`,
      name: meta.name || 'Imported guide',
      url: meta.url || '',
      kind: meta.kind || 'file',
      pack: meta.pack || '',
      cc: meta.cc || '',
      prov: meta.prov || '',
      at: new Date().toISOString(),
      channels: cN,
      totalChannels: totalXmlCh,
      programs: pN,
      raw
    }
    sources.set(src.id, src)
    rebuildMerged()
    if (persist && pN > 0) await saveSourceDb(src)
    return src
  }

  async function fetchPack(pack) {
    const id = `mjh:${pack}`
    const meta = packMeta(pack)
    return fetchUrl(`${MJH_BASE}/${pack}.xml.gz`, { id, name: meta.label, kind: 'mjh', pack, cc: meta.cc, prov: meta.prov })
  }

  async function fetchUrl(url, meta = {}) {
    const id = meta.id || `url:${url}`
    loadingIds.add(id)
    onChange()
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = await res.arrayBuffer()
      const text = await decodeBytes(buf)
      const src = await ingestText(text, { id, name: meta.name || url.split('/').pop() || url, url, kind: meta.kind || 'url', ...meta }, true)
      loadingIds.delete(id)
      onChange()
      return { ok: true, src }
    } catch (err) {
      loadingIds.delete(id)
      onChange()
      const msg = String(err?.message || err)
      const isCors = err instanceof TypeError || /failed to fetch|networkerror|cors/i.test(msg)
      return { ok: false, cors: isCors, error: isCors ? 'Blocked by CORS or network error (host does not send Access-Control-Allow-Origin).' : msg }
    }
  }

  async function importFiles(fileList) {
    const results = []
    for (const file of fileList) {
      if (!/\.(xml|json)(\.gz)?$/i.test(file.name)) continue
      const buf = await file.arrayBuffer()
      const text = await decodeBytes(buf)
      const src = await ingestText(text, { id: `file:${file.name}`, name: file.name, kind: 'file' }, true)
      results.push(src)
    }
    return results
  }

  async function removeSource(id) {
    sources.delete(id)
    await deleteSourceDb(id)
    rebuildMerged()
  }

  async function clearAll() {
    sources.clear()
    await clearDb()
    rebuildMerged()
  }

  function buildChannelsXml(targetStreams) {
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!-- Generated by Meridian for https://github.com/iptv-org/epg -->',
      '<channels>'
    ]
    const seen = new Set()
    const siteSet = new Set()
    let count = 0
    for (const s of targetStreams) {
      if (!s.tvgId) continue
      const entry = epgMap.best[s.tvgId] || (s.channelId && epgMap.best[s.channelId])
      if (!entry) continue
      const [si, lang, siteId, siteName] = entry
      const site = epgMap.sites[si]
      if (!site) continue
      const key = `${site}|${siteId}|${s.tvgId}`
      if (seen.has(key)) continue
      seen.add(key)
      siteSet.add(site)
      lines.push(`  <channel site="${escXml(site)}" lang="${escXml(lang)}" xmltv_id="${escXml(s.tvgId)}" site_id="${escXml(siteId)}">${escXml(siteName || s.title)}</channel>`)
      count++
    }
    lines.push('</channels>', '')
    return { xml: lines.join('\n'), count, sites: [...siteSet].sort() }
  }

  // Reminders
  function loadReminders() {
    try {
      const arr = JSON.parse(localStorage.getItem(REM_KEY) || '[]')
      const nowSec = Math.floor(Date.now() / 1000)
      for (const r of arr) {
        if (r && r.start > nowSec - 300) reminders.set(`${r.url}|${r.start}`, r)
      }
    } catch { /* ignore */ }
  }

  function saveReminders() {
    try { localStorage.setItem(REM_KEY, JSON.stringify([...reminders.values()])) } catch { /* ignore */ }
  }

  function isReminded(url, start) { return reminders.has(`${url}|${start}`) }

  function toggleReminder(stream, prog) {
    const key = `${stream.url}|${prog[0]}`
    if (reminders.has(key)) {
      reminders.delete(key)
      saveReminders()
      return false
    }
    reminders.set(key, { url: stream.url, start: prog[0], title: prog[2], chTitle: stream.title, fired: false })
    saveReminders()
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
    return true
  }

  function checkReminders() {
    const nowSec = Math.floor(Date.now() / 1000)
    let dirty = false
    for (const [k, r] of reminders.entries()) {
      if (r.start < nowSec - 600) { reminders.delete(k); dirty = true; continue }
      if (!r.fired && r.start <= nowSec + 30) {
        r.fired = true
        dirty = true
        onReminder(r)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try { new Notification(`Starting on ${r.chTitle}`, { body: r.title }) } catch { /* ignore */ }
        }
      }
    }
    if (dirty) saveReminders()
  }

  function getStats() {
    let programs = 0
    for (const list of merged.values()) programs += list.length
    return {
      sources: sources.size,
      channels: merged.size,
      streams: scheduledStreamIdxs.length,
      programs,
      loading: loadingIds.size,
      mappedTotal: Object.keys(epgMap.best || {}).length,
      sitesTotal: (epgMap.sites || []).length
    }
  }

  return {
    async init(mapData, embeddedEpgText) {
      if (mapData) epgMap = mapData
      // Build unique short-id reverse index for i.mjh.nz
      const shortCounts = new Map()
      const shortVal = new Map()
      for (const [k, v] of Object.entries(epgMap.mjh || {})) {
        const h = k.indexOf('#')
        if (h === -1) continue
        const sid = k.slice(h + 1)
        shortCounts.set(sid, (shortCounts.get(sid) || 0) + 1)
        shortVal.set(sid, v)
      }
      mjhShort = new Map()
      for (const [sid, n] of shortCounts.entries()) {
        if (n === 1) mjhShort.set(sid, shortVal.get(sid))
      }
      loadReminders()
      setInterval(checkReminders, 15000)
      if (embeddedEpgText) {
        await ingestText(embeddedEpgText, { id: 'embedded', name: 'Embedded snapshot', kind: 'embedded' }, false)
      }
      await loadCachedDb()
      rebuildMerged()
    },
    bindStreams,
    rebuildMerged,
    fetchPack,
    fetchUrl,
    importFiles,
    removeSource,
    clearAll,
    getNowNext,
    hasGuide,
    searchPrograms,
    getScheduledStreamIdxs: () => scheduledStreamIdxs,
    getCountryGuideCount: cc => countryGuideCounts.get(cc) || 0,
    getSources: () => [...sources.values()].sort((a, b) => (b.at || '').localeCompare(a.at || '')),
    getCommunityGuides: () => (epgMap.community || []).map(g => ({ ...g, loaded: sources.has(`comm:${g.id}`), loading: loadingIds.has(`comm:${g.id}`) })),
    getAllInstantPacks,
    getInstantPacksForCountry,
    getCountrySites,
    getEpgShareTagsForCountry,
    buildChannelsXml,
    getStats,
    isLoading: id => loadingIds.has(id),
    isReminded,
    toggleReminder,
    getLoadedUrls: () => [...sources.values()].map(s => s.url).filter(Boolean)
  }
}

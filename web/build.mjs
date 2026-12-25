#!/usr/bin/env node
/**
 * Builds the standalone, zero-server, offline-ready IPTV Atlas (web/index.html)
 * directly from streams/*.m3u using only Node.js built-in modules.
 *
 * Usage:
 *   node web/build.mjs                   # Offline build using streams/ + vendored assets
 *   node web/build.mjs --fetch-meta      # Refresh channel categories/languages/EPG map from iptv-org API
 *   node web/build.mjs --epg guide.xml.gz # Optionally embed a local EPG snapshot (repeatable)
 *   node web/build.mjs --out path        # Write bundle to a custom path
 */

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { parseEpgBuffer } from './epg.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const STREAMS_DIR = path.join(ROOT, 'streams')
const VENDOR_DIR = path.join(__dirname, 'vendor')
const SRC_DIR = path.join(__dirname, 'src')
const API_DIR = path.join(ROOT, '.api')

const API_BASE = 'https://iptv-org.github.io/api'
const KEEP_REGIONS = [
  'EUR',
  'EU',
  'NORD',
  'BALKAN',
  'NORAM',
  'LATAM',
  'CARIB',
  'AMER',
  'ASIA',
  'MIDEAST',
  'MENA',
  'EAS',
  'SAS',
  'SEA',
  'CAS',
  'AFR',
  'OCE'
]

// Visual/mainland anchor centroids [lon, lat] for sprawling countries with distant territories
// and territories omitted as standalone polygons in Natural Earth 50m.
const CENTROID_OVERRIDES = {
  US: [-98.5, 39.8],
  FR: [2.4, 46.6],
  RU: [92.0, 62.0],
  CA: [-98.0, 58.0],
  NO: [9.0, 61.5],
  NL: [5.3, 52.2],
  DK: [9.5, 56.1],
  UK: [-2.5, 54.4],
  ES: [-3.7, 40.3],
  PT: [-8.1, 39.6],
  CL: [-71.5, -35.6],
  ID: [114.0, -1.5],
  JP: [138.2, 36.2],
  NZ: [172.5, -41.5],
  MY: [102.2, 4.2],
  PH: [122.0, 12.2],
  GR: [22.9, 39.1],
  IT: [12.6, 42.6],
  HR: [15.9, 45.2],
  ZA: [24.8, -29.0],
  AU: [134.0, -25.5],
  BR: [-52.0, -10.5],
  IN: [79.0, 22.0],
  CN: [104.0, 35.0],
  IL: [34.85, 31.4],
  PS: [35.25, 31.95],
  CY: [33.2, 35.1],
  FJ: [178.0, -17.8],
  FM: [150.5, 6.9],
  PF: [-149.4, -17.6],
  NC: [165.6, -21.2],
  WS: [-172.1, -13.8],
  // Overseas territories not separated from parent polygon in countries-50m.json
  BQ: [-68.26, 12.17],
  GF: [-53.13, 3.93],
  GP: [-61.55, 16.26],
  MQ: [-61.02, 14.64],
  YT: [45.16, -12.83],
  // Microstates / tiny islands for crisp pin positioning
  AD: [1.52, 42.55],
  AG: [-61.8, 17.08],
  AW: [-69.97, 12.52],
  BB: [-59.54, 13.19],
  BH: [50.55, 26.07],
  BM: [-64.75, 32.3],
  CV: [-23.6, 15.1],
  CW: [-68.99, 12.17],
  DM: [-61.37, 15.41],
  FO: [-6.91, 61.89],
  GU: [144.79, 13.44],
  HK: [114.17, 22.32],
  KM: [43.33, -11.65],
  KN: [-62.78, 17.35],
  LC: [-60.98, 13.91],
  LI: [9.55, 47.17],
  MC: [7.42, 43.74],
  MO: [113.54, 22.2],
  MT: [14.43, 35.9],
  MU: [57.55, -20.28],
  MV: [73.22, 3.2],
  SG: [103.82, 1.35],
  SM: [12.46, 43.94],
  ST: [6.61, 0.25],
  SX: [-63.05, 18.04],
  VA: [12.45, 41.9],
  VC: [-61.2, 13.25],
  VG: [-64.62, 18.43],
  VI: [-64.9, 18.34]
}

function normalizeCode(code) {
  if (!code) return ''
  const up = String(code).trim().toUpperCase()
  if (up === 'GB') return 'UK'
  return up
}

function parseName(rawName) {
  let title = rawName.trim()
  const labels = []
  let quality = ''
  let codec = ''

  while (true) {
    const labelMatch = title.match(/ \[([^\]]*)\]$/)
    if (!labelMatch) break
    const parts = labelMatch[1]
      .split(';')
      .map(s => s.trim())
      .filter(Boolean)
    const known = parts.every(p => p === 'Geo-blocked' || p === 'Not 24/7')
    if (!known && labels.length === 0) break
    labels.push(...parts)
    title = title.slice(0, -labelMatch[0].length).trimEnd()
  }

  const codecMatch = title.match(/ \((HEVC|H\.?265|AV1)\)$/i)
  if (codecMatch) {
    codec = codecMatch[1].toUpperCase()
    title = title.slice(0, -codecMatch[0].length).trimEnd()
  }

  const qualMatch = title.match(/ \(([0-9]+)([pi])\)$/)
  if (qualMatch) {
    quality = qualMatch[1] + qualMatch[2]
    title = title.slice(0, -qualMatch[0].length).trimEnd()
  }

  return { title, labels, quality, codec }
}

function parseM3U(content) {
  const items = []
  const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/)
  let current = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.indexOf(',')
      const meta = commaIdx >= 0 ? line.slice(8, commaIdx) : line.slice(8)
      const rawName = commaIdx >= 0 ? line.slice(commaIdx + 1) : ''
      const idMatch = meta.match(/tvg-id="([^"]*)"/i)
      current = {
        tvgId: idMatch ? idMatch[1].trim() : '',
        rawName: rawName.trim(),
        referrer: '',
        userAgent: ''
      }
    } else if (line.startsWith('#EXTVLCOPT:') && current) {
      const opt = line.slice(11)
      const eq = opt.indexOf('=')
      if (eq > 0) {
        const key = opt.slice(0, eq).trim().toLowerCase()
        const val = opt.slice(eq + 1).trim()
        if (key === 'http-referrer') current.referrer = val
        else if (key === 'http-user-agent') current.userAgent = val
      }
    } else if (!line.startsWith('#') && current) {
      items.push({ ...current, url: line })
      current = null
    }
  }
  return items
}

async function fetchJson(name) {
  const res = await fetch(`${API_BASE}/${name}.json`)
  if (!res.ok) throw new Error(`Failed to fetch ${name}.json: HTTP ${res.status}`)
  return res.json()
}

function compactApiData({ channels, feeds, categories, countries, regions, languages }) {
  const langName = new Map(languages.map(l => [l.code, l.name]))
  const catList = categories.filter(c => c.id !== 'xxx').map(c => [c.id, c.name])
  const catIdx = new Map(catList.map((c, i) => [c[0], i]))

  const mainFeed = new Map()
  for (const fd of feeds) {
    if (fd.is_main || !mainFeed.has(fd.channel)) mainFeed.set(fd.channel, fd)
  }

  const usedLang = new Map()
  const li = code => {
    if (!usedLang.has(code)) usedLang.set(code, usedLang.size)
    return usedLang.get(code)
  }

  const chMap = new Map(channels.map(c => [c.id, c]))
  const tzCounts = new Map()
  const feedLangOverrides = {}

  for (const fd of feeds) {
    const ch = chMap.get(fd.channel)
    if (!ch) continue
    const cc = normalizeCode(ch.country)
    if (!tzCounts.has(cc)) tzCounts.set(cc, new Map())
    const m = tzCounts.get(cc)
    for (const tz of fd.timezones || []) m.set(tz, (m.get(tz) || 0) + 1)

    const mf = mainFeed.get(fd.channel)
    const fl = fd.languages || []
    const ml = mf?.languages || []
    if (fl.length && [...fl].sort().join(',') !== [...ml].sort().join(',')) {
      feedLangOverrides[`${fd.channel}@${fd.id}`] = fl.map(li)
    }
  }

  const regMap = new Map(regions.map(r => [r.code, r]))
  const cleanRegions = KEEP_REGIONS.filter(c => regMap.has(c)).map(c => {
    const r = regMap.get(c)
    return [c, r.name, r.countries.map(normalizeCode)]
  })

  const cleanCountries = {}
  for (const c of countries) {
    const cc = normalizeCode(c.code)
    let bestTz = 'UTC'
    let bestN = -1
    const m = tzCounts.get(cc)
    if (m) {
      for (const [tz, n] of m.entries()) {
        if (n > bestN) {
          bestN = n
          bestTz = tz
        }
      }
    }
    cleanCountries[cc] = [c.name, c.flag || '', bestTz]
  }

  const cleanChannels = {}
  for (const c of channels) {
    let mask = 0
    for (const cat of c.categories || []) {
      const idx = catIdx.get(cat)
      if (idx !== undefined) mask |= 1 << idx
    }
    const mf = mainFeed.get(c.id)
    const ml = (mf?.languages || []).map(li)
    const entry = [normalizeCode(c.country), mask, ml, c.is_nsfw ? 1 : 0]
    const net = c.network || ''
    const web = c.website || ''
    if (net || web) {
      entry.push(net)
      if (web) entry.push(web)
    }
    cleanChannels[c.id] = entry
  }

  const langTable = new Array(usedLang.size)
  for (const [code, idx] of usedLang.entries()) {
    langTable[idx] = [code, langName.get(code) || code]
  }

  return {
    cats: catList,
    langs: langTable,
    regs: cleanRegions,
    ctry: cleanCountries,
    ch: cleanChannels,
    fl: feedLangOverrides
  }
}

async function loadMetadata(fetchMeta) {
  const vendorMetaPath = path.join(VENDOR_DIR, 'meta.json.gz')
  if (fetchMeta) {
    console.log('Fetching latest metadata from iptv-org/api...')
    const [channels, feeds, categories, countries, regions, languages] = await Promise.all([
      fetchJson('channels'),
      fetchJson('feeds'),
      fetchJson('categories'),
      fetchJson('countries'),
      fetchJson('regions'),
      fetchJson('languages')
    ])
    const meta = compactApiData({ channels, feeds, categories, countries, regions, languages })
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(meta), 'utf8'), { level: 9 })
    fs.writeFileSync(vendorMetaPath, gz)
    console.log(`Updated ${path.relative(ROOT, vendorMetaPath)} (${(gz.length / 1024).toFixed(1)} KB)`)
    try {
      const guides = await fetchJson('guides')
      const cids = new Set()
      for (const fn of fs.readdirSync(STREAMS_DIR).filter(f => f.endsWith('.m3u'))) {
        for (const line of fs.readFileSync(path.join(STREAMS_DIR, fn), 'utf8').split(/\r?\n/)) {
          if (!line.startsWith('#EXTINF:')) continue
          const m = line.match(/tvg-id="([^"]*)"/)
          if (m && m[1]) cids.add(m[1].split('@')[0])
        }
      }
      const sitesI = makeInterner([])
      const pref = { 'i.mjh.nz': 0, 'pluto.tv': 1, 'freetv.tv': 2, 'mako.co.il': 2, '9tv.co.il': 2, 'tvpassport.com': 3, 'ontvtonight.com': 4, 'tvtv.us': 5, 'tvprofil.com': 6, 'sky.com': 7, 'canalplus.com': 8, 'mi.tv': 9, 'gatotv.com': 10, 'epgshare01.online': 11 }
      const best = {}
      const bestRank = {}
      const mjh = {}
      const mjhTot = new Map()
      const mjhMat = new Map()
      const esTags = new Set()
      for (const x of guides) {
        const site = x.site || ''
        const sid = x.site_id || ''
        const ch = x.channel || ''
        if (site === 'epgshare01.online' && sid.includes('#')) esTags.add(sid.split('#')[0])
        if (site === 'i.mjh.nz' && sid.includes('#')) {
          const p = sid.split('#')[0]
          mjhTot.set(p, (mjhTot.get(p) || 0) + 1)
          if (cids.has(ch)) mjhMat.set(p, (mjhMat.get(p) || 0) + 1)
        }
        if (!cids.has(ch)) continue
        const key = x.feed ? `${ch}@${x.feed}` : ch
        if (site === 'i.mjh.nz' && sid) mjh[sid] = key
        const r = pref[site] ?? 50
        if (!(key in bestRank) || r < bestRank[key]) {
          bestRank[key] = r
          best[key] = [sitesI.id(site), x.lang || 'en', sid, x.site_name || '']
        }
      }
      const epgMapPath = path.join(VENDOR_DIR, 'epg-map.json.gz')
      const prevCommunity = fs.existsSync(epgMapPath) ? (JSON.parse(zlib.gunzipSync(fs.readFileSync(epgMapPath))).community || []) : []
      const mapObj = {
        v: 1,
        sites: sitesI.list,
        best,
        mjh,
        mjhPacks: [...mjhTot.keys()].sort().map(p => [p, mjhTot.get(p), mjhMat.get(p) || 0]),
        community: prevCommunity,
        esTags: [...esTags].sort()
      }
      const mgz = zlib.gzipSync(Buffer.from(JSON.stringify(mapObj), 'utf8'), { level: 9 })
      fs.writeFileSync(epgMapPath, mgz)
      console.log(`Updated ${path.relative(ROOT, epgMapPath)} (${(mgz.length / 1024).toFixed(1)} KB, ${Object.keys(best).length} stream mappings)`)
    } catch (err) {
      console.warn(`Warning: failed to refresh epg-map.json.gz (${err.message})`)
    }
    return meta
  }

  const apiFiles = ['channels', 'feeds', 'categories', 'countries', 'regions', 'languages']
  if (apiFiles.every(f => fs.existsSync(path.join(API_DIR, `${f}.json`)))) {
    console.log('Using local .api/*.json metadata cache.')
    const loaded = {}
    for (const f of apiFiles) {
      loaded[f] = JSON.parse(fs.readFileSync(path.join(API_DIR, `${f}.json`), 'utf8'))
    }
    return compactApiData(loaded)
  }

  if (fs.existsSync(vendorMetaPath)) {
    const raw = zlib.gunzipSync(fs.readFileSync(vendorMetaPath))
    return JSON.parse(raw.toString('utf8'))
  }

  console.warn('Warning: No offline metadata cache found; building with stream filenames only.')
  return { cats: [], langs: [], regs: [], ctry: {}, ch: {}, fl: {} }
}

function makeInterner(initial = ['']) {
  const list = [...initial]
  const map = new Map(initial.map((v, i) => [v, i]))
  return {
    list,
    id(val) {
      const s = val || ''
      if (!map.has(s)) {
        map.set(s, list.length)
        list.push(s)
      }
      return map.get(s)
    }
  }
}

function formatBytes(n) {
  return n >= 1024 * 1024 ? `${(n / (1024 * 1024)).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`
}

async function main() {
  const args = process.argv.slice(2)
  const fetchMeta = args.includes('--fetch-meta')
  const outIdx = args.indexOf('--out')
  const outPath = outIdx >= 0 && args[outIdx + 1]
    ? path.resolve(process.cwd(), args[outIdx + 1])
    : path.join(__dirname, 'index.html')

  const epgFiles = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--epg' && args[i + 1]) epgFiles.push(path.resolve(process.cwd(), args[++i]))
    else if (args[i].startsWith('--epg=')) epgFiles.push(path.resolve(process.cwd(), args[i].slice(6)))
  }

  const meta = await loadMetadata(fetchMeta)
  const numToCode = JSON.parse(fs.readFileSync(path.join(VENDOR_DIR, 'num-to-code.json'), 'utf8'))

  const files = fs
    .readdirSync(STREAMS_DIR)
    .filter(f => f.endsWith('.m3u'))
    .sort()

  const provs = makeInterner([''])
  const refs = makeInterner([''])
  const uas = makeInterner([''])
  const nets = makeInterner([''])

  // Re-index languages to only those referenced by streams in this build
  const usedLangMap = new Map()
  const usedLangs = []
  const remapLang = origIdx => {
    const pair = meta.langs[origIdx]
    if (!pair) return -1
    if (!usedLangMap.has(origIdx)) {
      usedLangMap.set(origIdx, usedLangs.length)
      usedLangs.push(pair)
    }
    return usedLangMap.get(origIdx)
  }

  const streams = []
  const hostSet = new Set()
  const originSet = new Set()
  const xTvgByUrl = new Map()
  let crossBorderCount = 0
  let totalParsed = 0

  for (const filename of files) {
    const base = filename.slice(0, -4)
    const underscore = base.indexOf('_')
    const hostCode = normalizeCode(underscore >= 0 ? base.slice(0, underscore) : base)
    const provider = underscore >= 0 ? base.slice(underscore + 1) : ''
    const provIdx = provs.id(provider)

    const content = fs.readFileSync(path.join(STREAMS_DIR, filename), 'utf8')
    const firstLine = content.slice(0, content.indexOf('\n') === -1 ? content.length : content.indexOf('\n'))
    const xtm = firstLine.match(/x-tvg-url="([^"]+)"/i)
    if (xtm) {
      for (const u of xtm[1].split(',').map(s => s.trim()).filter(Boolean)) {
        if (!xTvgByUrl.has(u)) xTvgByUrl.set(u, new Set())
        xTvgByUrl.get(u).add(hostCode)
      }
    }
    const items = parseM3U(content)

    for (const item of items) {
      totalParsed++
      const { title, labels, quality, codec } = parseName(item.rawName)
      const tvgId = item.tvgId
      const atIdx = tvgId.indexOf('@')
      const channelId = atIdx >= 0 ? tvgId.slice(0, atIdx) : tvgId
      const chInfo = channelId ? meta.ch[channelId] : null

      const isNsfw = chInfo ? chInfo[3] === 1 : false

      let originCode = ''
      if (chInfo && chInfo[0]) {
        originCode = normalizeCode(chInfo[0])
      } else if (channelId.includes('.')) {
        originCode = normalizeCode(channelId.slice(channelId.lastIndexOf('.') + 1))
      }
      if (!originCode) originCode = hostCode

      hostSet.add(hostCode)
      originSet.add(originCode)
      if (originCode !== hostCode) crossBorderCount++

      const catMask = chInfo ? chInfo[1] : 0
      const rawLangs = (tvgId && meta.fl[tvgId]) || (chInfo ? chInfo[2] : [])
      const mappedLangs = []
      for (const li of rawLangs) {
        const ml = remapLang(li)
        if (ml >= 0 && !mappedLangs.includes(ml)) mappedLangs.push(ml)
      }
      const langPack = mappedLangs.length === 0 ? -1 : mappedLangs.length === 1 ? mappedLangs[0] : mappedLangs

      let resHeight = 0
      let interlaced = false
      if (quality) {
        resHeight = parseInt(quality, 10) || 0
        interlaced = quality.endsWith('i')
      }

      const url = item.url
      const lowerUrl = url.toLowerCase()
      const cleanPath = lowerUrl.split('?')[0].split('#')[0]
      const isHttps = lowerUrl.startsWith('https://')
      const isHttp = lowerUrl.startsWith('http://')
      const isHls = cleanPath.endsWith('.m3u8') || cleanPath.endsWith('.m3u') || lowerUrl.includes('.m3u8?')
      const isMpd = cleanPath.endsWith('.mpd')
      const isMp4 = cleanPath.endsWith('.mp4')
      const hasHeaders = Boolean(item.referrer || item.userAgent)
      const isGeo = labels.includes('Geo-blocked')
      const isNot247 = labels.includes('Not 24/7')
      const isHevc = codec === 'HEVC' || codec === 'H265' || codec === 'H.265'
      const isBrowserReady = isHttps && (isHls || isMp4) && !hasHeaders && !isHevc

      let flags = 0
      if (isGeo) flags |= 1
      if (isNot247) flags |= 2
      if (interlaced) flags |= 4
      if (isNsfw) flags |= 8
      if (hasHeaders) flags |= 16
      if (isHttp) flags |= 32
      else if (!isHttps) flags |= 64
      if (isHls) flags |= 128
      if (isMpd) flags |= 256
      if (isMp4) flags |= 512
      if (isBrowserReady) flags |= 1024
      if (isHevc) flags |= 2048

      const refIdx = refs.id(item.referrer)
      const uaIdx = uas.id(item.userAgent)
      const netIdx = chInfo && chInfo[4] ? nets.id(chInfo[4]) : 0
      const webUrl = chInfo && chInfo[5] ? chInfo[5] : ''

      // Tuple: [host, originIfDiff, title, url, tvgId, provIdx, resHeight, flags, catMask, langPack, ...optional]
      const row = [
        hostCode,
        originCode === hostCode ? '' : originCode,
        title || item.rawName,
        url,
        tvgId,
        provIdx,
        resHeight,
        flags,
        catMask,
        langPack
      ]
      if (refIdx || uaIdx || netIdx || webUrl) row.push(refIdx)
      if (uaIdx || netIdx || webUrl) row.push(uaIdx)
      if (netIdx || webUrl) row.push(netIdx)
      if (webUrl) row.push(webUrl)
      streams.push(row)
    }
  }

  // Merge country info with centroid overrides (fallback using Intl.DisplayNames if offline without meta)
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })
  const allCodes = new Set([...Object.keys(meta.ctry), ...hostSet, ...originSet, ...Object.values(numToCode)])
  const ctry = {}
  for (const code of allCodes) {
    const base = meta.ctry[code]
    let name = base ? base[0] : code
    let flag = base ? base[1] : ''
    const tz = base ? base[2] : 'UTC'
    if (!base) {
      const isoCode = code === 'UK' ? 'GB' : code
      try {
        name = regionNames.of(isoCode) || code
      } catch {
        name = code
      }
      if (/^[A-Z]{2}$/.test(isoCode)) {
        flag = String.fromCodePoint(...[...isoCode].map(ch => 0x1f1e6 + ch.charCodeAt(0) - 65))
      }
    }
    const entry = [name, flag, tz]
    if (CENTROID_OVERRIDES[code]) entry.push(CENTROID_OVERRIDES[code])
    ctry[code] = entry
  }

  const xTvg = [...xTvgByUrl.entries()].map(([u, set]) => [u, [...set].sort()])
  const payload = {
    v: 1,
    builtAt: new Date().toISOString(),
    files: files.length,
    cats: meta.cats,
    langs: usedLangs,
    provs: provs.list,
    refs: refs.list,
    uas: uas.list,
    nets: nets.list,
    regs: meta.regs,
    numToCode,
    ctry,
    xTvg,
    s: streams
  }

  // Optional embedded EPG snapshot (--epg path)
  let epgGzB64 = ''
  let epgInfo = ''
  if (epgFiles.length) {
    const mergedP = {}
    const mergedC = {}
    const srcs = []
    let progCount = 0
    for (const fp of epgFiles) {
      const buf = fs.readFileSync(fp)
      const parsed = parseEpgBuffer(buf, fp)
      let cN = 0
      let pN = 0
      for (const [id, names] of parsed.channels.entries()) {
        if (!mergedC[id] && names?.length) mergedC[id] = names
      }
      for (const [id, rows] of parsed.programs.entries()) {
        cN++
        if (!mergedP[id]) mergedP[id] = []
        const seen = new Set(mergedP[id].map(r => r[0]))
        for (const r of rows) {
          if (!seen.has(r[0])) { mergedP[id].push(r); seen.add(r[0]); pN++; progCount++ }
        }
        mergedP[id].sort((a, b) => a[0] - b[0])
      }
      srcs.push({ name: `Embedded: ${path.basename(fp)}`, channels: cN, programs: pN, at: new Date().toISOString() })
    }
    const epgObj = { v: 1, builtAt: new Date().toISOString(), sources: srcs, c: mergedC, p: mergedP }
    const epgGz = zlib.gzipSync(Buffer.from(JSON.stringify(epgObj), 'utf8'), { level: 9 })
    epgGzB64 = epgGz.toString('base64')
    epgInfo = `${Object.keys(mergedP).length} channels, ${progCount} programmes (${formatBytes(epgGz.length)} gz)`
  }

  const payloadJson = Buffer.from(JSON.stringify(payload), 'utf8')
  const payloadGz = zlib.gzipSync(payloadJson, { level: 9 })
  const topoGz = fs.readFileSync(path.join(VENDOR_DIR, 'countries-50m.json.gz'))
  const topo110Gz = fs.readFileSync(path.join(VENDOR_DIR, 'countries-110m.json.gz'))
  const epgMapPath = path.join(VENDOR_DIR, 'epg-map.json.gz')
  const epgMapGz = fs.existsSync(epgMapPath) ? fs.readFileSync(epgMapPath) : zlib.gzipSync(Buffer.from('{"v":1,"sites":[],"best":{},"mjh":{},"mjhPacks":[],"community":[],"esTags":[]}'))
  const hlsGz = fs.readFileSync(path.join(VENDOR_DIR, 'hls.min.js.gz'))

  const safeInlineJs = file =>
    fs.readFileSync(file, 'utf8').replace(/<\/(script)/gi, '<\\/$1')

  const d3Bundle = [
    safeInlineJs(path.join(VENDOR_DIR, 'd3-array.min.js')),
    safeInlineJs(path.join(VENDOR_DIR, 'd3-geo.min.js')),
    safeInlineJs(path.join(VENDOR_DIR, 'topojson-client.min.js'))
  ].join('\n;\n')

  const template = fs.readFileSync(path.join(SRC_DIR, 'template.html'), 'utf8')
  const css = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8')
  const globeJs = safeInlineJs(path.join(SRC_DIR, 'globe.js'))
  const epgJs = safeInlineJs(path.join(SRC_DIR, 'epg.js'))
  const castJs = safeInlineJs(path.join(SRC_DIR, 'cast.js'))
  const appJs = safeInlineJs(path.join(SRC_DIR, 'app.js'))

  const replacements = {
    '__INLINE_CSS__': css,
    '__D3_BUNDLE__': d3Bundle,
    '__TOPO_GZ_B64__': topoGz.toString('base64'),
    '__TOPO110_GZ_B64__': topo110Gz.toString('base64'),
    '__DATA_GZ_B64__': payloadGz.toString('base64'),
    '__EPGMAP_GZ_B64__': epgMapGz.toString('base64'),
    '__EPG_GZ_B64__': epgGzB64,
    '__HLS_GZ_B64__': hlsGz.toString('base64'),
    '__GLOBE_JS__': globeJs,
    '__EPG_JS__': epgJs,
    '__CAST_JS__': castJs,
    '__APP_JS__': appJs
  }

  let html = template
  for (const [token, value] of Object.entries(replacements)) {
    const idx = html.indexOf(token)
    if (idx === -1) throw new Error(`Missing template placeholder: ${token}`)
    html = html.slice(0, idx) + value + html.slice(idx + token.length)
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html, 'utf8')

  console.log(`Built ${path.relative(ROOT, outPath)} (${formatBytes(Buffer.byteLength(html, 'utf8'))})`)
  console.log(`  Playlists:    ${files.length}`)
  console.log(`  Streams:      ${streams.length} (parsed ${totalParsed})`)
  console.log(`  Countries:    ${hostSet.size} host / ${originSet.size} origin`)
  console.log(`  Cross-border: ${crossBorderCount}`)
  console.log(`  Providers:    ${provs.list.length - 1}`)
  console.log(`  Languages:    ${usedLangs.length}`)
  console.log(`  Data payload: ${formatBytes(payloadJson.length)} raw -> ${formatBytes(payloadGz.length)} gz`)
  console.log(`  EPG map:      ${formatBytes(epgMapGz.length)} gz`)
  if (epgInfo) console.log(`  Embedded EPG: ${epgInfo}`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})

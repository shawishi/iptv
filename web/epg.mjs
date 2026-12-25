#!/usr/bin/env node
/**
 * Zero-dependency EPG helper for Meridian (Node.js 18+).
 *
 * Fetches XMLTV/JSON TV guides server-side (bypassing browser CORS limits),
 * compacts them against streams/*.m3u, and writes web/epg.json.gz (which you can
 * drop directly onto web/index.html or embed with --embed / web/build.mjs --epg).
 *
 * Also exports custom channels.xml files for https://github.com/iptv-org/epg.
 *
 * Examples:
 *   node web/epg.mjs --guides --embed                 # Official iptv-org/epg GUIDES.md hosts
 *   node web/epg.mjs --countries=il,us,uk --embed     # epgshare01 + i.mjh.nz for chosen countries
 *   node web/epg.mjs --packs=SamsungTVPlus/us,PBS/all # Specific i.mjh.nz packs
 *   node web/epg.mjs --file=guide.xml.gz --embed      # Import output of iptv-org/epg grab
 *   node web/epg.mjs --url=https://.../guide.xml.gz   # Fetch any XMLTV/JSON URL
 *   node web/epg.mjs channels --countries=il --out channels.xml
 */

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const STREAMS_DIR = path.join(ROOT, 'streams')
const VENDOR_DIR = path.join(__dirname, 'vendor')
const MJH_BASE = 'https://raw.githubusercontent.com/matthuisman/i.mjh.nz/master'
const EPGSHARE_BASE = 'https://epgshare01.online/epgshare01'

function normalizeCode(c) {
  const u = String(c || '').trim().toUpperCase()
  return u === 'GB' ? 'UK' : u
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
    if (e.startsWith('#x') || e.startsWith('#X')) return String.fromCodePoint(parseInt(e.slice(2), 16) || 32)
    return String.fromCodePoint(parseInt(e.slice(1), 10) || 32)
  })
}

function parseXmltvDate(str) {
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

function formatEpisode(raw, sys) {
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
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)
  const m = attrs.match(re)
  return m ? decodeXml(m[1] ?? m[2] ?? '') : ''
}

export function parseXmltv(xml, opts = {}) {
  const nowSec = Math.floor(Date.now() / 1000)
  const minStop = opts.minStop ?? nowSec - 7200
  const maxStart = opts.maxStart ?? nowSec + 72 * 3600
  const channels = new Map() // id -> { names: [] }
  const programs = new Map() // id -> Array<[start, stop, title, sub, desc, cat, ep]>

  // 1. Scan <channel ...>...</channel>
  let pos = 0
  while (true) {
    const s = xml.indexOf('<channel ', pos)
    if (s === -1) break
    const gt = xml.indexOf('>', s + 9)
    if (gt === -1) break
    const selfClose = xml[gt - 1] === '/'
    const end = selfClose ? gt + 1 : xml.indexOf('</channel>', gt + 1)
    if (end === -1) break
    const id = attrVal(xml.slice(s + 9, gt), 'id')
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

  // 2. Scan <programme ...>...</programme>
  pos = 0
  while (true) {
    const s = xml.indexOf('<programme ', pos)
    if (s === -1) break
    const gt = xml.indexOf('>', s + 11)
    if (gt === -1) break
    const end = xml.indexOf('</programme>', gt + 1)
    if (end === -1) break
    const attrs = xml.slice(s + 11, gt)
    const ch = attrVal(attrs, 'channel')
    const start = parseXmltvDate(attrVal(attrs, 'start'))
    let stop = parseXmltvDate(attrVal(attrs, 'stop'))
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
    const ep = epTag ? formatEpisode(epTag.val, attrVal(epTag.attrs, 'system')) : ''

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

export function parseEpgBuffer(buf, filename = '') {
  const isGz = filename.endsWith('.gz') || (buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b)
  const raw = isGz ? zlib.gunzipSync(buf) : buf
  const text = raw.toString('utf8').replace(/^\uFEFF/, '').trimStart()
  if (text.startsWith('{') || text.startsWith('[')) {
    const obj = JSON.parse(text)
    if (obj && obj.v === 1 && obj.p && typeof obj.p === 'object') {
      const channels = new Map(Object.entries(obj.c || {}))
      const programs = new Map(Object.entries(obj.p))
      return { channels, programs }
    }
    const channels = new Map()
    const programs = new Map()
    const list = Array.isArray(obj) ? obj : (obj.programs || obj.programmes || [])
    for (const ch of (obj.channels || [])) {
      const id = ch.xmltv_id || ch.id || ch.site_id
      const nm = ch.display_name || ch.name || (Array.isArray(ch.displayName) ? ch.displayName.map(x => x.value || x) : [])
      if (id) channels.set(id, Array.isArray(nm) ? nm : nm ? [String(nm)] : [])
    }
    const pickTxt = v => (Array.isArray(v) ? (v[0]?.value || v[0] || '') : (v?.value || v || ''))
    const nowSec = Math.floor(Date.now() / 1000)
    for (const p of list) {
      const ch = p.channel || p.xmltv_id || ''
      const start = parseXmltvDate(p.start)
      let stop = parseXmltvDate(p.stop || p.end)
      const title = pickTxt(p.title)
      if (!ch || !start || !title) continue
      if (!stop || stop <= start) stop = start + 1800
      if (stop < nowSec - 7200 || start > nowSec + 72 * 3600) continue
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
  return parseXmltv(text)
}

function loadStreamIndex() {
  const byTid = new Set()
  const byCid = new Set()
  const byCidNorm = new Map()
  const byCountry = new Map()
  const byPluto = new Map()
  const byPbs = new Map()
  const byCountryName = new Map() // "CC:normTitle" -> streamId/titleKey

  const normId = id => id.toLowerCase().replace(/\.(f?hd|sd|uhd|4k)(?=\.[a-z]{2}$)/g, '').replace(/[^a-z0-9.]/g, '')
  const normName = s => s.toLowerCase().replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/[^a-z0-9\u00c0-\u024f\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u3040-\u9fff]+/g, '')

  for (const fn of fs.readdirSync(STREAMS_DIR).filter(f => f.endsWith('.m3u')).sort()) {
    const base = fn.slice(0, -4)
    const cc = normalizeCode(base.split('_')[0])
    const lines = fs.readFileSync(path.join(STREAMS_DIR, fn), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)
    let cur = null
    for (const raw of lines) {
      const line = raw.trim()
      if (!line) continue
      if (line.startsWith('#EXTINF:')) {
        const ci = line.indexOf(',')
        const meta = ci >= 0 ? line.slice(8, ci) : line.slice(8)
        const name = (ci >= 0 ? line.slice(ci + 1) : '').replace(/ \[[^\]]*\]$/g, '').replace(/ \((?:HEVC|H\.?265|AV1)\)$/i, '').replace(/ \(\d+[pi]\)$/, '').trim()
        const m = meta.match(/tvg-id="([^"]*)"/i)
        cur = { tid: m ? m[1].trim() : '', name, cc }
      } else if (!line.startsWith('#') && cur) {
        const { tid, name } = cur
        if (tid) {
          byTid.add(tid)
          const [cid, feed] = tid.split('@')
          if (cid) {
            byCid.add(cid)
            byCidNorm.set(normId(cid), cid)
          }
          if (cid === 'PBS.us' && feed) byPbs.set(feed.toUpperCase(), tid)
          if (!byCountry.has(cc)) byCountry.set(cc, new Map())
          byCountry.get(cc).set(tid, name)
        }
        const pm = line.match(/plu-([0-9a-f]{24})\.m3u8/i)
        if (pm) byPluto.set(pm[1].toLowerCase(), tid || `plu:${pm[1].toLowerCase()}`)
        const nn = normName(name)
        if (nn.length >= 2) {
          const key = `${cc}:${nn}`
          if (!byCountryName.has(key)) byCountryName.set(key, tid || `n:${cc}:${nn}`)
        }
        cur = null
      }
    }
  }
  return { byTid, byCid, byCidNorm, byCountry, byPluto, byPbs, byCountryName, normId, normName }
}

function resolveChannelId(xmlId, names, hint, idx, epgMap) {
  if (idx.byTid.has(xmlId)) return xmlId
  const baseCid = xmlId.split('@')[0]
  if (idx.byCid.has(xmlId)) return xmlId
  if (idx.byCid.has(baseCid)) return baseCid

  if (hint.pack && epgMap.mjh) {
    const mapped = epgMap.mjh[`${hint.pack}#${xmlId}`]
    if (mapped) return mapped
  }
  const low = xmlId.toLowerCase()
  if (idx.byPluto.has(low)) return idx.byPluto.get(low)
  if (idx.byPbs.has(xmlId.toUpperCase()) && (!hint.pack || hint.pack.startsWith('PBS/'))) {
    return idx.byPbs.get(xmlId.toUpperCase())
  }
  if (baseCid.includes('.')) {
    const ni = idx.normId(baseCid)
    if (idx.byCidNorm.has(ni)) return idx.byCidNorm.get(ni)
  }
  if (hint.cc && names?.length) {
    for (const nm of names) {
      const nn = idx.normName(nm)
      const hit = idx.byCountryName.get(`${hint.cc}:${nn}`)
      if (hit) return hit
    }
  }
  return null
}

function inferHintFromPack(pack) {
  if (pack.startsWith('PBS/') || pack.startsWith('Roku/') || pack.startsWith('MeTV/') || pack.startsWith('hgtv_go/')) return { pack, cc: 'US' }
  if (pack.startsWith('au/') || pack.startsWith('Binge/') || pack.startsWith('Foxtel/') || pack.startsWith('Kayo/') || pack.startsWith('Flash/')) return { pack, cc: 'AU' }
  if (pack.startsWith('nz/') || pack.startsWith('SkyGo/') || pack.startsWith('SkySportNow/')) return { pack, cc: 'NZ' }
  if (pack.startsWith('DStv/')) return { pack, cc: 'ZA' }
  if (pack.startsWith('Singtel/')) return { pack, cc: 'SG' }
  const m = pack.match(/\/([a-z]{2})$/i)
  return { pack, cc: m ? normalizeCode(m[1]) : '' }
}

function getPacksForCountry(cc, epgMap) {
  const iso = cc === 'UK' ? 'gb' : cc.toLowerCase()
  const packs = []
  for (const [p] of epgMap.mjhPacks || []) {
    if (p.endsWith(`/${iso}`)) packs.push(p)
    else if (cc === 'US' && (p === 'PBS/all' || p === 'Roku/all')) packs.push(p)
    else if (cc === 'AU' && (p === 'au/Sydney/epg' || p === 'au/Melbourne/epg')) packs.push(p)
    else if (cc === 'NZ' && p === 'nz/epg') packs.push(p)
    else if (cc === 'ZA' && p === 'DStv/za') packs.push(p)
    else if (cc === 'SG' && p === 'Singtel/epg') packs.push(p)
  }
  return packs
}

function getEpgShareTagsForCountry(cc, epgMap) {
  const prefix = cc.toUpperCase()
  return (epgMap.esTags || []).filter(t => new RegExp(`^${prefix}\\d+$`).test(t))
}

function runChannelsCommand(args, epgMap, idx) {
  const cArg = args.find(a => a.startsWith('--countries='))
  const outArg = args.find(a => a.startsWith('--out='))
  const outIdx = args.indexOf('--out')
  const outPath = outArg ? outArg.slice(6) : (outIdx >= 0 && args[outIdx + 1] ? args[outIdx + 1] : 'channels.xml')
  const filterCCs = cArg ? new Set(cArg.slice(12).split(',').map(normalizeCode).filter(Boolean)) : null

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- Generated by Meridian for https://github.com/iptv-org/epg -->',
    '<channels>'
  ]
  const seen = new Set()
  let count = 0
  const siteSet = new Set()

  for (const [cc, map] of [...idx.byCountry.entries()].sort()) {
    if (filterCCs && !filterCCs.has(cc)) continue
    for (const [tid, name] of map.entries()) {
      const entry = epgMap.best[tid] || epgMap.best[tid.split('@')[0]]
      if (!entry) continue
      const [si, lang, siteId, siteName] = entry
      const site = epgMap.sites[si]
      const dedup = `${site}|${siteId}|${tid}`
      if (seen.has(dedup)) continue
      seen.add(dedup)
      siteSet.add(site)
      lines.push(`  <channel site="${escXml(site)}" lang="${escXml(lang)}" xmltv_id="${escXml(tid)}" site_id="${escXml(siteId)}">${escXml(siteName || name)}</channel>`)
      count++
    }
  }
  lines.push('</channels>', '')
  fs.writeFileSync(path.resolve(process.cwd(), outPath), lines.join('\n'), 'utf8')
  console.log(`Wrote ${outPath} with ${count} channels across ${siteSet.size} iptv-org/epg sites.`)
  console.log(`Next, run inside iptv-org/epg:`)
  console.log(`  npm run grab --- --channels="${path.resolve(process.cwd(), outPath)}" --gzip --days=2`)
}

async function main() {
  const args = process.argv.slice(2)
  const epgMap = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(VENDOR_DIR, 'epg-map.json.gz'))).toString('utf8'))
  const idx = loadStreamIndex()

  if (args[0] === 'channels') {
    runChannelsCommand(args.slice(1), epgMap, idx)
    return
  }

  const jobs = []
  const wantGuides = args.includes('--guides')
  const wantEmbed = args.includes('--embed')
  const keepUnmatched = args.includes('--keep-unmatched')
  const outArg = args.find(a => a.startsWith('--out='))
  const outPath = path.resolve(process.cwd(), outArg ? outArg.slice(6) : 'web/epg.json.gz')

  if (wantGuides) {
    for (const g of epgMap.community || []) {
      jobs.push({ name: g.name, url: g.url, hint: { cc: g.id === 'kanya-us' ? 'US' : g.id === 'kanya-ke' ? 'KE' : '' } })
    }
  }
  for (const a of args) {
    if (a.startsWith('--countries=')) {
      const ccs = a.slice(12).split(',').map(normalizeCode).filter(Boolean)
      for (const cc of ccs) {
        for (const tag of getEpgShareTagsForCountry(cc, epgMap)) {
          jobs.push({ name: `epgshare01:${tag}`, url: `${EPGSHARE_BASE}/epg_ripper_${tag}.xml.gz`, hint: { cc } })
        }
        for (const pack of getPacksForCountry(cc, epgMap)) {
          jobs.push({ name: `i.mjh.nz:${pack}`, url: `${MJH_BASE}/${pack}.xml.gz`, hint: inferHintFromPack(pack) })
        }
      }
    } else if (a.startsWith('--packs=')) {
      for (const pack of a.slice(8).split(',').map(s => s.trim()).filter(Boolean)) {
        jobs.push({ name: `i.mjh.nz:${pack}`, url: `${MJH_BASE}/${pack}.xml.gz`, hint: inferHintFromPack(pack) })
      }
    } else if (a.startsWith('--url=')) {
      const url = a.slice(6).trim()
      if (url) jobs.push({ name: url.split('/').pop() || url, url, hint: {} })
    } else if (a.startsWith('--file=')) {
      const fp = path.resolve(process.cwd(), a.slice(7).trim())
      jobs.push({ name: path.basename(fp), file: fp, hint: {} })
    }
  }

  if (!jobs.length) {
    console.log('Usage:')
    console.log('  node web/epg.mjs --guides [--embed]')
    console.log('  node web/epg.mjs --countries=il,us,uk [--embed]')
    console.log('  node web/epg.mjs --packs=SamsungTVPlus/us,PlutoTV/us [--embed]')
    console.log('  node web/epg.mjs --file=guide.xml.gz [--embed]')
    console.log('  node web/epg.mjs --url=https://example.com/guide.xml.gz [--embed]')
    console.log('  node web/epg.mjs channels [--countries=il,uk] [--out=channels.xml]')
    return
  }

  const merged = new Map() // resolvedKey -> Map<start, row>
  const sources = []
  let totalProgs = 0

  for (const job of jobs) {
    try {
      process.stdout.write(`Loading ${job.name}... `)
      let buf
      if (job.file) {
        buf = fs.readFileSync(job.file)
      } else {
        const res = await fetch(job.url, { headers: { 'User-Agent': 'Meridian-IPTV-Atlas/1.0' } })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        buf = Buffer.from(await res.arrayBuffer())
      }
      const parsed = parseEpgBuffer(buf, job.file || job.url)
      let matchedCh = 0
      let matchedP = 0
      for (const [xmlId, rows] of parsed.programs.entries()) {
        const names = parsed.channels.get(xmlId)
        const key = resolveChannelId(xmlId, names, job.hint, idx, epgMap) || (keepUnmatched ? xmlId : null)
        if (!key) continue
        matchedCh++
        let bucket = merged.get(key)
        if (!bucket) { bucket = new Map(); merged.set(key, bucket) }
        for (const r of rows) {
          if (!bucket.has(r[0])) {
            bucket.set(r[0], r)
            matchedP++
            totalProgs++
          }
        }
      }
      sources.push({ name: job.name, url: job.url || '', channels: matchedCh, programs: matchedP, at: new Date().toISOString() })
      console.log(`${matchedCh} channels, ${matchedP} programmes`)
    } catch (err) {
      console.log(`skipped (${err.message})`)
    }
  }

  const pObj = {}
  for (const [key, bucket] of merged.entries()) {
    pObj[key] = [...bucket.values()].sort((a, b) => a[0] - b[0])
  }
  const out = { v: 1, builtAt: new Date().toISOString(), sources, p: pObj }
  const raw = Buffer.from(JSON.stringify(out), 'utf8')
  const gz = zlib.gzipSync(raw, { level: 9 })
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, gz)
  console.log(`\nWrote ${path.relative(ROOT, outPath)}: ${merged.size} channels, ${totalProgs} programmes (${(gz.length / 1024).toFixed(1)} KB gz)`)

  if (wantEmbed) {
    execFileSync(process.execPath, [path.join(__dirname, 'build.mjs'), '--epg', outPath], { stdio: 'inherit' })
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err); process.exit(1) })
}

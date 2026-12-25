#!/usr/bin/env node
/**
 * Meridian Local DLNA / UPnP Cast Bridge (zero external dependencies, Node.js 18+)
 *
 * Discovers DLNA / UPnP MediaRenderer TVs on your Wi-Fi (Samsung Tizen/Orsay,
 * LG webOS, Sony Bravia, Kodi, etc.) and lets Meridian cast live IPTV streams
 * directly to older TVs that lack Google Cast.
 *
 * Also serves web/index.html over your LAN (http://<lan-ip>:4174) so phones on
 * the same Wi-Fi can control old TVs without HTTPS mixed-content blocks, and
 * provides an HLS/HTTP stream relay so old TVs with expired TLS certificates or
 * custom-header streams play cleanly.
 *
 * Usage:
 *   npm run cast:dlna
 *   node web/dlna.mjs --port=4174 [--host=192.168.1.42]
 */

import dgram from 'node:dgram'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const INDEX_HTML_PATH = path.join(__dirname, 'index.html')

const SSDP_ADDR = '239.255.255.250'
const SSDP_PORT = 1900
const SSDP_TARGETS = [
  'urn:schemas-upnp-org:service:AVTransport:1',
  'urn:schemas-upnp-org:device:MediaRenderer:1',
  'ssdp:all'
]
const DLNA_FEATURES = 'DLNA.ORG_OP=01;DLNA.ORG_CI=0;DLNA.ORG_FLAGS=01700000000000000000000000000000'

export function xmlEscape(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function xmlUnescape(str) {
  return String(str ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

function xmlTagText(xml, tag) {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tag}>`, 'i')
  const m = xml.match(re)
  return m ? xmlUnescape(m[1].trim()) : ''
}

export function parseSsdpResponse(raw) {
  const text = String(raw || '')
  const lines = text.split(/\r?\n/)
  const headers = {}
  for (let i = 1; i < lines.length; i++) {
    const idx = lines[i].indexOf(':')
    if (idx <= 0) continue
    const k = lines[i].slice(0, idx).trim().toLowerCase()
    const v = lines[i].slice(idx + 1).trim()
    if (k && v) headers[k] = v
  }
  return headers
}

export function parseDeviceXml(xml, locationUrl) {
  if (!xml || !locationUrl) return null
  const urlBase = xmlTagText(xml, 'URLBase') || locationUrl
  const resolveRel = rel => {
    if (!rel) return ''
    try { return new URL(rel, urlBase).href } catch { return '' }
  }

  let avTransportUrl = ''
  let avTransportType = ''
  let renderingControlUrl = ''
  let renderingControlType = ''

  const svcRe = /<(?:[a-zA-Z0-9_-]+:)?service\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?service>/gi
  let m
  while ((m = svcRe.exec(xml)) !== null) {
    const block = m[1]
    const sType = xmlTagText(block, 'serviceType')
    const ctrl = resolveRel(xmlTagText(block, 'controlURL'))
    if (!sType || !ctrl) continue
    if (!avTransportUrl && /urn:schemas-upnp-org:service:AVTransport:/i.test(sType)) {
      avTransportUrl = ctrl
      avTransportType = sType
    } else if (!renderingControlUrl && /urn:schemas-upnp-org:service:RenderingControl:/i.test(sType)) {
      renderingControlUrl = ctrl
      renderingControlType = sType
    }
  }

  if (!avTransportUrl) return null

  const friendlyName = xmlTagText(xml, 'friendlyName') || xmlTagText(xml, 'modelName') || 'DLNA TV'
  const manufacturer = xmlTagText(xml, 'manufacturer') || ''
  const model = xmlTagText(xml, 'modelName') || ''
  const udn = xmlTagText(xml, 'UDN') || locationUrl
  let ip = ''
  try { ip = new URL(locationUrl).hostname } catch { /* ignore */ }
  const id = crypto.createHash('sha1').update(udn).digest('hex').slice(0, 12)

  return {
    id,
    name: friendlyName,
    manufacturer,
    model,
    ip,
    location: locationUrl,
    avTransportUrl,
    avTransportType: avTransportType || 'urn:schemas-upnp-org:service:AVTransport:1',
    renderingControlUrl,
    renderingControlType: renderingControlType || 'urn:schemas-upnp-org:service:RenderingControl:1',
    hasVolume: Boolean(renderingControlUrl),
    lastSeen: Date.now()
  }
}

export function buildDidlLite({ uri, title, contentType }) {
  const mime = contentType || 'application/x-mpegurl'
  const safeTitle = xmlEscape(title || 'Live TV')
  const safeUri = xmlEscape(uri)
  return (
    `<DIDL-Lite xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/" ` +
    `xmlns:dc="http://purl.org/dc/elements/1.1/" ` +
    `xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" ` +
    `xmlns:dlna="urn:schemas-dlna-org:metadata-1-0/">` +
    `<item id="0" parentID="-1" restricted="1">` +
    `<dc:title>${safeTitle}</dc:title>` +
    `<upnp:class>object.item.videoItem.videoBroadcast</upnp:class>` +
    `<res protocolInfo="http-get:*:${xmlEscape(mime)}:${DLNA_FEATURES}">${safeUri}</res>` +
    `</item>` +
    `</DIDL-Lite>`
  )
}

export function isBlockedProxyHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!h || h === 'localhost' || h.endsWith('.local') || h === '0.0.0.0') return true
  if (h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a === 127 || a === 10 || a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
  }
  return false
}

export function rewriteM3u8(playlistText, baseUrl, proxyOrigin, extraParams = {}) {
  const makeProxyUrl = rawUri => {
    let abs
    try { abs = new URL(rawUri, baseUrl).href } catch { return rawUri }
    if (!/^https?:\/\//i.test(abs)) return rawUri
    const u = new URL('/stream', proxyOrigin)
    u.searchParams.set('url', abs)
    if (extraParams.ua) u.searchParams.set('ua', extraParams.ua)
    if (extraParams.ref) u.searchParams.set('ref', extraParams.ref)
    return u.href
  }

  return String(playlistText || '')
    .split(/\r?\n/)
    .map(line => {
      const trimmed = line.trim()
      if (!trimmed) return line
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_m, inner) => `URI="${makeProxyUrl(inner)}"`)
      }
      return makeProxyUrl(trimmed)
    })
    .join('\n')
}

export function detectLanIp() {
  const ifaces = os.networkInterfaces()
  const candidates = []
  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs) continue
    const virt = /^(docker|br-|veth|virbr|lo|tailscale|wg|tun|tap)/i.test(name)
    for (const a of addrs) {
      if (a.family !== 'IPv4' || a.internal) continue
      const score = (virt ? 10 : 0) + (a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : 2)
      candidates.push({ ip: a.address, score })
    }
  }
  candidates.sort((a, b) => a.score - b.score)
  return candidates[0]?.ip || '127.0.0.1'
}

export async function soapCall(controlUrl, serviceType, action, innerXml) {
  const body =
    `<?xml version="1.0" encoding="utf-8"?>` +
    `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">` +
    `<s:Body><u:${action} xmlns:u="${serviceType}">${innerXml}</u:${action}></s:Body>` +
    `</s:Envelope>`
  const res = await fetch(controlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset="utf-8"',
      'SOAPACTION': `"${serviceType}#${action}"`
    },
    body,
    signal: AbortSignal.timeout(6000)
  })
  const text = await res.text()
  if (!res.ok) {
    const code = xmlTagText(text, 'errorCode')
    const desc = xmlTagText(text, 'errorDescription')
    throw new Error(`UPnP ${action} failed (HTTP ${res.status}${code ? `, UPnP ${code} ${desc}` : ''})`)
  }
  return text
}

export function createDlnaManager({ lanIp, port }) {
  const devices = new Map()
  let scanning = null

  async function inspectLocation(locationUrl) {
    if (!locationUrl || !/^https?:\/\//i.test(locationUrl)) return null
    try {
      const res = await fetch(locationUrl, { signal: AbortSignal.timeout(3500) })
      if (!res.ok) return null
      const xml = await res.text()
      const dev = parseDeviceXml(xml, locationUrl)
      if (dev) devices.set(dev.id, dev)
      return dev
    } catch {
      return null
    }
  }

  async function discover(timeoutMs = 2400) {
    if (scanning) return scanning
    scanning = new Promise(resolve => {
      const locations = new Set()
      const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true })
      const done = async () => {
        try { sock.close() } catch { /* ignore */ }
        await Promise.all([...locations].map(inspectLocation))
        scanning = null
        resolve(listDevices())
      }

      sock.on('error', () => done())
      sock.on('message', msg => {
        const hdr = parseSsdpResponse(msg.toString('utf8'))
        if (hdr.location) locations.add(hdr.location)
      })

      sock.bind(0, () => {
        try { sock.setMulticastTTL(2) } catch { /* ignore */ }
        for (const st of SSDP_TARGETS) {
          const pkt = Buffer.from(
            `M-SEARCH * HTTP/1.1\r\n` +
            `HOST: ${SSDP_ADDR}:${SSDP_PORT}\r\n` +
            `MAN: "ssdp:discover"\r\n` +
            `MX: 2\r\n` +
            `ST: ${st}\r\n\r\n`
          )
          sock.send(pkt, 0, pkt.length, SSDP_PORT, SSDP_ADDR, () => {})
        }
        setTimeout(done, timeoutMs)
      })
    })
    return scanning
  }

  async function probeManual(input) {
    const raw = String(input || '').trim()
    if (!raw) throw new Error('Enter a TV IP address or UPnP description URL.')
    if (/^https?:\/\//i.test(raw)) {
      const dev = await inspectLocation(raw)
      if (!dev) throw new Error('No UPnP AVTransport MediaRenderer found at that URL.')
      return dev
    }
    const ip = raw.replace(/^https?:\/\//i, '').split('/')[0]
    const candidates = [
      `http://${ip}:7676/smp_2_`,
      `http://${ip}:7676/smp_15_`,
      `http://${ip}:9197/dmr`,
      `http://${ip}:52235/dmr/SamsungMRDesc.xml`,
      `http://${ip}:52323/dmr.xml`,
      `http://${ip}:49152/description.xml`,
      `http://${ip}:8060/`,
      `http://${ip}:1900/description.xml`
    ]
    const found = (await Promise.all(candidates.map(inspectLocation))).find(Boolean)
    if (!found) throw new Error(`Could not find a DLNA MediaRenderer at ${ip}. Ensure the TV is on and on the same Wi-Fi.`)
    return found
  }

  function listDevices() {
    return [...devices.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(d => ({
        id: d.id,
        name: d.name,
        manufacturer: d.manufacturer,
        model: d.model,
        ip: d.ip,
        hasVolume: d.hasVolume
      }))
  }

  function getDevice(id) {
    return devices.get(id) || null
  }

  async function load(deviceId, { url, title, contentType, proxy = true, ua = '', ref = '' }) {
    const dev = getDevice(deviceId)
    if (!dev) throw new Error('DLNA TV not found. Click Rescan and try again.')
    if (!url || !/^https?:\/\//i.test(url)) throw new Error('Only HTTP/HTTPS streams can be cast over DLNA.')

    let targetUri = url
    const needsProxy = Boolean(proxy || ua || ref)
    if (needsProxy) {
      const pu = new URL(`http://${lanIp}:${port}/stream`)
      pu.searchParams.set('url', url)
      if (ua) pu.searchParams.set('ua', ua)
      if (ref) pu.searchParams.set('ref', ref)
      targetUri = pu.href
    }

    const mime = contentType || (/\.mpd(\?|$)/i.test(url) ? 'application/dash+xml' : /\.(mp4|m4v)(\?|$)/i.test(url) ? 'video/mp4' : 'application/x-mpegurl')
    const didl = buildDidlLite({ uri: targetUri, title, contentType: mime })

    // Many older Samsung Tizen/Orsay TVs require Stop before SetAVTransportURI
    try {
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'Stop', '<InstanceID>0</InstanceID>')
    } catch { /* ignore */ }

    const setUriInner = meta =>
      `<InstanceID>0</InstanceID>` +
      `<CurrentURI>${xmlEscape(targetUri)}</CurrentURI>` +
      `<CurrentURIMetaData>${xmlEscape(meta)}</CurrentURIMetaData>`

    try {
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'SetAVTransportURI', setUriInner(didl))
    } catch {
      // Fallback for ultra-strict older renderers that reject DIDL metadata
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'SetAVTransportURI', setUriInner(''))
    }

    await soapCall(dev.avTransportUrl, dev.avTransportType, 'Play', '<InstanceID>0</InstanceID><Speed>1</Speed>')
    return { ok: true, deviceName: dev.name, proxied: needsProxy }
  }

  async function control(deviceId, action, value) {
    const dev = getDevice(deviceId)
    if (!dev) throw new Error('DLNA TV not found.')
    if (action === 'play') {
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'Play', '<InstanceID>0</InstanceID><Speed>1</Speed>')
    } else if (action === 'pause') {
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'Pause', '<InstanceID>0</InstanceID>')
    } else if (action === 'stop') {
      await soapCall(dev.avTransportUrl, dev.avTransportType, 'Stop', '<InstanceID>0</InstanceID>')
    } else if (action === 'volume') {
      if (!dev.renderingControlUrl) throw new Error('TV does not expose UPnP volume control.')
      const vol = Math.max(0, Math.min(100, Math.round(Number(value))))
      await soapCall(dev.renderingControlUrl, dev.renderingControlType, 'SetVolume', `<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredVolume>${vol}</DesiredVolume>`)
    } else if (action === 'mute') {
      if (!dev.renderingControlUrl) throw new Error('TV does not expose UPnP mute control.')
      const mute = value ? 1 : 0
      await soapCall(dev.renderingControlUrl, dev.renderingControlType, 'SetMute', `<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredMute>${mute}</DesiredMute>`)
    } else {
      throw new Error(`Unknown DLNA action: ${action}`)
    }
    return { ok: true }
  }

  async function status(deviceId) {
    const dev = getDevice(deviceId)
    if (!dev) throw new Error('DLNA TV not found.')
    const out = { ok: true, transportState: 'STOPPED', volume: 50, muted: false }
    try {
      const ti = await soapCall(dev.avTransportUrl, dev.avTransportType, 'GetTransportInfo', '<InstanceID>0</InstanceID>')
      out.transportState = xmlTagText(ti, 'CurrentTransportState') || 'STOPPED'
    } catch { /* ignore */ }
    if (dev.renderingControlUrl) {
      try {
        const vr = await soapCall(dev.renderingControlUrl, dev.renderingControlType, 'GetVolume', '<InstanceID>0</InstanceID><Channel>Master</Channel>')
        const v = Number(xmlTagText(vr, 'CurrentVolume'))
        if (Number.isFinite(v)) out.volume = v
      } catch { /* ignore */ }
      try {
        const mr = await soapCall(dev.renderingControlUrl, dev.renderingControlType, 'GetMute', '<InstanceID>0</InstanceID><Channel>Master</Channel>')
        const mv = xmlTagText(mr, 'CurrentMute').toLowerCase()
        out.muted = mv === '1' || mv === 'true'
      } catch { /* ignore */ }
    }
    return out
  }

  return { discover, probeManual, listDevices, getDevice, load, control, status }
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', c => {
      total += c.length
      if (total > maxBytes) { reject(new Error('Body too large')); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch (err) { reject(err) }
    })
    req.on('error', reject)
  })
}

export function createBridgeServer({ port = 4174, lanIp = detectLanIp(), indexHtmlPath = INDEX_HTML_PATH } = {}) {
  const dlna = createDlnaManager({ lanIp, port })
  const lanUrl = `http://${lanIp}:${port}`

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Private-Network': 'true'
  }

  const sendJson = (res, statusCode, payload) => {
    const body = JSON.stringify(payload)
    res.writeHead(statusCode, { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(body)
  }

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || `${lanIp}:${port}`}`)
    const pathname = reqUrl.pathname

    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders)
      res.end()
      return
    }

    try {
      if (pathname === '/api/dlna/health' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, name: 'meridian-dlna-bridge', version: 1, lanUrl, deviceCount: dlna.listDevices().length })
        return
      }

      if (pathname === '/api/dlna/devices' && req.method === 'GET') {
        const rescan = reqUrl.searchParams.get('rescan') === '1'
        const list = rescan || !dlna.listDevices().length ? await dlna.discover() : dlna.listDevices()
        sendJson(res, 200, { ok: true, lanUrl, devices: list })
        return
      }

      if (pathname === '/api/dlna/add' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const dev = await dlna.probeManual(body.address)
        sendJson(res, 200, { ok: true, device: { id: dev.id, name: dev.name, manufacturer: dev.manufacturer, model: dev.model, ip: dev.ip, hasVolume: dev.hasVolume }, devices: dlna.listDevices() })
        return
      }

      if (pathname === '/api/dlna/load' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const result = await dlna.load(body.deviceId, body)
        sendJson(res, 200, result)
        return
      }

      if (pathname === '/api/dlna/control' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const result = await dlna.control(body.deviceId, body.action, body.value)
        sendJson(res, 200, result)
        return
      }

      if (pathname === '/api/dlna/status' && req.method === 'GET') {
        const id = reqUrl.searchParams.get('deviceId') || ''
        const result = await dlna.status(id)
        sendJson(res, 200, result)
        return
      }

      if (pathname === '/stream' && (req.method === 'GET' || req.method === 'HEAD')) {
        const target = reqUrl.searchParams.get('url') || ''
        const ua = reqUrl.searchParams.get('ua') || ''
        const ref = reqUrl.searchParams.get('ref') || ''
        let parsed
        try { parsed = new URL(target) } catch { res.writeHead(400); res.end('Invalid URL'); return }
        if (!/^https?:$/i.test(parsed.protocol) || isBlockedProxyHost(parsed.hostname)) {
          res.writeHead(403)
          res.end('Blocked target host')
          return
        }

        const upHeaders = {
          'User-Agent': ua || 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36',
          'Accept': '*/*'
        }
        if (ref) upHeaders['Referer'] = ref
        if (req.headers.range) upHeaders['Range'] = req.headers.range

        const ac = new AbortController()
        req.on('close', () => ac.abort())

        const upRes = await fetch(parsed.href, {
          method: req.method === 'HEAD' ? 'HEAD' : 'GET',
          headers: upHeaders,
          redirect: 'follow',
          signal: ac.signal
        })

        const ct = upRes.headers.get('content-type') || (/\.m3u8(\?|$)/i.test(parsed.pathname) ? 'application/vnd.apple.mpegurl' : /\.ts(\?|$)/i.test(parsed.pathname) ? 'video/mp2t' : 'application/octet-stream')
        const dlnaHeaders = {
          ...corsHeaders,
          'Content-Type': ct,
          'transferMode.dlna.org': 'Streaming',
          'contentFeatures.dlna.org': DLNA_FEATURES,
          'Cache-Control': 'no-store'
        }

        if (req.method === 'HEAD') {
          const cl = upRes.headers.get('content-length')
          if (cl) dlnaHeaders['Content-Length'] = cl
          res.writeHead(upRes.status, dlnaHeaders)
          res.end()
          return
        }

        const looksM3u8 = /mpegurl/i.test(ct) || /\.m3u8?(\?|$)/i.test(upRes.url || parsed.pathname)
        if (looksM3u8) {
          const text = await upRes.text()
          const proxyOrigin = `http://${req.headers.host || `${lanIp}:${port}`}`
          const rewritten = text.trimStart().startsWith('#EXTM3U')
            ? rewriteM3u8(text, upRes.url || parsed.href, proxyOrigin, { ua, ref })
            : text
          const buf = Buffer.from(rewritten, 'utf8')
          res.writeHead(upRes.status, { ...dlnaHeaders, 'Content-Type': 'application/vnd.apple.mpegurl', 'Content-Length': String(buf.length) })
          res.end(buf)
          return
        }

        const cl = upRes.headers.get('content-length')
        const cr = upRes.headers.get('content-range')
        if (cl) dlnaHeaders['Content-Length'] = cl
        if (cr) dlnaHeaders['Content-Range'] = cr
        res.writeHead(upRes.status, dlnaHeaders)
        if (upRes.body) {
          const nodeStream = Readable.fromWeb(upRes.body)
          nodeStream.on('error', () => { try { res.end() } catch { /* ignore */ } })
          nodeStream.pipe(res)
        } else {
          res.end()
        }
        return
      }

      if ((pathname === '/' || pathname === '/index.html') && req.method === 'GET') {
        if (!fs.existsSync(indexHtmlPath)) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('web/index.html not built yet. Run: npm run web:build')
          return
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
        fs.createReadStream(indexHtmlPath).pipe(res)
        return
      }

      res.writeHead(404, { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ ok: false, error: 'Not found' }))
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: String(err?.message || err) })
      } else {
        try { res.end() } catch { /* ignore */ }
      }
    }
  })

  return { server, dlna, lanUrl, lanIp, port }
}

function parseCliArgs(argv) {
  let port = Number(process.env.PORT) || 4174
  let lanIp = ''
  for (const arg of argv) {
    if (arg.startsWith('--port=')) port = Number(arg.slice(7)) || 4174
    else if (arg.startsWith('--host=')) lanIp = arg.slice(7).trim()
  }
  return { port, lanIp: lanIp || detectLanIp() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { port, lanIp } = parseCliArgs(process.argv.slice(2))
  const { server, dlna, lanUrl } = createBridgeServer({ port, lanIp })

  server.listen(port, '0.0.0.0', async () => {
    console.log(`\nMeridian DLNA / UPnP Cast Bridge running`)
    console.log(`  This computer:  http://localhost:${port}/`)
    console.log(`  Phone on Wi-Fi: ${lanUrl}/`)
    console.log(`\nScanning your Wi-Fi for DLNA Smart TVs…`)
    const found = await dlna.discover()
    if (found.length) {
      console.log(`Found ${found.length} DLNA TV(s):`)
      for (const d of found) {
        console.log(`  • ${d.name} (${[d.manufacturer, d.model, d.ip].filter(Boolean).join(' · ')})`)
      }
    } else {
      console.log(`No DLNA TVs responded yet (make sure the TV is turned on and on the same Wi-Fi).`)
      console.log(`You can click "Rescan" or enter the TV's IP address inside Meridian's Cast sheet.`)
    }
    console.log(`\nPress Ctrl+C to stop.\n`)
  })
}

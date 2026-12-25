# Meridian — Offline IPTV World Atlas

A self-contained, zero-server web application generated directly from [`streams/*.m3u`](../streams).

## Open Offline

Open [`web/index.html`](./index.html) directly in any modern browser (Chrome, Edge, Firefox, or Safari) — no local server, build step, or internet connection is required to browse, search, filter, pin, favorite, or export `.m3u` playlists. (Playing live video streams requires an active internet connection.)

## Features

- **GPU-Accelerated 3D Globe & 2D Atlas** — A custom WebGL1 single-quad ray-sphere shader renders both the 3D orthographic globe and 2D Natural Earth I projection at smooth 60–120 FPS from cached Natural Earth 50m equirectangular textures (up to `4096×2048`), with shallow-water continental shelves, subtle procedural 3D relief shading, Rayleigh atmosphere rim lighting, ocean specular glint, continuous solar twilight terminator, optional night-side broadcast glow, adaptive per-pixel graticules, smooth `256×1` palette crossfades, and O(1) parity-cleaned hover picking. Automatically falls back to a fast `110m`/`50m` LOD Canvas 2D renderer if WebGL is unavailable.
- **Host vs. Origin Attribution** — Switch between **Host** (playlist market file, e.g. `au_samsung.m3u`), **Origin** (channel home country from `tvg-id` / `iptv-org` metadata), or **Both**. Selecting a country draws animated elevated great-circle arcs for inbound and outbound cross-border streams.
- **Omnisearch Command Palette (`Ctrl/Cmd+K` or `/`)** — Multi-token search across countries, channels, languages, categories, providers, hosts, and codecs (e.g. `uk news`, `jp 1080p`, `france 24`), plus `>` commands and quick filter actions.
- **Discovery: Fly Random, Surprise Me & Shuffle** — Fly to a random active country (`W`) without interrupting playback, pick and play a random live channel anywhere on Earth (`S`), or toggle **Shuffle** (`H`) with back-history and optional 3-second auto-skip when a stream is unavailable.
- **Multi-View Studio (`M`)** — Watch up to 6 live streams simultaneously in `1×2`, `2×1`, `2×2`, `1+3` (spotlight), or `3×2` layouts with click-to-solo audio (or keys `1`–`6`), drag-and-drop tile swapping, independent resolution pinning, mirror cycling, and one-click presets (*Global News Desk*, *Around the World*, *Pinned*, *Current Country*).
- **Stream Pinning & Resolution Pinning** — Pin channels (`P`) to float them to the top of lists, highlight their countries on the globe, and quick-dial them via the bottom dock or keys `1`–`9`. Pin a default HLS resolution policy (`Auto`, `Highest available`, `4K`, `1080p`, `720p`, `480p`, `360p`, `Lowest`) independently for the single player and Multi-View tiles.
- **Unlimited Feed Picker & Duplicate Disambiguation** — Every stream in `streams/` is preserved with zero truncation. Channels with multiple feeds (e.g. 154 for Russia-1, 50 for BBC One, 46 for Caracol TV) open a searchable, scrollable upward dropdown (`‹` / `›` or `,` / `.`). Duplicate-named streams automatically display concise differentiating cues (feed ID, provider, host/port, `HEVC` codec, `backup`/`primary`, differing path segment, or `#1`/`#2`).
- **Session Health, PiP & Local Reload** — Subtle live/failed indicators track streams tried during the current session. Includes Picture-in-Picture, technical stream info inspector, one-click URL / `mpv` / `VLC` copy, `.m3u` export (preserving `#EXTVLCOPT` headers and matching `x-tvg-url` attributes), and drag-and-drop reload of a local `streams/` folder or `.m3u` files.
- **TV Guide / EPG (`E`) & `iptv-org/epg` Integration** — Full-screen virtualized 25-hour schedule timeline with sticky channel column, sticky programme labels, live amber `NOW` line, search, category filter, programme detail modal, and actionable reminders (saved in `localStorage` with optional browser notifications). Displays **Now & Up Next** + expandable schedule in the player, live show titles & progress bars in the country drawer, airing programme subtitles in Multi-View tiles, **On Air Now & Upcoming** matches in Omnisearch (`Ctrl/Cmd+K`), and a **Has guide** filter + **Airing now** sort.
- **Cast to TV (`C`) — Google Cast, Apple AirPlay 2 & Samsung Tizen TVs** — Stream live HLS (`.m3u8`), MPEG-DASH (`.mpd`), or MP4 feeds directly to Google Cast receivers (including 2024–2026 & select 2023 One UI Samsung Tizen TVs, Chromecast, and Android TV / Google TV) with in-player TV remote controls (Play/Pause, Mute, Volume, Stop), seamless channel zapping while connected, selectable HLS segment format (`Auto` with MPEG-TS fallback, `MPEG-TS`, `fMP4`), Safari AirPlay 2 native HLS handoff (2018+ Samsung Tizen TVs & Apple TV), Browser Remote Playback, and Android external cast-app handoff (`intent://`) + Web Share.

## Cast to TV (Google Cast, AirPlay 2 & Older DLNA Smart TVs)

- **Google Cast** loads the official Cast Web Sender SDK lazily *only* when opened over `https://` (e.g. GitHub Pages) or `localhost` on Chrome / Chromium (desktop & Android), keeping `web/index.html` 100% offline-ready with zero static external script tags. Chrome blocks Google Cast on `file://` URLs — serve locally with `npx serve web` or host via HTTPS to enable Google Cast.
- **Samsung Tizen TVs (2023–2026+):** Enable **TV Settings → Connection → Google Cast** on 2024–2026 & supported 2023 One UI Tizen models (firmware `2115.3+`). On iPhone/iPad/Mac Safari, use **Apple AirPlay 2** in the Cast sheet (supported on 2018+ Samsung Tizen TVs).
- **Older Smart TVs without Google Cast (DLNA / UPnP):** Older Samsung, LG, Sony, and other Smart TVs (where YouTube casts via DIAL to its built-in TV app) do not have a Google Cast receiver. Meridian supports two DLNA paths right in the Cast (`C`) sheet:
  1. **1-Tap Web Video Caster (`wvc-x-callback://`)** on Android & iOS — hands the stream URL, title, MIME type, and custom `Referer`/`User-Agent` headers straight to Web Video Caster for instant DLNA casting.
  2. **Local DLNA / UPnP Cast Bridge (`npm run cast:dlna`)** — a zero-dependency Node.js 18+ bridge (`web/dlna.mjs`) that discovers old DLNA TVs on your Wi-Fi via SSDP (or manual TV IP), exposes TV Play/Pause/Mute/Volume/Stop & live channel zapping directly inside Meridian, relays HTTPS/HLS + custom headers so old TVs with outdated TLS certs can play modern streams, and serves Meridian over your LAN (`http://<lan-ip>:4174`) for phones on the same Wi-Fi.

## TV Guide / EPG (`iptv-org/epg`)

`web/index.html` stays 100% offline-ready at boot (no stale schedules baked into git). It embeds a compact index (`epg-map.json.gz`, ~148 KB) of `5,132` stream IDs across `160` `iptv-org/epg` grabber sites, plus `54` CORS-enabled `i.mjh.nz` packs.

Inside the **TV Guide (`E`) → Sources & iptv-org/epg** tab you can:

1. **Load Instant Browser Packs** — One-click fetch of 54 daily XMLTV packs from `iptv-org/epg`'s `i.mjh.nz` GitHub mirror (`Samsung TV Plus`, `Pluto TV`, `Plex`, `PBS`, `Roku`, `AU`/`NZ` free-to-air, `DStv`, `Singtel`, etc.) directly in the browser — even from `file://` — and cache them offline in `IndexedDB` (`meridian_epg_v1`).
2. **Drag & Drop Any Guide** — Drop XMLTV (`.xml`, `.xml.gz`), `iptv-org/epg --json`, or Meridian compact `epg.json.gz` files anywhere on the window (or use **Import guide** / paste a CORS-enabled URL).
3. **Export `channels.xml` for `iptv-org/epg`** — Generate a ready-to-run `channels.xml` scoped to the selected country, pinned streams, favorites, or the entire catalog, alongside copyable Node/Docker `iptv-org/epg` commands.

### CLI EPG Fetcher (Node.js 18+, zero dependencies)

Community guides in `iptv-org/epg/GUIDES.md` (`broadcastatlas.com`, `epg.kanya.io`) and `epgshare01.online` do not send browser CORS headers. Fetch them with `web/epg.mjs` (and optionally embed a fresh snapshot into your local `web/index.html`):

```bash
# Fetch official iptv-org/epg GUIDES.md hosts and bake into web/index.html
npm run epg:fetch -- --guides --embed

# Fetch specific countries (e.g. Israel, US, UK) or instant packs
npm run epg:fetch -- --countries=il,us,uk --embed
npm run epg:fetch -- --packs=SamsungTVPlus/us,PBS/all --out=web/epg.json.gz

# Import a local guide or custom URL and embed
node web/build.mjs --epg guide.xml.gz

# Generate a channels.xml for https://github.com/iptv-org/epg
npm run epg:channels -- --countries=il --out=channels.xml
```

*(Note: `web/epg.json.gz` is git-ignored so transient TV schedules are never committed.)*

## Rebuild After Updating `streams/`

Requires Node.js 18+ (no `npm install` needed):

```bash
npm run web:build
# or directly:
node web/build.mjs
```

To also refresh cached channel metadata and `epg-map.json.gz` from `iptv-org.github.io/api`:

```bash
npm run web:build:fetch
```

## Third-Party Assets

Vendored libraries and data live in [`web/vendor/`](./vendor) with full notices in [`THIRD_PARTY_LICENSES.txt`](./vendor/THIRD_PARTY_LICENSES.txt).

# Meridian — Offline IPTV World Atlas

A self-contained, zero-server web application generated directly from [`streams/*.m3u`](../streams).

## Open Offline

Open [`web/index.html`](./index.html) directly in any modern browser (Chrome, Edge, Firefox, or Safari) — no local server, build step, or internet connection is required to browse, search, filter, favorite, or export `.m3u` playlists. (Playing live video streams requires an active internet connection.)

## Features

- **3D Globe & 2D Atlas** — Natural Earth 50m coastlines rendered smoothly on Canvas 2D (`d3-geo` + `topojson-client`), toggleable between an orthographic 3D globe and a 2D Natural Earth I projection, with inertia drag, scroll/pinch zoom, fly-to navigation, clickable small-territory pins, and a live solar day/night terminator.
- **Host vs. Origin Attribution** — Switch between **Host** (playlist market file, e.g. `au_samsung.m3u`), **Origin** (channel home country from `tvg-id` / `iptv-org` database), or **Both**. Selecting a country renders elevated great-circle broadcast arcs for its cross-border inbound and outbound streams.
- **Live Filtering & Instant Search** — Filter by region, category, language, provider/service, minimum resolution, protocol, browser-ready status, geo-block status, 24/7 availability, and cross-border links. The choropleth updates immediately. Press `/` or `Ctrl/Cmd+K` to search across countries, channels, languages, and providers.
- **Built-in HLS Preview & External Player Export** — Embedded `hls.js` (unpacked lazily on first play) with adaptive quality/audio selectors, alternate feed/mirror switcher, and clear diagnostics when a stream is CORS-blocked, geo-blocked, uses RTMP/SRT/DASH, or requires `#EXTVLCOPT` headers. Includes one-click URL copy, `mpv`/`VLC` commands (with headers), and `.m3u` playlist download.
- **Favorites, Recent & Live Local Reload** — Save favorite channels locally in `localStorage` and export custom `.m3u` playlists, or drop any updated `streams/` folder or `.m3u` file straight onto the map.
- **Night & Daylight Themes** — Switch between Night Atlas and Daylight Atlas.

## Rebuild After Updating `streams/`

Requires Node.js 18+ (no `npm install` needed):

```bash
npm run web:build
# or directly:
node web/build.mjs
```

To also refresh cached channel categories, languages, networks, and timezones from `iptv-org.github.io/api`:

```bash
npm run web:build:fetch
```

## Third-Party Assets

Vendored libraries and data live in [`web/vendor/`](./vendor) with their full notices in [`THIRD_PARTY_LICENSES.txt`](./vendor/THIRD_PARTY_LICENSES.txt).

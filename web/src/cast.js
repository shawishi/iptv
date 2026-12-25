window.createCastEngine = function createCastEngine(opts) {
  'use strict'
  opts = opts || {}

  const CAST_SDK_URL = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'
  const videoEl = opts.videoEl || null
  const onChange = opts.onChange || (() => {})
  const onSessionStart = opts.onSessionStart || (() => {})
  const onSessionEnd = opts.onSessionEnd || (() => {})

  let sdkPromise = null
  let ctx = null
  let remotePlayer = null
  let remoteController = null
  let loadToken = 0

  const st = {
    sdkState: 'idle', // idle | loading | ready | unavailable | offline | unsupported_origin | unsupported_ios
    castState: 'NO_DEVICES_AVAILABLE', // NO_DEVICES_AVAILABLE | NOT_CONNECTED | CONNECTING | CONNECTED
    connected: false,
    deviceName: '',
    playerState: 'IDLE', // IDLE | BUFFERING | PLAYING | PAUSED
    isPaused: false,
    isMuted: false,
    volumeLevel: 1,
    isMediaLoaded: false,
    isLoadingMedia: false,
    hlsMode: 'auto', // auto | ts | fmp4
    castedUrl: '',
    castedTitle: '',
    lastError: '',
    airPlayAvailable: false,
    airPlayActive: false,
    remotePlaybackSupported: Boolean(videoEl && videoEl.remote && typeof videoEl.remote.prompt === 'function'),
    remotePlaybackState: 'disconnected'
  }

  function isIos() {
    const ua = navigator.userAgent || ''
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  }

  function isAndroid() {
    return /Android/i.test(navigator.userAgent || '')
  }

  function isSecureCastOrigin() {
    if (!window.isSecureContext) return false
    const proto = window.location.protocol
    const host = window.location.hostname
    return proto === 'https:' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
  }

  function emit() {
    onChange(getState())
  }

  function getState() {
    return {
      ...st,
      isSecureOrigin: isSecureCastOrigin(),
      isIos: isIos(),
      isAndroid: isAndroid(),
      hasAirPlayApi: Boolean(videoEl && typeof videoEl.webkitShowPlaybackTargetPicker === 'function'),
      canShare: typeof navigator.share === 'function'
    }
  }

  function syncRemoteState() {
    if (!remotePlayer) return
    st.connected = Boolean(remotePlayer.isConnected)
    st.isPaused = Boolean(remotePlayer.isPaused)
    st.isMuted = Boolean(remotePlayer.isMuted)
    if (typeof remotePlayer.volumeLevel === 'number' && Number.isFinite(remotePlayer.volumeLevel)) {
      st.volumeLevel = remotePlayer.volumeLevel
    }
    st.isMediaLoaded = Boolean(remotePlayer.isMediaLoaded)
    st.playerState = remotePlayer.playerState || (st.isPaused ? 'PAUSED' : 'IDLE')
    if (st.playerState === 'PLAYING' || st.playerState === 'BUFFERING') {
      st.isLoadingMedia = false
    }
    const sess = ctx && ctx.getCurrentSession ? ctx.getCurrentSession() : null
    if (sess) {
      const dev = sess.getCastDevice && sess.getCastDevice()
      st.deviceName = dev?.friendlyName || st.deviceName || 'Cast TV'
      st.connected = true
    } else if (!st.connected) {
      st.deviceName = ''
    }
  }

  function initFramework() {
    if (ctx) return true
    if (!window.cast || !window.cast.framework || !window.chrome || !window.chrome.cast) {
      st.sdkState = 'unavailable'
      emit()
      return false
    }
    try {
      ctx = window.cast.framework.CastContext.getInstance()
      const receiverId = window.chrome.cast.media?.DEFAULT_MEDIA_RECEIVER_APP_ID || 'CC1AD845'
      const autoJoin = window.chrome.cast.AutoJoinPolicy?.ORIGIN_SCOPED || 'origin_scoped'
      ctx.setOptions({
        receiverApplicationId: receiverId,
        autoJoinPolicy: autoJoin
      })

      const Ev = window.cast.framework.CastContextEventType
      const SessState = window.cast.framework.SessionState
      st.castState = ctx.getCastState ? ctx.getCastState() : 'NOT_CONNECTED'

      ctx.addEventListener(Ev.CAST_STATE_CHANGED, e => {
        st.castState = e.castState || (ctx.getCastState ? ctx.getCastState() : 'NOT_CONNECTED')
        st.connected = st.castState === 'CONNECTED'
        if (!st.connected) {
          st.deviceName = ''
          st.isLoadingMedia = false
          st.isMediaLoaded = false
          st.playerState = 'IDLE'
        } else {
          syncRemoteState()
        }
        emit()
      })

      ctx.addEventListener(Ev.SESSION_STATE_CHANGED, e => {
        const s = e.sessionState
        if (s === SessState.SESSION_STARTED || s === SessState.SESSION_RESUMED) {
          st.connected = true
          st.castState = 'CONNECTED'
          st.lastError = ''
          syncRemoteState()
          emit()
          onSessionStart(getState())
        } else if (s === SessState.SESSION_ENDED) {
          st.connected = false
          st.deviceName = ''
          st.isLoadingMedia = false
          st.isMediaLoaded = false
          st.playerState = 'IDLE'
          st.castedUrl = ''
          st.castedTitle = ''
          emit()
          onSessionEnd(getState())
        } else if (s === SessState.SESSION_START_FAILED) {
          st.connected = false
          st.lastError = e.errorCode ? `Could not connect to Cast device (${e.errorCode}).` : 'Could not connect to Cast device.'
          emit()
        }
      })

      remotePlayer = new window.cast.framework.RemotePlayer()
      remoteController = new window.cast.framework.RemotePlayerController(remotePlayer)
      const RpEv = window.cast.framework.RemotePlayerEventType
      const onRp = () => { syncRemoteState(); emit() }
      for (const k of ['IS_CONNECTED_CHANGED', 'IS_PAUSED_CHANGED', 'IS_MUTED_CHANGED', 'VOLUME_LEVEL_CHANGED', 'PLAYER_STATE_CHANGED', 'IS_MEDIA_LOADED_CHANGED']) {
        if (RpEv[k]) remoteController.addEventListener(RpEv[k], onRp)
      }

      st.sdkState = 'ready'
      syncRemoteState()
      emit()
      return true
    } catch (err) {
      st.sdkState = 'unavailable'
      st.lastError = String(err?.message || err)
      emit()
      return false
    }
  }

  function ensureSdk(silent = false) {
    if (st.sdkState === 'ready' && ctx) return Promise.resolve(true)
    if (!isSecureCastOrigin()) {
      st.sdkState = 'unsupported_origin'
      if (!silent) emit()
      return Promise.resolve(false)
    }
    if (isIos()) {
      st.sdkState = 'unsupported_ios'
      if (!silent) emit()
      return Promise.resolve(false)
    }
    if (!navigator.onLine) {
      st.sdkState = 'offline'
      if (!silent) emit()
      return Promise.resolve(false)
    }
    if (window.cast && window.cast.framework && window.chrome && window.chrome.cast) {
      return Promise.resolve(initFramework())
    }
    if (sdkPromise) return sdkPromise

    st.sdkState = 'loading'
    if (!silent) emit()

    sdkPromise = new Promise(resolve => {
      let settled = false
      const finish = ok => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        if (!ok) {
          if (st.sdkState === 'loading') st.sdkState = 'unavailable'
          sdkPromise = null
        }
        emit()
        resolve(ok)
      }

      const timer = setTimeout(() => finish(false), 7500)
      const prevCb = window.__onGCastApiAvailable
      window.__onGCastApiAvailable = isAvailable => {
        if (typeof prevCb === 'function') {
          try { prevCb(isAvailable) } catch { /* ignore */ }
        }
        finish(Boolean(isAvailable) && initFramework())
      }

      const existing = document.querySelector('script[data-meridian-cast]')
      if (existing) existing.remove()
      const script = document.createElement('script')
      script.src = CAST_SDK_URL
      script.async = true
      script.dataset.meridianCast = '1'
      script.onerror = () => finish(false)
      document.head.appendChild(script)
    })

    return sdkPromise
  }

  function mediaContentType(stream) {
    if (stream.isMpd || /\.mpd(\?|$)/i.test(stream.url)) return 'application/dash+xml'
    if (stream.isMp4 || /\.(mp4|m4v)(\?|$)/i.test(stream.url)) return 'video/mp4'
    return 'application/x-mpegurl'
  }

  function describeCastError(err) {
    const code = typeof err === 'string' ? err : (err?.code || err?.description || err?.message || '')
    const c = String(code).toLowerCase()
    if (c.includes('cancel')) return ''
    if (c.includes('load_failed') || c.includes('failed')) {
      return 'TV receiver could not load this stream (often CORS, geo-block, offline feed, or custom HTTP headers). Try switching HLS mode or picking another feed.'
    }
    if (c.includes('timeout')) return 'Timed out waiting for the TV receiver to respond.'
    if (c.includes('receiver_unavailable')) return 'No Google Cast devices found on this Wi-Fi network.'
    return code ? `Cast error: ${code}` : 'Unable to cast this stream to the TV.'
  }

  function buildMediaInfo(stream, meta, hlsMode) {
    const cm = window.chrome.cast.media
    const contentType = mediaContentType(stream)
    const info = new cm.MediaInfo(stream.url, contentType)
    info.streamType = cm.StreamType.LIVE

    if (contentType === 'application/x-mpegurl') {
      if (hlsMode === 'ts') {
        if (cm.HlsSegmentFormat?.TS) info.hlsSegmentFormat = cm.HlsSegmentFormat.TS
        if (cm.HlsVideoSegmentFormat?.MPEG2_TS) info.hlsVideoSegmentFormat = cm.HlsVideoSegmentFormat.MPEG2_TS
      } else if (hlsMode === 'fmp4') {
        if (cm.HlsSegmentFormat?.FMP4) info.hlsSegmentFormat = cm.HlsSegmentFormat.FMP4
        if (cm.HlsVideoSegmentFormat?.FMP4) info.hlsVideoSegmentFormat = cm.HlsVideoSegmentFormat.FMP4
      }
    }

    const md = new cm.GenericMediaMetadata()
    md.title = stream.title || 'Live TV'
    md.subtitle = meta?.subtitle || ''
    info.metadata = md
    return info
  }

  async function loadStream(stream, meta, overrideHlsMode) {
    if (!stream) return { ok: false, error: 'No stream selected.' }
    if (!ctx) return { ok: false, error: 'Google Cast is not initialized.' }
    const session = ctx.getCurrentSession && ctx.getCurrentSession()
    if (!session) return { ok: false, error: 'Not connected to a Cast TV.' }
    if (stream.proto === 'other') {
      st.lastError = `Google Cast does not support ${stream.um?.scheme || 'non-HTTP'} streams directly.`
      emit()
      return { ok: false, error: st.lastError }
    }

    const token = ++loadToken
    const mode = overrideHlsMode || st.hlsMode || 'auto'
    st.isLoadingMedia = true
    st.lastError = ''
    st.castedUrl = stream.url
    st.castedTitle = stream.title
    st.playerState = 'BUFFERING'
    emit()

    const attempt = async m => {
      const info = buildMediaInfo(stream, meta, m)
      const req = new window.chrome.cast.media.LoadRequest(info)
      req.autoplay = true
      return session.loadMedia(req)
    }

    try {
      await attempt(mode)
      if (token !== loadToken) return { ok: false, superseded: true }
      st.isLoadingMedia = false
      st.isMediaLoaded = true
      st.lastError = ''
      syncRemoteState()
      emit()
      return { ok: true }
    } catch (err) {
      if (token !== loadToken) return { ok: false, superseded: true }
      // Auto-retry once with explicit MPEG-TS hint if HLS auto-detect failed
      if (mode === 'auto' && mediaContentType(stream) === 'application/x-mpegurl') {
        try {
          await attempt('ts')
          if (token !== loadToken) return { ok: false, superseded: true }
          st.isLoadingMedia = false
          st.isMediaLoaded = true
          st.lastError = ''
          syncRemoteState()
          emit()
          return { ok: true, retriedMode: 'ts' }
        } catch (err2) {
          if (token !== loadToken) return { ok: false, superseded: true }
          st.isLoadingMedia = false
          st.lastError = describeCastError(err2)
          emit()
          return { ok: false, error: st.lastError }
        }
      }
      st.isLoadingMedia = false
      st.lastError = describeCastError(err)
      emit()
      return { ok: false, error: st.lastError }
    }
  }

  async function requestSession() {
    const ok = await ensureSdk(false)
    if (!ok || !ctx) {
      return { ok: false, reason: st.sdkState }
    }
    try {
      st.lastError = ''
      await ctx.requestSession()
      syncRemoteState()
      emit()
      return { ok: true, deviceName: st.deviceName }
    } catch (err) {
      const code = String(typeof err === 'string' ? err : (err?.code || err?.message || '')).toLowerCase()
      if (code === 'cancel') return { ok: false, cancelled: true }
      st.lastError = describeCastError(err)
      emit()
      return { ok: false, error: st.lastError }
    }
  }

  function endSession(stopCasting = true) {
    loadToken++
    const sess = ctx && ctx.getCurrentSession ? ctx.getCurrentSession() : null
    if (sess) {
      try { sess.endSession(stopCasting) } catch { /* ignore */ }
    }
    st.connected = false
    st.deviceName = ''
    st.isLoadingMedia = false
    st.isMediaLoaded = false
    st.playerState = 'IDLE'
    st.lastError = ''
    emit()
  }

  function togglePlayPause() {
    if (remoteController && st.connected && st.isMediaLoaded) {
      try { remoteController.playOrPause() } catch { /* ignore */ }
    }
  }

  function toggleMute() {
    if (remoteController && st.connected) {
      try { remoteController.muteOrUnmute() } catch { /* ignore */ }
    }
  }

  function setVolume(level) {
    if (remotePlayer && remoteController && st.connected) {
      const v = Math.max(0, Math.min(1, Number(level)))
      try {
        remotePlayer.volumeLevel = v
        remoteController.setVolumeLevel()
        st.volumeLevel = v
        emit()
      } catch { /* ignore */ }
    }
  }

  function setHlsMode(mode) {
    if (mode === 'ts' || mode === 'fmp4' || mode === 'auto') {
      st.hlsMode = mode
      emit()
    }
  }

  // Wire Apple AirPlay 2 & HTML5 Remote Playback API observers on <video>
  if (videoEl) {
    if (window.WebKitPlaybackTargetAvailabilityEvent) {
      videoEl.addEventListener('webkitplaybacktargetavailabilitychanged', e => {
        st.airPlayAvailable = e.availability === 'available'
        emit()
      })
      videoEl.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', () => {
        st.airPlayActive = Boolean(videoEl.webkitCurrentPlaybackTargetIsWireless)
        emit()
      })
    }
    if (videoEl.remote) {
      const syncRp = () => {
        st.remotePlaybackState = videoEl.remote.state || 'disconnected'
        emit()
      }
      for (const ev of ['connecting', 'connect', 'disconnect']) {
        try { videoEl.remote.addEventListener(ev, syncRp) } catch { /* ignore */ }
      }
    }
  }

  function showAirPlayPicker() {
    if (videoEl && typeof videoEl.webkitShowPlaybackTargetPicker === 'function') {
      try {
        videoEl.webkitShowPlaybackTargetPicker()
        return true
      } catch { return false }
    }
    return false
  }

  async function promptRemotePlayback() {
    if (!videoEl || !videoEl.remote || typeof videoEl.remote.prompt !== 'function') {
      return { ok: false, error: 'Browser Remote Playback API is not supported here.' }
    }
    try {
      await videoEl.remote.prompt()
      return { ok: true }
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') return { ok: false, cancelled: true }
      return { ok: false, error: err?.message || 'Remote playback unavailable for this stream format (MSE/HLS requires Google Cast).' }
    }
  }

  function buildAndroidIntentUrl(stream) {
    if (!stream || !stream.url) return ''
    const m = stream.url.match(/^(https?):\/\/(.+)$/i)
    if (!m) return stream.url
    const scheme = m[1].toLowerCase()
    const rest = m[2]
    const mime = mediaContentType(stream)
    const title = encodeURIComponent(stream.title || 'Live TV')
    return `intent://${rest}#Intent;scheme=${scheme};type=${mime};S.title=${title};end`
  }

  async function shareStream(stream) {
    if (!stream || typeof navigator.share !== 'function') return { ok: false }
    try {
      await navigator.share({ title: stream.title, url: stream.url })
      return { ok: true }
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: false, cancelled: true }
      return { ok: false, error: err?.message || 'Share failed' }
    }
  }

  return {
    init() {
      // Silently pre-warm Cast SDK only on secure origins when online; stays 100% offline-safe on file://
      if (isSecureCastOrigin() && !isIos() && navigator.onLine) {
        ensureSdk(true)
      } else {
        st.sdkState = !isSecureCastOrigin() ? 'unsupported_origin' : isIos() ? 'unsupported_ios' : 'offline'
        emit()
      }
    },
    ensureSdk,
    getState,
    requestSession,
    endSession,
    loadStream,
    togglePlayPause,
    toggleMute,
    setVolume,
    setHlsMode,
    showAirPlayPicker,
    promptRemotePlayback,
    buildAndroidIntentUrl,
    shareStream
  }
}

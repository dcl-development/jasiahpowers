'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

let youtubeApiPromise

function loadYouTubeApi() {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.YT?.Player) return Promise.resolve()
  if (youtubeApiPromise) return youtubeApiPromise

  youtubeApiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    document.head.appendChild(script)
  })

  return youtubeApiPromise
}

function embedQuery(videoId, origin) {
  const params = new URLSearchParams({
    enablejsapi: '1',
    autoplay: '1',
    controls: '0',
    rel: '0',
    iv_load_policy: '3',
    modestbranding: '1',
    playsinline: '1',
    mute: '1',
  })
  if (origin) params.set('origin', origin)
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`
}

export default function HomeFeaturedVideo({ videoId }) {
  const shellRef = useRef(null)
  const hostRef = useRef(null)
  const playerRef = useRef(null)
  const iframeRef = useRef(null)
  const tickRef = useRef(null)
  const autoplayTriedRef = useRef(false)

  const [ready, setReady] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [duration, setDuration] = useState(0)
  const [current, setCurrent] = useState(0)
  const [volume, setVolume] = useState(100)
  const [videoTitle, setVideoTitle] = useState('YouTube video')

  const progressId = useId()
  const volumeId = useId()

  const embedSrc = useMemo(() => {
    if (!videoId) return ''
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL || ''
    return embedQuery(videoId, origin)
  }, [videoId])

  const stopTick = useCallback(() => {
    if (tickRef.current) {
      window.clearInterval(tickRef.current)
      tickRef.current = null
    }
  }, [])

  const syncTime = useCallback(() => {
    const player = playerRef.current
    if (!player?.getCurrentTime) return
    setCurrent(player.getCurrentTime() || 0)
    const nextDuration = player.getDuration?.() || 0
    if (nextDuration > 0) setDuration(nextDuration)
  }, [])

  const startTick = useCallback(() => {
    stopTick()
    tickRef.current = window.setInterval(syncTime, 400)
  }, [stopTick, syncTime])

  const shouldSkipAutoplay = useCallback(() => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const markShellReady = useCallback(() => {
    setReady(true)
  }, [])

  const syncPlayerSize = useCallback(() => {
    const player = playerRef.current
    const shell = shellRef.current
    if (!shell) return

    const width = Math.round(shell.clientWidth)
    const height = Math.round(shell.clientHeight)
    if (width < 1 || height < 1) return

    const iframe =
      iframeRef.current || shell.querySelector('.home-video-player__iframe')
    if (iframe) {
      iframe.style.width = '100%'
      iframe.style.height = '100%'
    }

    if (player?.setSize) {
      player.setSize(width, height)
    }
  }, [])

  const startPlayback = useCallback(() => {
    const player = playerRef.current
    if (!player?.playVideo || autoplayTriedRef.current) return false
    autoplayTriedRef.current = true
    player.mute()
    setMuted(true)
    window.requestAnimationFrame(() => {
      player.playVideo()
    })
    return true
  }, [])

  const tryAutoplay = useCallback(() => {
    if (shouldSkipAutoplay()) return
    const player = playerRef.current
    if (!player?.playVideo) return

    const shell = shellRef.current
    if (!shell) return

    const rect = shell.getBoundingClientRect()
    const inView =
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.width > 0 &&
      rect.height > 0
    if (!inView) return

    startPlayback()
  }, [shouldSkipAutoplay, startPlayback])

  useEffect(() => {
    let cancelled = false
    let player

    async function mount() {
      const iframe = iframeRef.current
      if (!videoId || !iframe) return

      await loadYouTubeApi()
      if (cancelled || !iframe) return

      try {
        player = new window.YT.Player(iframe, {
          events: {
            onReady: (event) => {
              if (cancelled) return
              playerRef.current = event.target
              const nextDuration = event.target.getDuration?.() || 0
              if (nextDuration > 0) setDuration(nextDuration)
              const level = event.target.getVolume?.()
              if (typeof level === 'number') setVolume(level)
              const data = event.target.getVideoData?.()
              if (data?.title) setVideoTitle(data.title)
              event.target.mute()
              setMuted(true)
              setReady(true)
              setPlayerReady(true)
              syncPlayerSize()
            },
            onStateChange: (event) => {
              if (cancelled) return
              const state = event.data
              if (state === window.YT.PlayerState.PLAYING) {
                setPlaying(true)
                startTick()
              } else if (
                state === window.YT.PlayerState.PAUSED ||
                state === window.YT.PlayerState.ENDED
              ) {
                setPlaying(false)
                stopTick()
                syncTime()
              }
            },
            onError: () => {
              if (!cancelled) setReady(true)
            },
          },
        })
      } catch {
        if (!cancelled) setReady(true)
      }
    }

    mount()

    return () => {
      cancelled = true
      stopTick()
      if (player?.destroy) player.destroy()
      playerRef.current = null
      setPlayerReady(false)
    }
  }, [videoId, embedSrc, startTick, stopTick, syncTime, syncPlayerSize])

  useEffect(() => {
    const shell = shellRef.current
    if (!shell || !playerReady) return undefined

    syncPlayerSize()

    const observer = new ResizeObserver(() => {
      syncPlayerSize()
    })
    observer.observe(shell)

    const onOrientation = () => {
      window.requestAnimationFrame(syncPlayerSize)
    }
    window.addEventListener('orientationchange', onOrientation)

    return () => {
      observer.disconnect()
      window.removeEventListener('orientationchange', onOrientation)
    }
  }, [playerReady, syncPlayerSize])

  useEffect(() => {
    const fallback = window.setTimeout(markShellReady, 2800)
    return () => window.clearTimeout(fallback)
  }, [videoId, markShellReady])

  useEffect(() => {
    if (!playerReady) return undefined
    tryAutoplay()

    const shell = shellRef.current
    if (!shell) return undefined

    const viewObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) tryAutoplay()
      },
      { threshold: 0.12 },
    )
    viewObserver.observe(shell)

    return () => {
      viewObserver.disconnect()
    }
  }, [playerReady, tryAutoplay])

  const togglePlay = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (playing) {
      player.pauseVideo()
    } else {
      player.playVideo()
    }
  }, [playing])

  const onShieldClick = (event) => {
    event.stopPropagation()
    togglePlay()
  }

  const onShieldKeyDown = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      togglePlay()
    }
  }

  const onSeek = (event) => {
    const value = Number(event.target.value)
    setCurrent(value)
    const player = playerRef.current
    if (player?.seekTo) player.seekTo(value, true)
  }

  const onVolume = (event) => {
    const value = Number(event.target.value)
    setVolume(value)
    const player = playerRef.current
    if (!player) return
    player.setVolume(value)
    if (value > 0 && muted) {
      player.unMute()
      setMuted(false)
    }
  }

  const toggleMute = () => {
    const player = playerRef.current
    if (!player) return
    if (muted) {
      player.unMute()
      if (volume === 0) {
        player.setVolume(70)
        setVolume(70)
      }
      setMuted(false)
    } else {
      player.mute()
      setMuted(true)
    }
  }

  const toggleFullscreen = async () => {
    const shell = shellRef.current
    if (!shell) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await shell.requestFullscreen()
      }
    } catch {
      /* unsupported */
    }
  }

  return (
    <div
      ref={shellRef}
      className="video-frame home-video-embed home-video-player"
    >
      <div className="home-video-player__host" ref={hostRef}>
        <div className="home-video-player__surface">
          {embedSrc ? (
            <iframe
              ref={iframeRef}
              className="home-video-player__iframe"
              src={embedSrc}
              title="YouTube video player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={markShellReady}
            />
          ) : null}
        </div>
      </div>
      {!ready ? <div className="home-video-player__loading" aria-hidden="true" /> : null}
      <button
        type="button"
        className="home-video-player__shield"
        aria-label={playing ? `Pause ${videoTitle}` : `Play ${videoTitle}`}
        onClick={onShieldClick}
        onKeyDown={onShieldKeyDown}
      />
      <div className="home-video-player__chrome" role="group" aria-label="Video controls">
        <label className="visually-hidden" htmlFor={progressId}>
          Seek
        </label>
        <input
          id={progressId}
          className="home-video-player__progress"
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(current, duration || 0)}
          aria-valuemin={0}
          aria-valuemax={duration || 0}
          aria-valuenow={Math.floor(current)}
          aria-label="Seek"
          onChange={onSeek}
        />
        <div className="home-video-player__toolbar">
          <button
            type="button"
            className="home-video-player__btn home-video-player__btn--play"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            <span className="home-video-player__glyph" aria-hidden="true">
              {playing ? '❚❚' : '▶'}
            </span>
            <span className="home-video-player__btn-label">
              {playing ? 'Pause' : 'Play'}
            </span>
          </button>
          <span className="home-video-player__time" aria-live="off">
            {formatTime(current)} / {formatTime(duration)}
          </span>
          <button
            type="button"
            className="home-video-player__btn home-video-player__btn--mute"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            <span className="home-video-player__glyph" aria-hidden="true">
              {muted ? '🔇' : '🔊'}
            </span>
            <span className="home-video-player__btn-label">
              {muted ? 'Unmute' : 'Mute'}
            </span>
          </button>
          <label className="visually-hidden" htmlFor={volumeId}>
            Volume
          </label>
          <input
            id={volumeId}
            className="home-video-player__volume"
            type="range"
            min={0}
            max={100}
            step={1}
            value={muted ? 0 : volume}
            aria-label="Volume"
            onChange={onVolume}
          />
          <button
            type="button"
            className="home-video-player__btn home-video-player__btn--fs"
            onClick={toggleFullscreen}
            aria-label="Fullscreen"
          >
            <span className="home-video-player__glyph" aria-hidden="true">
              ⛶
            </span>
            <span className="home-video-player__btn-label">Fullscreen</span>
          </button>
          <a
            className="home-video-player__yt"
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Watch on YouTube"
          >
            <span className="home-video-player__yt-mark" aria-hidden="true">
              ▶
            </span>
            <span className="home-video-player__yt-text">YouTube</span>
          </a>
        </div>
      </div>
    </div>
  )
}
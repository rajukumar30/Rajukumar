'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import type { SiteContent } from '@/types'
import { cssVars } from '@/lib/utils'

const RING = 226.2 // circumference of the progress ring (r = 36)

function Word({ word, i }: { word: string; i: number }) {
  return (
    <span className="wd" style={cssVars({ '--i': i })}>
      <span>{word}</span>
    </span>
  )
}

export default function Hero({ hero, photoAlt }: { hero: SiteContent['hero']; photoAlt: string }) {
  const { captions, durationMs } = hero.reel
  const [active, setActive] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [caption, setCaption] = useState(-1)
  const [narrated, setNarrated] = useState(false)
  const [muted, setMuted] = useState(false)
  const [loading, setLoading] = useState(false)
  const elapsed = useRef(0)
  const lastTick = useRef(0)
  const raf = useRef(0)
  const ring = useRef<SVGCircleElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const mode = useRef<'idle' | 'audio' | 'silent'>('idle')
  const attempt = useRef(0)
  const activeRef = useRef(false)
  // Approximate scene cues based on the narration's natural pauses.
  const scenes = [
    { at: 0, text: 'Raju Kumar' },
    { at: 2.17, text: 'Software Engineer. Problem Solver. Builder.' },
    { at: 7.60, text: 'NIT Mizoram · Digit Insurance' },
    { at: 13.96, text: 'Java · Spring Boot · Microservices' },
    { at: 20.37, text: 'Faster. Smarter. More reliable.' },
    { at: 26.30, text: 'Turning ideas into real products.' },
    { at: 34.84, text: 'Engineering with purpose.' },
    { at: 41.68, text: 'Welcome to byraju.' },
  ]

  const paint = (ms: number, total: number, withVoice: boolean) => {
    ring.current?.style.setProperty('stroke-dashoffset', String(RING * (1 - Math.min(1, ms / Math.max(1, total)))))
    if (withVoice) {
      let index = 0
      for (let i = 1; i < scenes.length; i++) if (ms >= scenes[i].at * 1000) index = i
      setCaption(index)
    } else {
      setCaption(Math.max(0, Math.min(captions.length - 1, Math.floor(ms / (durationMs / captions.length)))))
    }
  }

  const stop = (finished: boolean) => {
    ++attempt.current
    cancelAnimationFrame(raf.current)
    audio.current?.pause()
    setPlaying(false)
    setLoading(false)
    if (finished) {
      activeRef.current = false
      mode.current = 'idle'
      elapsed.current = 0
      if (audio.current && audio.current.readyState > 0) audio.current.currentTime = 0
      setCaption(-1)
      setActive(false)
      ring.current?.style.setProperty('stroke-dashoffset', String(RING))
    }
  }

  const frame = (now: number) => {
    if (mode.current === 'audio') {
      const a = audio.current
      if (!a || a.paused || a.ended) return
      paint(a.currentTime * 1000, (Number.isFinite(a.duration) ? a.duration : 44.43425) * 1000, true)
    } else if (mode.current === 'silent') {
      elapsed.current += now - lastTick.current
      if (elapsed.current >= durationMs) { stop(true); return }
      paint(elapsed.current, durationMs, false)
    } else return
    lastTick.current = now
    raf.current = requestAnimationFrame(frame)
  }

  const playSilent = () => {
    mode.current = 'silent'
    setNarrated(false)
    setLoading(false)
    setPlaying(true)
    paint(elapsed.current, durationMs, false)
    lastTick.current = performance.now()
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(frame)
  }

  const toggleReel = async () => {
    if (playing || loading) { stop(false); return }
    activeRef.current = true
    setActive(true)
    if (mode.current === 'silent') { playSilent(); return }
    const a = audio.current
    if (!a) { playSilent(); return }
    const id = ++attempt.current
    setLoading(true)
    try {
      await a.play()
      if (id !== attempt.current || !activeRef.current) return
      mode.current = 'audio'
      setNarrated(true)
      setLoading(false)
      setPlaying(true)
      paint(a.currentTime * 1000, (Number.isFinite(a.duration) ? a.duration : 44.43425) * 1000, true)
      cancelAnimationFrame(raf.current)
      raf.current = requestAnimationFrame(frame)
    } catch {
      if (id !== attempt.current) return
      a.pause()
      playSilent()
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && activeRef.current) stop(true) }
    const onHide = () => { if (document.hidden && activeRef.current) stop(false) }
    const onPageHide = () => { if (activeRef.current) stop(true) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('visibilitychange', onHide)
    const a = audio.current
    return () => {
      ++attempt.current
      cancelAnimationFrame(raf.current)
      a?.pause()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('visibilitychange', onHide)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const prefix = hero.titlePrefix.split(' ')
  const highlight = hero.titleHighlight.split(' ')

  return (
    <section className={`hero${active ? ' pl' : ''}`} id="top">
      <audio ref={audio} src="/reel-voice.mp3" preload="none" onEnded={() => stop(true)} onError={() => { if (mode.current === 'audio' && activeRef.current) stop(true) }} />
      <div className="bk" />
      <div className="ph" role="img" aria-label={photoAlt} />
      <div className="shade" />
      <div className="hc">
        <span className="tag hr">{hero.tag}</span>
        <h1>
          {prefix.map((w, i) => (
            <Fragment key={i}>
              <Word word={w} i={i} />{' '}
            </Fragment>
          ))}
          <span className="out">
            {highlight.map((w, i) => (
              <Fragment key={i}>
                <Word word={w} i={prefix.length + i} />
                {i < highlight.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </span>
        </h1>
        <p className="lead hr" style={cssVars({ '--i': 3 })}>
          {hero.lead}
        </p>
        <div className="btns hr" style={cssVars({ '--i': 4 })}>
          <a className="btn w" href={hero.primaryCta.href}>
            {hero.primaryCta.label}
          </a>
          <a className="btn o" href={hero.secondaryCta.href}>
            {hero.secondaryCta.label}
          </a>
        </div>
      </div>

      <div className={`scr hr${active ? ' on' : ''}${playing ? ' playing' : ''}`} style={cssVars({ '--i': 5 })}>
        <button className="rb" type="button" aria-label={playing || loading ? 'Pause intro reel' : 'Play intro reel'} aria-pressed={playing} aria-busy={loading} onClick={toggleReel}>
          <svg className="rg" viewBox="0 0 76 76">
            <circle ref={ring} cx="38" cy="38" r="36" />
          </svg>
          <svg className="pi" viewBox="0 0 24 24">
            <path className="pp" d="M8 5v14l11-7z" />
            <g className="ps">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </g>
          </svg>
        </button>
        <span>{loading ? 'LOADING REEL' : (playing ? hero.reel.pauseLabel : hero.reel.playLabel).toUpperCase()}</span>
        {active && (
          <div className="reel-actions">
            {narrated && (
              <button type="button" aria-label={muted ? 'Unmute narration' : 'Mute narration'} aria-pressed={muted} onClick={() => {
                const a = audio.current
                if (!a) return
                a.muted = !a.muted
                setMuted(a.muted)
              }}>{muted ? 'UNMUTE' : 'MUTE'}</button>
            )}
            <button type="button" onClick={() => stop(true)}>CLOSE</button>
          </div>
        )}
        <div className="capw" aria-live="polite">
          {caption >= 0 && (
            <p key={caption} className="f">
              {narrated ? scenes[caption]?.text : captions[caption]}
            </p>
          )}
        </div>
      </div>
      <style>{`
        .reel-actions { display:flex; justify-content:center; gap:8px; margin-top:9px; }
        .reel-actions button { border:1px solid #ffffff48; border-radius:20px; color:#fff; background:#141414b0; font:600 10px 'Space Grotesk',sans-serif; letter-spacing:.08em; padding:7px 12px; cursor:pointer; }
        .reel-actions button:focus-visible { outline:2px solid white; outline-offset:3px; }
      `}</style>
    </section>
  )
}

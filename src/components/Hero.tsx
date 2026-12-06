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
  const [active, setActive] = useState(false) // reel started (caption box + dimmed CTAs)
  const [playing, setPlaying] = useState(false)
  const [caption, setCaption] = useState(-1)
  const elapsed = useRef(0)
  const lastTick = useRef(0)
  const raf = useRef(0)
  const ring = useRef<SVGCircleElement>(null)
  const photo = useRef<HTMLDivElement>(null)

  // Gentle parallax on the portrait
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY < window.innerHeight) photo.current?.style.setProperty('--py', `${window.scrollY * 0.1}px`)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf.current)
    }
  }, [])

  const stop = (finished: boolean) => {
    cancelAnimationFrame(raf.current)
    setPlaying(false)
    if (finished) {
      elapsed.current = 0
      setCaption(-1)
      setActive(false)
      ring.current?.style.setProperty('stroke-dashoffset', String(RING))
    }
  }

  const frame = (now: number) => {
    elapsed.current += now - lastTick.current
    lastTick.current = now
    if (elapsed.current >= durationMs) return stop(true)
    ring.current?.style.setProperty('stroke-dashoffset', String(RING * (1 - elapsed.current / durationMs)))
    setCaption(Math.min(captions.length - 1, Math.floor(elapsed.current / (durationMs / captions.length))))
    raf.current = requestAnimationFrame(frame)
  }

  const toggleReel = () => {
    if (playing) return stop(false)
    setPlaying(true)
    setActive(true)
    lastTick.current = performance.now()
    raf.current = requestAnimationFrame(frame)
  }

  const prefix = hero.titlePrefix.split(' ')
  const highlight = hero.titleHighlight.split(' ')

  return (
    <section className={`hero${active ? ' pl' : ''}`} id="top">
      <div className="bk" />
      <div className="ph" ref={photo} role="img" aria-label={photoAlt} />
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
        <button className="rb" type="button" aria-label={playing ? 'Pause intro reel' : 'Play intro reel'} aria-pressed={playing} onClick={toggleReel}>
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
        <span>{(playing ? hero.reel.pauseLabel : hero.reel.playLabel).toUpperCase()}</span>
        <div className="capw" aria-live="polite">
          {caption >= 0 && (
            <p key={caption} className="f">
              {captions[caption]}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

import type { ThemeConfig } from '@/types'

const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%/-]+\))$/i
const URL_OK = /^(\/[\w./%-]*|https:\/\/[\w./%?=&-]+)$/

/** Colours are validated so values saved by a future admin panel can never inject CSS. */
export const safeColor = (value: string, fallback: string) => (COLOR.test(value?.trim() ?? '') ? value.trim() : fallback)
export const safeUrl = (value: string, fallback = '/images/raju.webp') => (URL_OK.test(value ?? '') ? value : fallback)

/** Turns theme.json into the CSS variables used by globals.css. */
export function themeToCss(theme: ThemeConfig, photo: string): string {
  const c = theme.colors
  const light = theme.paper.light
  const dark = theme.paper.dark
  return (
    `:root{--photo:url("${safeUrl(photo)}");` +
    `--red:${safeColor(c.primary, '#ff2a1f')};--bg:${safeColor(c.background, '#0b0b0b')};` +
    `--ink:${safeColor(c.text, '#fff')};--mute:${safeColor(c.muted, '#a8a8a8')};` +
    `--card:${safeColor(c.card, '#161616')};--line:${safeColor(c.line, '#2a2a2a')};` +
    `--paper:${safeColor(light.background, '#fff')};--paper-ink:${safeColor(light.text, '#111')};--paper-mute:${safeColor(light.muted, '#555')}}` +
    `@media(prefers-color-scheme:dark){:root{--paper:${safeColor(dark.background, '#121212')};` +
    `--paper-ink:${safeColor(dark.text, '#f3f3f3')};--paper-mute:${safeColor(dark.muted, '#aaa')}}}`
  )
}

import site from '@/data/site.json'
import theme from '@/data/theme.json'
import type { SiteContent, ThemeConfig } from '@/types'

/**
 * Single access point for all editable content.
 * Today it reads the JSON files in src/data. When the admin panel exists,
 * swap these two functions to read from a database or CMS; nothing else changes.
 */
export function getSite(): SiteContent {
  return site as unknown as SiteContent
}

export function getTheme(): ThemeConfig {
  return theme as unknown as ThemeConfig
}

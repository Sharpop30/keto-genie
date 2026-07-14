import type { TrafficLight } from '../types'

export interface ParsedProduct {
  name: string
  netCarbs: number
  light: TrafficLight
}

export function parseProductSummary(input: string): ParsedProduct | null {
  const candidate = input
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .reverse()
    .find(line => line.includes('|'))

  if (!candidate) return null
  const parts = candidate.split('|').map(part => part.trim()).filter(Boolean)
  if (parts.length < 3) return null

  const lightMatch = parts.find(part => /ירוק|צהוב|אדום/.test(part))?.match(/ירוק|צהוב|אדום/)
  const carbPart = parts.slice(1).find(part => /\d/.test(part))
  const carbMatch = carbPart?.match(/\d+(?:[.,]\d+)?/)
  const name = parts[0].replace(/^(שם מוצר|מוצר)\s*[:\-]?\s*/i, '').trim()

  if (!name || !carbMatch || !lightMatch) return null
  return {
    name,
    netCarbs: Number(carbMatch[0].replace(',', '.')),
    light: lightMatch[0] as TrafficLight,
  }
}

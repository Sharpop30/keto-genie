import { describe, expect, it } from 'vitest'
import { parseProductSummary } from './productParser'

describe('parseProductSummary', () => {
  it('parses the structured final line from a longer response', () => {
    const result = parseProductSummary('בדיקה מלאה\nמומלץ במידה\nטחינה גולמית | 3.2 גרם | ירוק')
    expect(result).toEqual({ name: 'טחינה גולמית', netCarbs: 3.2, light: 'ירוק' })
  })

  it('supports a labeled product name and decimal comma', () => {
    const result = parseProductSummary("שם מוצר: שוקולד 85% | פחמימות נטו 4,5 ל-100 ג' | צהוב")
    expect(result).toEqual({ name: 'שוקולד 85%', netCarbs: 4.5, light: 'צהוב' })
  })

  it('rejects malformed summaries', () => {
    expect(parseProductSummary('אין כאן שורה מובנית')).toBeNull()
    expect(parseProductSummary('מוצר | ללא נתון | ירוק')).toBeNull()
  })
})

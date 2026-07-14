import type { DayPlan, Recipe, RecipeIngredient } from '../types'

export interface ShoppingItem {
  key: string
  name: string
  dept: string
  amount: number | null
  unit: string
  textQuantities: string[]
  displayQuantity: string
}

const FRACTIONS: Record<string, number> = {
  'חצי': 0.5,
  'רבע': 0.25,
  'שליש': 1 / 3,
}

const UNIT_ALIASES: Record<string, string> = {
  'כף': 'כפות',
  'כפות': 'כפות',
  'כפית': 'כפיות',
  'כפיות': 'כפיות',
  'שן': 'שיני שום',
  'שיניים': 'שיני שום',
  'ביצה': 'יח׳',
  'ביצים': 'יח׳',
  'יחידה': 'יח׳',
  'יחידות': 'יח׳',
  'ענף': 'ענפים',
  'ענפים': 'ענפים',
  'קובייה': 'קוביות',
  'קוביות': 'קוביות',
  'מ״ל': 'מ״ל',
  'מ\"ל': 'מ״ל',
  'מל': 'מ״ל',
}

function normalizeName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  const aliases: Record<string, string> = {
    'ביצים': 'ביצה',
    'בצל בינוני': 'בצל',
    'בצל קטן': 'בצל',
  }
  return aliases[trimmed] ?? trimmed
}

function normalizeUnit(unit: string): string {
  const clean = unit.trim().replace(/^של\s+/, '')
  return UNIT_ALIASES[clean] ?? (clean || 'יח׳')
}

export function parseQuantity(value: string): { amount: number | null; unit: string; original: string } {
  const original = value.trim()
  const numeric = original.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/)
  if (numeric) {
    return {
      amount: Number(numeric[1].replace(',', '.')),
      unit: normalizeUnit(numeric[2]),
      original,
    }
  }

  for (const [word, amount] of Object.entries(FRACTIONS)) {
    if (original.startsWith(word)) {
      return { amount, unit: normalizeUnit(original.slice(word.length)), original }
    }
  }

  return { amount: null, unit: '', original }
}

function formatAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100
  const whole = Math.floor(rounded)
  const fraction = Math.round((rounded - whole) * 100) / 100
  const glyphs: Record<string, string> = { '0.25': '¼', '0.33': '⅓', '0.5': '½', '0.67': '⅔', '0.75': '¾' }
  const glyph = glyphs[String(fraction)]
  if (glyph) return whole ? `${whole}${glyph}` : glyph
  return new Intl.NumberFormat('he-IL', { maximumFractionDigits: 2 }).format(rounded)
}

function scaleIngredient(ingredient: RecipeIngredient, multiplier: number) {
  const parsed = parseQuantity(ingredient.qty)
  return { ...parsed, amount: parsed.amount === null ? null : parsed.amount * multiplier }
}

export function buildShoppingList(days: DayPlan[], recipes: Recipe[]): ShoppingItem[] {
  const map = new Map<string, Omit<ShoppingItem, 'displayQuantity'>>()

  for (const day of days) {
    if (!day.meal || day.meal.kind !== 'recipe') continue
    const recipe = recipes.find(item => String(item.id) === String(day.meal?.kind === 'recipe' ? day.meal.recipeId : ''))
    if (!recipe) continue
    const multiplier = day.meal.portions / recipe.servings

    for (const ingredient of recipe.ingredients) {
      const scaled = scaleIngredient(ingredient, multiplier)
      const name = normalizeName(ingredient.name)
      const unit = scaled.unit
      const key = `${ingredient.dept}|${name}|${unit || scaled.original}`.toLocaleLowerCase('he')
      const existing = map.get(key)
      if (!existing) {
        map.set(key, {
          key,
          name,
          dept: ingredient.dept,
          amount: scaled.amount,
          unit,
          textQuantities: scaled.amount === null ? [scaled.original] : [],
        })
      } else if (scaled.amount !== null && existing.amount !== null) {
        existing.amount += scaled.amount
      } else if (!existing.textQuantities.includes(scaled.original)) {
        existing.textQuantities.push(scaled.original)
      }
    }
  }

  return [...map.values()].map(item => ({
    ...item,
    displayQuantity: item.amount !== null
      ? `${formatAmount(item.amount)}${item.unit ? ` ${item.unit}` : ''}`
      : item.textQuantities.join(' + '),
  }))
}

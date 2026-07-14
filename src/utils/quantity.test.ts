import { describe, expect, it } from 'vitest'
import type { DayPlan, Recipe } from '../types'
import { buildShoppingList, parseQuantity } from './quantity'

const recipe: Recipe = {
  id: 'one',
  name: 'מתכון בדיקה',
  category: 'ארוחות',
  servings: 2,
  timeMinutes: 10,
  tags: [],
  macrosPerServing: { netCarbs: 2, protein: 20, fat: 15, kcal: 250 },
  ingredients: [
    { name: 'שמן זית', qty: '2 כפות', dept: 'יבשים ותבלינים' },
    { name: 'בצל קטן', qty: '1', dept: 'ירקות' },
    { name: 'פטרוזיליה', qty: 'חצי צרור', dept: 'ירקות' },
  ],
  steps: ['מערבבים'],
}

function day(date: string, portions: number): DayPlan {
  return {
    date,
    homeMealType: 'ערב',
    actualMeals: 2,
    workMeal: false,
    note: '',
    completed: false,
    meal: { kind: 'recipe', recipeId: 'one', portions },
  }
}

describe('parseQuantity', () => {
  it('parses numeric and Hebrew fractional quantities', () => {
    expect(parseQuantity('700 גרם')).toMatchObject({ amount: 700, unit: 'גרם' })
    expect(parseQuantity('חצי צרור')).toMatchObject({ amount: 0.5, unit: 'צרור' })
  })

  it('keeps non numeric instructions as text', () => {
    expect(parseQuantity('לפי הטעם')).toMatchObject({ amount: null, original: 'לפי הטעם' })
  })
})

describe('buildShoppingList', () => {
  it('scales and combines repeated ingredients', () => {
    const list = buildShoppingList([day('2026-07-12', 1), day('2026-07-13', 2)], [recipe])
    expect(list.find(item => item.name === 'שמן זית')?.displayQuantity).toBe('3 כפות')
    expect(list.find(item => item.name === 'בצל')?.displayQuantity).toBe('1½ יח׳')
    expect(list.find(item => item.name === 'פטרוזיליה')?.displayQuantity).toBe('¾ צרור')
  })

  it('ignores free-text meals', () => {
    const freeDay: DayPlan = { ...day('2026-07-12', 1), meal: { kind: 'free', text: 'סלט וביצים' } }
    expect(buildShoppingList([freeDay], [recipe])).toEqual([])
  })
})

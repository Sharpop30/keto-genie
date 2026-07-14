import { describe, expect, it } from 'vitest'
import seed from './seed-recipes.json'

describe('seed recipes', () => {
  it('contains the 11 supplied recipes with required MVP data', () => {
    expect(seed.recipes).toHaveLength(11)
    for (const recipe of seed.recipes) {
      expect(recipe.name).toBeTruthy()
      expect(recipe.servings).toBeGreaterThan(0)
      expect(recipe.timeMinutes).toBeGreaterThan(0)
      expect(recipe.ingredients.length).toBeGreaterThan(0)
      expect(recipe.steps.length).toBeGreaterThan(0)
      expect(recipe.macrosPerServing.netCarbs).toBeGreaterThanOrEqual(0)
      expect(recipe.macrosPerServing.status).toBe('estimate')
    }
  })
})

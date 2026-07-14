export type RecipeCategory = 'ארוחות' | 'קינוחים'

export type MacroStatus = 'estimate' | 'verified'

export interface Macros {
  netCarbs: number
  protein: number
  fat: number
  kcal: number
  status?: MacroStatus
}

export interface RecipeIngredient {
  name: string
  qty: string
  dept: string
}

export interface Recipe {
  id: string | number
  name: string
  category: RecipeCategory
  servings: number
  timeMinutes: number
  tags: string[]
  macrosPerServing: Macros
  ingredients: RecipeIngredient[]
  steps: string[]
  createdAt?: string
}

export type MealSelection =
  | { kind: 'recipe'; recipeId: string | number; portions: number }
  | { kind: 'free'; text: string }

export interface DayPlan {
  date: string
  homeMealType: 'צהריים' | 'ערב'
  actualMeals: 1 | 2
  workMeal: boolean
  note: string
  meal?: MealSelection
  completed: boolean
}

export interface WorkoutSlot {
  id: string
  date: string
  type: string
  duration: number
  completed: boolean
}

export interface WeekPlan {
  weekStart: string
  days: DayPlan[]
  workouts: WorkoutSlot[]
}

export type TrafficLight = 'ירוק' | 'צהוב' | 'אדום'

export interface CheckedProduct {
  id: string
  name: string
  netCarbs: number
  light: TrafficLight
  checkedAt: string
  raw: string
}

export interface Vendor {
  id: string
  name: string
  url: string
  category: string
  coupon: string
  validUntil: string
  note: string
}

export interface MacroTarget {
  netCarbs: number
  protein: number
  fat: number
}

export interface AppSettings {
  displayName: string
  ketoStartDate: string
  weeklyWorkoutGoal: number
  productAgentUrl: string
  mealAgentUrl: string
  freeAgentUrl: string
  macroTargets: {
    oneMeal: MacroTarget
    twoMeals: MacroTarget
  }
}

export interface AppData {
  schemaVersion: number
  recipes: Recipe[]
  plans: Record<string, WeekPlan>
  shoppingChecks: Record<string, boolean>
  checkedProducts: CheckedProduct[]
  vendors: Vendor[]
  settings: AppSettings
}

export type AppScreen = 'home' | 'recipes' | 'planner' | 'shopping' | 'more'

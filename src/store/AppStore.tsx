import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { openDB } from 'idb'
import seedData from '../data/seed-recipes.json'
import type {
  AppData,
  AppSettings,
  CheckedProduct,
  DayPlan,
  Recipe,
  Vendor,
  WeekPlan,
  WorkoutSlot,
} from '../types'
import { addWeeks, getWeekDates, weekStartIso } from '../utils/date'

const DB_NAME = 'keto-genie'
const STORE_NAME = 'app-state'
const STATE_KEY = 'primary'

const dbPromise = openDB(DB_NAME, 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME)
  },
})

async function readStoredData(): Promise<AppData | undefined> {
  try {
    return await (await dbPromise).get(STORE_NAME, STATE_KEY)
  } catch {
    const fallback = localStorage.getItem('keto-genie-state')
    return fallback ? JSON.parse(fallback) : undefined
  }
}

async function writeStoredData(data: AppData): Promise<void> {
  try {
    await (await dbPromise).put(STORE_NAME, data, STATE_KEY)
  } catch {
    localStorage.setItem('keto-genie-state', JSON.stringify(data))
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const DEFAULT_SETTINGS: AppSettings = {
  displayName: '',
  ketoStartDate: '',
  weeklyWorkoutGoal: 3,
  productAgentUrl: '',
  mealAgentUrl: '',
  freeAgentUrl: '',
  macroTargets: {
    oneMeal: { netCarbs: 15, protein: 70, fat: 85 },
    twoMeals: { netCarbs: 10, protein: 45, fat: 55 },
  },
}

export function createEmptyWeekPlan(start: string): WeekPlan {
  const dates = getWeekDates(start)
  const days: DayPlan[] = dates.map((date, index) => {
    const oneMeal = [2, 5, 6].includes(index)
    return {
      date,
      homeMealType: index === 6 ? 'צהריים' : 'ערב',
      actualMeals: oneMeal ? 1 : 2,
      workMeal: [1, 3, 4].includes(index),
      note: '',
      completed: false,
    }
  })

  return {
    weekStart: start,
    days,
    workouts: [0, 2, 4].map(index => ({
      id: makeId('workout'),
      date: dates[index],
      type: 'הליכה',
      duration: 40,
      completed: false,
    })),
  }
}

function createDemoWeek(recipes: Recipe[]): WeekPlan {
  const plan = createEmptyWeekPlan(weekStartIso())
  const meals = recipes.filter(recipe => recipe.category === 'ארוחות')
  plan.days = plan.days.map((day, index) => ({
    ...day,
    meal: meals.length
      ? { kind: 'recipe' as const, recipeId: meals[index % meals.length].id, portions: index === 6 ? 2 : 1 }
      : undefined,
  }))
  return plan
}

export function createInitialData(): AppData {
  const recipes = (seedData.recipes as Recipe[]).map(recipe => ({ ...recipe }))
  const currentPlan = createDemoWeek(recipes)
  return {
    schemaVersion: 1,
    recipes,
    plans: { [currentPlan.weekStart]: currentPlan },
    shoppingChecks: {},
    checkedProducts: [],
    vendors: [],
    settings: DEFAULT_SETTINGS,
  }
}

function normalizeImportedData(value: unknown): AppData {
  if (!value || typeof value !== 'object') throw new Error('קובץ הגיבוי אינו תקין')
  const candidate = value as Partial<AppData>
  if (!Array.isArray(candidate.recipes) || !candidate.plans || !candidate.settings) {
    throw new Error('חסרים בקובץ נתוני מתכונים, תוכניות או הגדרות')
  }
  return {
    schemaVersion: 1,
    recipes: candidate.recipes,
    plans: candidate.plans,
    shoppingChecks: candidate.shoppingChecks ?? {},
    checkedProducts: candidate.checkedProducts ?? [],
    vendors: candidate.vendors ?? [],
    settings: { ...DEFAULT_SETTINGS, ...candidate.settings },
  }
}

interface AppStoreValue {
  data: AppData
  loading: boolean
  ensureWeek: (start: string) => void
  updateDay: (weekStart: string, date: string, patch: Partial<DayPlan>) => void
  copyPreviousWeek: (targetWeek: string) => boolean
  updateWorkout: (weekStart: string, workoutId: string, patch: Partial<WorkoutSlot>) => void
  addWorkout: (weekStart: string, workout: Omit<WorkoutSlot, 'id'>) => void
  deleteWorkout: (weekStart: string, workoutId: string) => void
  addRecipe: (recipe: Omit<Recipe, 'id' | 'createdAt'>) => Recipe
  setShoppingChecked: (key: string, checked: boolean) => void
  clearShoppingChecks: (weekStart: string) => void
  addCheckedProduct: (product: Omit<CheckedProduct, 'id' | 'checkedAt'>) => void
  deleteCheckedProduct: (id: string) => void
  addVendor: (vendor: Omit<Vendor, 'id'>) => void
  deleteVendor: (id: string) => void
  updateSettings: (settings: Partial<AppSettings>) => void
  importData: (value: unknown) => void
  resetData: () => void
}

const AppStoreContext = createContext<AppStoreValue | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(createInitialData)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    readStoredData()
      .then(stored => {
        if (active && stored) setData(normalizeImportedData(stored))
      })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!loading) void writeStoredData(data)
  }, [data, loading])

  const ensureWeek = useCallback((start: string) => {
    setData(current => current.plans[start]
      ? current
      : { ...current, plans: { ...current.plans, [start]: createEmptyWeekPlan(start) } })
  }, [])

  const updateDay = useCallback((start: string, date: string, patch: Partial<DayPlan>) => {
    setData(current => {
      const plan = current.plans[start] ?? createEmptyWeekPlan(start)
      return {
        ...current,
        plans: {
          ...current.plans,
          [start]: { ...plan, days: plan.days.map(day => day.date === date ? { ...day, ...patch } : day) },
        },
      }
    })
  }, [])

  const copyPreviousWeek = useCallback((targetWeek: string): boolean => {
    const source = data.plans[addWeeks(targetWeek, -1)]
    if (!source) return false
    const dates = getWeekDates(targetWeek)
    setData(current => ({
      ...current,
      plans: {
        ...current.plans,
        [targetWeek]: {
          weekStart: targetWeek,
          days: source.days.map((day, index) => ({ ...day, date: dates[index], completed: false })),
          workouts: source.workouts.map(workout => ({
            ...workout,
            id: makeId('workout'),
            date: dates[Math.max(0, source.days.findIndex(day => day.date === workout.date))],
            completed: false,
          })),
        },
      },
    }))
    return true
  }, [data.plans])

  const updateWorkout = useCallback((start: string, workoutId: string, patch: Partial<WorkoutSlot>) => {
    setData(current => {
      const plan = current.plans[start] ?? createEmptyWeekPlan(start)
      return {
        ...current,
        plans: { ...current.plans, [start]: { ...plan, workouts: plan.workouts.map(item => item.id === workoutId ? { ...item, ...patch } : item) } },
      }
    })
  }, [])

  const addWorkout = useCallback((start: string, workout: Omit<WorkoutSlot, 'id'>) => {
    setData(current => {
      const plan = current.plans[start] ?? createEmptyWeekPlan(start)
      return {
        ...current,
        plans: { ...current.plans, [start]: { ...plan, workouts: [...plan.workouts, { ...workout, id: makeId('workout') }] } },
      }
    })
  }, [])

  const deleteWorkout = useCallback((start: string, workoutId: string) => {
    setData(current => {
      const plan = current.plans[start]
      if (!plan) return current
      return { ...current, plans: { ...current.plans, [start]: { ...plan, workouts: plan.workouts.filter(item => item.id !== workoutId) } } }
    })
  }, [])

  const addRecipe = useCallback((recipe: Omit<Recipe, 'id' | 'createdAt'>): Recipe => {
    const created = { ...recipe, id: makeId('recipe'), createdAt: new Date().toISOString() }
    setData(current => ({ ...current, recipes: [created, ...current.recipes] }))
    return created
  }, [])

  const setShoppingChecked = useCallback((key: string, checked: boolean) => {
    setData(current => ({ ...current, shoppingChecks: { ...current.shoppingChecks, [key]: checked } }))
  }, [])

  const clearShoppingChecks = useCallback((start: string) => {
    setData(current => ({
      ...current,
      shoppingChecks: Object.fromEntries(Object.entries(current.shoppingChecks).filter(([key]) => !key.startsWith(`${start}|`))),
    }))
  }, [])

  const addCheckedProduct = useCallback((product: Omit<CheckedProduct, 'id' | 'checkedAt'>) => {
    setData(current => ({
      ...current,
      checkedProducts: [{ ...product, id: makeId('product'), checkedAt: new Date().toISOString() }, ...current.checkedProducts],
    }))
  }, [])

  const deleteCheckedProduct = useCallback((id: string) => {
    setData(current => ({ ...current, checkedProducts: current.checkedProducts.filter(item => item.id !== id) }))
  }, [])

  const addVendor = useCallback((vendor: Omit<Vendor, 'id'>) => {
    setData(current => ({ ...current, vendors: [{ ...vendor, id: makeId('vendor') }, ...current.vendors] }))
  }, [])

  const deleteVendor = useCallback((id: string) => {
    setData(current => ({ ...current, vendors: current.vendors.filter(item => item.id !== id) }))
  }, [])

  const updateSettings = useCallback((settings: Partial<AppSettings>) => {
    setData(current => ({
      ...current,
      settings: {
        ...current.settings,
        ...settings,
        macroTargets: settings.macroTargets
          ? { ...current.settings.macroTargets, ...settings.macroTargets }
          : current.settings.macroTargets,
      },
    }))
  }, [])

  const importData = useCallback((value: unknown) => setData(normalizeImportedData(value)), [])
  const resetData = useCallback(() => setData(createInitialData()), [])

  const value = useMemo<AppStoreValue>(() => ({
    data,
    loading,
    ensureWeek,
    updateDay,
    copyPreviousWeek,
    updateWorkout,
    addWorkout,
    deleteWorkout,
    addRecipe,
    setShoppingChecked,
    clearShoppingChecks,
    addCheckedProduct,
    deleteCheckedProduct,
    addVendor,
    deleteVendor,
    updateSettings,
    importData,
    resetData,
  }), [
    data, loading, ensureWeek, updateDay, copyPreviousWeek, updateWorkout, addWorkout, deleteWorkout,
    addRecipe, setShoppingChecked, clearShoppingChecks, addCheckedProduct, deleteCheckedProduct, addVendor,
    deleteVendor, updateSettings, importData, resetData,
  ])

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}

export function useAppStore(): AppStoreValue {
  const value = useContext(AppStoreContext)
  if (!value) throw new Error('useAppStore must be used within AppStoreProvider')
  return value
}

import {
  CalendarCheck2,
  Check,
  ChevronLeft,
  CircleDashed,
  Footprints,
  PackageSearch,
  ScanLine,
  Sparkles,
  Utensils,
} from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useAppStore } from '../store/AppStore'
import type { AppScreen, DayPlan, MacroTarget, Recipe } from '../types'
import { addWeeks, dayName, formatLongDate, formatWeekRange, toIsoDate, weekStartIso } from '../utils/date'

function macroTone(value: number, target: number, inverse = false): 'good' | 'warn' | 'high' {
  if (inverse) {
    if (value <= target) return 'good'
    if (value <= target * 1.25) return 'warn'
    return 'high'
  }
  if (value >= target * 0.8) return 'good'
  if (value >= target * 0.6) return 'warn'
  return 'high'
}

function MacroSummary({ recipe, target, portions }: { recipe: Recipe; target: MacroTarget; portions: number }) {
  const macro = recipe.macrosPerServing
  return (
    <div className="macro-row" aria-label="ערכי מאקרו לארוחה">
      <span className={`macro-chip ${macroTone(macro.netCarbs * portions, target.netCarbs, true)}`}>
        <b>{macro.netCarbs * portions}</b> נטו
      </span>
      <span className={`macro-chip ${macroTone(macro.protein * portions, target.protein)}`}>
        <b>{macro.protein * portions}</b> חלבון
      </span>
      <span className={`macro-chip ${macroTone(macro.fat * portions, target.fat)}`}>
        <b>{macro.fat * portions}</b> שומן
      </span>
    </div>
  )
}

function MealCard({ day, recipe, onComplete, onOpenRecipes }: {
  day?: DayPlan
  recipe?: Recipe
  onComplete: () => void
  onOpenRecipes: () => void
}) {
  const { data } = useAppStore()
  const target = day?.actualMeals === 1 ? data.settings.macroTargets.oneMeal : data.settings.macroTargets.twoMeals
  return (
    <section className="today-card">
      <div className="today-card__eyebrow"><Utensils size={16} /> ארוחת הבית</div>
      {!day?.meal ? (
        <div className="empty-inline">
          <strong>הארוחה עדיין פתוחה</strong>
          <span>בחר מתכון או רשום ארוחה חופשית במתכנן.</span>
          <button className="button button--light" onClick={onOpenRecipes}>לבחירת מתכון <ChevronLeft size={17} /></button>
        </div>
      ) : day.meal.kind === 'free' ? (
        <>
          <div className="today-card__meal">
            <div><small>ארוחה חופשית</small><h3>{day.meal.text}</h3></div>
            <span className="meal-type">{day.homeMealType}</span>
          </div>
          <p className="muted">ארוחה חופשית אינה נכללת בחישוב המאקרו וברשימת הקניות.</p>
        </>
      ) : recipe ? (
        <>
          <div className="today-card__meal">
            <div><small>{day.homeMealType} · {day.meal.portions} {day.meal.portions === 1 ? 'מנה' : 'מנות'}</small><h3>{recipe.name}</h3></div>
            <div className="food-orb"><Sparkles size={20} /></div>
          </div>
          <MacroSummary recipe={recipe} target={target} portions={day.meal.portions} />
          {recipe.macrosPerServing.status === 'estimate' && <small className="estimate-note">המאקרו מבוסס על הערכה ראשונית</small>}
        </>
      ) : null}
      {day?.meal && (
        <button className={`completion-button ${day.completed ? 'is-complete' : ''}`} onClick={onComplete}>
          <span>{day.completed ? <Check size={17} /> : <CircleDashed size={17} />}</span>
          {day.completed ? 'בוצע לפי התוכנית' : 'סמן שבוצע לפי התוכנית'}
        </button>
      )}
    </section>
  )
}

export function HomeScreen({
  onNavigate,
  onOpenSettings,
}: {
  onNavigate: (screen: AppScreen) => void
  onOpenSettings: () => void
}) {
  const { data, ensureWeek, updateDay } = useAppStore()
  const start = weekStartIso()
  const todayIso = toIsoDate(new Date())

  useEffect(() => ensureWeek(start), [ensureWeek, start])
  const plan = data.plans[start]
  const today = plan?.days.find(day => day.date === todayIso) ?? plan?.days[0]
  const recipe = today?.meal?.kind === 'recipe'
    ? data.recipes.find(item => String(item.id) === String(today.meal?.kind === 'recipe' ? today.meal.recipeId : ''))
    : undefined

  const plannedMeals = plan?.days.filter(day => day.meal).length ?? 0
  const completedMeals = plan?.days.filter(day => day.completed).length ?? 0
  const completedWorkouts = plan?.workouts.filter(item => item.completed).length ?? 0
  const workoutGoal = data.settings.weeklyWorkoutGoal

  const chainWeeks = useMemo(() => Array.from({ length: 4 }, (_, index) => addWeeks(start, index - 3)).map(week => {
    const item = data.plans[week]
    return {
      week,
      nutrition: Boolean(item && item.days.every(day => day.meal && day.completed)),
      movement: Boolean(item && item.workouts.filter(workout => workout.completed).length >= workoutGoal),
    }
  }), [data.plans, start, workoutGoal])

  let nutritionStreak = 0
  for (let offset = 0; offset < 52; offset += 1) {
    const item = data.plans[addWeeks(start, -offset)]
    if (item?.days.every(day => day.meal && day.completed)) nutritionStreak += 1
    else if (offset > 0 || completedMeals === 0) break
  }

  const ketoDays = data.settings.ketoStartDate
    ? Math.max(0, Math.floor((new Date(todayIso).getTime() - new Date(data.settings.ketoStartDate).getTime()) / 86_400_000) + 1)
    : null

  const launchAgent = (url: string) => {
    if (!url) return onOpenSettings()
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="screen-stack">
      <section className="week-hero">
        <div>
          <span>{dayName(today?.date ?? todayIso)}, {formatLongDate(today?.date ?? todayIso)}</span>
          <h2>{data.settings.displayName ? `בוקר טוב, ${data.settings.displayName}` : 'היום כבר מתוכנן'}</h2>
          <p>{today?.actualMeals === 1 ? 'יום של ארוחה אחת' : 'יום של שתי ארוחות'}{today?.workMeal ? ' · אוכל בעבודה' : ''}</p>
        </div>
        <div className="week-hero__mark"><span>{plannedMeals}</span><small>מתוך 7</small></div>
      </section>

      <MealCard
        day={today}
        recipe={recipe}
        onComplete={() => today && updateDay(start, today.date, { completed: !today.completed })}
        onOpenRecipes={() => onNavigate('planner')}
      />

      <section className="progress-card">
        <div className="section-heading">
          <div><span className="section-kicker">תמונת השבוע</span><h3>{formatWeekRange(start)}</h3></div>
          <button className="text-button" onClick={() => onNavigate('planner')}>למתכנן <ChevronLeft size={16} /></button>
        </div>
        <div className="dual-progress">
          <div className="progress-stat">
            <span className="progress-stat__icon purple"><CalendarCheck2 size={19} /></span>
            <div><strong>{completedMeals}/{plannedMeals || 7}</strong><small>ארוחות בוצעו</small></div>
            <div className="progress-track"><i style={{ width: `${plannedMeals ? (completedMeals / plannedMeals) * 100 : 0}%` }} /></div>
          </div>
          <div className="progress-stat">
            <span className="progress-stat__icon gold"><Footprints size={19} /></span>
            <div><strong>{completedWorkouts}/{workoutGoal}</strong><small>אימונים השבוע</small></div>
            <div className="progress-track gold"><i style={{ width: `${Math.min(100, (completedWorkouts / Math.max(1, workoutGoal)) * 100)}%` }} /></div>
          </div>
        </div>
      </section>

      <section className="streak-card">
        <div className="section-heading">
          <div><span className="section-kicker">שרשרת התמדה</span><h3>{nutritionStreak ? `${nutritionStreak} שבועות ברצף` : 'השבוע הראשון מתחיל כאן'}</h3></div>
          {ketoDays !== null
            ? <span className="days-badge"><b>{ketoDays}</b> ימים בקיטו</span>
            : <button className="text-button" onClick={onOpenSettings}>הוסף תאריך התחלה</button>}
        </div>
        <div className="chain-row">
          {chainWeeks.map((week, index) => (
            <div className="chain-week" key={week.week}>
              <div className="split-ring" aria-label={`תזונה ${week.nutrition ? 'הושלמה' : 'טרם הושלמה'}, תנועה ${week.movement ? 'הושלמה' : 'טרם הושלמה'}`}>
                <span className={week.nutrition ? 'done' : ''} />
                <span className={week.movement ? 'done' : ''} />
              </div>
              <small>{index === 3 ? 'השבוע' : `-${3 - index}`}</small>
            </div>
          ))}
        </div>
        <div className="chain-legend"><span><i className="purple-dot" /> תזונה</span><span><i className="gold-dot" /> תנועה</span></div>
      </section>

      <section>
        <div className="section-heading"><div><span className="section-kicker">עזרה ברגע הנכון</span><h3>שאל את ג׳יני</h3></div></div>
        <div className="quick-actions">
          <button onClick={() => launchAgent(data.settings.productAgentUrl)}><PackageSearch /><span><strong>בדוק מוצר</strong><small>בסופר</small></span><ChevronLeft /></button>
          <button onClick={() => launchAgent(data.settings.mealAgentUrl)}><ScanLine /><span><strong>בדוק מנה</strong><small>בחוץ</small></span><ChevronLeft /></button>
        </div>
      </section>
    </div>
  )
}

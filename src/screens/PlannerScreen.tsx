import {
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Footprints,
  Plus,
  RotateCcw,
  Trash2,
  Utensils,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../store/AppStore'
import type { DayPlan, Recipe } from '../types'
import { addWeeks, dayName, formatShortDate, formatWeekRange, isToday, weekStartIso } from '../utils/date'

function macroClass(value: number, target: number, inverse = false) {
  if (inverse) return value <= target ? 'good' : value <= target * 1.25 ? 'warn' : 'high'
  return value >= target * 0.8 ? 'good' : value >= target * 0.6 ? 'warn' : 'high'
}

function DayPlannerCard({
  day,
  recipes,
  expanded,
  onToggle,
  onChange,
}: {
  day: DayPlan
  recipes: Recipe[]
  expanded: boolean
  onToggle: () => void
  onChange: (patch: Partial<DayPlan>) => void
}) {
  const { data } = useAppStore()
  const selectedRecipe = day.meal?.kind === 'recipe'
    ? recipes.find(recipe => String(recipe.id) === String(day.meal?.kind === 'recipe' ? day.meal.recipeId : ''))
    : undefined
  const target = day.actualMeals === 1 ? data.settings.macroTargets.oneMeal : data.settings.macroTargets.twoMeals
  const portions = day.meal?.kind === 'recipe' ? day.meal.portions : 1

  const setMode = (mode: string) => {
    if (mode === 'none') onChange({ meal: undefined, completed: false })
    else if (mode === 'free') onChange({ meal: { kind: 'free', text: '' }, completed: false })
    else onChange({ meal: { kind: 'recipe', recipeId: recipes[0]?.id ?? '', portions: 1 }, completed: false })
  }

  return (
    <article className={`day-planner-card ${expanded ? 'is-expanded' : ''} ${isToday(day.date) ? 'is-today' : ''}`}>
      <button className="day-card__summary" onClick={onToggle} aria-expanded={expanded}>
        <div className="day-date">
          <span>{dayName(day.date).replace('יום ', '')}</span>
          <b>{formatShortDate(day.date)}</b>
        </div>
        <div className="day-meal-summary">
          <small>{day.homeMealType} · {day.actualMeals === 1 ? 'ארוחה אחת' : 'שתי ארוחות'}</small>
          <strong>{selectedRecipe?.name ?? (day.meal?.kind === 'free' ? day.meal.text || 'ארוחה חופשית' : 'טרם תוכנן')}</strong>
          <div className="day-mini-tags">{day.workMeal && <span>אוכל בעבודה</span>}{day.completed && <span className="done"><Check size={12} /> בוצע</span>}</div>
        </div>
        <ChevronDown className="day-chevron" size={20} />
      </button>

      {expanded && (
        <div className="day-card__editor">
          <div className="choice-row">
            <div className="field compact"><label>ארוחת הבית</label><div className="mini-segment"><button className={day.homeMealType === 'צהריים' ? 'is-active' : ''} onClick={() => onChange({ homeMealType: 'צהריים' })}>צהריים</button><button className={day.homeMealType === 'ערב' ? 'is-active' : ''} onClick={() => onChange({ homeMealType: 'ערב' })}>ערב</button></div></div>
            <div className="field compact"><label>מספר ארוחות בפועל</label><div className="mini-segment"><button className={day.actualMeals === 1 ? 'is-active' : ''} onClick={() => onChange({ actualMeals: 1 })}>1</button><button className={day.actualMeals === 2 ? 'is-active' : ''} onClick={() => onChange({ actualMeals: 2 })}>2</button></div></div>
          </div>

          <div className="field"><label htmlFor={`meal-mode-${day.date}`}>איך מתכננים את הארוחה?</label><select id={`meal-mode-${day.date}`} value={!day.meal ? 'none' : day.meal.kind} onChange={event => setMode(event.target.value)}><option value="none">ללא ארוחה כרגע</option><option value="recipe">מתכון מהספרייה</option><option value="free">מלל חופשי</option></select></div>

          {day.meal?.kind === 'recipe' && (
            <div className="recipe-choice-box">
              <div className="field"><label htmlFor={`recipe-${day.date}`}>מתכון</label><select id={`recipe-${day.date}`} value={String(day.meal.recipeId)} onChange={event => onChange({ meal: { kind: 'recipe', recipeId: event.target.value, portions: day.meal?.kind === 'recipe' ? day.meal.portions : 1 }, completed: false })}>{recipes.map(recipe => <option value={String(recipe.id)} key={recipe.id}>{recipe.name} · {recipe.macrosPerServing.netCarbs} גר׳ נטו</option>)}</select></div>
              <div className="portion-control"><span><strong>מספר מנות להכנה</strong><small>הכמויות והקניות יתעדכנו</small></span><div><button onClick={() => onChange({ meal: { ...day.meal as Extract<NonNullable<DayPlan['meal']>, { kind: 'recipe' }>, portions: Math.max(1, portions - 1) } })}>−</button><b>{portions}</b><button onClick={() => onChange({ meal: { ...day.meal as Extract<NonNullable<DayPlan['meal']>, { kind: 'recipe' }>, portions: portions + 1 } })}>+</button></div></div>
              {selectedRecipe && (
                <div className="planner-macros">
                  <span className={macroClass(selectedRecipe.macrosPerServing.netCarbs * portions, target.netCarbs, true)}><b>{selectedRecipe.macrosPerServing.netCarbs * portions}</b> נטו</span>
                  <span className={macroClass(selectedRecipe.macrosPerServing.protein * portions, target.protein)}><b>{selectedRecipe.macrosPerServing.protein * portions}</b> חלבון</span>
                  <span className={macroClass(selectedRecipe.macrosPerServing.fat * portions, target.fat)}><b>{selectedRecipe.macrosPerServing.fat * portions}</b> שומן</span>
                </div>
              )}
            </div>
          )}

          {day.meal?.kind === 'free' && (
            <div className="field"><label htmlFor={`free-${day.date}`}>תיאור הארוחה</label><textarea id={`free-${day.date}`} rows={3} value={day.meal.text} placeholder="למשל: סלט, שלוש ביצים, גאודה וטונה" onChange={event => onChange({ meal: { kind: 'free', text: event.target.value }, completed: false })} /><small>מלל חופשי לא ייכלל במאקרו וברשימת הקניות.</small></div>
          )}

          <label className="toggle-line"><span><Utensils size={17} /><span><strong>אוכל בעבודה</strong><small>ציון עובדה, לא משבצת תכנון</small></span></span><input type="checkbox" checked={day.workMeal} onChange={event => onChange({ workMeal: event.target.checked })} /><i /></label>
          <div className="field"><label htmlFor={`note-${day.date}`}>הערה ליום</label><textarea id={`note-${day.date}`} rows={2} value={day.note} placeholder="אירוח, שינוי או תובנה לשבוע הבא" onChange={event => onChange({ note: event.target.value })} /></div>
          <button className={`completion-button ${day.completed ? 'is-complete' : ''}`} disabled={!day.meal} onClick={() => onChange({ completed: !day.completed })}><span>{day.completed ? <Check size={17} /> : <CalendarCheck2 size={17} />}</span>{day.completed ? 'הארוחה בוצעה לפי התכנון' : 'סמן בדיעבד כבוצע'}</button>
        </div>
      )}
    </article>
  )
}

export function PlannerScreen() {
  const { data, ensureWeek, updateDay, copyPreviousWeek, updateWorkout, addWorkout, deleteWorkout } = useAppStore()
  const [start, setStart] = useState(weekStartIso())
  const [expanded, setExpanded] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => ensureWeek(start), [ensureWeek, start])
  const plan = data.plans[start]
  useEffect(() => {
    if (plan && !expanded) setExpanded(plan.days.find(day => isToday(day.date))?.date ?? plan.days[0]?.date ?? '')
  }, [plan, expanded])

  const mealRecipes = useMemo(() => data.recipes.filter(recipe => recipe.category === 'ארוחות'), [data.recipes])
  if (!plan) return null
  const planned = plan.days.filter(day => day.meal).length
  const completed = plan.days.filter(day => day.completed).length
  const workoutDone = plan.workouts.filter(item => item.completed).length

  const doCopy = () => {
    const success = copyPreviousWeek(start)
    setNotice(success ? 'השבוע הקודם שוכפל. אפשר לבצע התאמות.' : 'לא נמצאה תוכנית בשבוע הקודם.')
    window.setTimeout(() => setNotice(''), 2800)
  }

  return (
    <div className="screen-stack planner-screen">
      <section className="week-switcher">
        <button aria-label="השבוע הבא" onClick={() => { setStart(value => addWeeks(value, 1)); setExpanded('') }}><ChevronRight /></button>
        <div><small>{start === weekStartIso() ? 'השבוע הנוכחי' : 'שבוע נבחר'}</small><strong>{formatWeekRange(start)}</strong></div>
        <button aria-label="השבוע הקודם" onClick={() => { setStart(value => addWeeks(value, -1)); setExpanded('') }}><ChevronLeft /></button>
      </section>

      <div className="planner-overview">
        <div><span><Utensils /></span><strong>{planned}/7</strong><small>ארוחות תוכננו</small></div>
        <div><span><CalendarCheck2 /></span><strong>{completed}/{planned || 7}</strong><small>בוצעו בפועל</small></div>
        <div><span><Footprints /></span><strong>{workoutDone}/{data.settings.weeklyWorkoutGoal}</strong><small>אימונים</small></div>
      </div>

      <button className="copy-week-button" onClick={doCopy}><Copy size={17} /> שכפל את השבוע הקודם</button>
      {notice && <div className="toast-inline">{notice}</div>}

      <section className="day-cards">
        {plan.days.map(day => (
          <DayPlannerCard
            key={day.date}
            day={day}
            recipes={mealRecipes}
            expanded={expanded === day.date}
            onToggle={() => setExpanded(value => value === day.date ? '' : day.date)}
            onChange={patch => updateDay(start, day.date, patch)}
          />
        ))}
      </section>

      <section className="workout-planner">
        <div className="section-heading"><div><span className="section-kicker">תנועה</span><h3>אימוני השבוע</h3></div><span className="goal-pill">יעד {data.settings.weeklyWorkoutGoal}</span></div>
        <p className="section-intro">הפעילות היא חצי עצמאי בשרשרת: שבוע חלש בתנועה לא מוחק את רצף התזונה.</p>
        <div className="workout-list">
          {plan.workouts.map(workout => (
            <div className={`workout-row ${workout.completed ? 'is-complete' : ''}`} key={workout.id}>
              <button className="workout-check" aria-label={workout.completed ? 'סמן כלא בוצע' : 'סמן כבוצע'} onClick={() => updateWorkout(start, workout.id, { completed: !workout.completed })}>{workout.completed ? <Check /> : <Dumbbell />}</button>
              <div className="workout-fields">
                <input aria-label="סוג פעילות" value={workout.type} onChange={event => updateWorkout(start, workout.id, { type: event.target.value })} />
                <div><select aria-label="יום האימון" value={workout.date} onChange={event => updateWorkout(start, workout.id, { date: event.target.value })}>{plan.days.map(day => <option value={day.date} key={day.date}>{dayName(day.date).replace('יום ', '')}</option>)}</select><label><input aria-label="משך בדקות" type="number" min="5" step="5" value={workout.duration} onChange={event => updateWorkout(start, workout.id, { duration: Number(event.target.value) })} /><span>דק׳</span></label></div>
              </div>
              <button className="icon-button mini danger" aria-label="מחיקת אימון" onClick={() => deleteWorkout(start, workout.id)}><Trash2 size={16} /></button>
            </div>
          ))}
        </div>
        <button className="add-row-button" onClick={() => addWorkout(start, { date: plan.days[0].date, type: 'הליכה', duration: 40, completed: false })}><Plus size={17} /> הוסף פעילות</button>
      </section>

      <button className="button button--light" onClick={() => { setStart(weekStartIso()); setExpanded('') }}><RotateCcw size={17} /> חזרה לשבוע הנוכחי</button>
    </div>
  )
}

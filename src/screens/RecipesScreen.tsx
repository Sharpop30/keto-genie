import {
  AlertCircle,
  Check,
  ChevronLeft,
  Clock3,
  Filter,
  Plus,
  Search,
  Snowflake,
  Sparkles,
  Timer,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { useAppStore } from '../store/AppStore'
import type { AppScreen, Recipe, RecipeCategory, RecipeIngredient } from '../types'
import { dayName, formatShortDate, weekStartIso } from '../utils/date'
import { parseQuantity } from '../utils/quantity'

const DEPARTMENTS = ['ירקות', 'חלב וביצים', 'בשר ודגים', 'יבשים ותבלינים', 'אחר']

function formatScaledQuantity(value: string, multiplier: number): string {
  const parsed = parseQuantity(value)
  if (parsed.amount === null) return value
  const amount = Math.round(parsed.amount * multiplier * 100) / 100
  return `${new Intl.NumberFormat('he-IL', { maximumFractionDigits: 2 }).format(amount)}${parsed.unit ? ` ${parsed.unit}` : ''}`
}

function RecipeCard({ recipe, onOpen }: { recipe: Recipe; onOpen: () => void }) {
  return (
    <button className="recipe-card" onClick={onOpen}>
      <div className={`recipe-card__visual ${recipe.category === 'קינוחים' ? 'dessert' : ''}`}>
        <span>{recipe.category === 'קינוחים' ? '🍫' : recipe.tags.includes('דגים') ? '🐟' : recipe.tags.includes('צמחוני') ? '🥒' : '🍽️'}</span>
        {recipe.tags.includes('מהיר') && <em><Timer size={13} /> מהיר</em>}
      </div>
      <div className="recipe-card__body">
        <div className="recipe-card__top">
          <h3>{recipe.name}</h3>
          <ChevronLeft size={19} />
        </div>
        <div className="recipe-card__meta"><span><Clock3 size={14} /> {recipe.timeMinutes} דק׳</span><span>{recipe.servings} מנות</span></div>
        <div className="recipe-card__footer">
          <strong><b>{recipe.macrosPerServing.netCarbs}</b> גר׳ נטו</strong>
          <span>{recipe.tags.slice(0, 2).join(' · ')}</span>
        </div>
      </div>
    </button>
  )
}

function RecipeForm({ onDone }: { onDone: (recipe: Recipe) => void }) {
  const { addRecipe } = useAppStore()
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([{ name: '', qty: '', dept: 'ירקות' }])
  const [steps, setSteps] = useState([''])
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const cleanIngredients = ingredients.filter(item => item.name.trim() && item.qty.trim())
    const cleanSteps = steps.map(step => step.trim()).filter(Boolean)
    if (!cleanIngredients.length || !cleanSteps.length) {
      setError('יש להוסיף לפחות מרכיב אחד ושלב הכנה אחד.')
      return
    }
    const recipe = addRecipe({
      name: String(form.get('name')).trim(),
      category: String(form.get('category')) as RecipeCategory,
      servings: Number(form.get('servings')),
      timeMinutes: Number(form.get('timeMinutes')),
      tags: String(form.get('tags')).split(',').map(tag => tag.trim()).filter(Boolean),
      macrosPerServing: {
        netCarbs: Number(form.get('netCarbs')),
        protein: Number(form.get('protein')),
        fat: Number(form.get('fat')),
        kcal: Number(form.get('kcal')),
        status: form.get('verified') ? 'verified' : 'estimate',
      },
      ingredients: cleanIngredients,
      steps: cleanSteps,
    })
    onDone(recipe)
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="field"><label htmlFor="recipe-name">שם המתכון</label><input id="recipe-name" name="name" required placeholder="למשל: שקשוקה ירוקה" /></div>
      <div className="form-grid two">
        <div className="field"><label htmlFor="recipe-category">קטגוריה</label><select id="recipe-category" name="category"><option>ארוחות</option><option>קינוחים</option></select></div>
        <div className="field"><label htmlFor="recipe-time">זמן הכנה</label><div className="input-suffix"><input id="recipe-time" name="timeMinutes" type="number" min="1" required defaultValue="20" /><span>דק׳</span></div></div>
      </div>
      <div className="field"><label htmlFor="recipe-servings">מספר מנות במתכון</label><input id="recipe-servings" name="servings" type="number" min="1" step="1" required defaultValue="2" /></div>

      <fieldset className="form-fieldset">
        <legend>מאקרו למנה <span>חובה</span></legend>
        <div className="macro-input-grid">
          <div className="field"><label htmlFor="netCarbs">פחמימות נטו</label><input id="netCarbs" name="netCarbs" type="number" min="0" step="0.1" required /></div>
          <div className="field"><label htmlFor="protein">חלבון</label><input id="protein" name="protein" type="number" min="0" step="0.1" required /></div>
          <div className="field"><label htmlFor="fat">שומן</label><input id="fat" name="fat" type="number" min="0" step="0.1" required /></div>
          <div className="field"><label htmlFor="kcal">קלוריות</label><input id="kcal" name="kcal" type="number" min="0" step="1" required /></div>
        </div>
        <label className="check-line"><input type="checkbox" name="verified" /><span><Check size={15} /></span>הערכים אומתו מול המוצרים בפועל</label>
      </fieldset>

      <div className="field"><label htmlFor="recipe-tags">תגיות</label><input id="recipe-tags" name="tags" placeholder="מהיר, להכנה מראש, עוף" /><small>יש להפריד תגיות בפסיקים</small></div>

      <fieldset className="form-fieldset">
        <legend>מרכיבים</legend>
        <div className="dynamic-list">
          {ingredients.map((ingredient, index) => (
            <div className="ingredient-editor" key={index}>
              <input aria-label={`שם מרכיב ${index + 1}`} placeholder="מרכיב" value={ingredient.name} onChange={event => setIngredients(items => items.map((item, i) => i === index ? { ...item, name: event.target.value } : item))} />
              <input aria-label={`כמות מרכיב ${index + 1}`} placeholder="כמות" value={ingredient.qty} onChange={event => setIngredients(items => items.map((item, i) => i === index ? { ...item, qty: event.target.value } : item))} />
              <select aria-label={`מחלקה למרכיב ${index + 1}`} value={ingredient.dept} onChange={event => setIngredients(items => items.map((item, i) => i === index ? { ...item, dept: event.target.value } : item))}>{DEPARTMENTS.map(dept => <option key={dept}>{dept}</option>)}</select>
              {ingredients.length > 1 && <button type="button" className="icon-button mini" aria-label="מחיקת מרכיב" onClick={() => setIngredients(items => items.filter((_, i) => i !== index))}><X size={16} /></button>}
            </div>
          ))}
        </div>
        <button type="button" className="add-row-button" onClick={() => setIngredients(items => [...items, { name: '', qty: '', dept: 'ירקות' }])}><Plus size={16} /> הוסף מרכיב</button>
      </fieldset>

      <fieldset className="form-fieldset">
        <legend>שלבי הכנה</legend>
        <div className="dynamic-list">
          {steps.map((step, index) => (
            <div className="step-editor" key={index}>
              <span>{index + 1}</span>
              <textarea aria-label={`שלב הכנה ${index + 1}`} rows={2} value={step} onChange={event => setSteps(items => items.map((item, i) => i === index ? event.target.value : item))} />
              {steps.length > 1 && <button type="button" className="icon-button mini" aria-label="מחיקת שלב" onClick={() => setSteps(items => items.filter((_, i) => i !== index))}><X size={16} /></button>}
            </div>
          ))}
        </div>
        <button type="button" className="add-row-button" onClick={() => setSteps(items => [...items, ''])}><Plus size={16} /> הוסף שלב</button>
      </fieldset>
      {error && <p className="form-error"><AlertCircle size={16} /> {error}</p>}
      <button className="button button--primary" type="submit">שמור מתכון</button>
    </form>
  )
}

function RecipeDetails({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const { data, updateDay } = useAppStore()
  const [servings, setServings] = useState(recipe.servings)
  const [adding, setAdding] = useState(false)
  const [dayDate, setDayDate] = useState(data.plans[weekStartIso()]?.days.find(day => !day.meal)?.date ?? data.plans[weekStartIso()]?.days[0]?.date ?? '')
  const [added, setAdded] = useState(false)
  const multiplier = servings / recipe.servings
  const week = data.plans[weekStartIso()]

  const addToWeek = () => {
    if (!dayDate) return
    updateDay(weekStartIso(), dayDate, { meal: { kind: 'recipe', recipeId: recipe.id, portions: servings } })
    setAdded(true)
    setTimeout(onClose, 550)
  }

  return (
    <div className="recipe-detail">
      <div className={`recipe-detail__hero ${recipe.category === 'קינוחים' ? 'dessert' : ''}`}>
        <div><span className="category-pill">{recipe.category}</span><h2>{recipe.name}</h2><p><Clock3 size={16} /> {recipe.timeMinutes} דקות · {recipe.tags.join(' · ')}</p></div>
        <span className="detail-emoji">{recipe.category === 'קינוחים' ? '🍫' : '🍽️'}</span>
      </div>
      <div className="detail-macros">
        <div><b>{recipe.macrosPerServing.netCarbs}</b><span>נטו</span></div>
        <div><b>{recipe.macrosPerServing.protein}</b><span>חלבון</span></div>
        <div><b>{recipe.macrosPerServing.fat}</b><span>שומן</span></div>
        <div><b>{recipe.macrosPerServing.kcal}</b><span>קל׳</span></div>
      </div>
      {recipe.macrosPerServing.status === 'estimate' && <div className="estimate-banner"><AlertCircle size={16} /><span>הערכים הם הערכה ראשונית למנה ויש לאמתם מול המוצרים בפועל.</span></div>}

      <div className="serving-stepper">
        <div><strong>כמויות להכנה</strong><small>המתכון המקורי: {recipe.servings} מנות</small></div>
        <div><button onClick={() => setServings(value => Math.max(1, value - 1))}>−</button><b>{servings}</b><button onClick={() => setServings(value => value + 1)}>+</button></div>
      </div>

      <section className="detail-section"><h3>מרכיבים</h3><ul className="ingredient-list">{recipe.ingredients.map((ingredient, index) => <li key={`${ingredient.name}-${index}`}><span>{ingredient.name}</span><b>{formatScaledQuantity(ingredient.qty, multiplier)}</b></li>)}</ul></section>
      <section className="detail-section"><h3>אופן ההכנה</h3><ol className="steps-list">{recipe.steps.map((step, index) => <li key={index}><span>{index + 1}</span><p>{step}</p></li>)}</ol></section>
      <div className="knowledge-inline"><Sparkles size={18} /><div><strong>ידע בהקשר</strong><p>פחמימות נטו הן סך הפחמימות פחות סיבים וסוכרים אלכוהוליים רלוונטיים. בדוק תמיד את התווית של המוצר שבו השתמשת.</p></div></div>

      {recipe.category === 'ארוחות' && !adding && <button className="button button--primary sticky-action" onClick={() => setAdding(true)}>הוסף לשבוע <ChevronLeft size={18} /></button>}
      {recipe.category === 'קינוחים' && <p className="helper-callout">שיבוץ קינוח כתוספת ליום מתוכנן לשלב הבא. קינוחים אינם משובצים כארוחת בית.</p>}
      {adding && (
        <div className="add-to-week-box">
          <label>לאיזה יום?</label>
          <select value={dayDate} onChange={event => setDayDate(event.target.value)}>
            {week?.days.map(day => <option value={day.date} key={day.date}>{dayName(day.date)} · {formatShortDate(day.date)}{day.meal ? ' · החלפה' : ''}</option>)}
          </select>
          <button className="button button--primary" onClick={addToWeek}>{added ? <><Check size={18} /> נוסף</> : 'אישור והוספה'}</button>
        </div>
      )}
    </div>
  )
}

export function RecipesScreen({ onNavigate: _onNavigate }: { onNavigate: (screen: AppScreen) => void }) {
  const { data } = useAppStore()
  const [category, setCategory] = useState<'הכול' | RecipeCategory>('ארוחות')
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('הכול')
  const [maxCarbs, setMaxCarbs] = useState(15)
  const [available, setAvailable] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selected, setSelected] = useState<Recipe | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const allTags = useMemo(() => ['הכול', ...new Set(data.recipes.flatMap(recipe => recipe.tags))], [data.recipes])
  const filtered = useMemo(() => {
    const tokens = available.split(',').map(value => value.trim()).filter(Boolean)
    return data.recipes.filter(recipe => {
      const inCategory = category === 'הכול' || recipe.category === category
      const matchesSearch = !search || `${recipe.name} ${recipe.tags.join(' ')} ${recipe.ingredients.map(item => item.name).join(' ')}`.includes(search)
      const matchesTag = tag === 'הכול' || recipe.tags.includes(tag)
      const matchesCarbs = recipe.macrosPerServing.netCarbs <= maxCarbs
      const ingredientText = recipe.ingredients.map(item => item.name).join(' ')
      const matchesAvailable = !tokens.length || tokens.every(token => ingredientText.includes(token))
      return inCategory && matchesSearch && matchesTag && matchesCarbs && matchesAvailable
    })
  }, [data.recipes, category, search, tag, maxCarbs, available])

  return (
    <div className="screen-stack recipes-screen">
      <div className="search-row">
        <label className="search-box"><Search size={19} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="חיפוש לפי שם או מרכיב" aria-label="חיפוש מתכונים" />{search && <button onClick={() => setSearch('')} aria-label="ניקוי חיפוש"><X size={16} /></button>}</label>
        <button className={`filter-button ${filtersOpen ? 'is-active' : ''}`} onClick={() => setFiltersOpen(value => !value)} aria-label="סינון"><Filter size={19} /></button>
      </div>

      <div className="segmented-control" role="tablist">
        {(['ארוחות', 'קינוחים', 'הכול'] as const).map(item => <button role="tab" aria-selected={category === item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>)}
      </div>

      {filtersOpen && (
        <section className="filter-panel">
          <div className="field"><label htmlFor="tag-filter">תגית</label><select id="tag-filter" value={tag} onChange={event => setTag(event.target.value)}>{allTags.map(item => <option key={item}>{item}</option>)}</select></div>
          <div className="field range-field"><label htmlFor="carb-filter">עד <b>{maxCarbs}</b> גר׳ פחמימות נטו</label><input id="carb-filter" type="range" min="0" max="20" value={maxCarbs} onChange={event => setMaxCarbs(Number(event.target.value))} /></div>
          <div className="field"><label htmlFor="available-filter">מה יש במקרר?</label><input id="available-filter" value={available} onChange={event => setAvailable(event.target.value)} placeholder="למשל: ביצים, קישואים" /><small>הפרד מרכיבים בפסיק; יוצגו מתכונים שכוללים את כולם.</small></div>
        </section>
      )}

      <div className="list-summary"><span>{filtered.length} מתכונים</span><small>המאקרו מוצג למנה</small></div>
      <div className="recipe-grid">
        {filtered.map(recipe => <RecipeCard recipe={recipe} onOpen={() => setSelected(recipe)} key={recipe.id} />)}
      </div>
      {!filtered.length && <div className="empty-state"><UtensilsCrossed /><h3>לא נמצאו מתכונים</h3><p>נסה לשנות את החיפוש או להסיר אחד מהמסננים.</p></div>}
      <button className="button button--primary add-recipe-button" onClick={() => setFormOpen(true)}><Plus size={19} /> הוסף מתכון חדש</button>

      <Modal open={Boolean(selected)} title="פרטי מתכון" onClose={() => setSelected(null)} wide>{selected && <RecipeDetails recipe={selected} onClose={() => setSelected(null)} />}</Modal>
      <Modal open={formOpen} title="מתכון חדש" onClose={() => setFormOpen(false)} wide><RecipeForm onDone={recipe => { setFormOpen(false); setSelected(recipe) }} /></Modal>
    </div>
  )
}

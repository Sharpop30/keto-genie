import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardPaste,
  ExternalLink,
  PackageCheck,
  PackageSearch,
  RotateCcw,
  Search,
  Share2,
  ShoppingBasket,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Modal } from '../components/Modal'
import { useAppStore } from '../store/AppStore'
import { addWeeks, formatWeekRange, weekStartIso } from '../utils/date'
import { parseProductSummary } from '../utils/productParser'
import { buildShoppingList, type ShoppingItem } from '../utils/quantity'

const DEPARTMENT_ORDER = ['ירקות', 'חלב וביצים', 'בשר ודגים', 'יבשים ותבלינים', 'אחר']
const DEPARTMENT_EMOJI: Record<string, string> = { 'ירקות': '🥬', 'חלב וביצים': '🧀', 'בשר ודגים': '🥩', 'יבשים ותבלינים': '🫙', 'אחר': '🧺' }

function ProductDatabase() {
  const { data, addCheckedProduct, deleteCheckedProduct } = useAppStore()
  const [pasteOpen, setPasteOpen] = useState(false)
  const [raw, setRaw] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const save = () => {
    const parsed = parseProductSummary(raw)
    if (!parsed) {
      setError('לא הצלחתי לזהות שורה בפורמט: שם מוצר | פחמימות נטו ל־100 גרם | רמזור')
      return
    }
    addCheckedProduct({ ...parsed, raw })
    setRaw('')
    setError('')
    setPasteOpen(false)
  }

  const products = data.checkedProducts.filter(product => product.name.includes(search))
  return (
    <section className="products-section">
      <div className="section-heading">
        <div><span className="section-kicker">חיפוש לפני צילום</span><h3>מוצרים שכבר בדקתי</h3></div>
        <button className="text-button" onClick={() => setPasteOpen(true)}><ClipboardPaste size={16} /> הדבק תוצאה</button>
      </div>
      {data.checkedProducts.length ? (
        <>
          <label className="search-box compact"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="חיפוש מוצר" aria-label="חיפוש במוצרים שנבדקו" /></label>
          <div className="product-list">
            {products.map(product => (
              <div className="product-row" key={product.id}>
                <span className={`traffic-dot ${product.light}`} />
                <div><strong>{product.name}</strong><small>{product.netCarbs} גר׳ נטו ל־100 גרם · {product.light}</small></div>
                <button className="icon-button mini" onClick={() => deleteCheckedProduct(product.id)} aria-label="מחיקת מוצר"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          {!products.length && <p className="empty-line">אין התאמה לחיפוש.</p>}
        </>
      ) : (
        <div className="empty-product-db"><PackageSearch /><div><strong>המאגר עדיין ריק</strong><p>לאחר בדיקת מוצר אצל הסוכן, הדבק כאן את שורת הסיכום. בפעם הבאה תוכל למצוא אותו גם ללא רשת.</p></div></div>
      )}

      <Modal open={pasteOpen} title="הדבקת תוצאת בדיקה" onClose={() => { setPasteOpen(false); setError('') }}>
        <div className="form-stack">
          <p className="section-intro">הדבק את תשובת הסוכן. המערכת תחפש את השורה המובנית האחרונה.</p>
          <div className="format-example"><code>שם מוצר | 3.2 | ירוק</code></div>
          <div className="field"><label htmlFor="product-result">תוצאת הסוכן</label><textarea id="product-result" rows={7} value={raw} onChange={event => setRaw(event.target.value)} placeholder="הדבק כאן…" /></div>
          {error && <p className="form-error">{error}</p>}
          <button className="button button--primary" onClick={save}>פענח ושמור במאגר</button>
        </div>
      </Modal>
    </section>
  )
}

export function ShoppingScreen() {
  const { data, ensureWeek, setShoppingChecked, clearShoppingChecks } = useAppStore()
  const [start, setStart] = useState(weekStartIso())
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [shared, setShared] = useState(false)
  useEffect(() => ensureWeek(start), [ensureWeek, start])
  const plan = data.plans[start]
  const items = useMemo(() => buildShoppingList(plan?.days ?? [], data.recipes), [plan?.days, data.recipes])
  const grouped = useMemo(() => {
    const result = new Map<string, ShoppingItem[]>()
    for (const item of items) result.set(item.dept, [...(result.get(item.dept) ?? []), item])
    return [...result.entries()].sort(([a], [b]) => {
      const ai = DEPARTMENT_ORDER.indexOf(a)
      const bi = DEPARTMENT_ORDER.indexOf(b)
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
    })
  }, [items])
  const checkKey = (item: ShoppingItem) => `${start}|${item.key}`
  const checkedCount = items.filter(item => data.shoppingChecks[checkKey(item)]).length
  const percentage = items.length ? Math.round((checkedCount / items.length) * 100) : 0

  const listText = useMemo(() => [
    `רשימת קניות keto-genie · ${formatWeekRange(start)}`,
    '',
    ...grouped.flatMap(([dept, deptItems]) => [
      dept,
      ...deptItems.map(item => `${data.shoppingChecks[checkKey(item)] ? '✓' : '○'} ${item.name} — ${item.displayQuantity}`),
      '',
    ]),
  ].join('\n'), [grouped, data.shoppingChecks, start])

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'רשימת קניות', text: listText })
      else await navigator.clipboard.writeText(listText)
      setShared(true)
      window.setTimeout(() => setShared(false), 2200)
    } catch { /* המשתמש ביטל את חלון השיתוף */ }
  }

  const openAgent = () => {
    if (data.settings.productAgentUrl) window.open(data.settings.productAgentUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="screen-stack shopping-screen">
      <section className="week-switcher shopping">
        <button aria-label="השבוע הבא" onClick={() => setStart(value => addWeeks(value, 1))}><ChevronRight /></button>
        <div><small>{start === weekStartIso() ? 'קניות לשבוע הנוכחי' : 'קניות לשבוע נבחר'}</small><strong>{formatWeekRange(start)}</strong></div>
        <button aria-label="השבוע הקודם" onClick={() => setStart(value => addWeeks(value, -1))}><ChevronLeft /></button>
      </section>

      <section className="shopping-progress-card">
        <div className="shopping-progress__ring" style={{ '--progress': `${percentage * 3.6}deg` } as React.CSSProperties}><span>{percentage}%</span></div>
        <div><span className="section-kicker">בסל כרגע</span><h2>{checkedCount} מתוך {items.length} פריטים</h2><p>{percentage === 100 && items.length ? 'הקנייה הושלמה' : 'הרשימה נשמרת גם ללא חיבור לרשת'}</p></div>
      </section>

      <div className="shopping-toolbar">
        <button onClick={share}><Share2 size={17} /> {shared ? 'הועתק!' : 'שתף רשימה'}</button>
        <button onClick={() => clearShoppingChecks(start)}><RotateCcw size={17} /> נקה סימונים</button>
      </div>

      {!items.length ? (
        <div className="empty-state"><ShoppingBasket /><h3>הרשימה עדיין ריקה</h3><p>הוסף מתכונים לתכנון השבועי והרשימה תיווצר כאן אוטומטית.</p></div>
      ) : (
        <div className="shopping-groups">
          {grouped.map(([dept, deptItems]) => {
            const deptChecked = deptItems.filter(item => data.shoppingChecks[checkKey(item)]).length
            return (
              <section className="shopping-group" key={dept}>
                <button className="shopping-group__header" onClick={() => setCollapsed(value => ({ ...value, [dept]: !value[dept] }))}>
                  <span className="dept-emoji">{DEPARTMENT_EMOJI[dept] ?? '🧺'}</span>
                  <span><strong>{dept}</strong><small>{deptChecked}/{deptItems.length} נאספו</small></span>
                  <ChevronDown className={collapsed[dept] ? 'collapsed' : ''} />
                </button>
                {!collapsed[dept] && <div className="shopping-items">{deptItems.map(item => {
                  const checked = Boolean(data.shoppingChecks[checkKey(item)])
                  return (
                    <label className={`shopping-item ${checked ? 'is-checked' : ''}`} key={item.key}>
                      <input type="checkbox" checked={checked} onChange={event => setShoppingChecked(checkKey(item), event.target.checked)} />
                      <span className="custom-check">{checked ? <Check size={16} /> : <Circle size={18} />}</span>
                      <span className="shopping-item__name">{item.name}</span>
                      <b>{item.displayQuantity}</b>
                    </label>
                  )
                })}</div>}
              </section>
            )
          })}
        </div>
      )}

      {plan?.days.some(day => day.meal?.kind === 'free') && <div className="helper-callout">ארוחות במלל חופשי אינן נכללות ברשימה. כדאי לבדוק ידנית אם חסרים עבורן מוצרים.</div>}

      <section className="agent-shopping-card">
        <span className="agent-shopping-card__icon"><PackageCheck /></span>
        <div><span className="section-kicker">מתלבט מול המדף?</span><h3>בדיקת מוצר בסופר</h3><p>צלם את טבלת הערכים ואת רשימת הרכיבים — לא את חזית האריזה.</p></div>
        <button className="button button--gold" onClick={openAgent} disabled={!data.settings.productAgentUrl}>פתח סוכן <ExternalLink size={16} /></button>
        {!data.settings.productAgentUrl && <small>יש להגדיר קודם את קישור הסוכן במסך ההגדרות.</small>}
      </section>

      <ProductDatabase />
    </div>
  )
}

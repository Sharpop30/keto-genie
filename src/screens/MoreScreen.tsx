import {
  AlertTriangle,
  Check,
  ChevronLeft,
  CircleHelp,
  Download,
  ExternalLink,
  FileJson,
  Link2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Modal } from '../components/Modal'
import { useAppStore } from '../store/AppStore'
import type { AppSettings, Vendor } from '../types'

export type MoreTab = 'guide' | 'vendors' | 'settings'

const ALLOWED = ['בשר, עוף ודגים ללא ציפוי', 'ביצים וגבינות שמנות', 'שמן זית, חמאה ואבוקדו', 'ירקות דלי פחמימה']
const LIMITED = ['אגוזים וזרעים', 'פירות יער', 'שמנת ומוצרי חלב', 'ממתיקים מותאמים לקיטו']
const AVOID = ['סוכר ודבש', 'לחם, אורז ופסטה', 'תפוחי אדמה וקטניות', 'מוצרים עם מלטודקסטרין']

function GuideTab() {
  return (
    <div className="more-tab-stack">
      <section className="anchor-guide">
        <div className="anchor-guide__head"><span><ShieldCheck /></span><div><small>כרטיס העוגן</small><h2>מותר ואסור בקיטו</h2><p>רשימת ייחוס מהירה לרגעי החלטה. תווית המוצר בפועל תמיד גוברת על הכלל.</p></div></div>
        <div className="traffic-table">
          <section className="traffic-column green"><header><span /> תמיד מתאים</header>{ALLOWED.map(item => <div key={item}><Check size={15} /> {item}</div>)}</section>
          <section className="traffic-column yellow"><header><span /> במידה</header>{LIMITED.map(item => <div key={item}><AlertTriangle size={15} /> {item}</div>)}</section>
          <section className="traffic-column red"><header><span /> בדרך כלל לא</header>{AVOID.map(item => <div key={item}><span className="x-mark">×</span> {item}</div>)}</section>
        </div>
        <footer><ShieldCheck size={15} /> רמת ביסוס: קונצנזוס מעשי · יש להתאים להנחיות התזונאי ולספים האישיים.</footer>
      </section>

      <section className="knowledge-card">
        <div className="knowledge-card__icon"><CircleHelp /></div>
        <div><span className="section-kicker">קריאת תווית ישראלית</span><h3>חפש רכיבים, לא הבטחות</h3><p>הכיתוב „ללא תוספת סוכר” אינו אומר שהמוצר דל בפחמימות. בדוק את סך הפחמימות ל־100 גרם ואת רשימת הרכיבים, וחפש שמות מוסווים כמו סירופ גלוקוז, דקסטרוז ומלטודקסטרין.</p><small>קונצנזוס מעשי · משרד הבריאות — סימון תזונתי</small></div>
      </section>
    </div>
  )
}

function VendorForm({ onDone }: { onDone: () => void }) {
  const { addVendor } = useAppStore()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    addVendor({
      name: String(form.get('name')).trim(),
      url: String(form.get('url')).trim(),
      category: String(form.get('category')).trim(),
      coupon: String(form.get('coupon')).trim(),
      validUntil: String(form.get('validUntil')).trim(),
      note: String(form.get('note')).trim(),
    })
    onDone()
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="field"><label htmlFor="vendor-name">שם העסק</label><input id="vendor-name" name="name" required /></div>
      <div className="field"><label htmlFor="vendor-url">קישור</label><input id="vendor-url" name="url" type="url" inputMode="url" placeholder="https://" /></div>
      <div className="form-grid two"><div className="field"><label htmlFor="vendor-category">קטגוריה</label><input id="vendor-category" name="category" placeholder="מאפייה, מסעדה…" /></div><div className="field"><label htmlFor="vendor-coupon">קוד קופון</label><input id="vendor-coupon" name="coupon" /></div></div>
      <div className="field"><label htmlFor="vendor-valid">תוקף הקופון</label><input id="vendor-valid" name="validUntil" type="date" /></div>
      <div className="field"><label htmlFor="vendor-note">הערה</label><textarea id="vendor-note" name="note" rows={3} /></div>
      <button className="button button--primary" type="submit">שמור ספק</button>
    </form>
  )
}

function VendorsTab() {
  const { data, deleteVendor } = useAppStore()
  const [formOpen, setFormOpen] = useState(false)
  return (
    <div className="more-tab-stack">
      <div className="section-heading"><div><span className="section-kicker">במקום לחפש בוואטסאפ</span><h2>ספקים וקופונים</h2></div><button className="button button--small button--primary" onClick={() => setFormOpen(true)}><Plus size={17} /> הוסף</button></div>
      {data.vendors.length ? (
        <div className="vendor-list">{data.vendors.map(vendor => <VendorCard vendor={vendor} onDelete={() => deleteVendor(vendor.id)} key={vendor.id} />)}</div>
      ) : (
        <div className="empty-state"><Store /><h3>עוד לא נשמרו ספקים</h3><p>הוסף מאפיות, מסעדות וספקים יחד עם קוד הקופון והתוקף שלו.</p><button className="button button--light" onClick={() => setFormOpen(true)}>הוסף ספק ראשון</button></div>
      )}
      <Modal open={formOpen} title="ספק או קופון חדש" onClose={() => setFormOpen(false)}><VendorForm onDone={() => setFormOpen(false)} /></Modal>
    </div>
  )
}

function VendorCard({ vendor, onDelete }: { vendor: Vendor; onDelete: () => void }) {
  return (
    <article className="vendor-card">
      <div className="vendor-card__top"><span><Store size={19} /></span><div><small>{vendor.category || 'ספק מועדף'}</small><h3>{vendor.name}</h3></div><button className="icon-button mini" onClick={onDelete} aria-label="מחיקת ספק"><Trash2 size={16} /></button></div>
      {vendor.coupon && <div className="coupon-code"><span>קוד קופון</span><button onClick={() => void navigator.clipboard.writeText(vendor.coupon)}>{vendor.coupon}</button>{vendor.validUntil && <small>בתוקף עד {new Intl.DateTimeFormat('he-IL').format(new Date(vendor.validUntil))}</small>}</div>}
      {vendor.note && <p>{vendor.note}</p>}
      {vendor.url && <a href={vendor.url} target="_blank" rel="noreferrer">פתח אתר <ExternalLink size={15} /></a>}
    </article>
  )
}

function SettingsTab() {
  const { data, updateSettings, importData, resetData } = useAppStore()
  const [form, setForm] = useState<AppSettings>(data.settings)
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  useEffect(() => setForm(data.settings), [data.settings])

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setForm(current => ({ ...current, [key]: value }))
  const save = (event: FormEvent) => {
    event.preventDefault()
    updateSettings(form)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `keto-genie-backup-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage('הגיבוי הורד למכשיר.')
  }

  const importFile = async (file?: File) => {
    if (!file) return
    try {
      importData(JSON.parse(await file.text()))
      setMessage('הגיבוי יובא בהצלחה.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'לא ניתן היה לקרוא את קובץ הגיבוי.')
    }
  }

  const reset = () => {
    if (window.confirm('לאפס את כל הנתונים ולהחזיר את נתוני ההדגמה? לא ניתן לבטל פעולה זו.')) {
      resetData()
      setMessage('הנתונים אופסו.')
    }
  }

  return (
    <form className="settings-form more-tab-stack" onSubmit={save}>
      <section className="settings-section"><div className="settings-section__title"><h3>פרופיל אישי</h3><p>הנתונים נשמרים רק במכשיר הזה.</p></div><div className="field"><label htmlFor="display-name">שם לתצוגה</label><input id="display-name" value={form.displayName} onChange={event => set('displayName', event.target.value)} placeholder="אופציונלי" /></div><div className="field"><label htmlFor="keto-start">תאריך תחילת הקיטו</label><input id="keto-start" type="date" value={form.ketoStartDate} onChange={event => set('ketoStartDate', event.target.value)} /></div><div className="field"><label htmlFor="workout-goal">מינימום אימונים שבועי</label><input id="workout-goal" type="number" min="0" max="14" value={form.weeklyWorkoutGoal} onChange={event => set('weeklyWorkoutGoal', Number(event.target.value))} /></div></section>

      <section className="settings-section"><div className="settings-section__title"><h3>יעדי מאקרו לארוחת הבית</h3><p>החיווי במתכנן משתנה לפי מספר הארוחות באותו יום.</p></div>{([['oneMeal', 'יום של ארוחה אחת'], ['twoMeals', 'יום של שתי ארוחות']] as const).map(([key, label]) => <fieldset className="macro-settings" key={key}><legend>{label}</legend><div className="macro-input-grid three"><div className="field"><label>נטו</label><input type="number" min="0" value={form.macroTargets[key].netCarbs} onChange={event => set('macroTargets', { ...form.macroTargets, [key]: { ...form.macroTargets[key], netCarbs: Number(event.target.value) } })} /></div><div className="field"><label>חלבון</label><input type="number" min="0" value={form.macroTargets[key].protein} onChange={event => set('macroTargets', { ...form.macroTargets, [key]: { ...form.macroTargets[key], protein: Number(event.target.value) } })} /></div><div className="field"><label>שומן</label><input type="number" min="0" value={form.macroTargets[key].fat} onChange={event => set('macroTargets', { ...form.macroTargets, [key]: { ...form.macroTargets[key], fat: Number(event.target.value) } })} /></div></div></fieldset>)}</section>

      <section className="settings-section"><div className="settings-section__title"><h3>קישורי הסוכנים</h3><p>השאר ריק עד שיהיה לך קישור מתאים. המערכת אינה שולחת מידע בעצמה.</p></div><AgentLinkField id="product-agent" label="סוכן בדיקת מוצר" value={form.productAgentUrl} onChange={value => set('productAgentUrl', value)} /><AgentLinkField id="meal-agent" label="סוכן בדיקת מנה" value={form.mealAgentUrl} onChange={value => set('mealAgentUrl', value)} /><AgentLinkField id="free-agent" label="סוכן לשאלה חופשית" value={form.freeAgentUrl} onChange={value => set('freeAgentUrl', value)} /></section>

      <button className="button button--primary settings-save" type="submit">{saved ? <><Check size={18} /> נשמר</> : <><Save size={18} /> שמור הגדרות</>}</button>

      <section className="settings-section"><div className="settings-section__title"><h3>גיבוי ובעלות על הנתונים</h3><p>ייצוא JSON כולל מתכונים, תוכניות והגדרות.</p></div><div className="backup-actions"><button type="button" onClick={exportData}><Download size={18} /> ייצוא גיבוי</button><button type="button" onClick={() => fileInput.current?.click()}><Upload size={18} /> ייבוא גיבוי</button></div><input ref={fileInput} hidden type="file" accept="application/json,.json" onChange={event => void importFile(event.target.files?.[0])} />{message && <div className="toast-inline">{message}</div>}<button type="button" className="danger-text-button" onClick={reset}><RotateCcw size={16} /> איפוס כל הנתונים</button></section>
    </form>
  )
}

function AgentLinkField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <div className="field"><label htmlFor={id}>{label}</label><div className="url-input"><Link2 size={17} /><input id={id} type="url" inputMode="url" value={value} onChange={event => onChange(event.target.value)} placeholder="https://chatgpt.com/g/…" />{value && <a href={value} target="_blank" rel="noreferrer" aria-label="בדיקת הקישור"><ExternalLink size={16} /></a>}</div></div>
}

export function MoreScreen({ activeTab, onTabChange }: { activeTab: MoreTab; onTabChange: (tab: MoreTab) => void }) {
  return (
    <div className="screen-stack more-screen">
      <div className="segmented-control more-tabs" role="tablist">
        <button role="tab" className={activeTab === 'guide' ? 'is-active' : ''} onClick={() => onTabChange('guide')}>מותר ואסור</button>
        <button role="tab" className={activeTab === 'vendors' ? 'is-active' : ''} onClick={() => onTabChange('vendors')}>ספקים</button>
        <button role="tab" className={activeTab === 'settings' ? 'is-active' : ''} onClick={() => onTabChange('settings')}>הגדרות</button>
      </div>
      {activeTab === 'guide' && <GuideTab />}
      {activeTab === 'vendors' && <VendorsTab />}
      {activeTab === 'settings' && <SettingsTab />}
    </div>
  )
}

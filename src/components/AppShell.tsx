import {
  BookOpen,
  CalendarDays,
  Home,
  Menu,
  MessageCircleQuestion,
  PackageSearch,
  ScanLine,
  ShoppingCart,
  Sparkles,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { AppScreen } from '../types'
import { useAppStore } from '../store/AppStore'
import { Modal } from './Modal'

const NAV_ITEMS: Array<{ id: AppScreen; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'בית', icon: Home },
  { id: 'recipes', label: 'מתכונים', icon: BookOpen },
  { id: 'planner', label: 'תכנון', icon: CalendarDays },
  { id: 'shopping', label: 'קניות', icon: ShoppingCart },
  { id: 'more', label: 'עוד', icon: Menu },
]

export function AppShell({
  screen,
  title,
  subtitle,
  onNavigate,
  onOpenSettings,
  children,
}: {
  screen: AppScreen
  title: string
  subtitle?: string
  onNavigate: (screen: AppScreen) => void
  onOpenSettings: () => void
  children: ReactNode
}) {
  const { data } = useAppStore()
  const [agentOpen, setAgentOpen] = useState(false)

  const launch = (url: string) => {
    setAgentOpen(false)
    if (!url) {
      onOpenSettings()
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__brand" aria-hidden="true"><Sparkles size={18} /></div>
        <div className="topbar__copy">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <span className="offline-badge"><span /> נשמר במכשיר</span>
      </header>

      <main className="app-content">{children}</main>

      <button className="genie-fab" aria-label="פתיחת סוכן הקיטו" onClick={() => setAgentOpen(true)}>
        <span className="genie-fab__glow" />
        <Sparkles size={24} />
        <small>ג׳יני</small>
      </button>

      <nav className="bottom-nav" aria-label="ניווט ראשי">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={screen === item.id ? 'is-active' : ''}
              onClick={() => onNavigate(item.id)}
              aria-current={screen === item.id ? 'page' : undefined}
            >
              <Icon size={21} strokeWidth={screen === item.id ? 2.5 : 2} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <Modal open={agentOpen} title="מה נבדוק עכשיו?" onClose={() => setAgentOpen(false)}>
        <div className="agent-menu">
          <button className="agent-action" onClick={() => launch(data.settings.productAgentUrl)}>
            <span className="agent-action__icon"><PackageSearch /></span>
            <span><strong>בדיקת מוצר</strong><small>צלם טבלת ערכים ורכיבים בסופר</small></span>
          </button>
          <button className="agent-action" onClick={() => launch(data.settings.mealAgentUrl)}>
            <span className="agent-action__icon"><ScanLine /></span>
            <span><strong>בדיקת מנה</strong><small>צלם מנה במסעדה או באירוח</small></span>
          </button>
          <button className="agent-action" onClick={() => launch(data.settings.freeAgentUrl || data.settings.productAgentUrl)}>
            <span className="agent-action__icon"><MessageCircleQuestion /></span>
            <span><strong>שאלה חופשית</strong><small>פתח את סוכן הקיטו האישי</small></span>
          </button>
          {!data.settings.productAgentUrl && !data.settings.mealAgentUrl && (
            <p className="helper-callout">הקישורים עדיין ריקים. בחירה בפעולה תעביר אותך להגדרות.</p>
          )}
        </div>
      </Modal>
    </div>
  )
}

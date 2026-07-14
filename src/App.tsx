import { useMemo, useState } from 'react'
import { AppShell } from './components/AppShell'
import { useAppStore } from './store/AppStore'
import type { AppScreen } from './types'
import { HomeScreen } from './screens/HomeScreen'
import { RecipesScreen } from './screens/RecipesScreen'
import { PlannerScreen } from './screens/PlannerScreen'
import { ShoppingScreen } from './screens/ShoppingScreen'
import { MoreScreen, type MoreTab } from './screens/MoreScreen'

const SCREEN_META: Record<AppScreen, { title: string; subtitle: string }> = {
  home: { title: 'השבוע שלי', subtitle: 'פחות החלטות. יותר שגרה.' },
  recipes: { title: 'ספריית המתכונים', subtitle: 'ארוחות שעובדות בשבילך' },
  planner: { title: 'תכנון שבועי', subtitle: 'שבע ארוחות בית. תוכנית אחת.' },
  shopping: { title: 'רשימת קניות', subtitle: 'נגזרת אוטומטית מהתוכנית' },
  more: { title: 'המרכז שלי', subtitle: 'ידע, ספקים והגדרות' },
}

export default function App() {
  const { loading } = useAppStore()
  const [screen, setScreen] = useState<AppScreen>('home')
  const [moreTab, setMoreTab] = useState<MoreTab>('guide')
  const meta = SCREEN_META[screen]

  const content = useMemo(() => {
    switch (screen) {
      case 'home': return <HomeScreen onNavigate={setScreen} onOpenSettings={() => { setMoreTab('settings'); setScreen('more') }} />
      case 'recipes': return <RecipesScreen onNavigate={setScreen} />
      case 'planner': return <PlannerScreen />
      case 'shopping': return <ShoppingScreen />
      case 'more': return <MoreScreen activeTab={moreTab} onTabChange={setMoreTab} />
    }
  }, [screen, moreTab])

  if (loading) {
    return (
      <div className="loading-screen" role="status">
        <div className="loading-orb">✦</div>
        <strong>keto-genie</strong>
        <span>מכין את השבוע שלך…</span>
      </div>
    )
  }

  return (
    <AppShell
      screen={screen}
      title={meta.title}
      subtitle={meta.subtitle}
      onNavigate={setScreen}
      onOpenSettings={() => { setMoreTab('settings'); setScreen('more') }}
    >
      {content}
    </AppShell>
  )
}

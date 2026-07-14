const HEBREW_DAYS = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת']
const HEBREW_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']

export function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function startOfIsraeliWeek(input = new Date()): Date {
  const date = new Date(input)
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - date.getDay())
  return date
}

export function weekStartIso(input = new Date()): string {
  return toIsoDate(startOfIsraeliWeek(input))
}

export function addDays(input: Date | string, amount: number): Date {
  const date = typeof input === 'string' ? fromIsoDate(input) : new Date(input)
  date.setDate(date.getDate() + amount)
  return date
}

export function addWeeks(weekStart: string, amount: number): string {
  return toIsoDate(addDays(weekStart, amount * 7))
}

export function getWeekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) => toIsoDate(addDays(weekStart, index)))
}

export function dayName(date: string): string {
  return HEBREW_DAYS[fromIsoDate(date).getDay()]
}

export function shortDayName(date: string): string {
  return HEBREW_DAYS_SHORT[fromIsoDate(date).getDay()]
}

export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric' }).format(fromIsoDate(date))
}

export function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long' }).format(fromIsoDate(date))
}

export function formatWeekRange(weekStart: string): string {
  const end = toIsoDate(addDays(weekStart, 6))
  return `${formatShortDate(weekStart)}–${formatShortDate(end)}`
}

export function isToday(date: string): boolean {
  return date === toIsoDate(new Date())
}

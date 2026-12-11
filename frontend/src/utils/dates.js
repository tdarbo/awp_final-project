// Outils de dates du planning. Tout est calculé en heure locale ;
// l'API reçoit et renvoie des dates ISO (UTC).

export function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// Lundi 00:00 de la semaine (getDay() renvoie 0 pour dimanche)
export function startOfWeek(date = new Date()) {
  const d = startOfDay(date)
  return addDays(d, -((d.getDay() + 6) % 7))
}

export function isSameDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime()
}

export function eventEnd(event) {
  return new Date(event.endAt || event.startAt)
}

// Un événement apparaît dans chaque jour qu'il chevauche
export function eventCoversDay(event, day) {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  return new Date(event.startAt) < dayEnd && eventEnd(event) >= dayStart
}

// Tâche non faite dont l'échéance est passée
export function isOverdue(event, now = new Date()) {
  return event.type === 'chore' && !event.isDone && eventEnd(event) < now
}

const formatter = (options) => new Intl.DateTimeFormat('fr-FR', options)
const weekdayFmt = formatter({ weekday: 'long' })
const shortDayFmt = formatter({ day: 'numeric', month: 'short' })
const longDayFmt = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
const fullDayFmt = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = formatter({ hour: '2-digit', minute: '2-digit' })
const dayTimeFmt = formatter({ weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export const formatWeekday = (date) => weekdayFmt.format(date)
export const formatShortDay = (date) => shortDayFmt.format(date)
export const formatLongDay = (date) => longDayFmt.format(date)
export const formatTime = (date) => timeFmt.format(new Date(date))

export function formatWeekRange(weekStart) {
  return `${shortDayFmt.format(weekStart)} – ${fullDayFmt.format(addDays(weekStart, 6))}`
}

// « 19:30 – 22:00 », ou « sam. 13 08:00 → lun. 15 18:00 » sur plusieurs jours
export function formatEventTime(event) {
  const start = new Date(event.startAt)
  if (!event.endAt) return timeFmt.format(start)
  const end = new Date(event.endAt)
  if (isSameDay(start, end)) return `${timeFmt.format(start)} – ${timeFmt.format(end)}`
  return `${dayTimeFmt.format(start)} → ${dayTimeFmt.format(end)}`
}

// Date → valeur d'un <input type="datetime-local"> (heure locale)
export function toInputValue(date) {
  if (!date) return ''
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Valeur d'un <input type="datetime-local"> → ISO pour l'API
export function fromInputValue(value) {
  return value ? new Date(value).toISOString() : null
}

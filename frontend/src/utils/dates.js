// Planner date helpers. Everything is computed in local time;
// the API receives and returns ISO dates (UTC).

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

// Monday 00:00 of the week (getDay() returns 0 for Sunday)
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

// An event shows up on every day it overlaps
export function eventCoversDay(event, day) {
  const dayStart = startOfDay(day)
  const dayEnd = addDays(dayStart, 1)
  return new Date(event.startAt) < dayEnd && eventEnd(event) >= dayStart
}

// Chore not done whose due date has passed
export function isOverdue(event, now = new Date()) {
  return event.type === 'chore' && !event.isDone && eventEnd(event) < now
}

const formatter = (options) => new Intl.DateTimeFormat('en-GB', options)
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

// "19:30 – 22:00", or "Sat 13 08:00 → Mon 15 18:00" over several days
export function formatEventTime(event) {
  const start = new Date(event.startAt)
  if (!event.endAt) return timeFmt.format(start)
  const end = new Date(event.endAt)
  if (isSameDay(start, end)) return `${timeFmt.format(start)} – ${timeFmt.format(end)}`
  return `${dayTimeFmt.format(start)} → ${dayTimeFmt.format(end)}`
}

// Date → value of an <input type="datetime-local"> (local time)
export function toInputValue(date) {
  if (!date) return ''
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Value of an <input type="datetime-local"> → ISO for the API
export function fromInputValue(value) {
  return value ? new Date(value).toISOString() : null
}

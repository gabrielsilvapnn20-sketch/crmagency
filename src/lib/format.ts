export const brl = (n: number | null | undefined, cents = false) =>
  (n ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 })

export const pct = (n: number | null | undefined) => (n == null || !isFinite(n) ? '—' : `${Math.round(n * 100)}%`)

export const compact = (n: number | null | undefined) =>
  n == null ? '—' : n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : String(n)

export const todayISO = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(a + 'T12:00:00').getTime() - new Date(b + 'T12:00:00').getTime()) / 864e5)

export const shortDate = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso + 'T12:00:00')
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
}

export const weekKey = (iso: string) => {
  const d = new Date(iso + 'T12:00:00')
  return addDays(iso, -((d.getDay() + 6) % 7))
}

export const monthLabel = (ym: string) => {
  const d = new Date(ym + '-15T12:00:00')
  const s = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const waLink = (w?: string) => {
  const d = (w || '').replace(/\D/g, '')
  if (!d) return null
  return `https://wa.me/${d.length <= 11 ? '55' + d : d}`
}

export const igLink = (h?: string) => (h ? `https://instagram.com/${h.replace(/^@/, '')}` : null)

export const initials = (s: string) =>
  s.replace(/^@/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((x) => x[0]?.toUpperCase()).join('') || '?'

export const num = (v: unknown) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'))
  return isFinite(n) ? n : 0
}

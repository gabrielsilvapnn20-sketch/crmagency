import { todayISO } from './format'

const KEY = 'cp-notify'

export type NotifyPrefs = { enabled: boolean; morning: string; evening: string; sound: boolean }
const DEFAULTS: NotifyPrefs = { enabled: false, morning: '09:00', evening: '19:00', sound: true }

export function getPrefs(): NotifyPrefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEFAULTS }
}
export function setPrefs(p: Partial<NotifyPrefs>) {
  const next = { ...getPrefs(), ...p }
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* sem storage */ }
  return next
}

export const supported = () => typeof window !== 'undefined' && 'Notification' in window

export async function askPermission() {
  if (!supported()) return 'unsupported' as const
  if (Notification.permission === 'granted') return 'granted' as const
  return (await Notification.requestPermission()) as 'granted' | 'denied' | 'default'
}

let ctx: AudioContext | null = null
export function chime() {
  try {
    ctx = ctx || new AudioContext()
    const now = ctx.currentTime
    ;[880, 1320].forEach((f, k) => {
      const o = ctx!.createOscillator(); const g = ctx!.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, now + k * 0.18)
      g.gain.exponentialRampToValueAtTime(0.25, now + k * 0.18 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + k * 0.18 + 0.35)
      o.connect(g).connect(ctx!.destination)
      o.start(now + k * 0.18); o.stop(now + k * 0.18 + 0.4)
    })
  } catch { /* som bloqueado até o primeiro clique na página */ }
}

export function show(title: string, body: string, tag: string) {
  const p = getPrefs()
  if (p.sound) chime()
  if (supported() && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body, tag, icon: '/favicon.svg' })
      n.onclick = () => { window.focus(); n.close() }
    } catch { /* alguns navegadores só notificam via service worker */ }
  }
}

/** Marca o que já foi avisado hoje, para não repetir. */
export function once(key: string) {
  const day = todayISO()
  const k = `cp-notified-${day}`
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(k) || '[]')
    if (seen.includes(key)) return false
    seen.push(key); localStorage.setItem(k, JSON.stringify(seen.slice(-300)))
    return true
  } catch { return true }
}

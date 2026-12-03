import { useEffect, useRef } from 'react'
import { addDays, todayISO } from '../lib/format'
import { buildTasks } from '../lib/metrics'
import { getPrefs, once, show } from '../lib/notify'
import { useAllStats, useStore } from '../lib/store'

const URGENT = new Set(['application', 'pay', 'stop', 'proof'])

/** Avisos com som enquanto o sistema estiver aberto: resumo da manhã, véspera à noite e pendências novas. */
export default function Notifier() {
  const stats = useAllStats()
  const state = useRef({ stats, store: useStore.getState() })
  state.current = { stats, store: useStore.getState() }
  const first = useRef(true)

  useEffect(() => {
    const tick = () => {
      const p = getPrefs()
      if (!p.enabled) return
      const { stats: st, store } = state.current
      const inf = Object.values(store.influencers)
      const posts = Object.values(store.posts)
      const today = todayISO()
      const done = store.routine[today]?.done || {}
      const tasks = buildTasks(inf, posts, st, store.settings, store.applications.length).filter((t) => !done['task:' + t.key])
      const hhmm = new Date().toTimeString().slice(0, 5)
      const name = (id: string) => store.influencers[id]?.handle || ''

      if (hhmm >= p.morning && once('morning')) {
        const todayPosts = posts.filter((x) => x.date === today)
        show('Resumo do dia', `${tasks.length} ação(ões) hoje${todayPosts.length ? ` · postam hoje: ${todayPosts.map((x) => name(x.influencerId)).join(', ')}` : ''}`, 'morning')
      }
      if (hhmm >= p.evening && once('evening')) {
        const tomorrow = posts.filter((x) => x.date === addDays(today, 1))
        if (tomorrow.length) show('Amanhã tem story', `Mande roteiro e exemplo para: ${tomorrow.map((x) => name(x.influencerId)).join(', ')}`, 'evening')
      }
      for (const t of tasks) {
        if (!URGENT.has(t.kind)) continue
        const fresh = once('task:' + t.key)
        if (fresh && !first.current) show(t.title, t.detail, t.key)
      }
      first.current = false
    }
    const id = setInterval(tick, 60_000)
    const startId = setTimeout(tick, 3000)
    return () => { clearInterval(id); clearTimeout(startId) }
  }, [])
  return null
}

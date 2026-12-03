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
      const nowMin = (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() })()
      for (const td of Object.values(store.todos)) {
        if (td.done || td.date !== today || !td.time) continue
        const [h, m] = td.time.split(':').map(Number)
        if (nowMin >= h * 60 + m - 15 && nowMin <= h * 60 + m + 60 && once('todo:' + td.id)) {
          const who = td.influencerId ? name(td.influencerId) : ''
          show(`${td.time} · ${td.kind === 'retorno' ? 'Chamar de novo' : 'Compromisso'}`, `${td.title}${who && !td.title.includes(who) ? ` (${who})` : ''}`, 'todo' + td.id)
        }
      }
      const dueCalls = Object.values(store.todos).filter((td) => !td.done && td.kind === 'retorno' && !td.time && td.date <= today)
      if (dueCalls.length && hhmm >= p.morning && once('calls')) show('Chamar de novo hoje', dueCalls.map((td) => td.influencerId ? name(td.influencerId) : td.title).join(', '), 'calls')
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

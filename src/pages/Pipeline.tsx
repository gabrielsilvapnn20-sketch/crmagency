import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useUI } from '../components/Layout'
import { Avatar, Button, LevelBadge, PageHeader } from '../components/ui'
import { brl, compact, daysBetween, todayISO, shortDate } from '../lib/format'
import { useAllStats, useStore } from '../lib/store'
import { STATUSES, type Status } from '../lib/types'

const accent: Record<Status, string> = { respondeu: 'bg-faint', negociando: 'bg-warn', onboarding: 'bg-brand', ativa: 'bg-money', pausada: 'bg-silver', bloqueada: 'bg-danger' }

export default function Pipeline() {
  const { influencers, patchInfluencer, todos } = useStore()
  const nextCall = (id: string) => { const t = Object.values(todos).filter((x) => x.influencerId === id && x.kind === 'retorno' && !x.done).sort((a, b) => a.date.localeCompare(b.date))[0]; return t ? shortDate(t.date) : null }
  const stats = useAllStats()
  const ui = useUI()
  const [over, setOver] = useState<Status | null>(null)
  const today = todayISO()
  const all = Object.values(influencers)

  return (
    <div className="rise">
      <PageHeader title="Funil" sub="Arraste os cards para mudar a etapa" actions={<Button variant="primary" onClick={() => ui.open('influencer')}><Plus size={16} />Nova parceira</Button>} />
      <div className="flex gap-3 overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
        {STATUSES.map((col) => {
          const items = all.filter((i) => i.status === col.id).sort((a, b) => (stats[b.id].profit || 0) - (stats[a.id].profit || 0))
          return (
            <section
              key={col.id}
              onDragOver={(e) => { e.preventDefault(); setOver(col.id) }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (id && influencers[id]?.status !== col.id) patchInfluencer(id, { status: col.id }) }}
              className={clsx('snap-start shrink-0 flex-1 min-w-[236px] rounded-2xl border bg-surface/50 flex flex-col max-h-[calc(100vh-200px)] transition-colors', over === col.id ? 'border-brand bg-brand/5' : 'border-line')}
            >
              <header className="flex items-center gap-2 px-3.5 py-3">
                <span className={clsx('size-2 rounded-full', accent[col.id])} />
                <span className="text-[14px] font-semibold">{col.label}</span>
                <span className="num ml-auto text-[12px] text-muted">{items.length}</span>
              </header>
              <p className="px-3.5 -mt-2 mb-2 text-[12px] text-faint">{col.hint}</p>
              <div className="flex flex-col gap-2 px-2 pb-2 overflow-y-auto">
                {items.map((i) => {
                  const s = stats[i.id]
                  const since = i.statusSince ? daysBetween(today, i.statusSince) : null
                  return (
                    <Link
                      key={i.id}
                      to={'/parceiras/' + i.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', i.id)}
                      className="block rounded-xl border border-line bg-surface p-3 hover:border-brand/50 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar name={i.handle} size={28} />
                        <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{i.handle}</span>
                        {s.daysLogged > 0 && <LevelBadge level={s.level} />}
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[12px] text-muted">
                        <span className="truncate">{[i.niche, i.followers ? compact(i.followers) : ''].filter(Boolean).join(' · ') || '—'}</span>
                        <span className="num shrink-0">{nextCall(i.id) ? <span className="text-warn">chamar {nextCall(i.id)}</span> : s.invested ? <span className={s.profit >= 0 ? 'text-money' : 'text-danger'}>{brl(s.profit)}</span> : since != null ? `${since}d na etapa` : ''}</span>
                      </div>
                    </Link>
                  )
                })}
                {!items.length && <div className="rounded-xl border border-dashed border-line py-6 text-center text-[12.5px] text-faint">Solte aqui</div>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

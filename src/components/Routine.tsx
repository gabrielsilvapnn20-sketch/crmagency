import clsx from 'clsx'
import { Check, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { addDays, todayISO } from '../lib/format'
import { isLastDays, routineFor, weekStart } from '../lib/planner'
import { useStore } from '../lib/store'
import { Card, CardHeader, Progress } from './ui'

export default function Routine() {
  const { posts, routine, put } = useStore()
  const today = todayISO()
  const ps = Object.values(posts)
  const ws = weekStart(today)
  const ctx = {
    pendingProofs: ps.filter((p) => p.date < today && !p.proof).length,
    pendingLogs: ps.filter((p) => p.date < today && p.revenue == null).length,
    pendingPays: ps.filter((p) => p.proof && p.paidPct < 100).length,
    weekPlanned: ps.some((p) => p.date >= ws && p.date <= addDays(ws, 6)),
    isMonthEnd: isLastDays(today),
  }
  const { title, items } = routineFor(today, ctx)
  const day = routine[today] || { id: today, done: {} }
  const isDone = (k: string, auto?: boolean) => !!day.done[k] || !!auto
  const doneN = items.filter((i) => isDone(i.key, i.auto)).length
  const toggle = (k: string) => put('routine', { ...day, done: { ...day.done, [k]: !day.done[k] } })

  return (
    <Card>
      <CardHeader title={title} sub={doneN === items.length ? 'Tudo feito hoje' : `${doneN} de ${items.length} feitos`} />
      <div className="px-5 -mt-1 mb-2"><Progress value={doneN / items.length} tone="money" /></div>
      <ul className="px-3 pb-3">
        {items.map((i) => {
          const done = isDone(i.key, i.auto)
          return (
            <li key={i.key} className="flex items-center gap-2 rounded-lg hover:bg-raised/60">
              <button onClick={() => !i.auto && toggle(i.key)} className={clsx('grid place-items-center size-5 ml-2 rounded-md border shrink-0', done ? 'bg-money border-money text-white' : 'border-line hover:border-brand', i.auto && 'cursor-default')} aria-label={done ? 'Feito' : 'Marcar como feito'}>
                {done && <Check size={13} strokeWidth={3} />}
              </button>
              <Link to={i.to || '/'} className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2">
                <span className="min-w-0 flex-1">
                  <span className={clsx('block text-[14px]', done && 'text-muted line-through')}>{i.label}</span>
                  {i.hint && <span className="block text-[12px] text-faint">{i.hint}</span>}
                </span>
                <ChevronRight size={15} className="text-faint shrink-0" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

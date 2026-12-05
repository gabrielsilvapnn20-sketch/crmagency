import clsx from 'clsx'
import { ArrowDown, ArrowUp, Lock, Sparkles, Trash2, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { create } from 'zustand'
import { parseDump, roundUpNow, schedule, type PlanItem } from '../lib/dayplan'
import { addDays, shortDate, todayISO, uid } from '../lib/format'
import { buildTasks, type TaskKind } from '../lib/metrics'
import { useAllStats, useStore } from '../lib/store'
import type { Priority } from '../lib/types'
import { Button, Field, Input, Modal, Textarea } from './ui'

type PlannerUI = { open: boolean; show: () => void; hide: () => void }
export const usePlanner = create<PlannerUI>((set) => ({ open: false, show: () => set({ open: true }), hide: () => set({ open: false }) }))

const SYS: Partial<Record<TaskKind, { p: Priority; d: number }>> = {
  pay: { p: 'alta', d: 10 }, proof: { p: 'alta', d: 10 }, stop: { p: 'alta', d: 10 }, application: { p: 'alta', d: 15 },
  briefing: { p: 'media', d: 10 }, tomorrow: { p: 'media', d: 15 }, log: { p: 'media', d: 15 }, levelup: { p: 'media', d: 10 },
  renew: { p: 'baixa', d: 10 }, onboarding: { p: 'media', d: 15 }, referral: { p: 'baixa', d: 10 }, cold: { p: 'baixa', d: 20 }, nowhats: { p: 'baixa', d: 15 },
}
const P_LABEL: Record<Priority, string> = { alta: 'Alta', media: 'Média', baixa: 'Baixa' }
const P_TONE: Record<Priority, string> = { alta: 'bg-danger/15 text-danger border-danger/30', media: 'bg-warn/15 text-warn border-warn/30', baixa: 'bg-silver/15 text-silver border-silver/30' }
export const PRIORITY_DOT: Record<Priority, string> = { alta: 'bg-danger', media: 'bg-warn', baixa: 'bg-silver' }

export function DayPlanner() {
  const { open, hide } = usePlanner()
  if (!open) return null
  return <Planner onClose={hide} />
}

function Planner({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const stats = useAllStats()
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [start, setStart] = useState(() => { const n = roundUpNow(); return n > '09:00' ? n : '09:00' })
  const [end, setEnd] = useState('19:00')
  const [text, setText] = useState('')
  const [withSystem, setWithSystem] = useState(true)
  const [items, setItems] = useState<PlanItem[] | null>(null)

  const existing = useMemo(() => Object.values(store.todos).filter((t) => !t.done && (t.date === date || (date === today && t.date < today))), [store.todos, date, today])

  const build = () => {
    const inf = Object.values(store.influencers)
    const parsed = parseDump(text, inf)
    const fromTodos: PlanItem[] = existing.map((t) => ({ key: 'todo' + t.id, todoId: t.id, title: t.title, influencerId: t.influencerId, kind: t.kind, priority: t.priority || 'media', duration: t.duration || (t.kind === 'retorno' ? 10 : 30), fixedTime: t.fixed || (t.time && !t.duration) ? t.time : undefined, source: 'existente' }))
    const done = store.routine[today]?.done || {}
    const sys: PlanItem[] = withSystem && date === today
      ? buildTasks(inf, Object.values(store.posts), stats, store.settings, store.applications.length)
        .filter((t) => !done['task:' + t.key] && SYS[t.kind])
        .map((t) => ({ key: 'sys' + t.key, title: t.title, influencerId: t.influencerId, kind: 'tarefa' as const, priority: SYS[t.kind]!.p, duration: SYS[t.kind]!.d, source: 'sistema' as const }))
      : []
    setItems(schedule([...fromTodos, ...sys, ...parsed], start, end))
  }

  const re = (next: PlanItem[]) => setItems(schedule(next, start, end))
  const upd = (key: string, p: Partial<PlanItem>) => items && re(items.map((i) => (i.key === key ? { ...i, ...p } : i)))
  const move = (key: string, dir: -1 | 1) => {
    if (!items) return
    const flex = items.filter((i) => !i.fixedTime && !i.overflow)
    const idx = flex.findIndex((i) => i.key === key)
    const j = idx + dir
    if (idx < 0 || j < 0 || j >= flex.length) return
    const a = flex[idx], b = flex[j]
    // trocar de posição: iguala a prioridade com a do vizinho e reordena
    const order = items.filter((i) => i.key !== a.key)
    const at = order.findIndex((i) => i.key === b.key) + (dir === 1 ? 1 : 0)
    order.splice(at, 0, { ...a, priority: b.priority })
    re(order)
  }

  const save = async () => {
    if (!items) return
    for (const it of items) {
      const date2 = it.overflow ? addDays(date, 1) : date
      const base = { title: it.title, influencerId: it.influencerId, kind: it.kind, priority: it.priority, duration: it.duration, time: it.overflow ? undefined : it.time, fixed: !!it.fixedTime, date: date2 }
      if (it.todoId) await store.patch('todos', it.todoId, base)
      else await store.put('todos', { id: uid(), done: false, createdAt: today, ...base, note: it.source === 'sistema' ? 'Pendência do sistema' : undefined })
      if (it.source === 'sistema' && date === today) {
        const day = useStore.getState().routine[today] || { id: today, done: {} }
        await store.put('routine', { ...day, done: { ...day.done, ['task:' + it.key.slice(3)]: true } })
      }
    }
    store.notify('Dia organizado')
    onClose()
  }

  const total = items?.filter((i) => !i.overflow).reduce((t, i) => t + i.duration, 0) || 0

  return (
    <Modal open onClose={onClose} title={items ? `Seu dia · ${date === today ? 'hoje' : shortDate(date)}` : 'Organizar meu dia'} wide>
      {!items ? (
        <div className="grid gap-4">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Dia"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Começo"><Input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="Fim"><Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
          <Field label="Escreva tudo o que tem para fazer, uma coisa por linha" hint="Pode escrever do seu jeito. Se tiver horário, coloque (ex.: às 9h). Use o @ para ligar à parceira. 'Urgente' ou 'sem falta' sobe a prioridade; 'se der' baixa.">
            <Textarea rows={8} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={'gravar o material com a @fulana às 9h\nmontar o roteiro da campanha nova\nchamar a @ciclana de novo, ela ia confirmar\npagar o pix da @beltrana urgente\nprospectar perfis novos se der'} />
          </Field>
          <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={withSystem} onChange={(e) => setWithSystem(e.target.checked)} className="size-4 accent-[rgb(var(--brand))]" />Incluir as pendências que o sistema já sabe (pagar, cobrar link, lançar resultado, véspera…)</label>
          {existing.length > 0 && <p className="text-[13px] text-muted">{existing.length} compromisso(s) que já estão marcados entram junto.</p>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" onClick={build}><Wand2 size={16} />Organizar</Button></div>
        </div>
      ) : (
        <div className="grid gap-3">
          <p className="text-[13px] text-muted">Mude a prioridade ou a ordem e o dia se reorganiza sozinho. Itens com <Lock size={12} className="inline -mt-0.5" /> têm horário fixo. Total: <b className="text-fg num">{Math.floor(total / 60)}h{String(total % 60).padStart(2, '0')}</b> entre {start} e {end}.</p>
          <ul className="rounded-xl border border-line divide-y divide-line max-h-[52vh] overflow-y-auto">
            {items.map((it) => (
              <li key={it.key} className={clsx('flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5', it.overflow && 'bg-warn/5')}>
                <div className="flex items-center gap-1 w-[92px] shrink-0">
                  <Input type="time" value={it.fixedTime || it.time || ''} onChange={(e) => upd(it.key, { fixedTime: e.target.value || undefined })} className={clsx('h-8 !px-2 text-[13px] num', it.fixedTime && 'border-brand/60')} title="Escolher um horário fixo" />
                </div>
                <div className="min-w-[180px] flex-1">
                  <Input value={it.title} onChange={(e) => setItems(items.map((i) => (i.key === it.key ? { ...i, title: e.target.value } : i)))} className="h-8 text-[14px]" />
                  <div className="text-[12px] text-muted mt-1 flex items-center gap-2">
                    {it.fixedTime && <span className="inline-flex items-center gap-1 text-brand"><Lock size={11} />fixo</span>}
                    {it.source === 'sistema' && <span className="inline-flex items-center gap-1"><Sparkles size={11} />do sistema</span>}
                    {it.influencerId && <span>{store.influencers[it.influencerId]?.handle}</span>}
                    {it.overflow && <span className="text-warn">não coube: vai para amanhã</span>}
                  </div>
                </div>
                <select value={it.duration} onChange={(e) => upd(it.key, { duration: Number(e.target.value) })} className="h-8 rounded-lg border border-line bg-bg/60 px-2 text-[13px]" title="Duração">
                  {[5, 10, 15, 20, 30, 45, 60, 90, 120, 180].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60}h`.replace('.5', 'h30').replace('hh', 'h')}</option>)}
                </select>
                <div className="flex rounded-lg border border-line overflow-hidden">
                  {(['alta', 'media', 'baixa'] as Priority[]).map((p) => (
                    <button key={p} onClick={() => upd(it.key, { priority: p })} className={clsx('px-2 h-8 text-[12px] font-medium border-l first:border-l-0 border-line', it.priority === p ? P_TONE[p] : 'text-muted hover:text-fg')}>{P_LABEL[p]}</button>
                  ))}
                </div>
                <div className="flex items-center">
                  {!it.fixedTime && !it.overflow && <><button onClick={() => move(it.key, -1)} className="p-1.5 text-muted hover:text-fg" aria-label="Subir"><ArrowUp size={15} /></button><button onClick={() => move(it.key, 1)} className="p-1.5 text-muted hover:text-fg" aria-label="Descer"><ArrowDown size={15} /></button></>}
                  <button onClick={() => re(items.filter((i) => i.key !== it.key))} className="p-1.5 text-faint hover:text-danger" aria-label="Tirar"><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
          {!items.length && <p className="text-sm text-muted">Nada para organizar. Volte e escreva o que precisa fazer.</p>}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" onClick={() => setItems(null)}>Voltar e escrever mais</Button>
            <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" onClick={save} disabled={!items.length}>Salvar meu dia</Button></div>
          </div>
        </div>
      )}
    </Modal>
  )
}

import clsx from 'clsx'
import { AtSign, BellRing, Check, Clock, Plus, Trash2, Wand2 } from 'lucide-react'
import { PRIORITY_DOT, usePlanner } from './DayPlanner'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { create } from 'zustand'
import { addDays, igLink, shortDate, todayISO, uid } from '../lib/format'
import { useStore } from '../lib/store'
import type { Todo } from '../lib/types'
import { Button, Card, CardHeader, Field, Input, Modal, Select } from './ui'

type TodoUI = { open: boolean; preset?: Partial<Todo>; show: (preset?: Partial<Todo>) => void; hide: () => void }
export const useTodoUI = create<TodoUI>((set) => ({ open: false, show: (preset) => set({ open: true, preset }), hide: () => set({ open: false, preset: undefined }) }))

const QUICK = [
  { label: 'Hoje', days: 0 }, { label: 'Amanhã', days: 1 }, { label: 'Em 2 dias', days: 2 }, { label: 'Em 1 semana', days: 7 },
]

export function TodoModal() {
  const { open, preset, hide } = useTodoUI()
  if (!open) return null
  return <TodoForm key={JSON.stringify(preset || {})} preset={preset} onClose={hide} />
}

function TodoForm({ preset, onClose }: { preset?: Partial<Todo>; onClose: () => void }) {
  const { influencers, put } = useStore()
  const [f, setF] = useState<Todo>({ id: uid(), date: todayISO(), time: '', title: '', kind: 'tarefa', done: false, createdAt: todayISO(), ...preset })
  const list = Object.values(influencers).sort((a, b) => a.handle.localeCompare(b.handle))
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const i = f.influencerId ? influencers[f.influencerId] : undefined
    const title = f.title.trim() || (f.kind === 'retorno' ? `Chamar ${i?.handle || ''} de novo` : '')
    if (!title) return
    await put('todos', { ...f, title, time: f.time || undefined })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={f.kind === 'retorno' ? 'Lembrar de chamar de novo' : 'Novo compromisso'}>
      <form onSubmit={save} className="grid grid-cols-2 gap-4">
        <Field label="Tipo"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Todo['kind'] })}><option value="tarefa">Compromisso / tarefa</option><option value="retorno">Chamar de novo</option></Select></Field>
        <Field label="Parceira (opcional)"><Select value={f.influencerId || ''} onChange={(e) => setF({ ...f, influencerId: e.target.value || undefined })}><option value="">—</option>{list.map((i) => <option key={i.id} value={i.id}>{i.handle}</option>)}</Select></Field>
        <Field label="O quê" className="col-span-2"><Input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={f.kind === 'retorno' ? 'Ex.: retomar a conversa, ela ia confirmar o valor' : 'Ex.: gravar o material com ela'} /></Field>
        <Field label="Dia"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></Field>
        <Field label="Horário (opcional)"><Input type="time" value={f.time || ''} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
        <div className="col-span-2 flex flex-wrap gap-1.5">{QUICK.map((q) => <button type="button" key={q.label} onClick={() => setF({ ...f, date: addDays(todayISO(), q.days) })} className={clsx('rounded-md border px-2.5 py-1 text-[12.5px]', f.date === addDays(todayISO(), q.days) ? 'border-brand text-brand bg-brand/10' : 'border-line text-muted hover:text-fg')}>{q.label}</button>)}</div>
        <Field label="Anotação" className="col-span-2"><Input value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value || undefined })} placeholder="opcional" /></Field>
        <div className="col-span-2 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" variant="primary">Salvar</Button></div>
      </form>
    </Modal>
  )
}

export function TodoItem({ t, showDate }: { t: Todo; showDate?: boolean }) {
  const { patch, del, influencers, logContact } = useStore()
  const i = t.influencerId ? influencers[t.influencerId] : undefined
  const ig = igLink(i?.handle)
  const late = !t.done && (t.date < todayISO() || (t.date === todayISO() && !!t.time && t.time < new Date().toTimeString().slice(0, 5)))
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-2.5">
      <button onClick={async () => { await patch('todos', t.id, { done: !t.done }); if (!t.done && t.kind === 'retorno' && i) await logContact(i.id, t.title, 'respondeu') }} className={clsx('grid place-items-center size-5 rounded-md border shrink-0', t.done ? 'bg-money border-money text-white' : 'border-line hover:border-brand')} aria-label="Feito">{t.done && <Check size={13} strokeWidth={3} />}</button>
      <span className={clsx('w-[52px] shrink-0 text-[12.5px] num', late ? 'text-danger font-medium' : 'text-muted')}>{showDate ? shortDate(t.date) : t.time || 'hoje'}</span>
      <div className="min-w-[170px] flex-1">
        <div className={clsx('text-[14px]', t.done && 'line-through text-muted')}>{t.priority && !t.done && <span className={clsx('inline-block size-2 rounded-full mr-2 -mt-0.5 align-middle', PRIORITY_DOT[t.priority])} title={`Prioridade ${t.priority}`} />}{t.kind === 'retorno' && <BellRing size={13} className="inline mr-1.5 -mt-0.5 text-warn" />}{t.title}</div>
        <div className="text-[12px] text-muted truncate">{i && <Link to={'/parceiras/' + i.id} className="hover:underline">{i.handle}</Link>}{i && t.note ? ' · ' : ''}{t.note}{showDate && t.time ? ` · ${t.time}` : ''}</div>
      </div>
      <div className="ml-auto flex items-center gap-1">
      {ig && t.kind === 'retorno' && !t.done && <a href={ig} target="_blank" rel="noreferrer"><Button size="sm"><AtSign size={14} />Abrir perfil</Button></a>}
      {!t.done && <Button size="sm" variant="ghost" onClick={() => patch('todos', t.id, { date: addDays(todayISO(), 1) })} title="Passar para amanhã">Amanhã</Button>}
      <button onClick={() => del('todos', t.id)} className="p-1.5 rounded-md text-faint hover:text-danger hover:bg-danger/10" aria-label="Apagar"><Trash2 size={14} /></button>
      </div>
    </li>
  )
}

/** Cartão da tela Início: compromissos de hoje e retornos atrasados. */
export function TodayTodos() {
  const todos = useStore((s) => s.todos)
  const show = useTodoUI((s) => s.show)
  const today = todayISO()
  const list = Object.values(todos)
    .filter((t) => t.date === today || (!t.done && t.date < today))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')))
  const upcoming = Object.values(todos).filter((t) => !t.done && t.date > today).length
  return (
    <Card>
      <CardHeader title="Seus compromissos" sub={list.length ? `${list.filter((t) => !t.done).length} pendente(s) hoje${upcoming ? ` · ${upcoming} nos próximos dias` : ''}` : upcoming ? `${upcoming} nos próximos dias` : 'Gravações, reuniões e quem chamar de novo'} right={<div className="flex gap-1.5"><Button size="sm" variant="primary" onClick={() => usePlanner.getState().show()}><Wand2 size={14} />Organizar dia</Button><Button size="sm" onClick={() => show()}><Plus size={14} />Novo</Button></div>} />
      {list.length ? <ul className="divide-y divide-line border-t border-line">{list.map((t) => <TodoItem key={t.id} t={t} showDate={t.date !== today} />)}</ul>
        : <div className="px-5 pb-5 text-[13.5px] text-muted flex items-center gap-2"><Clock size={15} />Nada marcado para hoje.</div>}
    </Card>
  )
}

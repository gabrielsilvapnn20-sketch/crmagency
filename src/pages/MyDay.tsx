import clsx from 'clsx'
import { AtSign, Banknote, BellRing, Check, ChevronLeft, ChevronRight, Link2, Lock, MessageCircle, Send, Sparkles, Trash2, Wand2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTemplate } from '../components/Copy'
import { PRIORITY_DOT } from '../components/DayPlanner'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Input, PageHeader, Textarea } from '../components/ui'
import { parseDump, roundUpNow, schedule, type PlanItem } from '../lib/dayplan'
import { addDays, igLink, shortDate, todayISO, uid, waLink } from '../lib/format'
import { buildTasks, type TaskKind } from '../lib/metrics'
import { useAllStats, useStore } from '../lib/store'
import type { Priority, Todo } from '../lib/types'

const SYS: Partial<Record<TaskKind, { p: Priority; d: number }>> = {
  pay: { p: 'alta', d: 10 }, proof: { p: 'alta', d: 10 }, stop: { p: 'alta', d: 10 }, application: { p: 'alta', d: 15 },
  tomorrow: { p: 'media', d: 15 }, log: { p: 'media', d: 15 }, levelup: { p: 'media', d: 10 }, onboarding: { p: 'media', d: 15 },
  renew: { p: 'baixa', d: 10 }, referral: { p: 'baixa', d: 10 },
}
const P: { id: Priority; label: string; on: string }[] = [
  { id: 'alta', label: 'Alta', on: 'bg-danger/15 text-danger border-danger/40' },
  { id: 'media', label: 'Média', on: 'bg-warn/15 text-warn border-warn/40' },
  { id: 'baixa', label: 'Baixa', on: 'bg-silver/15 text-silver border-silver/40' },
]
const HOURS_KEY = 'cp-day-hours'
const readHours = () => { try { return { start: '09:00', end: '19:00', ...JSON.parse(localStorage.getItem(HOURS_KEY) || '{}') } } catch { return { start: '09:00', end: '19:00' } } }

export default function MyDay() {
  const store = useStore()
  const { influencers, posts, todos, put, patch, del, patchPost, patchInfluencer, notify } = store
  const stats = useAllStats()
  const copy = useTemplate()
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [text, setText] = useState('')
  const [hours, setHours] = useState(readHours)
  const [editing, setEditing] = useState<string | null>(null)
  const isToday = date === today

  const saveHours = (h: typeof hours) => { setHours(h); try { localStorage.setItem(HOURS_KEY, JSON.stringify(h)) } catch { /* */ } }

  const dayTodos = () => Object.values(useStore.getState().todos).filter((t) => !t.done && (t.date === date || (isToday && t.date < today)))

  /** Reorganiza os horários de tudo o que está pendente no dia e salva. */
  const reorganize = async (list: Todo[]) => {
    const startAt = isToday ? (roundUpNow() > hours.start ? roundUpNow() : hours.start) : hours.start
    const items: PlanItem[] = list.map((t) => ({ key: t.id, todoId: t.id, title: t.title, influencerId: t.influencerId, kind: t.kind, priority: t.priority || 'media', duration: t.duration || (t.kind === 'retorno' ? 10 : 30), fixedTime: t.fixed ? t.time : undefined, source: 'existente' }))
    const out = schedule(items, startAt, hours.end)
    for (const it of out) {
      const cur = useStore.getState().todos[it.todoId!]
      const next = it.overflow ? { date: addDays(date, 1), time: undefined } : { date, time: it.time }
      if (cur && (cur.time !== next.time || cur.date !== next.date)) await patch('todos', it.todoId!, next)
    }
  }

  const build = async () => {
    const inf = Object.values(influencers)
    for (const it of parseDump(text, inf)) {
      await put('todos', { id: uid(), date, title: it.title, influencerId: it.influencerId, kind: it.kind, priority: it.priority, duration: it.duration, time: it.fixedTime, fixed: !!it.fixedTime, done: false, createdAt: today })
    }
    if (isToday) {
      const have = new Set(Object.values(useStore.getState().todos).map((t) => t.sysKey).filter(Boolean))
      const tasks = buildTasks(inf, Object.values(posts), stats, store.settings, store.applications.length)
      for (const t of tasks) {
        const cfg = SYS[t.kind]
        if (!cfg || have.has(today + t.key)) continue
        await put('todos', { id: uid(), date, title: t.title, influencerId: t.influencerId, kind: 'tarefa', priority: cfg.p, duration: cfg.d, done: false, createdAt: today, sysKey: today + t.key, note: t.detail })
      }
    }
    setText('')
    await reorganize(dayTodos())
    notify('Dia montado')
  }

  const setPriority = async (t: Todo, p: Priority) => { await patch('todos', t.id, { priority: p }); await reorganize(dayTodos()) }
  const toggleFixed = async (t: Todo) => { await patch('todos', t.id, { fixed: !t.fixed }); await reorganize(dayTodos()) }
  const setTime = async (t: Todo, time: string) => { await patch('todos', t.id, { time: time || undefined, fixed: !!time }); await reorganize(dayTodos()) }

  const list = Object.values(todos).filter((t) => t.date === date || (isToday && !t.done && t.date < today)).sort((a, b) => Number(a.done) - Number(b.done) || (a.time || '99').localeCompare(b.time || '99'))
  const pendingN = list.filter((t) => !t.done).length
  const now = new Date().toTimeString().slice(0, 5)

  const storiesToday = Object.values(posts).filter((p) => p.date === date)
  const storiesTomorrow = Object.values(posts).filter((p) => p.date === addDays(date, 1))
  const negotiating = Object.values(influencers).filter((i) => i.status === 'respondeu' || i.status === 'negociando')
  const dayDone = store.routine[today]?.done || {}
  const doneSys = (...keys: string[]) => Object.values(useStore.getState().todos).filter((t) => t.sysKey && keys.some((k) => t.sysKey === today + k) && !t.done).forEach((t) => patch('todos', t.id, { done: true }))
  const markRoutine = (key: string) => { const d = store.routine[today] || { id: today, done: {} }; put('routine', { ...d, done: { ...d.done, [key]: true } }) }

  return (
    <div className="rise">
      <PageHeader
        title="Meu dia"
        sub={isToday ? `${pendingN} coisa(s) para fazer hoje` : shortDate(date)}
        actions={<div className="flex items-center rounded-lg border border-line bg-surface">
          <button className="p-2 text-muted hover:text-fg" onClick={() => setDate(addDays(date, -1))} aria-label="Dia anterior"><ChevronLeft size={16} /></button>
          <button className="px-2 text-[13.5px] font-medium min-w-[110px]" onClick={() => setDate(today)}>{isToday ? 'Hoje' : date === addDays(today, 1) ? 'Amanhã' : shortDate(date)}</button>
          <button className="p-2 text-muted hover:text-fg" onClick={() => setDate(addDays(date, 1))} aria-label="Próximo dia"><ChevronRight size={16} /></button>
        </div>}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <Card className="glow p-5">
            <div className="font-semibold">O que você tem para fazer{isToday ? ' hoje' : ''}?</div>
            <p className="text-[13px] text-muted mt-0.5">Escreva do seu jeito, uma coisa por linha. Horário (às 9h), @ da parceira e "urgente" ou "se der" são entendidos.</p>
            <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} className="mt-3" placeholder={'gravar com a @fulana às 9h\nmontar o conteúdo da @ciclana\nchamar a @beltrana de novo\nrepostar os stories na Comunidade\npagar o pix da @fulana urgente'} />
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <div className="flex items-center gap-2 text-[13px] text-muted">
                Meu dia vai das <Input type="time" value={hours.start} onChange={(e) => saveHours({ ...hours, start: e.target.value })} className="w-[96px] h-8" /> às <Input type="time" value={hours.end} onChange={(e) => saveHours({ ...hours, end: e.target.value })} className="w-[96px] h-8" />
              </div>
              <Button variant="primary" onClick={build}><Wand2 size={16} />{text.trim() ? 'Montar meu dia' : 'Organizar o que já tenho'}</Button>
            </div>
            {isToday && <p className="text-[12px] text-faint mt-2">As pendências do sistema (pagar, cobrar link, lançar resultado, mandar roteiro de amanhã) entram sozinhas.</p>}
          </Card>

          <Card>
            <CardHeader title="Linha do dia" sub="Clique na prioridade e o dia se reorganiza. O cadeado prende o horário." />
            {list.length ? (
              <ul className="border-t border-line">
                {list.map((t, k) => {
                  const i = t.influencerId ? influencers[t.influencerId] : undefined
                  const late = !t.done && isToday && ((t.time && t.time < now) || t.date < today)
                  const showNow = isToday && !t.done && t.time && t.time >= now && !list.slice(0, k).some((x) => !x.done && x.time && x.time >= now)
                  return (
                    <li key={t.id}>
                      {showNow && <div className="flex items-center gap-2 px-5 py-1"><span className="text-[11px] font-semibold text-brand">AGORA {now}</span><span className="h-px flex-1 bg-brand/50" /></div>}
                      <div className={clsx('flex flex-wrap items-start gap-x-3 gap-y-2 px-5 py-3 border-b border-line', t.done && 'opacity-50')}>
                        <button onClick={() => patch('todos', t.id, { done: !t.done })} className={clsx('mt-0.5 grid place-items-center size-5 rounded-md border shrink-0', t.done ? 'bg-money border-money text-white' : 'border-line hover:border-brand')} aria-label="Feito">{t.done && <Check size={13} strokeWidth={3} />}</button>
                        <div className="w-[64px] shrink-0">
                          {editing === t.id
                            ? <input type="time" autoFocus defaultValue={t.time || ''} onBlur={(e) => { setEditing(null); if (e.target.value !== (t.time || '')) setTime(t, e.target.value) }} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} className="w-[96px] rounded border border-brand/60 bg-bg px-1 text-[13px] num" aria-label="Horário" />
                            : <button onClick={() => setEditing(t.id)} title="Mudar horário" className={clsx('text-[15px] font-semibold num hover:underline', late ? 'text-danger' : t.fixed ? 'text-brand' : 'text-fg')}>{t.time || '--:--'}</button>}
                          <div className="text-[11px] text-faint">{t.duration ? `${t.duration} min` : ''}</div>
                        </div>
                        <div className="min-w-[160px] flex-1">
                          <div className={clsx('text-[14.5px]', t.done && 'line-through')}><span className={clsx('inline-block size-2 rounded-full mr-2 align-middle', PRIORITY_DOT[t.priority || 'media'])} />{t.kind === 'retorno' && <BellRing size={13} className="inline mr-1 -mt-0.5 text-warn" />}{t.title}</div>
                          <div className="text-[12px] text-muted mt-0.5">{i && <Link to={'/parceiras/' + i.id} className="hover:underline">{i.handle}</Link>}{i && t.note ? ' · ' : ''}{t.sysKey ? <span className="inline-flex items-center gap-1"><Sparkles size={11} />{t.note}</span> : t.note}{t.date !== date ? ` · de ${shortDate(t.date)}` : ''}</div>
                          {!t.done && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              <div className="flex rounded-md border border-line overflow-hidden">
                                {P.map((p) => <button key={p.id} onClick={() => setPriority(t, p.id)} className={clsx('px-2 h-7 text-[12px] font-medium border-l first:border-l-0 border-line', (t.priority || 'media') === p.id ? p.on : 'text-muted hover:text-fg')}>{p.label}</button>)}
                              </div>
                              <button onClick={() => toggleFixed(t)} className={clsx('inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[12px]', t.fixed ? 'border-brand/50 text-brand bg-brand/10' : 'border-line text-muted hover:text-fg')} title="Prender no horário"><Lock size={12} />{t.fixed ? 'Fixo' : 'Fixar'}</button>
                              {i && igLink(i.handle) && <a href={igLink(i.handle)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-line text-[12px] text-muted hover:text-fg"><AtSign size={12} />Instagram</a>}
                              {i && waLink(i.whatsapp) && <a href={waLink(i.whatsapp)!} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-line text-[12px] text-muted hover:text-fg"><MessageCircle size={12} />WhatsApp</a>}
                              <button onClick={async () => { await patch('todos', t.id, { date: addDays(date, 1), time: undefined, fixed: false }); await reorganize(dayTodos()) }} className="h-7 px-2 rounded-md text-[12px] text-muted hover:text-fg">Amanhã</button>
                              <button onClick={async () => { await del('todos', t.id); await reorganize(dayTodos()) }} className="h-7 px-1.5 rounded-md text-faint hover:text-danger" aria-label="Apagar"><Trash2 size={13} /></button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : <Empty title="Nada no seu dia ainda" text="Escreva acima o que precisa fazer e clique em Montar meu dia." />}
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <Card>
            <CardHeader title={isToday ? 'Stories de hoje' : `Stories de ${shortDate(date)}`} sub="Quem posta no dia: confirme o link e o pagamento" />
            {storiesToday.length ? (
              <ul className="border-t border-line divide-y divide-line">
                {storiesToday.map((p) => { const i = influencers[p.influencerId]; if (!i) return null; return (
                  <li key={p.id} className="px-5 py-3">
                    <div className="flex items-center gap-2.5"><Avatar name={i.handle} size={26} /><Link to={'/parceiras/' + i.id} className="font-medium truncate flex-1 hover:underline">{i.handle}</Link>
                      <Badge tone={p.proof ? 'money' : 'warn'}>{p.proof ? 'Postou' : 'Ainda não postou'}</Badge><Badge tone={p.paidPct === 100 ? 'money' : 'neutral'}>Pago {p.paidPct}%</Badge></div>
                    <div className="flex flex-wrap gap-1.5 mt-2 pl-[36px]">
                      {!p.proof && <Button size="sm" onClick={() => copy('dia', i)}><Send size={13} />Copiar lembrete</Button>}
                      {!p.proof && <Button size="sm" variant="primary" onClick={() => { patchPost(p.id, { proof: true }); doneSys('b' + p.id, 'p' + p.id) }}><Link2 size={13} />Recebi o link</Button>}
                      {p.proof && p.paidPct < 100 && <Button size="sm" variant="primary" onClick={() => { patchPost(p.id, { paidPct: 100 }); doneSys('y' + p.id) }}><Banknote size={13} />Paguei o restante</Button>}
                      {p.proof && p.paidPct === 100 && <span className="text-[12.5px] text-money inline-flex items-center gap-1"><Check size={13} />Tudo certo</span>}
                    </div>
                  </li>) })}
              </ul>
            ) : <p className="px-5 pb-5 text-[13.5px] text-muted">Ninguém posta nesse dia.</p>}
          </Card>

          {storiesTomorrow.length > 0 && (
            <Card>
              <CardHeader title={isToday ? 'Postam amanhã' : `Postam em ${shortDate(addDays(date, 1))}`} sub="Mande hoje o roteiro e o vídeo de exemplo" />
              <ul className="border-t border-line divide-y divide-line">
                {storiesTomorrow.map((p) => { const i = influencers[p.influencerId]; if (!i) return null; const sent = dayDone['task:t' + p.id]; return (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 px-5 py-2.5">
                    <Avatar name={i.handle} size={24} /><span className="font-medium flex-1 truncate">{i.handle}</span>
                    {sent ? <Badge tone="money">Roteiro enviado</Badge> : <><Button size="sm" onClick={() => copy('vespera', i)}>Copiar aviso</Button><Button size="sm" variant="primary" onClick={() => { markRoutine('task:t' + p.id); doneSys('t' + p.id) }}>Enviei</Button></>}
                  </li>) })}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Fechando agora" sub="Quem respondeu no Direct ou está negociando. Marque o que aconteceu." />
            {negotiating.length ? (
              <ul className="border-t border-line divide-y divide-line">
                {negotiating.map((i) => { const next = Object.values(todos).find((t) => t.influencerId === i.id && t.kind === 'retorno' && !t.done); return (
                  <li key={i.id} className="px-5 py-3">
                    <div className="flex items-center gap-2.5"><Avatar name={i.handle} size={26} /><Link to={'/parceiras/' + i.id} className="font-medium truncate flex-1 hover:underline">{i.handle}</Link>
                      {next ? <Badge tone="warn">chamar {next.date <= today ? 'hoje' : shortDate(next.date)}</Badge> : <Badge>{i.status === 'respondeu' ? 'Respondeu' : 'Negociando'}</Badge>}</div>
                    <div className="flex flex-wrap gap-1.5 mt-2 pl-[36px]">
                      <Button size="sm" variant="primary" onClick={() => { patchInfluencer(i.id, { status: 'onboarding' }); notify(`${i.handle} fechou: foi para Onboarding`) }}><Check size={13} />Fechou</Button>
                      <Button size="sm" onClick={() => put('todos', { id: uid(), date: addDays(today, 1), title: `Chamar ${i.handle} de novo`, kind: 'retorno', influencerId: i.id, priority: 'media', duration: 10, done: false, createdAt: today })}><BellRing size={13} />Chamar amanhã</Button>
                      <Button size="sm" variant="ghost" onClick={() => { patchInfluencer(i.id, { status: 'pausada' }); notify(`${i.handle} não fechou: foi para Pausada`) }}><X size={13} />Não fechou</Button>
                      {igLink(i.handle) && <a href={igLink(i.handle)!} target="_blank" rel="noreferrer"><Button size="sm" variant="ghost"><AtSign size={13} />Perfil</Button></a>}
                    </div>
                  </li>) })}
              </ul>
            ) : <p className="px-5 pb-5 text-[13.5px] text-muted">Ninguém em negociação. Quando alguém responder no Direct, cole o @ em Parceiras.</p>}
          </Card>
        </div>
      </div>
    </div>
  )
}

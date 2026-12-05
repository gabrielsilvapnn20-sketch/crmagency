import clsx from 'clsx'
import { AlertTriangle, Banknote, Camera, ChevronLeft, ChevronRight, Copy, Plus, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { copyText, useTemplate } from '../components/Copy'
import { useUI } from '../components/Layout'
import { Avatar, Badge, Button, Card, Field, Input, LevelBadge, Modal, PageHeader, Select } from '../components/ui'
import { addDays, brl, num, shortDate, todayISO } from '../lib/format'
import { monthSummary, overallRoas } from '../lib/metrics'
import { neededPerDay, rankCandidates, weekStart, WEEKDAYS } from '../lib/planner'
import { useAllStats, useStore } from '../lib/store'
import type { Post } from '../lib/types'
import { briefingText } from './Content'
import { useTodoUI } from '../components/Todos'
import { usePlanner } from '../components/DayPlanner'

function PlanWeek({ open, onClose, week }: { open: boolean; onClose: () => void; week: string }) {
  const { influencers, posts, movements, settings, campaigns, addPosts, notify } = useStore()
  const stats = useAllStats()
  const copy = useTemplate()
  const ps = Object.values(posts)
  const today = todayISO()
  const firstDay = week < today ? today : week
  const days = Array.from({ length: 7 }, (_, k) => addDays(week, k)).filter((d) => d >= firstDay)
  const directRev = useStore((st) => st.direct)
  const m = monthSummary(today.slice(0, 7), ps, Object.values(movements), settings, Object.values(directRev))
  const avgRate = (() => { const r = Object.values(influencers).map((i) => i.dailyRate || 0).filter(Boolean); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 100 })()
  const dim = new Date(+today.slice(0, 4), +today.slice(5, 7), 0).getDate()
  const suggested = neededPerDay(m.revenue, settings.monthlyGoal, overallRoas(ps), avgRate, dim - +today.slice(8, 10) + 1)
  const [perDay, setPerDay] = useState(String(Math.min(6, suggested || 2)))
  const [daysEach, setDaysEach] = useState('2')
  const active = Object.values(campaigns).filter((c) => c.status === 'ativa')
  const [camp, setCamp] = useState(active[0]?.id || '')
  const cands = useMemo(() => rankCandidates(Object.values(influencers), stats, ps, settings, week), [influencers, stats, ps, settings, week])
  const slots = days.length * Math.max(1, num(perDay))
  const each = Math.max(1, Math.min(3, num(daysEach) || 1))
  const auto = cands.filter((c) => c.s.level !== 'risco' && c.s.level !== 'bloqueada' && c.warn !== 'Já tem dia nesta semana' && c.score > 0).slice(0, Math.ceil(slots / each)).map((c) => c.i.id)
  const [picked, setPicked] = useState<string[] | null>(null)
  const sel = picked ?? auto
  const [done, setDone] = useState<{ id: string; dates: string[] }[] | null>(null)

  const plan = useMemo(() => {
    const load: Record<string, number> = Object.fromEntries(days.map((d) => [d, ps.filter((p) => p.date === d).length]))
    const out: { id: string; dates: string[] }[] = []
    for (const id of sel) {
      const start = days.reduce((best, d, k) => (k + each <= days.length && load[d] < load[best] ? d : best), days[0])
      const k0 = Math.min(days.indexOf(start), Math.max(0, days.length - each))
      const dates = days.slice(k0, k0 + each)
      dates.forEach((d) => (load[d] += 1))
      out.push({ id, dates })
    }
    return out
  }, [sel, days, each, ps])

  const total = plan.reduce((t, p) => t + (influencers[p.id]?.dailyRate || avgRate) * p.dates.length, 0)
  const confirm = async () => {
    const list: Omit<Post, 'id'>[] = plan.flatMap((p) => p.dates.map((d) => ({ influencerId: p.id, date: d, amount: influencers[p.id].dailyRate || Math.round(avgRate), paidPct: (stats[p.id].level === 'ouro' ? 100 : 50) as 50 | 100, revenue: null, signups: null, proof: false, campaignId: camp || undefined })))
    await addPosts(list)
    notify(`${list.length} dia(s) de story agendados`)
    setDone(plan.map((p) => ({ ...p })))
  }

  if (done) {
    const nums = done.map((d) => influencers[d.id]).filter((i) => i?.whatsapp).map((i) => `${i.handle}: ${i.whatsapp}`).join('\n')
    return (
      <Modal open={open} onClose={() => { setDone(null); setPicked(null); onClose() }} title="Semana montada" wide>
        <p className="text-sm text-muted">Agora avise cada parceira. Copie a proposta pronta de cada uma, ou copie todos os números para criar uma lista de transmissão no WhatsApp Business.</p>
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
          {done.map((p) => { const i = influencers[p.id]; return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={i.handle} size={28} /><div className="min-w-0 flex-1"><div className="text-[14px] font-medium">{i.handle}</div><div className="text-[12.5px] text-muted">{p.dates.map(shortDate).join(', ')}</div></div>
              <Button size="sm" onClick={() => copy('rodada', i)}>Copiar proposta</Button>
            </li>) })}
        </ul>
        <div className="flex justify-end gap-2 mt-4"><Button onClick={async () => notify((await copyText(nums)) ? 'Números copiados' : 'Não foi possível copiar')} disabled={!nums}><Copy size={15} />Copiar números</Button><Button variant="primary" onClick={() => { setDone(null); setPicked(null); onClose() }}>Concluir</Button></div>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={() => { setPicked(null); onClose() }} title="Montar semana" wide>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Parceiras por dia" hint={suggested ? `Para a meta: ~${suggested}` : 'Meta batida'}><Input inputMode="numeric" value={perDay} onChange={(e) => { setPerDay(e.target.value); setPicked(null) }} /></Field>
        <Field label="Dias para cada uma"><Select value={daysEach} onChange={(e) => { setDaysEach(e.target.value); setPicked(null) }}><option value="1">1 dia</option><option value="2">2 dias</option><option value="3">3 dias</option></Select></Field>
        <Field label="Roteiro"><Select value={camp} onChange={(e) => setCamp(e.target.value)}><option value="">Sem roteiro</option>{active.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></Field>
      </div>
      <p className="text-[13px] text-muted mt-4 mb-2">Sugestão em ordem: Ouro e Fundadoras primeiro, depois Prata, depois Novas em teste. Quem postou há menos de {settings.restDays} dias fica no fim para não cansar o público.</p>
      <ul className="max-h-[42vh] overflow-y-auto rounded-xl border border-line divide-y divide-line">
        {cands.length === 0 && <li className="p-6 text-center text-sm text-muted">Cadastre parceiras em Ativa, Pausada ou Onboarding para montar a semana.</li>}
        {cands.map((c) => {
          const on = sel.includes(c.i.id)
          const dates = plan.find((p) => p.id === c.i.id)?.dates
          return (
            <li key={c.i.id}>
              <label className={clsx('flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-raised/60', on && 'bg-brand/5')}>
                <input type="checkbox" checked={on} onChange={() => setPicked(on ? sel.filter((x) => x !== c.i.id) : [...sel, c.i.id])} className="size-4 accent-[rgb(var(--brand))]" />
                <Avatar name={c.i.handle} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-[14px] font-medium truncate">{c.i.handle}</span><LevelBadge level={c.s.level} />{c.i.founder && <Badge tone="gold">Fundadora</Badge>}</div>
                  <div className="text-[12.5px] text-muted truncate">{c.reasons.join(' · ')}</div>
                </div>
                {c.warn && <span className="hidden sm:inline-flex items-center gap-1 text-[12px] text-warn"><AlertTriangle size={13} />{c.warn}</span>}
                {on && dates && <span className="text-[12px] text-brand whitespace-nowrap">{dates.map((d) => WEEKDAYS[(new Date(d + 'T12:00:00').getDay() + 6) % 7]).join(', ')}</span>}
              </label>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <span className="text-[13px] text-muted num">{plan.reduce((t, p) => t + p.dates.length, 0)} dias de story · {brl(total)} em cachês</span>
        <div className="flex gap-2"><Button variant="ghost" onClick={() => { setPicked(null); onClose() }}>Cancelar</Button><Button variant="primary" onClick={confirm} disabled={!plan.length}>Agendar semana</Button></div>
      </div>
    </Modal>
  )
}

export default function Agenda() {
  const { posts, influencers, campaigns, patchPost, notify, todos, patch } = useStore()
  const showTodo = useTodoUI((s) => s.show)
  const dayTodos = (d: string) => Object.values(todos).filter((t) => t.date === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'))
  const stats = useAllStats()
  const ui = useUI()
  const today = todayISO()
  const [week, setWeek] = useState(weekStart(today))
  const [planning, setPlanning] = useState(false)
  const days = Array.from({ length: 7 }, (_, k) => addDays(week, k))
  const all = Object.values(posts)
  const inWeek = all.filter((p) => p.date >= week && p.date <= days[6])
  const fees = inWeek.reduce((t, p) => t + p.amount, 0)
  const rev = inWeek.reduce((t, p) => t + (p.revenue || 0), 0)

  return (
    <div className="rise">
      <PageHeader
        title="Agenda da semana"
        sub={`Quem posta em cada dia e seus compromissos. Para organizar o dia de hoje, use Meu dia. ${inWeek.length} dias de story · ${brl(fees)} em cachês${rev ? ` · ${brl(rev)} faturados` : ''}`}
        actions={<>
          <div className="flex items-center rounded-lg border border-line bg-surface">
            <button className="p-2 text-muted hover:text-fg" onClick={() => setWeek(addDays(week, -7))} aria-label="Semana anterior"><ChevronLeft size={16} /></button>
            <button className="px-2 text-[13.5px] font-medium min-w-[150px]" onClick={() => setWeek(weekStart(today))}>{shortDate(week)} – {shortDate(days[6])}</button>
            <button className="p-2 text-muted hover:text-fg" onClick={() => setWeek(addDays(week, 7))} aria-label="Próxima semana"><ChevronRight size={16} /></button>
          </div>
          <Link to="/meu-dia"><Button><Wand2 size={16} />Meu dia</Button></Link>
          <Button onClick={() => showTodo({ date: today })}><Plus size={16} />Compromisso</Button>
          <Button variant="primary" onClick={() => setPlanning(true)} disabled={days[6] < today}><Wand2 size={16} />Montar semana</Button>
        </>}
      />

      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d, k) => {
          const dp = inWeek.filter((p) => p.date === d).sort((a, b) => (influencers[a.influencerId]?.handle || '').localeCompare(influencers[b.influencerId]?.handle || ''))
          const isToday = d === today
          return (
            <Card key={d} className={clsx('flex flex-col md:min-h-[180px]', isToday && 'border-brand/60 ring-1 ring-brand/30', d < today && 'opacity-80')}>
              <div className="flex items-center justify-between px-3 pt-3 pb-2">
                <div><div className={clsx('text-[12px] font-medium', isToday ? 'text-brand' : 'text-muted')}>{isToday ? 'Hoje' : WEEKDAYS[k]}</div><div className="text-[15px] font-semibold">{shortDate(d)}</div></div>
                {d >= today && <button onClick={() => ui.open('round', undefined, d)} className="grid place-items-center size-7 rounded-md text-muted hover:text-fg hover:bg-raised" aria-label="Adicionar"><Plus size={15} /></button>}
              </div>
              <div className="flex flex-col gap-1.5 px-2 pb-2">
                {dp.map((p) => {
                  const i = influencers[p.influencerId]
                  if (!i) return null
                  const c = p.campaignId ? campaigns[p.campaignId] : undefined
                  return (
                    <div key={p.id} className="rounded-lg border border-line bg-bg/50 p-2">
                      <Link to={'/parceiras/' + i.id} className="flex items-center gap-2 min-w-0"><Avatar name={i.handle} size={20} /><span className="text-[13px] font-medium truncate">{i.handle}</span></Link>
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {c && <button onClick={async () => notify((await copyText(briefingText(c, i.link))) ? 'Roteiro copiado' : 'Não foi possível copiar')} className="inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-brand truncate max-w-full" title="Copiar roteiro"><Copy size={11} />{c.title}</button>}
                      </div>
                      {d <= today && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          <button onClick={() => patchPost(p.id, { proof: !p.proof })} className={clsx('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px]', p.proof ? 'bg-money/10 text-money' : 'bg-warn/10 text-warn')}><Camera size={12} />{p.proof ? 'Postou' : 'Não postou'}</button>
                          <button onClick={() => patchPost(p.id, { paidPct: 100 })} className={clsx('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px]', p.paidPct === 100 ? 'bg-money/10 text-money' : 'bg-raised text-muted')}><Banknote size={12} />Pago {p.paidPct}%</button>
                        </div>
                      )}
                    </div>
                  )
                })}
                {!dp.length && !dayTodos(d).length && <div className="text-[12px] text-faint text-center py-4">{d < today ? 'Ninguém postou' : 'Dia livre'}</div>}
                {dayTodos(d).map((t) => (
                  <button key={t.id} onClick={() => patch('todos', t.id, { done: !t.done })} className={clsx('text-left rounded-lg border border-dashed border-line px-2 py-1.5 text-[12px] hover:border-brand/60', t.done && 'opacity-50 line-through')} title="Clique para marcar como feito">
                    <span className="num font-semibold text-brand">{t.time || '•'}</span> {t.kind === 'retorno' && !/^chamar/i.test(t.title) ? 'Chamar: ' : ''}{t.title}
                  </button>
                ))}
              </div>
            </Card>
          )
        })}
      </div>
      {planning && <PlanWeek open={planning} onClose={() => setPlanning(false)} week={week} />}
    </div>
  )
}

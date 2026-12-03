import clsx from 'clsx'
import { ArrowRight, BadgeCheck, Banknote, CalendarClock, Camera, Check, CircleStop, ClipboardList, Gift, Inbox, PenLine, PhoneOff, Plus, Repeat2, Send, Snowflake, Sparkles, TrendingUp } from 'lucide-react'
import Routine from '../components/Routine'
import { TodayTodos } from '../components/Todos'
import { Link, useNavigate } from 'react-router-dom'
import { Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTemplate } from '../components/Copy'
import { useUI } from '../components/Layout'
import { Avatar, Badge, Button, Card, CardHeader, Empty, LevelBadge, Progress } from '../components/ui'
import { brl, monthLabel, todayISO } from '../lib/format'
import { buildTasks, cashBalance, monthSummary, overallRoas, pending, type Task, type TaskKind } from '../lib/metrics'
import { useAllStats, useStore } from '../lib/store'
import { STATUSES } from '../lib/types'

const ICON: Record<TaskKind, { icon: typeof Send; tone: string }> = {
  tomorrow: { icon: CalendarClock, tone: 'text-brand bg-brand/10' },
  briefing: { icon: Send, tone: 'text-brand bg-brand/10' },
  proof: { icon: Camera, tone: 'text-warn bg-warn/10' },
  pay: { icon: Banknote, tone: 'text-money bg-money/10' },
  log: { icon: PenLine, tone: 'text-brand bg-brand/10' },
  renew: { icon: Repeat2, tone: 'text-money bg-money/10' },
  stop: { icon: CircleStop, tone: 'text-danger bg-danger/10' },
  onboarding: { icon: ClipboardList, tone: 'text-brand bg-brand/10' },
  levelup: { icon: Sparkles, tone: 'text-gold bg-gold/10' },
  application: { icon: Inbox, tone: 'text-brand bg-brand/10' },
  referral: { icon: Gift, tone: 'text-money bg-money/10' },
  cold: { icon: Snowflake, tone: 'text-warn bg-warn/10' },
  nowhats: { icon: PhoneOff, tone: 'text-danger bg-danger/10' },
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: React.ReactNode; tone?: 'money' | 'danger' }) {
  return (
    <Card className="p-4">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className={clsx('num text-[26px] font-semibold tracking-tight mt-1 leading-none', tone === 'money' && 'text-money', tone === 'danger' && 'text-danger')}>{value}</div>
      {sub && <div className="text-[12.5px] text-muted mt-2">{sub}</div>}
    </Card>
  )
}

export default function Dashboard() {
  const store = useStore()
  const { influencers, posts, movements, settings, applications, patchPost, patchInfluencer, routine, put } = store
  const stats = useAllStats()
  const ui = useUI()
  const nav = useNavigate()
  const copy = useTemplate()
  const today = todayISO()
  const ym = today.slice(0, 7)
  const ps = Object.values(posts)
  const inf = Object.values(influencers)
  const directRev = useStore((st) => st.direct)
  const m = monthSummary(ym, ps, Object.values(movements), settings, Object.values(directRev))
  const cash = cashBalance(ps, Object.values(movements), settings)
  const pend = pending(ps, Object.values(movements), Object.values(directRev), settings)
  const roas = overallRoas(ps)
  const daysInMonth = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate()
  const dayN = +today.slice(8, 10)
  const progress = m.revenue / (settings.monthlyGoal || 1)
  const projection = (m.revenue / Math.max(1, dayN - 1 || 1)) * daysInMonth
  const remaining = Math.max(0, settings.monthlyGoal - m.revenue)
  const invest = remaining / (roas || 2.5)
  const avgRate = (() => { const r = inf.map((i) => i.dailyRate || 0).filter(Boolean); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 100 })()
  const daysLeft = daysInMonth - dayN + 1
  const dayDoc = routine[today] || { id: today, done: {} }
  const dismiss = (key: string) => put('routine', { ...dayDoc, done: { ...dayDoc.done, ['task:' + key]: true } })
  const tasks = buildTasks(inf, ps, stats, settings, applications.length).filter((t) => !dayDoc.done['task:' + t.key])

  const chart = Array.from({ length: daysInMonth }, (_, k) => {
    const d = `${ym}-${String(k + 1).padStart(2, '0')}`
    const dp = ps.filter((p) => p.date === d)
    return { d: k + 1, fat: dp.reduce((t, p) => t + (p.revenue || 0), 0), cache: dp.reduce((t, p) => t + p.amount, 0) }
  })
  const ranking = inf.map((i) => ({ i, s: stats[i.id] })).filter((x) => x.s.invested > 0).sort((a, b) => b.s.profit - a.s.profit).slice(0, 6)
  const hour = new Date().getHours()

  const act = (t: Task) => {
    const i = t.influencerId ? influencers[t.influencerId] : undefined
    switch (t.kind) {
      case 'tomorrow': return <><Button size="sm" onClick={() => copy('vespera', i)}>Copiar aviso</Button><Button size="sm" variant="primary" onClick={() => dismiss(t.key)}><Check size={14} />Enviei</Button></>
      case 'briefing': return <><Button size="sm" onClick={() => copy('dia', i)}>Copiar lembrete</Button><Button size="sm" variant="primary" onClick={() => patchPost(t.postId!, { proof: true })}>Recebi o link</Button></>
      case 'proof': return <><Button size="sm" onClick={() => copy('cobrar_link', i)}>Cobrar</Button><Button size="sm" variant="primary" onClick={() => patchPost(t.postId!, { proof: true })}>Recebi</Button></>
      case 'pay': return <><Button size="sm" onClick={() => copy('pago', i)}>Copiar aviso</Button><Button size="sm" variant="primary" onClick={() => patchPost(t.postId!, { paidPct: 100 })}>Paguei</Button></>
      case 'log': return <Button size="sm" variant="primary" onClick={() => nav('/rodadas')}>Lançar</Button>
      case 'renew': return <><Button size="sm" onClick={() => copy('rodada', i)}>Copiar proposta</Button><Button size="sm" variant="primary" onClick={() => ui.open('round', t.influencerId)}>Criar rodada</Button></>
      case 'stop': return <Button size="sm" onClick={() => nav('/parceiras/' + t.influencerId)}>Ver rodada</Button>
      case 'onboarding': return <Button size="sm" onClick={() => nav('/parceiras/' + t.influencerId)}>Abrir</Button>
      case 'levelup': {
        const lvl = stats[t.influencerId!].level
        return <><Button size="sm" onClick={() => copy(lvl === 'ouro' ? 'adiantado' : 'fixa', i)}>{lvl === 'ouro' ? 'Copiar: pagamento adiantado' : 'Copiar: agenda fixa'}</Button><Button size="sm" variant="primary" onClick={() => patchInfluencer(t.influencerId!, { announcedLevel: lvl })}>Avisei</Button></>
      }
      case 'application': return <Button size="sm" variant="primary" onClick={() => nav('/parceiras?aba=cadastros')}>Revisar</Button>
      case 'referral': return <Button size="sm" variant="primary" onClick={() => nav('/rede')}>Ver indicação</Button>
      case 'cold': case 'nowhats': return <Button size="sm" onClick={() => nav('/rede')}>Abrir Rede</Button>
    }
  }

  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-sm text-muted">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'}. {tasks.length ? `Você tem ${tasks.length} ${tasks.length === 1 ? 'ação' : 'ações'} hoje.` : 'Tudo em dia.'}</h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => ui.open('influencer')}><Plus size={16} /> Parceira</Button>
          <Button variant="primary" onClick={() => ui.open('round')}><Plus size={16} /> Nova rodada</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="glow p-5 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] text-muted">Meta de {monthLabel(ym).toLowerCase()}</span>
            <Badge tone={progress >= 1 ? 'money' : 'brand'}>{Math.round(progress * 100)}%</Badge>
          </div>
          <div className="flex items-baseline gap-2 mt-2 flex-wrap">
            <span className="num text-4xl font-semibold tracking-tight">{brl(m.revenue)}</span>
            <span className="text-muted num">de {brl(settings.monthlyGoal)}</span>
          </div>
          {m.directRevenue > 0 && <p className="text-[12.5px] text-muted mt-1 num">{brl(m.partnerRevenue)} das parceiras + {brl(m.directRevenue)} do seu link</p>}
          <div className="mt-4"><Progress value={progress} /></div>
          <div className="grid grid-cols-3 gap-3 mt-4 text-[13px]">
            <div><div className="text-muted">Projeção do mês</div><div className="num font-semibold mt-0.5">{dayN > 1 ? brl(projection) : '—'}</div></div>
            <div><div className="text-muted">Investir em cachê</div><div className="num font-semibold mt-0.5">{remaining ? brl(invest) : '—'}</div></div>
            <div><div className="text-muted">Parceiras por dia</div><div className="num font-semibold mt-0.5">{remaining ? `~${Math.ceil(invest / avgRate / daysLeft)}` : '—'}</div></div>
          </div>
          <p className="text-[12px] text-faint mt-3">Baseado no seu retorno médio de {(roas || 2.5).toFixed(1).replace('.', ',')}× o cachê{roas ? '' : ' (estimado até haver dados)'}.</p>
        </Card>
        <div className="grid grid-cols-2 gap-4">
          <Kpi label="Lucro real do mês" value={brl(m.profit)} tone={m.profit >= 0 ? 'money' : 'danger'} sub={`seus ${settings.margin}% menos cachês e custos${m.scheduledFees ? ` · ${brl(m.scheduledFees)} de cachês de hoje/agendados ainda fora da conta` : ''}`} />
          <Kpi label="Caixa (na conta)" value={brl(cash)} tone={cash < 0 ? 'danger' : undefined} sub={<><span className="block">No painel para sacar: <b className="num text-fg">{brl(pend.inPanel)}</b></span><span className="block">A pagar às parceiras: <b className="num text-fg">{brl(pend.owed)}</b></span></>} />
          <Kpi label="Retorno por R$1" value={m.roas ? `R$ ${m.roas.toFixed(2).replace('.', ',')}` : '—'} sub="faturamento ÷ cachê no mês" />
          <Kpi label="Cadastros · depositantes" value={`${m.signups} · ${m.partnerDepositors}`} sub={m.partnerDepositors ? `${brl(m.fees / m.partnerDepositors, true)} por depositante` : m.partnerSignups ? `${brl(m.fees / m.partnerSignups, true)} por cadastro` : 'lance nas rodadas'} />
        </div>
      </div>

      <div className="grid gap-4 mt-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Ações de hoje" sub="Geradas automaticamente pelos seus dados" right={tasks.length > 0 && <Badge>{tasks.length}</Badge>} />
          {tasks.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {tasks.slice(0, 12).map((t) => {
                const I = ICON[t.kind]
                const i = t.influencerId ? influencers[t.influencerId] : undefined
                return (
                  <li key={t.key} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className={clsx('grid place-items-center size-8 rounded-lg shrink-0', I.tone)}><I.icon size={16} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium truncate">{i ? <Link to={'/parceiras/' + i.id} className="hover:underline">{t.title}</Link> : t.title}</div>
                      <div className="text-[12.5px] text-muted">{t.detail}</div>
                    </div>
                    <div className="flex gap-1.5 w-full sm:w-auto pl-11 sm:pl-0">{act(t)}</div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <Empty icon={<BadgeCheck size={20} />} title="Nenhuma pendência" text="Quando houver prints, pagamentos, resultados ou parceiras para chamar, aparecem aqui." />
          )}
        </Card>

        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <TodayTodos />
          <Routine />
          <Card>
            <CardHeader title="Faturamento x cachê" sub={monthLabel(ym)} />
            <div className="h-[190px] px-2 pb-3">
              <ResponsiveContainer>
                <ComposedChart data={chart} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(var(--brand))" stopOpacity={0.35} /><stop offset="1" stopColor="rgb(var(--brand))" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
                  <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} interval={4} />
                  <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
                  <Tooltip cursor={{ fill: 'rgb(var(--raised))' }} contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 10, fontSize: 12 }} labelFormatter={(d) => `Dia ${d}`} formatter={(v: number, n) => [brl(v), n === 'fat' ? 'Faturamento' : 'Cachê']} />
                  <Bar dataKey="cache" fill="rgb(var(--faint))" opacity={0.45} radius={[3, 3, 0, 0]} barSize={6} />
                  <Area dataKey="fat" type="monotone" stroke="rgb(var(--brand))" strokeWidth={2} fill="url(#gf)" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader title="Quem mais dá lucro" right={<Link to="/parceiras" className="text-[13px] text-muted hover:text-fg inline-flex items-center gap-1">Todas <ArrowRight size={14} /></Link>} />
            {ranking.length ? (
              <ul className="px-3 pb-3">
                {ranking.map(({ i, s }, k) => (
                  <li key={i.id}>
                    <Link to={'/parceiras/' + i.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised">
                      <span className="num w-4 text-[12px] text-faint">{k + 1}</span>
                      <Avatar name={i.handle} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{i.handle}</span>
                      <LevelBadge level={s.level} />
                      <span className={clsx('num text-[13.5px] font-semibold w-20 text-right', s.profit >= 0 ? 'text-money' : 'text-danger')}>{brl(s.profit)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={<TrendingUp size={20} />} title="Sem resultados ainda" text="O ranking aparece quando você lançar as primeiras rodadas." />
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between mb-3"><span className="text-[15px] font-semibold">Funil</span><Link to="/funil" className="text-[13px] text-muted hover:text-fg inline-flex items-center gap-1">Abrir <ArrowRight size={14} /></Link></div>
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.map((s) => (
                <div key={s.id} className="rounded-lg bg-raised/70 px-3 py-2">
                  <div className="num text-lg font-semibold leading-none">{inf.filter((i) => i.status === s.id).length}</div>
                  <div className="text-[12px] text-muted mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

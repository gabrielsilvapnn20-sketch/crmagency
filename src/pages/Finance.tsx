import clsx from 'clsx'
import { Plus, Receipt, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useUI } from '../components/Layout'
import { Avatar, Button, Card, CardHeader, Empty, Field, Input, PageHeader } from '../components/ui'
import { brl, monthLabel, num, shortDate, todayISO, uid } from '../lib/format'
import { cashBalance, monthSummary, pending, postCost } from '../lib/metrics'
import { useAllStats, useStore } from '../lib/store'

function Line({ label, value, strong, sub, neg }: { label: string; value: number; strong?: boolean; sub?: boolean; neg?: boolean }) {
  return (
    <div className={clsx('flex items-center justify-between gap-4 py-2', strong && 'border-t border-line mt-1 pt-3', sub && 'pl-4')}>
      <span className={clsx('text-[14px]', strong ? 'font-semibold' : 'text-muted')}>{label}</span>
      <span className={clsx('num text-[14px]', strong && 'font-semibold text-[15px]', strong && (value >= 0 ? 'text-money' : 'text-danger'))}>{(neg && value) || (strong && value < 0) ? '−' : ''}{brl(Math.abs(value))}</span>
    </div>
  )
}

function DirectCard({ ym }: { ym: string }) {
  const { direct, settings, put, del } = useStore()
  const [f, setF] = useState({ date: todayISO(), amount: '', signups: '', description: '' })
  const [confirmDel, setConfirmDel] = useState<string | null>(null)
  const list = Object.values(direct).filter((d) => d.date.startsWith(ym)).sort((a, b) => (a.date < b.date ? 1 : -1))
  const total = list.reduce((t, d) => t + d.amount, 0)
  return (
    <Card className="mt-4">
      <CardHeader title="Faturamento do seu link" sub={`O que entra pelo seu link próprio, sem influenciadora. Também conta só ${settings.margin}% para você e entra na meta do mês.`} right={<div className="text-right"><div className="num text-xl font-semibold">{brl(total)}</div><div className="text-[12px] text-muted">fica com você {brl(total * settings.margin / 100)}</div></div>} />
      <form className="grid sm:grid-cols-[150px_150px_120px_minmax(0,1fr)_auto] gap-3 items-end px-5 pb-4" onSubmit={async (e) => { e.preventDefault(); const amount = num(f.amount); if (!amount) return; await put('direct', { id: uid(), date: f.date || todayISO(), amount, signups: f.signups ? num(f.signups) : undefined, description: f.description.trim() || undefined }); setF({ ...f, amount: '', signups: '', description: '' }) }}>
        <Field label="Data"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Faturamento (R$)"><Input inputMode="decimal" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="valor do painel" required /></Field>
        <Field label="Jogadores"><Input inputMode="numeric" value={f.signups} onChange={(e) => setF({ ...f, signups: e.target.value })} placeholder="opcional" /></Field>
        <Field label="Origem"><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="ex.: meu link, bio, grupo" /></Field>
        <Button type="submit" variant="primary"><Plus size={15} />Lançar</Button>
      </form>
      {list.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {list.map((d) => (
            <li key={d.id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="w-14 text-[12.5px] text-muted">{shortDate(d.date)}</span>
              <span className="flex-1 min-w-0 text-[14px] truncate">{d.description || 'Seu link'}{d.signups ? <span className="text-muted"> · {d.signups} jogadores</span> : null}</span>
              <span className="num text-[14px] font-semibold text-money">+{brl(d.amount)}</span>
              {confirmDel === d.id
                ? <Button size="sm" variant="danger" autoFocus onBlur={() => setConfirmDel(null)} onClick={() => del('direct', d.id)}>Apagar?</Button>
                : <button onClick={() => setConfirmDel(d.id)} className="p-1.5 rounded-md text-faint hover:text-danger hover:bg-danger/10" aria-label="Apagar"><Trash2 size={15} /></button>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function ReconcileCard() {
  const { posts, influencers, direct, settings, saveSettings } = useStore()
  const [val, setVal] = useState(settings.panelDeposits ? String(settings.panelDeposits) : '')
  const rows = Object.values(influencers).map((i) => {
    const inRounds = Object.values(posts).filter((p) => p.influencerId === i.id).reduce((t, p) => t + (p.revenue || 0), 0)
    const counted = Math.max(inRounds, i.linkRevenueTotal || 0)
    return { i, inRounds, onlyLink: counted - inRounds, counted }
  }).filter((r) => r.counted > 0).sort((a, b) => b.counted - a.counted)
  const rounds = rows.reduce((t, r) => t + r.inRounds, 0)
  const onlyLink = rows.reduce((t, r) => t + r.onlyLink, 0)
  const own = Object.values(direct).reduce((t, d) => t + d.amount, 0)
  const crm = rounds + onlyLink + own
  const panel = settings.panelDeposits || 0
  const diff = panel - crm
  return (
    <Card className="mt-4">
      <CardHeader title="Conferência com o painel" sub="Compare o total de depósitos da rede no painel com tudo o que está no CRM (todos os meses)" />
      <div className="grid gap-4 px-5 pb-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid gap-2 content-start">
          <div className="flex items-end gap-2">
            <Field label="Total de depósitos no painel (R$)" className="flex-1"><Input inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder="ex.: 19394" /></Field>
            <Button onClick={() => saveSettings({ panelDeposits: num(val) || undefined })}>Conferir</Button>
          </div>
          <Line label="Lançado nas rodadas" value={rounds} />
          <Line label="Só no total do link (sem rodada)" value={onlyLink} />
          <Line label="Seu link próprio" value={own} />
          <Line label="Total no CRM" value={crm} strong />
          {panel > 0 && <>
            <Line label="Total no painel" value={panel} />
            <div className={clsx('rounded-xl border p-3 text-[14px] mt-1', Math.abs(diff) < 1 ? 'border-money/40 bg-money/5' : 'border-warn/40 bg-warn/5')}>
              {Math.abs(diff) < 1 ? 'Bateu: o CRM tem tudo o que está no painel.' : diff > 0 ? <>Faltam <b className="num">{brl(diff)}</b> no CRM ({Math.round((diff / panel) * 100)}% do painel). Normalmente são parceiras sem lançamento ou depósitos que chegaram depois.</> : <>O CRM tem <b className="num">{brl(-diff)}</b> a mais que o painel. Confira lançamentos repetidos ou de outro jogo.</>}
            </div>
          </>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead><tr className="text-[12px] text-muted text-left"><th className="font-medium py-2">Parceira</th><th className="font-medium text-right">Nas rodadas</th><th className="font-medium text-right">Só no link</th><th className="font-medium text-right">Conta no CRM</th></tr></thead>
            <tbody className="divide-y divide-line">{rows.map((r) => (
              <tr key={r.i.id}><td className="py-1.5"><Link to={'/parceiras/' + r.i.id} className="hover:underline">{r.i.handle}</Link></td><td className="text-right num">{brl(r.inRounds)}</td><td className="text-right num text-muted">{r.onlyLink ? brl(r.onlyLink) : '—'}</td><td className="text-right num font-medium">{brl(r.counted)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}

function PaymentsCard({ ym }: { ym: string }) {
  const { posts, influencers, patchPost } = useStore()
  const list = Object.values(posts).filter((p) => p.date.startsWith(ym)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  const paid = list.reduce((t, p) => t + (postCost(p) * p.paidPct) / 100, 0)
  const due = list.reduce((t, p) => t + (postCost(p) * (100 - p.paidPct)) / 100, 0)
  return (
    <Card className="mt-4">
      <CardHeader title="Pagamentos às parceiras" sub="Tudo o que você pagou ou ainda deve no mês, vindo das rodadas" right={<div className="text-right"><div className="num text-lg font-semibold">{brl(paid)}</div><div className="text-[12px] text-muted">pago · falta {brl(due)}</div></div>} />
      {list.length ? (
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full text-[14px]">
            <thead><tr className="text-[12px] text-muted text-left"><th className="font-medium px-5 py-2">Data</th><th className="font-medium px-3">Parceira</th><th className="font-medium px-3 text-right">Valor combinado</th><th className="font-medium px-3 text-right">Pago</th><th className="font-medium px-3 text-right">Falta</th><th /></tr></thead>
            <tbody className="divide-y divide-line">
              {list.map((p) => {
                const total = postCost(p)
                const i = influencers[p.influencerId]
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-2 whitespace-nowrap text-muted">{shortDate(p.date)}{p.period === 'semana' ? ' · semana' : ''}</td>
                    <td className="px-3"><Link to={'/parceiras/' + p.influencerId} className="font-medium hover:underline">{i?.handle || '—'}</Link>{p.commissionPct ? <span className="text-[12px] text-muted"> · {brl(p.amount)} + {p.commissionPct}%</span> : null}</td>
                    <td className="px-3 text-right num">{brl(total)}</td>
                    <td className="px-3 text-right num text-money">{brl((total * p.paidPct) / 100)}</td>
                    <td className={clsx('px-3 text-right num', p.paidPct < 100 ? 'text-warn' : 'text-faint')}>{p.paidPct < 100 ? brl((total * (100 - p.paidPct)) / 100) : '—'}</td>
                    <td className="px-3 text-right">{p.paidPct < 100 && <Button size="sm" onClick={() => patchPost(p.id, { paidPct: 100 })}>Paguei</Button>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : <Empty title="Nenhum pagamento neste mês" />}
    </Card>
  )
}

export default function Finance() {
  const { posts, movements, settings, influencers, deleteMovement } = useStore()
  const stats = useAllStats()
  const ui = useUI()
  const today = todayISO()
  const [ym, setYm] = useState(today.slice(0, 7))
  const [confirm, setConfirm] = useState<string | null>(null)
  const ps = Object.values(posts)
  const mv = Object.values(movements)
  const directRev = useStore((st) => st.direct)
  const m = monthSummary(ym, ps, mv, settings, Object.values(directRev))
  const cash = cashBalance(ps, mv, settings)
  const pend = pending(ps, mv, Object.values(directRev), settings)
  const days = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate()
  const flow = Array.from({ length: days }, (_, k) => {
    const d = `${ym}-${String(k + 1).padStart(2, '0')}`
    return { d: k + 1, saldo: d <= today ? cashBalance(ps, mv, settings, d) : null }
  })
  const ranking = Object.values(influencers).map((i) => ({ i, s: stats[i.id] })).filter((x) => x.s.invested > 0).sort((a, b) => b.s.profit - a.s.profit)
  const maxAbs = Math.max(1, ...ranking.map((x) => Math.abs(x.s.profit)))
  const list = mv.filter((x) => x.date.startsWith(ym)).sort((a, b) => (a.date < b.date ? 1 : -1))
  const cashDrop = ps.filter((p) => p.date.startsWith(ym)).reduce((t, p) => t + (postCost(p) * p.paidPct) / 100, 0)

  return (
    <div className="rise">
      <PageHeader
        title="Financeiro"
        sub="Separe o dinheiro da empresa do seu: retiradas entram como pró-labore."
        actions={<><Input type="month" value={ym} onChange={(e) => setYm(e.target.value || today.slice(0, 7))} className="w-auto" /><Button variant="primary" onClick={() => ui.open('movement')}><Plus size={16} />Lançamento</Button></>}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card>
          <CardHeader title="Resultado do mês" sub={monthLabel(ym)} />
          <div className="px-5 pb-5">
            <Line label="Faturamento das parceiras" value={m.partnerRevenue} />
            <Line label="Faturamento do seu link" value={m.directRevenue} />
            <Line label="Faturamento total" value={m.revenue} />
            <Line label={`Parte que não fica com você (${100 - settings.margin}%)`} value={m.productCost} sub neg />
            <Line label="Cachês das parceiras (dias já postados)" value={m.fees} sub neg />
            <Line label="Mimos e bônus de indicação" value={m.extras} sub neg />
            <Line label="Custos da empresa" value={m.fixed} sub neg />
            <Line label="Lucro da empresa" value={m.profit} strong />
            <Line label="Retiradas (pró-labore)" value={m.withdrawals} sub neg />
            <Line label="Fica na empresa" value={m.profit - m.withdrawals} strong />
            {m.scheduledFees > 0 && <p className="text-[12.5px] text-muted mt-2 num">{brl(m.scheduledFees)} em cachês de hoje e dias agendados entram na conta quando você lançar o resultado.</p>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Caixa" sub="Saldo dia a dia: entradas − saídas − cachês pagos" right={<div className="text-right"><div className={clsx('num text-2xl font-semibold tracking-tight', cash < 0 && 'text-danger')}>{brl(cash)}</div><div className="text-[12px] text-muted">hoje</div></div>} />
          <div className="h-[230px] px-2 pb-3">
            <ResponsiveContainer>
              <AreaChart data={flow} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                <defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(var(--money))" stopOpacity={0.3} /><stop offset="1" stopColor="rgb(var(--money))" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
                <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} interval={4} />
                <YAxis tickLine={false} axisLine={false} width={50} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} tickFormatter={(v) => (Math.abs(v) >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 10, fontSize: 12 }} labelFormatter={(d) => `Dia ${d}`} formatter={(v: number) => [brl(v), 'Saldo']} />
                <Area dataKey="saldo" type="monotone" stroke="rgb(var(--money))" strokeWidth={2} fill="url(#gc)" connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="px-5 pb-4 text-[12.5px] text-muted">Cachês pagos neste mês: <span className="num">{brl(cashDrop)}</span>. No painel para sacar: <b className="num text-fg">{brl(pend.inPanel)}</b>. A pagar às parceiras: <b className="num text-fg">{brl(pend.owed)}</b>. Quando sacar do painel, lance em Lançamento → Entrada → Saque do painel.</p>
        </Card>
      </div>

      <DirectCard ym={ym} />
      <PaymentsCard ym={ym} />
      <ReconcileCard />

      <div className="grid gap-4 mt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card>
          <CardHeader title="Lucro por parceira" sub="Todas as rodadas · base para mimos e prioridade" />
          {ranking.length ? (
            <ul className="px-5 pb-5 grid gap-2.5">
              {ranking.slice(0, 12).map(({ i, s }) => (
                <li key={i.id}>
                  <Link to={'/parceiras/' + i.id} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_auto] items-center gap-3 group">
                    <span className="flex items-center gap-2 min-w-0"><Avatar name={i.handle} size={22} /><span className="truncate text-[13.5px] group-hover:underline">{i.handle}</span></span>
                    <span className="h-2 rounded-full bg-raised overflow-hidden"><span className={clsx('block h-full rounded-full', s.profit >= 0 ? 'bg-money' : 'bg-danger')} style={{ width: `${(Math.abs(s.profit) / maxAbs) * 100}%` }} /></span>
                    <span className={clsx('num text-[13.5px] font-semibold w-20 text-right', s.profit >= 0 ? 'text-money' : 'text-danger')}>{brl(s.profit)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="Sem rodadas lançadas" />}
        </Card>

        <Card>
          <CardHeader title="Lançamentos" sub="Mimos, bônus, ferramentas, contador, retiradas e entradas" right={<Button size="sm" onClick={() => ui.open('movement')}><Plus size={14} />Novo</Button>} />
          {list.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {list.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="w-14 text-[12.5px] text-muted">{shortDate(x.date)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-medium truncate">{x.category}{x.influencerId && influencers[x.influencerId] ? ` · ${influencers[x.influencerId].handle}` : ''}</div>
                    {x.description && <div className="text-[12.5px] text-muted truncate">{x.description}</div>}
                  </div>
                  <span className={clsx('num text-[14px] font-semibold', x.type === 'in' ? 'text-money' : 'text-fg')}>{x.type === 'in' ? '+' : '−'}{brl(x.amount)}</span>
                  {confirm === x.id
                    ? <Button size="sm" variant="danger" autoFocus onBlur={() => setConfirm(null)} onClick={() => deleteMovement(x.id)}>Apagar?</Button>
                    : <button onClick={() => setConfirm(x.id)} className="p-1.5 rounded-md text-faint hover:text-danger hover:bg-danger/10" aria-label="Apagar"><Trash2 size={15} /></button>}
                </li>
              ))}
            </ul>
          ) : <Empty icon={<Receipt size={20} />} title="Nenhum lançamento neste mês" text="Os cachês já saem do caixa sozinhos pelas rodadas. Aqui entram os outros gastos e as entradas." />}
        </Card>
      </div>
    </div>
  )
}

import clsx from 'clsx'
import { ArrowLeft, AtSign, BellRing, CircleAlert, MessageCircle, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MessageMenu } from '../components/Copy'
import { useUI } from '../components/Layout'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Input, LevelBadge, Select, Textarea } from '../components/ui'
import { daysAgoLabel } from '../lib/planner'
import { advise, averages, VERDICT_SHORT, VERDICT_TONE } from '../lib/advice'
import { ContactModal } from './Network'
import { useTodoUI } from '../components/Todos'
import { brl, compact, igLink, num, pct, shortDate, todayISO, waLink, addDays } from '../lib/format'
import { dayProfit, postCost } from '../lib/metrics'
import { useAllStats, useStore } from '../lib/store'
import { CHECKLIST, STATUSES, type Influencer, type Level, type Post, type Status } from '../lib/types'
import { TrendTag } from './Influencers'

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'money' | 'danger' }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <div className="text-[12px] text-muted">{label}</div>
      <div className={clsx('num text-xl font-semibold mt-1 tracking-tight', tone === 'money' && 'text-money', tone === 'danger' && 'text-danger')}>{value}</div>
      {sub && <div className="text-[12px] text-muted mt-1">{sub}</div>}
    </div>
  )
}

export function PostRow({ p, showName }: { p: Post; showName?: boolean }) {
  const { patchPost, deletePost, settings, influencers } = useStore()
  const [confirm, setConfirm] = useState(false)
  const l = dayProfit(p, settings.margin / 100)
  const today = todayISO()
  const numField = (k: 'revenue' | 'signups' | 'depositors' | 'amount') => (
    <Input
      key={k + p.id + String(p[k])}
      defaultValue={p[k] ?? ''}
      inputMode="decimal"
      placeholder={k === 'revenue' ? 'R$' : '0'}
      className={clsx('h-8 text-right num', k === 'amount' ? 'w-20' : 'w-24', k === 'revenue' && p.revenue == null && p.date < today && 'border-warn/60')}
      onBlur={(e) => { const v = e.target.value.trim(); const n = v === '' ? null : num(v); if (n !== p[k]) patchPost(p.id, { [k]: k === 'amount' ? n || 0 : n }) }}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  )
  return (
    <tr className="hover:bg-raised/50">
      <td className="px-4 py-2 whitespace-nowrap"><label className={clsx('relative font-medium cursor-pointer hover:underline', p.date === today && 'text-brand')} title="Mudar a data">{p.date === today ? 'Hoje' : shortDate(p.date)}<input type="date" value={p.date} onChange={(e) => e.target.value && patchPost(p.id, { date: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" /></label>{p.period === 'semana' && <span className="ml-1.5 text-[11px] text-brand">semana</span>}</td>
      {showName && <td className="px-3"><Link to={'/parceiras/' + p.influencerId} className="font-medium hover:underline whitespace-nowrap">{influencers[p.influencerId]?.handle || '—'}</Link></td>}
      <td className="px-3">{numField('amount')}</td>
      <td className="px-3"><Input key={'c' + p.id + String(p.commissionPct ?? '')} defaultValue={p.commissionPct ?? ''} inputMode="decimal" placeholder="0" className="h-8 w-16 text-right num" onBlur={(e) => { const v = e.target.value.trim(); const n = v ? num(v) : undefined; if (n !== p.commissionPct) patchPost(p.id, { commissionPct: n }) }} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /></td>
      <td className="px-3">
        <Select value={p.paidPct} onChange={(e) => patchPost(p.id, { paidPct: Number(e.target.value) as 0 | 50 | 100 })} className="h-8 w-[92px] !px-2 !pr-6 text-[13px]">
          <option value={0}>0%</option><option value={50}>50%</option><option value={100}>100%</option>
        </Select>
      </td>
      <td className="px-3">{numField('revenue')}</td>
      <td className="px-3">{numField('signups')}</td>
      <td className="px-3">{numField('depositors')}</td>
      <td className="px-3">
        <Select value={p.delivery || ''} onChange={(e) => patchPost(p.id, { delivery: (e.target.value || undefined) as Post['delivery'] })} className={clsx('h-8 w-[104px] !px-2 !pr-6 text-[13px]', p.delivery === 'missed' && 'text-danger', p.delivery === 'late' && 'text-warn')}>
          <option value="">—</option><option value="ok">No dia</option><option value="late">Atrasou</option><option value="missed">Faltou</option>
        </Select>
      </td>
      <td className="px-3 text-center"><input type="checkbox" checked={p.proof} onChange={(e) => patchPost(p.id, { proof: e.target.checked })} className="size-4 accent-[rgb(var(--brand))] cursor-pointer" aria-label="Link do story recebido" /></td>
      <td className={clsx('px-3 text-right num font-semibold whitespace-nowrap', l == null ? 'text-faint' : l >= 0 ? 'text-money' : 'text-danger')}>{l == null ? '—' : brl(l)}</td>
      <td className="px-3 text-right">
        {confirm
          ? <Button size="sm" variant="danger" onClick={() => deletePost(p.id)} onBlur={() => setConfirm(false)} autoFocus>Apagar?</Button>
          : <button onClick={() => setConfirm(true)} className="p-1.5 rounded-md text-faint hover:text-danger hover:bg-danger/10" aria-label="Apagar dia"><Trash2 size={15} /></button>}
      </td>
    </tr>
  )
}

export function PostsTable({ posts, showName, empty }: { posts: Post[]; showName?: boolean; empty?: React.ReactNode }) {
  if (!posts.length) return <>{empty}</>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="text-[12px] text-muted text-left">
            <th className="font-medium px-4 py-2">Dia</th>{showName && <th className="font-medium px-3">Parceira</th>}
            <th className="font-medium px-3">Cachê</th><th className="font-medium px-3">Comissão %</th><th className="font-medium px-3">Pago</th><th className="font-medium px-3">Faturamento</th><th className="font-medium px-3">Cadastros</th><th className="font-medium px-3">Depositaram</th><th className="font-medium px-3">Entrega</th><th className="font-medium px-3 text-center">Link</th><th className="font-medium px-3 text-right">Lucro</th><th />
          </tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">{posts.map((p) => <PostRow key={p.id} p={p} showName={showName} />)}</tbody>
      </table>
    </div>
  )
}

function DataForm({ i }: { i: Influencer }) {
  const patch = useStore((s) => s.patchInfluencer)
  const profiles = useStore((s) => s.profiles)
  const f = (k: keyof Influencer, label: string, opts: { numeric?: boolean; placeholder?: string; hint?: string } = {}) => (
    <Field label={label} hint={opts.hint}>
      <Input
        key={k + String(i[k] ?? '')}
        defaultValue={(i[k] as string | number | undefined) ?? ''}
        inputMode={opts.numeric ? 'decimal' : undefined}
        placeholder={opts.placeholder}
        onBlur={(e) => { const v = e.target.value.trim(); const val = opts.numeric ? (v ? num(v) : undefined) : v || undefined; if (val !== i[k]) patch(i.id, { [k]: val }) }}
      />
    </Field>
  )
  return (
    <div className="grid grid-cols-2 gap-3 px-5 pb-5">
      {f('handle', '@ Instagram')}{f('name', 'Nome')}
      {f('whatsapp', 'WhatsApp', { placeholder: '11 99999-9999' })}{f('pix', 'Chave Pix')}
      {f('niche', 'Nicho')}{f('followers', 'Seguidores', { numeric: true })}
      {f('storyViews', 'Views por story', { numeric: true })}{f('dailyRate', 'Cachê por dia (R$)', { numeric: true })}
      <div className="col-span-2">{f('link', 'Link exclusivo')}</div>
      <Field label="Perfil de origem">
        <Input list="ig-profiles" key={'src' + (i.source || '')} defaultValue={i.source || ''} onBlur={(e) => { const v = e.target.value.trim() || undefined; if (v !== i.source) patch(i.id, { source: v }) }} />
        <datalist id="ig-profiles">{Object.values(profiles).map((p) => <option key={p.id} value={p.handle} />)}</datalist>
      </Field>
      {f('referredBy', 'Indicada por', { placeholder: '@quem indicou' })}
      {f('linkRevenueTotal', 'Faturamento total do link', { numeric: true, hint: 'Número do painel, inclui quem entrou depois' })}
      {f('linkSignupsTotal', 'Jogadores totais do link', { numeric: true })}
    </div>
  )
}

export default function Profile() {
  const { id = '' } = useParams()
  const { influencers, patchInfluencer, deleteInfluencer, settings } = useStore()
  const stats = useAllStats()
  const ui = useUI()
  const nav = useNavigate()
  const [del, setDel] = useState(false)
  const [contact, setContact] = useState(false)
  const showTodo = useTodoUI((st) => st.show)
  const contacts = useStore((st) => st.contacts)
  const myContacts = Object.values(contacts).filter((c) => c.influencerId === id).sort((a, b) => (a.date < b.date ? 1 : -1))
  const i = influencers[id]
  if (!i) return <Card><Empty title="Parceira não encontrada" action={<Link to="/parceiras"><Button>Voltar</Button></Link>} /></Card>
  const s = stats[id]
  const m = settings.margin / 100
  const posts = [...s.posts].reverse()
  const chart = s.posts.map((p) => ({ d: shortDate(p.date), fat: p.revenue ?? 0, cache: postCost(p), lucro: dayProfit(p, m) }))
  const wa = waLink(i.whatsapp)
  const ig = igLink(i.handle)
  const done = CHECKLIST.filter((c) => i.checklist?.[c.id]).length

  return (
    <div className="rise">
      {contact && <ContactModal influencer={i} onClose={() => setContact(false)} />}
      <Link to="/parceiras" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg mb-4"><ArrowLeft size={15} /> Parceiras</Link>

      <Card className="glow p-5 mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={i.handle} size={56} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{i.handle}</h1>
              <LevelBadge level={s.level} />
              {i.founder && <Badge tone="gold">Fundadora</Badge>}
              <TrendTag t={s.trend} />
            </div>
            <p className="text-[13.5px] text-muted mt-0.5">{[i.name, i.niche, i.followers ? compact(i.followers) + ' seguidores' : '', i.source ? 'via ' + i.source : ''].filter(Boolean).join(' · ') || 'Complete os dados abaixo'}</p>
            <p className="text-[12.5px] text-faint mt-1">{s.levelReason}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Select value={i.founder ? 'fundadora' : i.manualLevel || 'auto'} onChange={(e) => { const v = e.target.value; patchInfluencer(i.id, v === 'auto' ? { founder: false, manualLevel: undefined } : v === 'fundadora' ? { founder: true, manualLevel: 'ouro' } : { founder: false, manualLevel: v as Level }) }} className="w-auto h-8 text-[13px]" title="Nível">
              <option value="auto">Nível automático</option><option value="fundadora">Fundadora (Ouro)</option><option value="ouro">Ouro</option><option value="prata">Prata</option><option value="nova">Nova</option>
            </Select>
            <Select value={i.status} onChange={(e) => patchInfluencer(i.id, { status: e.target.value as Status })} className="w-auto h-8 text-[13px]">
              {STATUSES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
            {wa && <a href={wa} target="_blank" rel="noreferrer"><Button size="sm"><MessageCircle size={15} />WhatsApp</Button></a>}
            {ig && <a href={ig} target="_blank" rel="noreferrer"><Button size="sm"><AtSign size={15} />Instagram</Button></a>}
            <MessageMenu influencer={i} />
            <Button size="sm" onClick={() => showTodo({ kind: 'retorno', influencerId: i.id, date: addDays(todayISO(), 1) })}><BellRing size={15} />Lembrar de chamar</Button>
            <Button size="sm" variant="primary" onClick={() => ui.open('round', i.id)}><Plus size={15} />Nova rodada</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-4">
        <Stat label="Lucro real" value={s.invested ? brl(s.profit) : '—'} tone={!s.invested ? undefined : s.profit >= 0 ? 'money' : 'danger'} sub={`ROI ${pct(s.roi)}`} />
        <Stat label="Faturou" value={brl(s.revenue)} sub={s.tail ? `${brl(s.tail)} depois dos stories` : 'nos dias de story'} />
        <Stat label="Investido" value={brl(s.invested)} sub={s.extras ? `${brl(s.extras)} em mimos/bônus` : `${s.posts.length} dia(s) de story`} />
        <Stat label="Cadastros · depositantes" value={`${s.signups} · ${s.depositors}`} sub={s.cpd ? `${brl(s.cpd, true)} por depositante` : s.cpa ? `${brl(s.cpa, true)} por cadastro` : '—'} />
        <Stat label="Confiança" value={s.trust == null ? '—' : pct(s.trust)} tone={s.trust == null ? undefined : s.trust >= 0.8 ? 'money' : s.trust < 0.5 ? 'danger' : undefined} sub={s.evaluated ? `${s.missed} falta(s) · ${s.late} atraso(s)` : 'avalie as entregas nas rodadas'} />
        <Stat label="Teto de cachê" value={s.feeCeiling ? brl(s.feeCeiling) : '—'} sub={s.feeCeiling ? `p/ lucro mín. de ${settings.minRoi}%` : 'precisa de 1 dia lançado'} />
      </div>

      {(() => {
        const adv = advise(i, s, averages(Object.values(stats)), settings)
        return (
          <Card className="p-5 mb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[12.5px] text-muted">Vale recontratar?</div>
                <div className="flex items-center gap-2 mt-1"><Badge tone={VERDICT_TONE[adv.verdict]}>{VERDICT_SHORT[adv.verdict]}</Badge><span className="font-semibold">{adv.title}</span></div>
              </div>
              {adv.fee != null && adv.verdict !== 'nao' && <div className="text-right"><div className="text-[12.5px] text-muted">Pagar até</div><div className="num text-lg font-semibold">{brl(adv.fee)}/dia</div></div>}
            </div>
            <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-[13.5px] text-muted">{adv.reasons.map((r) => <li key={r} className="flex gap-2"><span className="text-faint">•</span>{r}</li>)}</ul>
          </Card>
        )
      })()}

      <Card className="mb-4">
        <CardHeader title="Rodadas" sub="Edite direto na tabela: faturamento, cadastros, quem depositou, entrega, link do story e pagamento" right={<Button size="sm" onClick={() => ui.open('round', i.id)}><Plus size={14} />Rodada</Button>} />
        <PostsTable posts={posts} empty={<Empty title="Nenhum dia de story" />} />
      </Card>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <Card>
            <CardHeader title="Retorno por dia" sub="Faturamento do link (barras) e cachê pago (linha)" />
            {chart.length ? (
              <div className="h-[220px] px-2 pb-3">
                <ResponsiveContainer>
                  <ComposedChart data={chart} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
                    <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} />
                    <YAxis tickLine={false} axisLine={false} width={44} tick={{ fontSize: 11, fill: 'rgb(var(--faint))' }} />
                    <Tooltip cursor={{ fill: 'rgb(var(--raised))' }} contentStyle={{ background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 10, fontSize: 12 }} formatter={(v: number, n) => [brl(v), n === 'fat' ? 'Faturamento' : 'Cachê']} />
                    <Bar dataKey="fat" fill="rgb(var(--brand))" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    <Line dataKey="cache" stroke="rgb(var(--warn))" strokeWidth={2} dot={false} type="stepAfter" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : <Empty title="Sem rodadas ainda" text="Crie a primeira rodada para acompanhar o retorno dia a dia." />}
          </Card>
          <Card>
            <CardHeader title="Relacionamento" sub={`Último contato ${daysAgoLabel(i.lastContact || i.createdAt)}`} right={<Button size="sm" variant="primary" onClick={() => setContact(true)}>Registrar contato</Button>} />
            {myContacts.length ? (
              <ul className="px-5 pb-4 grid gap-2">
                {myContacts.slice(0, 6).map((c) => (
                  <li key={c.id} className="flex gap-3 text-[13.5px]"><span className="w-14 shrink-0 text-muted">{shortDate(c.date)}</span><span className="flex-1">{c.note || '—'}</span><span className="text-[12px] text-muted">{c.outcome === 'aceitou' ? 'aceitou' : c.outcome === 'recusou' ? 'recusou' : c.outcome === 'sem-resposta' ? 'sem resposta' : 'respondeu'}</span></li>
                ))}
              </ul>
            ) : <p className="px-5 pb-4 text-[13px] text-muted">Nenhum contato registrado. Registre quando chamar ela para uma rodada ou só para manter a relação.</p>}
          </Card>
          <Card>
            <CardHeader title="Anotações" />
            <div className="px-5 pb-5">
              <Textarea key={i.notes} defaultValue={i.notes} rows={4} placeholder="Melhor horário, como ela fala, combinados, problemas…" onBlur={(e) => e.target.value !== (i.notes || '') && patchInfluencer(i.id, { notes: e.target.value })} />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <Card>
            <CardHeader title="Onboarding" sub={`${done} de ${CHECKLIST.length} etapas`} />
            <ul className="px-3 pb-3">
              {CHECKLIST.map((c) => (
                <li key={c.id}>
                  <label className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised cursor-pointer text-[14px]">
                    <input type="checkbox" checked={!!i.checklist?.[c.id]} onChange={(e) => patchInfluencer(i.id, { checklist: { ...i.checklist, [c.id]: e.target.checked } })} className="size-4 accent-[rgb(var(--brand))]" />
                    <span className={clsx(i.checklist?.[c.id] && 'text-muted line-through')}>{c.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Dados" sub="Salva ao sair do campo" />
            <DataForm i={i} />
          </Card>
          <div className="flex justify-end">
            {del
              ? <div className="flex gap-2"><Button variant="ghost" onClick={() => setDel(false)}>Cancelar</Button><Button variant="danger" onClick={async () => { await deleteInfluencer(i.id); nav('/parceiras') }}>Apagar parceira e rodadas</Button></div>
              : <Button variant="danger" onClick={() => setDel(true)}><Trash2 size={15} />Apagar parceira</Button>}
          </div>
        </div>
      </div>
    </div>
  )
}

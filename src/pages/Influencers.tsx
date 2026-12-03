import clsx from 'clsx'
import { ArrowDown, ArrowUp, Check, Inbox, Plus, Search, TrendingDown, TrendingUp, Users, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useUI } from '../components/Layout'
import { Avatar, Badge, Button, Card, Empty, Input, LEVELS, LevelBadge, PageHeader, Segmented, Select, StatusBadge } from '../components/ui'
import { brl, compact, daysBetween, pct, shortDate, todayISO, addDays, uid } from '../lib/format'
import type { InfluencerStats, Trend } from '../lib/metrics'
import { advise, averages, VERDICT_SHORT, VERDICT_TONE } from '../lib/advice'
import { useAllStats, useStore } from '../lib/store'
import { STATUSES, type Influencer, type Level, type Status } from '../lib/types'

export const TrendTag = ({ t }: { t: Trend }) =>
  t === 'stop' ? <Badge tone="danger"><TrendingDown size={12} />Parar</Badge>
  : t === 'down' ? <Badge tone="warn"><TrendingDown size={12} />Caindo</Badge>
  : t === 'up' ? <Badge tone="money"><TrendingUp size={12} />Subindo</Badge>
  : null

type SortKey = 'profit' | 'roi' | 'cpa' | 'last' | 'handle'
const cols: { k: SortKey; label: string; right?: boolean }[] = [
  { k: 'handle', label: 'Parceira' }, { k: 'profit', label: 'Lucro', right: true }, { k: 'roi', label: 'ROI', right: true }, { k: 'cpa', label: 'Por depositante', right: true }, { k: 'last', label: 'Último story', right: true },
]

function Applications() {
  const { applications, approveApplication, dismissApplication } = useStore()
  const nav = useNavigate()
  if (!applications.length) return <Card><Empty icon={<Inbox size={20} />} title="Nenhum cadastro novo" text="Envie o link do formulário (em Ajustes) para as parceiras que fecharem. O que elas preencherem cai aqui." /></Card>
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {applications.map((a) => (
        <Card key={a.id} className="p-4">
          <div className="flex items-center gap-3">
            <Avatar name={a.data.handle || '?'} />
            <div className="min-w-0 flex-1"><div className="font-semibold truncate">{a.data.handle}</div><div className="text-[13px] text-muted truncate">{a.data.name} · {a.data.niche || 'sem nicho'}</div></div>
            <span className="text-[12px] text-faint">{shortDate(a.createdAt.slice(0, 10))}</span>
          </div>
          <dl className="grid grid-cols-3 gap-2 mt-3 text-[13px]">
            <div><dt className="text-muted">Seguidores</dt><dd className="num font-medium">{compact(a.data.followers)}</dd></div>
            <div><dt className="text-muted">Views stories</dt><dd className="num font-medium">{compact(a.data.storyViews)}</dd></div>
            <div><dt className="text-muted">WhatsApp</dt><dd className="font-medium truncate">{a.data.whatsapp || '—'}</dd></div>
          </dl>
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="ghost" onClick={() => dismissApplication(a.id)}><X size={14} />Descartar</Button>
            <Button size="sm" variant="primary" onClick={async () => nav('/parceiras/' + (await approveApplication(a)))}><Check size={14} />Aprovar</Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

export default function Influencers() {
  const { influencers, applications, upsertInfluencer, notify, settings } = useStore()
  const stats = useAllStats()
  const avgs = averages(Object.values(stats))
  const ui = useUI()
  const [params, setParams] = useSearchParams()
  const tab = params.get('aba') === 'cadastros' ? 'cadastros' : 'todas'
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [level, setLevel] = useState<Level | 'all'>('all')
  const [q, setQ] = useState('')
  const [quick, setQuick] = useState('')
  const [follow, setFollow] = useState('')
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'profit', dir: -1 })
  const today = todayISO()
  const all = Object.values(influencers)
  const closed = all.filter((i) => !['respondeu', 'negociando'].includes(i.status)).length

  const rows = useMemo(() => {
    const val = (i: Influencer, s: InfluencerStats) => ({ profit: s.invested ? s.profit : -Infinity, roi: s.roi ?? -Infinity, cpa: s.cpd ?? Infinity, last: s.lastPost || '', handle: i.handle.toLowerCase() })[sort.k]
    const ql = q.toLowerCase()
    return all
      .filter((i) => (status === 'all' || i.status === status) && (level === 'all' || stats[i.id].level === level) && (!ql || [i.handle, i.name, i.niche, i.source].join(' ').toLowerCase().includes(ql)))
      .sort((a, b) => { const x = val(a, stats[a.id]), y = val(b, stats[b.id]); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir })
  }, [all, stats, status, level, q, sort])

  const addQuick = async (e: React.FormEvent) => {
    e.preventDefault()
    const h = quick.trim()
    if (!h) return
    const handle = '@' + h.replace(/^@/, '')
    if (all.some((i) => i.handle.toLowerCase() === handle.toLowerCase())) { notify(`${handle} já está cadastrada`); return }
    const newId = await upsertInfluencer({ handle })
    if (follow) await useStore.getState().put('todos', { id: uid(), kind: 'retorno', influencerId: newId, title: `Chamar ${handle} de novo`, date: addDays(todayISO(), Number(follow)), done: false, createdAt: todayISO() })
    setQuick('')
    notify(`${handle} adicionada em Respondeu`)
  }

  return (
    <div className="rise">
      <PageHeader
        title="Parceiras"
        sub={`${all.length} no total · taxa de fechamento ${all.length ? Math.round((closed / all.length) * 100) : 0}%`}
        actions={<Button variant="primary" onClick={() => ui.open('influencer')}><Plus size={16} /> Nova parceira</Button>}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <Segmented value={tab} onChange={(v) => setParams(v === 'cadastros' ? { aba: 'cadastros' } : {})} options={[{ id: 'todas', label: 'Todas' }, { id: 'cadastros', label: <>Cadastros do formulário {applications.length > 0 && <span className="ml-1 rounded-full bg-brand px-1.5 text-[11px] text-white">{applications.length}</span>}</> }]} />
        {tab === 'todas' && (
          <form onSubmit={addQuick} className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Respondeu no Direct? Cole o @ e Enter" className="sm:w-80" />
            <Select value={follow} onChange={(e) => setFollow(e.target.value)} className="w-auto" title="Lembrar de chamar de novo"><option value="">Sem lembrete</option><option value="1">Chamar amanhã</option><option value="2">Chamar em 2 dias</option><option value="4">Chamar em 4 dias</option></Select>
            <Button type="submit">Adicionar</Button>
          </form>
        )}
      </div>

      {tab === 'cadastros' ? <Applications /> : (
        <Card>
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-line">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por @, nome, nicho, origem" className="pl-9" />
            </div>
            <Select value={status} onChange={(e) => setStatus(e.target.value as Status | 'all')} className="w-auto">
              <option value="all">Todas as etapas</option>
              {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label} ({all.filter((i) => i.status === s.id).length})</option>)}
            </Select>
            <Select value={level} onChange={(e) => setLevel(e.target.value as Level | 'all')} className="w-auto">
              <option value="all">Todos os níveis</option>
              {(Object.keys(LEVELS) as Level[]).map((l) => <option key={l} value={l}>{LEVELS[l].label} ({all.filter((i) => stats[i.id].level === l).length})</option>)}
            </Select>
          </div>

          {rows.length === 0 ? (
            <Empty icon={<Users size={20} />} title={all.length ? 'Nenhuma parceira com esses filtros' : 'Sua base começa aqui'} text={all.length ? undefined : 'Comece cadastrando todas que já divulgaram para você: elas estão no seu WhatsApp.'} action={!all.length && <Button variant="primary" onClick={() => ui.open('influencer')}><Plus size={16} />Cadastrar a primeira</Button>} />
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-[14px]">
                  <thead>
                    <tr className="text-[12px] text-muted">
                      {cols.map((c) => (
                        <th key={c.k} className={clsx('font-medium px-4 py-2.5 whitespace-nowrap', c.right ? 'text-right' : 'text-left')}>
                          <button className="inline-flex items-center gap-1 hover:text-fg" onClick={() => setSort({ k: c.k, dir: sort.k === c.k ? (-sort.dir as 1 | -1) : c.k === 'handle' ? 1 : -1 })}>
                            {c.label}{sort.k === c.k && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                          </button>
                        </th>
                      ))}
                      <th className="font-medium px-4 py-2.5 text-left">Etapa</th>
                      <th className="font-medium px-4 py-2.5 text-left">Nível</th>
                      <th className="font-medium px-4 py-2.5 text-left">Recontratar?</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line border-t border-line">
                    {rows.map((i) => {
                      const s = stats[i.id]
                      return (
                        <tr key={i.id} className="hover:bg-raised/60">
                          <td className="px-4 py-2.5">
                            <Link to={'/parceiras/' + i.id} className="flex items-center gap-3 min-w-0">
                              <Avatar name={i.handle} size={30} />
                              <span className="min-w-0"><span className="block font-medium truncate">{i.handle}</span><span className="block text-[12.5px] text-muted truncate">{[i.name, i.niche, i.followers ? compact(i.followers) + ' seg.' : ''].filter(Boolean).join(' · ') || '—'}</span></span>
                            </Link>
                          </td>
                          <td className={clsx('px-4 text-right num font-semibold whitespace-nowrap', !s.invested ? 'text-faint' : s.profit >= 0 ? 'text-money' : 'text-danger')}>{s.invested ? brl(s.profit) : '—'}</td>
                          <td className="px-4 text-right num whitespace-nowrap">{pct(s.roi)}</td>
                          <td className="px-4 text-right num whitespace-nowrap">{s.cpd ? brl(s.cpd, true) : '—'}</td>
                          <td className="px-4 text-right whitespace-nowrap text-muted">{s.lastPost ? (s.lastPost > today ? `${shortDate(s.lastPost)} · agendado` : `${shortDate(s.lastPost)} · ${daysBetween(today, s.lastPost)}d`) : '—'}</td>
                          <td className="px-4"><StatusBadge status={i.status} /></td>
                          <td className="px-4"><LevelBadge level={s.level} /></td>
                          <td className="px-4">{(() => { const a = advise(i, s, avgs, settings); return <span title={a.title + ' · ' + a.reasons.join(' · ')}><Badge tone={VERDICT_TONE[a.verdict]}>{VERDICT_SHORT[a.verdict]}</Badge></span> })()}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="md:hidden divide-y divide-line">
                {rows.map((i) => {
                  const s = stats[i.id]
                  return (
                    <li key={i.id}>
                      <Link to={'/parceiras/' + i.id} className="flex items-center gap-3 px-4 py-3">
                        <Avatar name={i.handle} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2"><span className="font-medium truncate">{i.handle}</span><LevelBadge level={s.level} /></div>
                          <div className="flex items-center gap-2 mt-1"><StatusBadge status={i.status} /><TrendTag t={s.trend} /></div>
                        </div>
                        <div className="text-right">
                          <div className={clsx('num font-semibold', !s.invested ? 'text-faint' : s.profit >= 0 ? 'text-money' : 'text-danger')}>{s.invested ? brl(s.profit) : '—'}</div>
                          <div className="text-[12px] text-muted num">ROI {pct(s.roi)}</div>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Card>
      )}
    </div>
  )
}

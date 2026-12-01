import clsx from 'clsx'
import { AlertTriangle, AtSign, Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, Button, Card, Empty, Field, Input, PageHeader, Progress, Select } from '../components/ui'
import { addDays, todayISO, uid } from '../lib/format'
import { useStore } from '../lib/store'
import type { IgProfile } from '../lib/types'

const STATUS: Record<IgProfile['status'], { label: string; tone: 'money' | 'warn' | 'danger' }> = {
  ativo: { label: 'Ativo', tone: 'money' }, aquecendo: { label: 'Aquecendo', tone: 'warn' }, caiu: { label: 'Caiu', tone: 'danger' },
}

const sameProfile = (source: string | undefined, p: IgProfile) => !!source && source.replace(/^@/, '').toLowerCase() === p.handle.replace(/^@/, '').toLowerCase()

export default function Prospecting() {
  const { profiles, influencers, put, patch, del } = useStore()
  const [handle, setHandle] = useState('')
  const [confirm, setConfirm] = useState<string | null>(null)
  const today = todayISO()
  const list = Object.values(profiles).sort((a, b) => (a.status === b.status ? a.handle.localeCompare(b.handle) : a.status === 'caiu' ? 1 : b.status === 'caiu' ? -1 : 0))
  const all = Object.values(influencers)
  const weekDays = Array.from({ length: 7 }, (_, k) => addDays(today, -k))

  const bump = (p: IgProfile, n: number) => patch('profiles', p.id, { approaches: { ...p.approaches, [today]: Math.max(0, (p.approaches[today] || 0) + n) } })

  return (
    <div className="rise">
      <PageHeader title="Prospecção" sub="Seus perfis do Instagram, quantas abordagens cada um fez e quem veio de cada perfil." />
      <Card className="p-4 mb-4">
        <form className="flex flex-wrap gap-2 items-end" onSubmit={async (e) => { e.preventDefault(); const h = handle.trim(); if (!h) return; await put('profiles', { id: uid(), handle: '@' + h.replace(/^@/, ''), status: 'aquecendo', dailyLimit: 30, approaches: {}, createdAt: today }); setHandle('') }}>
          <Field label="Novo perfil da agência" className="flex-1 min-w-[220px]"><Input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@perfil" /></Field>
          <Button type="submit" variant="primary"><Plus size={16} />Adicionar perfil</Button>
        </form>
        <p className="text-[12.5px] text-muted mt-3">Perfil novo começa em Aquecendo: use normalmente por alguns dias antes de abordar. Respeite o limite diário: muitas mensagens parecidas para desconhecidas é o que mais derruba perfil.</p>
      </Card>

      {list.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => {
            const todayN = p.approaches[today] || 0
            const week = weekDays.reduce((t, d) => t + (p.approaches[d] || 0), 0)
            const from = all.filter((i) => sameProfile(i.source, p))
            const closed = from.filter((i) => !['respondeu', 'negociando'].includes(i.status))
            const lost = from.filter((i) => !i.whatsapp && i.status !== 'bloqueada')
            const over = todayN >= p.dailyLimit
            return (
              <Card key={p.id} className={clsx('p-5', p.status === 'caiu' && 'border-danger/40')}>
                <div className="flex items-center gap-3">
                  <span className="grid place-items-center size-10 rounded-xl bg-brand/10 text-brand"><AtSign size={18} /></span>
                  <div className="min-w-0 flex-1"><div className="font-semibold truncate">{p.handle}</div><div className="text-[12.5px] text-muted">{from.length} parceira(s) vieram daqui · {closed.length} fecharam</div></div>
                  <Select value={p.status} onChange={(e) => patch('profiles', p.id, { status: e.target.value as IgProfile['status'] })} className="w-auto h-8 text-[13px]">
                    {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </Select>
                </div>

                {p.status !== 'caiu' && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[13px] mb-1.5"><span className="text-muted">Abordagens hoje</span><span className={clsx('num font-semibold', over && 'text-danger')}>{todayN} / {p.dailyLimit}</span></div>
                    <Progress value={todayN / (p.dailyLimit || 1)} tone={over ? 'brand' : 'money'} />
                    <div className="flex items-center gap-2 mt-3">
                      <Button size="sm" onClick={() => bump(p, -1)} aria-label="Menos 1"><Minus size={14} /></Button>
                      <Button size="sm" onClick={() => bump(p, 1)}>+1</Button>
                      <Button size="sm" onClick={() => bump(p, 10)}>+10</Button>
                      <span className="ml-auto text-[12.5px] text-muted num">{week} nos últimos 7 dias</span>
                    </div>
                    {over && <p className="text-[12.5px] text-danger mt-2 flex items-center gap-1.5"><AlertTriangle size={13} />Limite do dia atingido. Pare por hoje neste perfil.</p>}
                    <div className="flex items-center gap-2 mt-3 text-[13px]"><span className="text-muted">Limite diário</span><Input key={p.dailyLimit} defaultValue={p.dailyLimit} inputMode="numeric" className="w-20 h-8" onBlur={(e) => { const n = parseInt(e.target.value); if (n > 0 && n !== p.dailyLimit) patch('profiles', p.id, { dailyLimit: n }) }} /></div>
                  </div>
                )}

                {p.status === 'caiu' && (
                  <div className="mt-4 rounded-xl border border-danger/30 bg-danger/5 p-3">
                    <p className="text-[13.5px] font-medium">{lost.length ? `${lost.length} parceira(s) deste perfil estão sem WhatsApp` : 'Todas as parceiras deste perfil têm WhatsApp. Nada perdido.'}</p>
                    {lost.length > 0 && <p className="text-[12.5px] text-muted mt-0.5">Procure por elas a partir de outro perfil e peça o número.</p>}
                  </div>
                )}

                {(p.status === 'caiu' ? lost : from.slice(0, 6)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(p.status === 'caiu' ? lost : from.slice(0, 6)).map((i) => (
                      <Link key={i.id} to={'/parceiras/' + i.id} className="inline-flex items-center gap-1.5 rounded-full border border-line pl-0.5 pr-2.5 py-0.5 text-[12.5px] hover:border-brand/50"><Avatar name={i.handle} size={20} />{i.handle}</Link>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between mt-4">
                  <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>
                  {confirm === p.id ? <Button size="sm" variant="danger" autoFocus onBlur={() => setConfirm(null)} onClick={() => del('profiles', p.id)}>Apagar?</Button>
                    : <button onClick={() => setConfirm(p.id)} className="p-1.5 rounded-md text-faint hover:text-danger hover:bg-danger/10" aria-label="Apagar perfil"><Trash2 size={15} /></button>}
                </div>
              </Card>
            )
          })}
        </div>
      ) : <Card><Empty icon={<AtSign size={20} />} title="Nenhum perfil cadastrado" text="Cadastre os perfis do Instagram que você usa para abordar. Na ficha de cada parceira, coloque o @ do perfil de origem." /></Card>}
    </div>
  )
}

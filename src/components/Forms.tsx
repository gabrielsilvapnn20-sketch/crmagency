import { useMemo, useState } from 'react'
import { addDays, brl, num, todayISO, uid } from '../lib/format'
import { useAllStats, useStore } from '../lib/store'
import { DIRECT_CATEGORY, IN_CATEGORIES, OUT_CATEGORIES, STATUSES, type Status } from '../lib/types'
import { Button, Field, Input, Modal, Select } from './ui'

export function NewInfluencerModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (id: string) => void }) {
  const add = useStore((s) => s.upsertInfluencer)
  const influencers = useStore((s) => s.influencers)
  const [f, setF] = useState({ handle: '', name: '', whatsapp: '', niche: '', followers: '', dailyRate: '', source: '', status: 'respondeu' as Status })
  const dup = f.handle && Object.values(influencers).some((i) => i.handle.toLowerCase() === ('@' + f.handle.replace(/^@/, '')).toLowerCase())
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.handle.trim() || dup) return
    const id = await add({ handle: f.handle, name: f.name || undefined, whatsapp: f.whatsapp || undefined, niche: f.niche || undefined, followers: f.followers ? num(f.followers) : undefined, dailyRate: f.dailyRate ? num(f.dailyRate) : undefined, source: f.source || undefined, status: f.status })
    setF({ handle: '', name: '', whatsapp: '', niche: '', followers: '', dailyRate: '', source: f.source, status: 'respondeu' })
    onClose()
    onCreated?.(id)
  }
  return (
    <Modal open={open} onClose={onClose} title="Nova parceira">
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="@ do Instagram" className="col-span-2" hint={dup ? 'Essa parceira já está cadastrada.' : undefined}>
          <Input autoFocus value={f.handle} onChange={set('handle')} placeholder="@fulana" required />
        </Field>
        <Field label="Nome"><Input value={f.name} onChange={set('name')} /></Field>
        <Field label="WhatsApp"><Input value={f.whatsapp} onChange={set('whatsapp')} placeholder="11 99999-9999" inputMode="tel" /></Field>
        <Field label="Nicho"><Input value={f.niche} onChange={set('niche')} placeholder="moda, fitness…" /></Field>
        <Field label="Seguidores"><Input value={f.followers} onChange={set('followers')} inputMode="numeric" placeholder="8000" /></Field>
        <Field label="Valor por dia (R$)"><Input value={f.dailyRate} onChange={set('dailyRate')} inputMode="decimal" placeholder="100" /></Field>
        <Field label="Perfil de origem"><Input value={f.source} onChange={set('source')} placeholder="perfil que abordou" /></Field>
        <Field label="Etapa" className="col-span-2">
          <Select value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>
        </Field>
        <div className="col-span-2 flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={!f.handle.trim() || !!dup}>Adicionar</Button>
        </div>
      </form>
    </Modal>
  )
}

export function NewRoundModal({ open, onClose, influencerId, start: startDay }: { open: boolean; onClose: () => void; influencerId?: string; start?: string }) {
  const { influencers, addPosts, patchInfluencer, notify, campaigns } = useStore()
  const activeCampaigns = Object.values(campaigns).filter((c) => c.status === 'ativa')
  const [camp, setCamp] = useState(activeCampaigns[0]?.id || '')
  const stats = useAllStats()
  const list = useMemo(() => Object.values(influencers).filter((i) => i.status !== 'bloqueada').sort((a, b) => a.handle.localeCompare(b.handle)), [influencers])
  const [sel, setSel] = useState(influencerId || '')
  const [start, setStart] = useState(startDay || todayISO())
  const [days, setDays] = useState(startDay ? '1' : '2')
  const [rate, setRate] = useState('')
  const [paidSel, setPaid] = useState<'0' | '50' | '100' | ''>('')
  const [period, setPeriod] = useState<'dia' | 'semana'>('dia')
  const [commission, setCommission] = useState('')
  const id = influencerId || sel
  const i = influencers[id]
  const st = id ? stats[id] : undefined
  const value = rate ? num(rate) : i?.dailyRate || 0
  const n = Math.max(1, Math.min(period === 'semana' ? 8 : 7, num(days) || 1))
  const over = st?.feeCeiling != null && value > st.feeCeiling
  const paid = paidSel || (st?.level === 'ouro' ? '100' : '50')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!i || !value) return
    await addPosts(Array.from({ length: n }, (_, k) => ({ influencerId: id, date: addDays(start, period === 'semana' ? k * 7 : k), amount: value, paidPct: Number(paid) as 0 | 50 | 100, revenue: null, signups: null, proof: false, campaignId: camp || undefined, period, commissionPct: commission ? num(commission) : undefined })))
    await patchInfluencer(id, { dailyRate: i.dailyRate || value, ...(i.status !== 'ativa' ? { status: 'ativa' as Status } : {}) })
    notify(`Rodada criada: ${n} dia(s) de ${i.handle}`)
    setRate('')
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Nova rodada de stories">
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        {!influencerId && (
          <Field label="Parceira" className="col-span-2">
            <Select value={sel} onChange={(e) => setSel(e.target.value)} required>
              <option value="">Selecione…</option>
              {list.map((x) => <option key={x.id} value={x.id}>{x.handle}{x.name ? ` · ${x.name}` : ''}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Primeiro dia"><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} required /></Field>
        <Field label="Cobrança"><Select value={period} onChange={(e) => { setPeriod(e.target.value as 'dia' | 'semana'); setDays('1') }}><option value="dia">Por dia (diária)</option><option value="semana">Por semana (semanal)</option></Select></Field>
        <Field label="Comissão sobre depósitos (%)" hint="Deixe vazio se não tiver"><Input inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="ex.: 20" /></Field>
        <Field label={period === 'semana' ? 'Quantas semanas' : 'Quantidade de dias'}><Input type="number" min={1} max={period === 'semana' ? 8 : 7} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
        <Field label={period === 'semana' ? 'Valor da semana (R$)' : 'Valor por dia (R$)'}><Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={i?.dailyRate ? String(i.dailyRate) : '100'} /></Field>
        <Field label="Já pago">
          <Select value={paid} onChange={(e) => setPaid(e.target.value as '0' | '50' | '100')}>
            <option value="50">50% (sinal)</option><option value="0">Nada</option><option value="100">100% (Ouro)</option>
          </Select>
        </Field>
        {activeCampaigns.length > 0 && (
          <Field label="Roteiro / campanha" className="col-span-2">
            <Select value={camp} onChange={(e) => setCamp(e.target.value)}>
              <option value="">Sem roteiro</option>
              {activeCampaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
        )}
        {i && (
          <div className="col-span-2 rounded-xl border border-line bg-bg/60 p-3 text-sm grid grid-cols-3 gap-3">
            <div><div className="text-[12px] text-muted">Investimento</div><div className="num font-semibold">{brl(value * n)}</div></div>
            <div><div className="text-[12px] text-muted">Pagar agora</div><div className="num font-semibold">{brl((value * n * Number(paid)) / 100)}</div></div>
            <div><div className="text-[12px] text-muted">Teto de cachê</div><div className={`num font-semibold ${over ? 'text-danger' : ''}`}>{st?.feeCeiling ? brl(st.feeCeiling) : 'sem histórico'}</div></div>
            {over && <p className="col-span-3 text-[13px] text-danger">Acima do teto: pelo histórico dela, esse valor não deve dar o lucro mínimo que você definiu.</p>}
          </div>
        )}
        <div className="col-span-2 flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={!i || !value}>Criar rodada</Button>
        </div>
      </form>
    </Modal>
  )
}

export function MovementModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addMovement, influencers, put, notify } = useStore()
  const [type, setType] = useState<'in' | 'out'>('out')
  const [cat, setCat] = useState<string>(OUT_CATEGORIES[0])
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [desc, setDesc] = useState('')
  const [inf, setInf] = useState('')
  const cats = type === 'out' ? OUT_CATEGORIES : IN_CATEGORIES
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!num(amount)) return
    if (type === 'in' && cat === DIRECT_CATEGORY) {
      await put('direct', { id: uid(), date, amount: num(amount), description: desc || undefined })
      notify('Lançado em Faturamento do seu link')
    } else await addMovement({ type, category: cat, amount: num(amount), date, description: desc || undefined, influencerId: inf || undefined })
    setAmount(''); setDesc(''); setInf('')
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Novo lançamento">
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="Tipo">
          <Select value={type} onChange={(e) => { const t = e.target.value as 'in' | 'out'; setType(t); setCat((t === 'out' ? OUT_CATEGORIES : IN_CATEGORIES)[0]) }}>
            <option value="out">Saída</option><option value="in">Entrada</option>
          </Select>
        </Field>
        <Field label="Categoria" hint={type === 'in' ? (cat === DIRECT_CATEGORY ? 'Conta na meta e no lucro (com a sua margem).' : 'Só entra no caixa, não conta como faturamento.') : undefined}><Select value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus /></Field>
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        {type === 'out' && (cat === 'Mimo' || cat === 'Bônus de indicação') && (
          <Field label="Parceira" className="col-span-2" hint="Entra no custo dela e no cálculo de lucro.">
            <Select value={inf} onChange={(e) => setInf(e.target.value)}>
              <option value="">—</option>
              {Object.values(influencers).sort((a, b) => a.handle.localeCompare(b.handle)).map((x) => <option key={x.id} value={x.id}>{x.handle}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Descrição" className="col-span-2"><Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="opcional" /></Field>
        <div className="col-span-2 flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary">Lançar</Button>
        </div>
      </form>
    </Modal>
  )
}

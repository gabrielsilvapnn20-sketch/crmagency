import clsx from 'clsx'
import { Copy, Gift, MessageCircle, PhoneOff, Snowflake, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { copyText, MessageMenu } from '../components/Copy'
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Input, LEVELS, LevelBadge, Modal, PageHeader, Segmented, Select, StatusBadge } from '../components/ui'
import { brl, shortDate, waLink } from '../lib/format'
import { daysAgoLabel } from '../lib/planner'
import { useAllStats, useStore } from '../lib/store'
import type { Contact, Influencer, Level } from '../lib/types'

const OUTCOMES: { id: Contact['outcome']; label: string }[] = [
  { id: 'respondeu', label: 'Respondeu' }, { id: 'aceitou', label: 'Aceitou proposta' }, { id: 'recusou', label: 'Recusou' }, { id: 'sem-resposta', label: 'Não respondeu' },
]

export function ContactModal({ influencer, onClose }: { influencer: Influencer | null; onClose: () => void }) {
  const logContact = useStore((s) => s.logContact)
  const [note, setNote] = useState('')
  const [outcome, setOutcome] = useState<Contact['outcome']>('respondeu')
  if (!influencer) return null
  return (
    <Modal open onClose={onClose} title={`Registrar contato · ${influencer.handle}`}>
      <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); await logContact(influencer.id, note.trim(), outcome); setNote(''); onClose() }}>
        <Field label="O que vocês falaram"><Input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: chamei pra rodada de sexta, pediu R$ 120" /></Field>
        <Field label="Resultado"><Select value={outcome} onChange={(e) => setOutcome(e.target.value as Contact['outcome'])}>{OUTCOMES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" variant="primary">Salvar</Button></div>
      </form>
    </Modal>
  )
}

function Row({ i, onContact, right }: { i: Influencer; onContact: (i: Influencer) => void; right?: React.ReactNode }) {
  const stats = useAllStats()
  const s = stats[i.id]
  const wa = waLink(i.whatsapp)
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <Link to={'/parceiras/' + i.id} className="flex items-center gap-3 min-w-0 flex-1">
        <Avatar name={i.handle} size={32} />
        <div className="min-w-0">
          <div className="flex items-center gap-2"><span className="font-medium truncate">{i.handle}</span><LevelBadge level={s.level} />{i.founder && <Badge tone="gold">Fundadora</Badge>}</div>
          <div className="text-[12.5px] text-muted">Último contato {daysAgoLabel(i.lastContact || i.createdAt)}{s.invested ? ` · lucro ${brl(s.profit)}` : ''}</div>
        </div>
      </Link>
      {right}
      <div className="flex gap-1.5 w-full sm:w-auto pl-11 sm:pl-0">
        {wa && <a href={wa} target="_blank" rel="noreferrer"><Button size="sm"><MessageCircle size={14} />WhatsApp</Button></a>}
        <MessageMenu influencer={i} />
        <Button size="sm" variant="primary" onClick={() => onContact(i)}>Registrar contato</Button>
      </div>
    </li>
  )
}

export default function Network() {
  const { influencers, contacts, settings, patchInfluencer, notify } = useStore()
  const stats = useAllStats()
  const [tab, setTab] = useState<'esfriando' | 'listas' | 'sem-whats' | 'indicacoes' | 'historico'>('esfriando')
  const [contact, setContact] = useState<Influencer | null>(null)
  const all = Object.values(influencers)
  const live = all.filter((i) => i.status !== 'bloqueada' && i.status !== 'respondeu')
  const cold = live.filter((i) => stats[i.id].coldDays >= settings.coldDays).sort((a, b) => stats[b.id].profit - stats[a.id].profit)
  const noWa = live.filter((i) => !i.whatsapp)
  const referred = all.filter((i) => i.referredBy)
  const history = Object.values(contacts).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 60)

  const groups: { id: string; label: string; list: Influencer[] }[] = [
    { id: 'fund', label: 'Fundadoras', list: live.filter((i) => i.founder) },
    ...(['ouro', 'prata', 'nova'] as Level[]).map((l) => ({ id: l, label: LEVELS[l].label, list: live.filter((i) => stats[i.id].level === l) })),
    { id: 'todas', label: 'Todas ativas', list: live.filter((i) => ['ativa', 'pausada'].includes(i.status)) },
  ]
  const copyGroup = async (list: Influencer[]) => {
    const withWa = list.filter((i) => i.whatsapp)
    const ok = await copyText(withWa.map((i) => `${i.handle}: ${i.whatsapp}`).join('\n'))
    notify(ok ? `${withWa.length} número(s) copiado(s)` : 'Não foi possível copiar')
  }

  return (
    <div className="rise">
      <PageHeader title="Rede" sub="Sua base de parceiras fora do Instagram. Ninguém fica esquecida." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Na rede', value: live.length, sub: 'fora do funil inicial' },
          { label: 'Esfriando', value: cold.length, sub: `sem contato há ${settings.coldDays}+ dias`, tone: cold.length ? 'text-warn' : '' },
          { label: 'Sem WhatsApp', value: noWa.length, sub: 'risco se o perfil cair', tone: noWa.length ? 'text-danger' : '' },
          { label: 'Vieram por indicação', value: referred.length, sub: 'a rede crescendo sozinha' },
        ].map((k) => (
          <Card key={k.label} className="p-4"><div className="text-[12.5px] text-muted">{k.label}</div><div className={clsx('num text-2xl font-semibold mt-1', k.tone)}>{k.value}</div><div className="text-[12px] text-muted mt-1">{k.sub}</div></Card>
        ))}
      </div>

      <div className="mb-4"><Segmented value={tab} onChange={setTab} options={[
        { id: 'esfriando', label: `Esfriando (${cold.length})` }, { id: 'listas', label: 'Listas de transmissão' }, { id: 'sem-whats', label: `Sem WhatsApp (${noWa.length})` }, { id: 'indicacoes', label: 'Indicações' }, { id: 'historico', label: 'Histórico' },
      ]} /></div>

      {tab === 'esfriando' && (
        <Card>
          <CardHeader title="Fale com elas esta semana" sub="Ordenadas por quem mais te deu lucro. Uma mensagem simples já aquece: pergunte como ela está e avise que vem campanha." />
          {cold.length ? <ul className="divide-y divide-line border-t border-line">{cold.map((i) => <Row key={i.id} i={i} onContact={setContact} />)}</ul>
            : <Empty icon={<Snowflake size={20} />} title="Ninguém esfriando" text="Toda parceira da rede teve contato recente." />}
        </Card>
      )}

      {tab === 'listas' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <Card key={g.id} className="p-4">
              <div className="flex items-center justify-between"><span className="font-semibold">{g.label}</span><span className="num text-[13px] text-muted">{g.list.length}</span></div>
              <p className="text-[12.5px] text-muted mt-1">{g.list.filter((i) => i.whatsapp).length} com WhatsApp</p>
              <div className="flex -space-x-2 mt-3 min-h-[28px]">{g.list.slice(0, 8).map((i) => <span key={i.id} className="ring-2 ring-surface rounded-full"><Avatar name={i.handle} size={28} /></span>)}</div>
              <Button size="sm" className="mt-3 w-full" onClick={() => copyGroup(g.list)} disabled={!g.list.some((i) => i.whatsapp)}><Copy size={14} />Copiar números</Button>
            </Card>
          ))}
          <p className="md:col-span-2 xl:col-span-3 text-[13px] text-muted">No WhatsApp Business: Ferramentas → Listas de transmissão → Nova lista. Cole os contatos de um grupo e mande a campanha para todas de uma vez. Cada uma recebe no privado.</p>
        </div>
      )}

      {tab === 'sem-whats' && (
        <Card>
          <CardHeader title="Pegue o WhatsApp delas" sub="Se o perfil onde vocês conversam cair, você perde essas parceiras. Peça o número e cadastre na ficha." />
          {noWa.length ? <ul className="divide-y divide-line border-t border-line">{noWa.map((i) => <Row key={i.id} i={i} onContact={setContact} right={<span className="text-[12.5px] text-muted">{i.source ? `via ${i.source}` : 'origem não informada'}</span>} />)}</ul>
            : <Empty icon={<PhoneOff size={20} />} title="Todas com WhatsApp" />}
        </Card>
      )}

      {tab === 'indicacoes' && (
        <Card>
          <CardHeader title="Indicações" sub={`Bônus de R$ ${settings.referralBonus} quando a indicada fecha e divulga. Cadastre "Indicada por" na ficha da nova.`} />
          {referred.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {referred.map((i) => {
                const s = stats[i.id]
                const ref = all.find((x) => x.handle.toLowerCase() === ('@' + (i.referredBy || '').replace(/^@/, '')).toLowerCase())
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="text-[14px] min-w-0 flex-1"><Link className="font-medium hover:underline" to={'/parceiras/' + (ref?.id || '')}>{ref?.handle || i.referredBy}</Link> <span className="text-muted">indicou</span> <Link className="font-medium hover:underline" to={'/parceiras/' + i.id}>{i.handle}</Link></span>
                    <StatusBadge status={i.status} />
                    {i.referralPaid ? <Badge tone="money">Bônus pago</Badge> : s.daysLogged > 0 ? <Button size="sm" variant="primary" onClick={() => patchInfluencer(i.id, { referralPaid: true })}><Gift size={14} />Marcar bônus pago</Button> : <Badge>Aguardando divulgar</Badge>}
                  </li>
                )
              })}
            </ul>
          ) : <Empty icon={<UsersRound size={20} />} title="Nenhuma indicação ainda" text="Mande o convite de indicação (em Mensagens) para as Ouro e Prata." />}
        </Card>
      )}

      {tab === 'historico' && (
        <Card>
          <CardHeader title="Últimos contatos" />
          {history.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {history.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-2.5 text-[14px]">
                  <span className="w-14 text-[12.5px] text-muted">{shortDate(c.date)}</span>
                  <Link to={'/parceiras/' + c.influencerId} className="font-medium hover:underline">{influencers[c.influencerId]?.handle || '—'}</Link>
                  <span className="text-muted truncate flex-1">{c.note}</span>
                  <Badge tone={c.outcome === 'aceitou' ? 'money' : c.outcome === 'recusou' ? 'danger' : c.outcome === 'sem-resposta' ? 'warn' : 'neutral'}>{OUTCOMES.find((o) => o.id === c.outcome)?.label}</Badge>
                </li>
              ))}
            </ul>
          ) : <Empty title="Nenhum contato registrado" text="Use Registrar contato depois de falar com uma parceira." />}
        </Card>
      )}

      <ContactModal key={contact?.id} influencer={contact} onClose={() => setContact(null)} />
    </div>
  )
}

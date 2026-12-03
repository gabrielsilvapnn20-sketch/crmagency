import { CheckCircle2, Plus } from 'lucide-react'
import { useState } from 'react'
import { useUI } from '../components/Layout'
import { Button, Card, CardHeader, Empty, Input, PageHeader } from '../components/ui'
import { brl, monthLabel, todayISO } from '../lib/format'
import { monthSummary } from '../lib/metrics'
import { useStore } from '../lib/store'
import { PostsTable } from './Profile'

export default function Rounds() {
  const { posts, movements, settings, influencers } = useStore()
  const ui = useUI()
  const today = todayISO()
  const [ym, setYm] = useState(today.slice(0, 7))
  const all = Object.values(posts)
  const pending = all.filter((p) => p.date <= today && (p.revenue == null || !p.proof || p.paidPct < 100)).sort((a, b) => (a.date < b.date ? -1 : 1))
  const upcoming = all.filter((p) => p.date > today).sort((a, b) => (a.date < b.date ? -1 : 1))
  const month = all.filter((p) => p.date.startsWith(ym)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (influencers[a.influencerId]?.handle || '').localeCompare(influencers[b.influencerId]?.handle || '')))
  const directRev = useStore((st) => st.direct)
  const m = monthSummary(ym, all, Object.values(movements), settings, Object.values(directRev))

  return (
    <div className="rise">
      <PageHeader title="Rodadas" sub="Cada linha é um dia de story. Lance o resultado do painel todo dia." actions={<Button variant="primary" onClick={() => ui.open('round')}><Plus size={16} />Nova rodada</Button>} />

      <Card className="mb-4">
        <CardHeader title="Para resolver" sub="Dias que já aconteceram e ainda falta resultado, link do story ou pagamento" right={pending.length > 0 && <span className="num text-[13px] text-muted">{pending.length}</span>} />
        <PostsTable posts={pending} showName empty={<Empty icon={<CheckCircle2 size={20} />} title="Tudo lançado" text="Nenhum dia pendente de resultado, link ou pagamento." />} />
      </Card>

      {upcoming.length > 0 && (
        <Card className="mb-4">
          <CardHeader title="Próximos dias" sub={`${upcoming.length} dia(s) agendado(s) · ${brl(upcoming.reduce((t, p) => t + p.amount, 0))} em cachês`} />
          <PostsTable posts={upcoming} showName />
        </Card>
      )}

      <Card>
        <CardHeader
          title={`Histórico · ${monthLabel(ym)}`}
          sub={`${m.days} dias · ${brl(m.fees)} em cachês · ${brl(m.revenue)} faturados · ${m.signups} cadastros · ${m.partnerDepositors} depositantes`}
          right={<Input type="month" value={ym} onChange={(e) => setYm(e.target.value || today.slice(0, 7))} className="w-auto h-8" />}
        />
        <PostsTable posts={month} showName empty={<Empty title="Nenhuma rodada neste mês" />} />
      </Card>
    </div>
  )
}

import { addDays, daysBetween, todayISO } from './format'
import type { InfluencerStats } from './metrics'
import type { Influencer, Post, Settings } from './types'

export const weekStart = (iso: string) => {
  const d = new Date(iso + 'T12:00:00')
  return addDays(iso, -((d.getDay() + 6) % 7))
}

export const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export type Candidate = { i: Influencer; s: InfluencerStats; score: number; reasons: string[]; warn?: string }

const LEVEL_SCORE = { ouro: 50, prata: 32, nova: 14, risco: -40, bloqueada: -999 }

/** Ordena quem chamar para a semana: Ouro primeiro, depois Prata, depois Novas em teste. */
export function rankCandidates(influencers: Influencer[], stats: Record<string, InfluencerStats>, posts: Post[], s: Settings, week: string): Candidate[] {
  const weekEnd = addDays(week, 6)
  const today = todayISO()
  return influencers
    .filter((i) => ['ativa', 'pausada', 'onboarding'].includes(i.status))
    .map((i) => {
      const st = stats[i.id]
      const reasons: string[] = []
      let score = LEVEL_SCORE[st.level]
      if (i.founder) { score += 8; reasons.push('Fundadora') }
      if (st.roi != null && st.invested) { score += Math.max(-20, Math.min(25, st.roi * 15)); reasons.push(`ROI ${Math.round(st.roi * 100)}%`) }
      if (st.trust != null) { score += (st.trust - 0.7) * 30; if (st.trust < 0.7) reasons.push('Já falhou entregas') }
      if (st.restDays != null) {
        if (st.restDays < s.restDays) { score -= 30; reasons.push(`Postou há ${st.restDays}d`) }
        else reasons.push(`Descansada (${st.restDays}d)`)
      } else reasons.push('Nunca postou: teste')
      if (st.trend === 'stop' || st.trend === 'down') { score -= 25; reasons.push('Retorno caindo') }
      const already = posts.some((p) => p.influencerId === i.id && p.date >= week && p.date <= weekEnd)
      if (already) score -= 100
      let warn: string | undefined
      if (!i.whatsapp) warn = 'Sem WhatsApp cadastrado'
      else if (already) warn = 'Já tem dia nesta semana'
      else if (st.level === 'risco') warn = 'Em risco: só com valor menor'
      return { i, s: st, score: score + (i.status === 'ativa' ? 5 : 0), reasons, warn }
    })
    .sort((a, b) => b.score - a.score)
}

/** Quantos dias de story por dia precisa para bater a meta no ritmo atual. */
export function neededPerDay(revenueSoFar: number, goal: number, roas: number | null, avgRate: number, daysLeft: number) {
  const remaining = Math.max(0, goal - revenueSoFar)
  if (!remaining) return 0
  return Math.max(1, Math.ceil(remaining / (roas || 2.5) / (avgRate || 100) / Math.max(1, daysLeft)))
}

export type RoutineItem = { key: string; label: string; hint?: string; to?: string; auto?: boolean }

export function routineFor(date: string, ctx: { pendingProofs: number; pendingLogs: number; pendingPays: number; weekPlanned: boolean; isMonthEnd: boolean }): { title: string; items: RoutineItem[] } {
  const wd = (new Date(date + 'T12:00:00').getDay() + 6) % 7
  const items: RoutineItem[] = [
    { key: 'prints', label: 'Cobrar o link do story de quem postou', hint: ctx.pendingProofs ? `${ctx.pendingProofs} pendente(s)` : 'nenhum pendente', to: '/rodadas', auto: ctx.pendingProofs === 0 },
    { key: 'lancar', label: 'Lançar faturamento e jogadores de ontem', hint: ctx.pendingLogs ? `${ctx.pendingLogs} dia(s) sem resultado` : 'tudo lançado', to: '/rodadas', auto: ctx.pendingLogs === 0 },
    { key: 'pagar', label: 'Pagar o restante de quem mandou o link', hint: ctx.pendingPays ? `${ctx.pendingPays} pagamento(s)` : 'nada a pagar', to: '/rodadas', auto: ctx.pendingPays === 0 },
    { key: 'briefing', label: 'Lembrete da manhã para quem posta hoje', to: '/agenda' },
    { key: 'vespera', label: 'Mandar roteiro e exemplo para quem posta amanhã', to: '/agenda' },
    { key: 'abordagens', label: 'Registrar as abordagens do dia no perfil', to: '/prospeccao' },
  ]
  let title = 'Rotina de hoje'
  if (wd === 0) {
    title = 'Segunda: planejar a semana'
    items.unshift(
      { key: 'montar', label: 'Montar a semana na Agenda (Ouro primeiro)', to: '/agenda', auto: ctx.weekPlanned },
      { key: 'campanha', label: 'Postar a campanha da semana na Comunidade', to: '/conteudo' },
    )
  }
  if (wd === 2) items.push({ key: 'rede', label: 'Falar com as parceiras esfriando', to: '/rede' })
  if (wd === 4) items.push(
    { key: 'prova', label: 'Postar prova social na Comunidade e nos perfis', to: '/conteudo' },
    { key: 'ranking', label: 'Postar o ranking parcial da semana', to: '/financeiro' },
  )
  if (wd === 6) items.push({ key: 'ideias', label: 'Anotar ideias de roteiro para a próxima semana', to: '/conteudo' })
  if (ctx.isMonthEnd) items.push(
    { key: 'fechar', label: 'Fechar o financeiro do mês', to: '/financeiro' },
    { key: 'niveis', label: 'Oferecer as vantagens a quem subiu de nível', to: '/' },
    { key: 'mimo', label: 'Mandar o mimo para a 1ª do ranking', to: '/financeiro' },
    { key: 'backup', label: 'Baixar o backup', to: '/ajustes' },
  )
  return { title, items }
}

export const isLastDays = (date: string) => {
  const d = new Date(date + 'T12:00:00')
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  return last - d.getDate() < 2
}

export const daysAgoLabel = (iso?: string) => {
  if (!iso) return 'nunca'
  const n = daysBetween(todayISO(), iso)
  return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`
}

import { addDays, daysBetween, todayISO, weekKey } from './format'
import { advise, averages } from './advice'
import { INFLUENCER_COST, type Influencer, type Level, type DirectRevenue, type Movement, type Post, type Settings } from './types'

export type Trend = 'stop' | 'down' | 'up' | null

export type InfluencerStats = {
  posts: Post[]
  invested: number
  fees: number
  extras: number
  revenue: number
  revenueInDays: number
  tail: number
  signups: number
  depositors: number
  cpd: number | null
  cps: number | null
  depRate: number | null
  profit: number
  roi: number | null
  cpa: number | null
  avgRevenue: number
  feeCeiling: number | null
  profitableWeeks: number
  lastPost: string | null
  daysLogged: number
  trend: Trend
  level: Level
  computedLevel: Level
  levelReason: string
  trust: number | null
  evaluated: number
  missed: number
  late: number
  coldDays: number
  restDays: number | null
}

/** Custo total do dia ou da semana: cachê fixo + comissão sobre o faturamento (quando combinada). */
export const postCost = (p: Post) => p.amount + ((p.revenue || 0) * (p.commissionPct || 0)) / 100
export const dayProfit = (p: Post, margin: number) => (p.revenue == null ? null : p.revenue * margin - postCost(p))

export function influencerStats(i: Influencer, allPosts: Post[], movements: Movement[], s: Settings): InfluencerStats {
  const m = s.margin / 100
  const posts = allPosts.filter((p) => p.influencerId === i.id).sort((a, b) => (a.date < b.date ? -1 : 1))
  const todayStr = todayISO()
  // Só conta o cachê de dias que já têm resultado ou que já passaram: rodada de hoje sem resultado não é prejuízo ainda
  const fees = posts.filter((p) => p.revenue != null || p.date < todayStr).reduce((t, p) => t + postCost(p), 0)
  const extras = movements.filter((x) => x.influencerId === i.id && x.type === 'out' && INFLUENCER_COST.includes(x.category)).reduce((t, x) => t + x.amount, 0)
  const invested = fees + extras
  const logged = posts.filter((p) => p.revenue != null)
  const revenueInDays = logged.reduce((t, p) => t + (p.revenue || 0), 0)
  const revenue = Math.max(revenueInDays, i.linkRevenueTotal || 0)
  const signups = Math.max(posts.reduce((t, p) => t + (p.signups || 0), 0), i.linkSignupsTotal || 0)
  const profit = revenue * m - invested
  const roi = invested ? profit / invested : null
  const cpa = signups ? invested / signups : null
  const depositors = posts.reduce((t, p) => t + (p.depositors || 0), 0)
  const cpd = depositors ? invested / depositors : null
  const cps = signups ? invested / signups : null
  const depRate = depositors && signups ? depositors / signups : null
  const avgRevenue = logged.length ? revenueInDays / logged.length : 0
  const feeCeiling = avgRevenue ? (avgRevenue * m) / (1 + s.minRoi / 100) : null
  const weeks: Record<string, number> = {}
  logged.forEach((p) => { const k = weekKey(p.date); weeks[k] = (weeks[k] || 0) + (dayProfit(p, m) || 0) })
  const profitableWeeks = Object.values(weeks).filter((v) => v > 0).length
  const lastPost = posts.length ? posts[posts.length - 1].date : null

  let trend: Trend = null
  const lastLogged = logged[logged.length - 1]
  if (lastLogged) {
    const round = logged.filter((p) => daysBetween(lastLogged.date, p.date) <= 6)
    const lp = dayProfit(lastLogged, m)!
    if (lp <= 0) trend = 'stop'
    else if (round.length >= 2) {
      const first = round[0].revenue || 0
      const last = lastLogged.revenue || 0
      trend = last < first * 0.6 ? 'down' : last >= first ? 'up' : null
    }
  }

  let level: Level = 'nova'
  let levelReason = 'Ainda sem resultado lançado'
  if (i.status === 'bloqueada') { level = 'bloqueada'; levelReason = 'Marcada como bloqueada' }
  else if (profitableWeeks >= 3 && roi != null && roi >= 0.5) { level = 'ouro'; levelReason = `Lucro em ${profitableWeeks} semanas e ROI de ${Math.round(roi * 100)}%` }
  else if (logged.length >= 2 && roi != null && roi >= s.minRoi / 100) { level = 'prata'; levelReason = `ROI de ${Math.round(roi * 100)}% em ${logged.length} dias · ${profitableWeeks < 3 ? `faltam ${3 - profitableWeeks} semana(s) com lucro para Ouro` : 'ROI abaixo de 50% para Ouro'}` }
  else if (logged.length >= 2 && profit < 0) { level = 'risco'; levelReason = 'Investimento ainda não se pagou' }
  else if (logged.length === 1) levelReason = profit > 0 ? `1 dia com lucro de R$ ${Math.round(profit)}: teste mais 1 dia para confirmar` : 'Primeiro dia no prejuízo: veja cadastros e depositantes antes de decidir'
  else if (logged.length >= 2) levelReason = `Dá lucro pequeno (ROI ${Math.round((roi ?? 0) * 100)}%), abaixo do mínimo de ${s.minRoi}% para Prata`

  const evals = posts.filter((p) => p.delivery)
  const missed = evals.filter((p) => p.delivery === 'missed').length
  const late = evals.filter((p) => p.delivery === 'late').length
  const trust = evals.length ? Math.max(0, (evals.length - missed * 2 - late * 0.5) / evals.length) : null
  const computedLevel = level
  if (i.status !== 'bloqueada' && missed >= 2 && level !== 'risco') { level = 'risco'; levelReason = `Faltou ${missed} vezes em dias combinados` }
  if (i.manualLevel && i.status !== 'bloqueada') { level = i.manualLevel; levelReason = `Definido por você${computedLevel !== i.manualLevel ? ` · pelos dados seria ${computedLevel}` : ''}` }
  const today = todayISO()
  const touch = [i.lastContact, lastPost && lastPost <= today ? lastPost : null, i.createdAt].filter(Boolean).sort().pop() as string
  const coldDays = touch ? daysBetween(today, touch) : 0
  const pastPosts = posts.filter((p) => p.date <= today)
  const restDays = pastPosts.length ? daysBetween(today, pastPosts[pastPosts.length - 1].date) : null

  return { computedLevel, trust, evaluated: evals.length, missed, late, coldDays, restDays, posts, invested, fees, extras, revenue, revenueInDays, tail: Math.max(0, revenue - revenueInDays), signups, depositors, cpd, cps, depRate, profit, roi, cpa, avgRevenue, feeCeiling, profitableWeeks, lastPost, daysLogged: logged.length, trend, level, levelReason }
}

export function monthSummary(ym: string, posts: Post[], movements: Movement[], s: Settings, direct: DirectRevenue[] = []) {
  const m = s.margin / 100
  const ps = posts.filter((p) => p.date.startsWith(ym))
  const mv = movements.filter((x) => x.date.startsWith(ym))
  const partnerRevenue = ps.reduce((t, p) => t + (p.revenue || 0), 0)
  const dr = direct.filter((d) => d.date.startsWith(ym))
  const directRevenue = dr.reduce((t, d) => t + d.amount, 0)
  const revenue = partnerRevenue + directRevenue
  const productCost = revenue * (1 - m)
  const today = todayISO()
  const done = ps.filter((p) => p.revenue != null || p.date < today)
  const fees = done.reduce((t, p) => t + postCost(p), 0)
  const scheduledFees = ps.filter((p) => !(p.revenue != null || p.date < today)).reduce((t, p) => t + p.amount, 0)
  const extras = mv.filter((x) => x.type === 'out' && INFLUENCER_COST.includes(x.category)).reduce((t, x) => t + x.amount, 0)
  const withdrawals = mv.filter((x) => x.type === 'out' && x.category === 'Retirada (pró-labore)').reduce((t, x) => t + x.amount, 0)
  const fixed = mv.filter((x) => x.type === 'out' && !INFLUENCER_COST.includes(x.category) && x.category !== 'Retirada (pró-labore)').reduce((t, x) => t + x.amount, 0)
  const profit = revenue - productCost - fees - extras - fixed
  const partnerSignups = ps.reduce((t, p) => t + (p.signups || 0), 0)
  const signups = partnerSignups + dr.reduce((t, d) => t + (d.signups || 0), 0)
  const partnerDepositors = ps.reduce((t, p) => t + (p.depositors || 0), 0)
  const loggedCost = ps.filter((p) => p.revenue != null).reduce((t, p) => t + postCost(p), 0)
  return { posts: ps, scheduledFees, revenue, partnerRevenue, directRevenue, direct: dr, productCost, fees, extras, fixed, withdrawals, profit, signups, partnerSignups, partnerDepositors, days: ps.length, roas: loggedCost ? partnerRevenue / loggedCost : null }
}

export function cashBalance(posts: Post[], movements: Movement[], s: Settings, upTo?: string) {
  const inRange = (d: string) => !upTo || d <= upTo
  return s.openingBalance
    + movements.filter((x) => inRange(x.date)).reduce((t, x) => t + (x.type === 'in' ? x.amount : -x.amount), 0)
    - posts.filter((p) => inRange(p.date)).reduce((t, p) => t + (postCost(p) * p.paidPct) / 100, 0)
}

/** Dinheiro que ainda está no painel (sua parte do faturamento menos os saques lançados) e o que falta pagar às parceiras. */
export function pending(posts: Post[], movements: Movement[], direct: DirectRevenue[], s: Settings) {
  const m = s.margin / 100
  const today = todayISO()
  const earned = (posts.reduce((t, p) => t + (p.revenue || 0), 0) + direct.reduce((t, d) => t + d.amount, 0)) * m
  const withdrawn = movements.filter((x) => x.type === 'in' && x.category === 'Saque do painel').reduce((t, x) => t + x.amount, 0)
  const owed = posts.filter((p) => p.date <= today).reduce((t, p) => t + (postCost(p) * (100 - p.paidPct)) / 100, 0)
  return { inPanel: earned - withdrawn, owed }
}

export function overallRoas(posts: Post[]) {
  const l = posts.filter((p) => p.revenue != null)
  const c = l.reduce((t, p) => t + postCost(p), 0)
  return c ? l.reduce((t, p) => t + (p.revenue || 0), 0) / c : null
}

export type TaskKind = 'tomorrow' | 'briefing' | 'proof' | 'pay' | 'log' | 'renew' | 'stop' | 'onboarding' | 'levelup' | 'application' | 'referral' | 'cold' | 'nowhats'
export type Task = { key: string; kind: TaskKind; influencerId?: string; postId?: string; applicationId?: string; title: string; detail: string; weight: number }

export function buildTasks(influencers: Influencer[], posts: Post[], statsById: Record<string, InfluencerStats>, s: Settings, applicationsCount: number): Task[] {
  const today = todayISO()
  const name = (id: string) => influencers.find((i) => i.id === id)?.handle || 'Parceira'
  const t: Task[] = []
  const avgs = averages(Object.values(statsById))
  const tomorrow = addDays(today, 1)
  posts.filter((p) => p.date === tomorrow).forEach((p) => t.push({ key: 't' + p.id, kind: 'tomorrow', influencerId: p.influencerId, postId: p.id, title: `${name(p.influencerId)} posta amanhã`, detail: 'Mande hoje o áudio com o roteiro e o vídeo de exemplo', weight: 82 }))
  if (applicationsCount) t.push({ key: 'apps', kind: 'application', title: `${applicationsCount} cadastro(s) novo(s) pelo formulário`, detail: 'Revise e aprove para entrar no funil', weight: 95 })
  posts.filter((p) => p.date === today && !p.proof).forEach((p) => t.push({ key: 'b' + p.id, kind: 'briefing', influencerId: p.influencerId, postId: p.id, title: `${name(p.influencerId)} posta hoje`, detail: 'Quando ela postar e mandar o link do story, clique em Recebi o link', weight: 90 }))
  posts.filter((p) => p.date < today && !p.proof).forEach((p) => t.push({ key: 'p' + p.id, kind: 'proof', influencerId: p.influencerId, postId: p.id, title: `Link do story pendente · ${name(p.influencerId)}`, detail: `Story de ${p.date.slice(8, 10)}/${p.date.slice(5, 7)}`, weight: 80 }))
  posts.filter((p) => p.date < today && p.revenue == null).forEach((p) => t.push({ key: 'l' + p.id, kind: 'log', influencerId: p.influencerId, postId: p.id, title: `Lançar resultado · ${name(p.influencerId)}`, detail: `Faturamento e cadastros de ${p.date.slice(8, 10)}/${p.date.slice(5, 7)}`, weight: 75 }))
  posts.filter((p) => p.proof && p.paidPct < 100).forEach((p) => t.push({ key: 'y' + p.id, kind: 'pay', influencerId: p.influencerId, postId: p.id, title: `Pagar 2ª parcela · ${name(p.influencerId)}`, detail: `Link recebido · falta ${p.paidPct === 0 ? '100%' : '50%'}`, weight: 85 }))
  influencers.forEach((i) => {
    const st = statsById[i.id]
    if (!st || i.status === 'bloqueada') return
    const hasFuture = posts.some((p) => p.influencerId === i.id && p.date >= today)
    if (st.trend === 'stop' || st.trend === 'down') {
      if (hasFuture) t.push({ key: 's' + i.id, kind: 'stop', influencerId: i.id, title: `Retorno caindo · ${i.handle}`, detail: st.trend === 'stop' ? 'Último dia não pagou o cachê: cancele os próximos dias' : 'Faturamento caiu mais de 40% na rodada', weight: 92 })
    }
    const adv = advise(i, st, avgs, s)
    if ((adv.verdict === 'sim' || adv.verdict === 'menor' || adv.verdict === 'descanso') && st.lastPost && !hasFuture && daysBetween(today, st.lastPost) >= (adv.verdict === 'descanso' ? s.restDays : Math.min(s.idleDays, s.restDays)))
      t.push({ key: 'r' + i.id, kind: 'renew', influencerId: i.id, title: `Recontratar · ${i.handle}`, detail: `${adv.title}${adv.fee ? ` · até R$ ${adv.fee}/dia` : ''} · parada há ${daysBetween(today, st.lastPost)} dias`, weight: 70 + Math.min(20, Math.max(0, st.profit) / 50) })
    if (i.status === 'onboarding') {
      const missing = 6 - Object.values(i.checklist || {}).filter(Boolean).length
      if (missing > 0) t.push({ key: 'o' + i.id, kind: 'onboarding', influencerId: i.id, title: `Onboarding · ${i.handle}`, detail: `${missing} etapa(s) pendente(s)`, weight: 60 })
    }
    const rank = { nova: 0, risco: 0, bloqueada: 0, prata: 1, ouro: 2 }
    if (!i.manualLevel && rank[st.level] > rank[i.announcedLevel || 'nova'])
      t.push({ key: 'u' + i.id, kind: 'levelup', influencerId: i.id, title: st.level === 'ouro' ? `${i.handle} pronta para pagamento adiantado` : `${i.handle} pronta para agenda fixa`, detail: `${st.levelReason}. Mande a mensagem e clique em Já mandei`, weight: 65 })
  })
  influencers.forEach((i) => {
    if (!i.referredBy || i.referralPaid) return
    const st = statsById[i.id]
    const ref = influencers.find((x) => x.handle.toLowerCase() === ('@' + i.referredBy!.replace(/^@/, '')).toLowerCase())
    if (st && st.daysLogged > 0) t.push({ key: 'ref' + i.id, kind: 'referral', influencerId: i.id, title: `Pagar bônus de indicação a ${ref?.handle || i.referredBy}`, detail: `${i.handle} já divulgou · R$ ${s.referralBonus}`, weight: 72 })
  })
  const cold = influencers.filter((i) => i.status !== 'bloqueada' && i.status !== 'respondeu' && statsById[i.id] && statsById[i.id].coldDays >= s.coldDays)
  if (cold.length) t.push({ key: 'cold', kind: 'cold', title: `${cold.length} parceira(s) esfriando`, detail: `Sem contato há ${s.coldDays}+ dias · fale com elas na Rede`, weight: 55 })
  const noWa = influencers.filter((i) => ['onboarding', 'ativa', 'pausada'].includes(i.status) && !i.whatsapp)
  if (noWa.length) t.push({ key: 'nowa', kind: 'nowhats', title: `${noWa.length} parceira(s) sem WhatsApp`, detail: 'Se o perfil cair você perde o contato delas', weight: 68 })
  return t.sort((a, b) => b.weight - a.weight)
}

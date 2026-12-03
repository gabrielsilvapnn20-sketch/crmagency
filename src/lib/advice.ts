import type { InfluencerStats } from './metrics'
import type { Influencer, Settings } from './types'

export type Verdict = 'sim' | 'menor' | 'testar' | 'descanso' | 'nao' | 'sem-dados'

export type Advice = { verdict: Verdict; title: string; reasons: string[]; fee: number | null }

export type Averages = { cpd: number | null; cps: number | null; roi: number | null; depRate: number | null }

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

/** Médias da agência, só com quem tem resultado lançado. Servem de régua para comparar cada parceira. */
export function averages(stats: InfluencerStats[]): Averages {
  const withData = stats.filter((s) => s.daysLogged > 0 && s.invested > 0)
  const totalInv = withData.reduce((t, s) => t + s.invested, 0)
  const totalDep = withData.reduce((t, s) => t + s.depositors, 0)
  const totalSig = withData.reduce((t, s) => t + s.signups, 0)
  return {
    cpd: totalDep ? totalInv / totalDep : null,
    cps: totalSig ? totalInv / totalSig : null,
    roi: avg(withData.map((s) => s.roi ?? 0)),
    depRate: totalSig ? totalDep / totalSig : null,
  }
}

const money = (n: number) => `R$ ${Math.round(n).toLocaleString('pt-BR')}`
const pctTxt = (n: number) => `${Math.round(n * 100)}%`

/**
 * Decide se vale recontratar olhando o conjunto: lucro, ROI, custo por depositante e por cadastro
 * comparados com a média, taxa de quem deposita, tendência da última rodada e confiança na entrega.
 */
export function advise(i: Influencer, s: InfluencerStats, a: Averages, st: Settings): Advice {
  const reasons: string[] = []
  const minRoi = st.minRoi / 100
  const fee = s.feeCeiling ? Math.floor(s.feeCeiling / 5) * 5 : null
  const rate = i.dailyRate || s.posts[s.posts.length - 1]?.amount || 0

  if (i.status === 'bloqueada') return { verdict: 'nao', title: 'Não recontratar', reasons: ['Marcada como bloqueada'], fee: null }
  if (!s.daysLogged) return { verdict: 'sem-dados', title: 'Sem resultado ainda', reasons: ['Lance o faturamento, os cadastros e quem depositou da primeira rodada'], fee: null }

  // Sinais
  if (s.invested) reasons.push(`Lucro ${money(s.profit)} · ROI ${pctTxt(s.roi ?? 0)}${a.roi != null ? ` (média ${pctTxt(a.roi)})` : ''}`)
  const cheapDep = s.cpd != null && a.cpd != null && s.cpd <= a.cpd * 0.85
  const expensiveDep = s.cpd != null && a.cpd != null && s.cpd >= a.cpd * 1.3
  const cheapSig = s.cps != null && a.cps != null && s.cps <= a.cps * 0.8
  if (s.cpd != null) reasons.push(`${money(s.cpd)} por depositante${a.cpd != null ? ` (média ${money(a.cpd)})` : ''}`)
  else if (s.signups) reasons.push(`${s.signups} cadastros e nenhum depositante lançado`)
  if (s.cps != null && a.cps != null) reasons.push(`${money(s.cps)} por cadastro (média ${money(a.cps)})`)
  if (s.depRate != null && a.depRate != null) reasons.push(`${pctTxt(s.depRate)} dos cadastros depositaram (média ${pctTxt(a.depRate)})`)
  if (s.tail > 0) reasons.push(`${money(s.tail)} entraram depois dos stories`)
  const unreliable = s.trust != null && s.trust < 0.6
  if (unreliable) reasons.push(`Confiança baixa: ${s.missed} falta(s), ${s.late} atraso(s)`)
  if (s.trend === 'stop' || s.trend === 'down') reasons.push(s.trend === 'stop' ? 'O último dia não pagou o cachê' : 'Retorno caiu na última rodada')

  if (unreliable) return { verdict: 'nao', title: 'Não recontratar', reasons, fee: null }

  const roi = s.roi ?? -1
  const profitable = roi >= minRoi
  const tired = s.trend === 'stop' || s.trend === 'down'

  if (profitable && !tired) return { verdict: 'sim', title: 'Recontratar', reasons, fee: rate || fee }
  if (profitable && tired) return { verdict: 'descanso', title: `Recontratar depois de ${st.restDays} dias de descanso`, reasons: [...reasons, 'O público dela cansou: dê um intervalo antes da próxima rodada'], fee: rate || fee }

  // Não deu o lucro mínimo: decide pela qualidade da gente que ela traz
  if (cheapDep || (cheapSig && (s.depRate == null || a.depRate == null || s.depRate >= a.depRate * 0.8))) {
    return { verdict: roi >= 0 ? 'sim' : 'menor', title: roi >= 0 ? 'Recontratar: traz gente barata' : 'Recontratar com valor menor', reasons: [...reasons, 'Ela traz depositantes mais baratos que a média: tende a pagar com o tempo'], fee: roi >= 0 ? rate || fee : fee }
  }
  if (s.daysLogged < 2 && roi > -0.5 && !expensiveDep) return { verdict: 'testar', title: 'Testar mais 1 dia', reasons: [...reasons, 'Só um dia lançado: pouco para decidir'], fee: fee && rate ? Math.min(fee, rate) : fee }
  if (roi > -0.2 && !expensiveDep && fee && fee < rate) return { verdict: 'menor', title: `Recontratar só por até ${money(fee)}`, reasons: [...reasons, 'No valor atual não paga; no teto dela, sim'], fee }
  return { verdict: 'nao', title: 'Não recontratar agora', reasons, fee: null }
}

export const VERDICT_TONE: Record<Verdict, 'money' | 'warn' | 'danger' | 'neutral' | 'brand'> = {
  sim: 'money', menor: 'warn', testar: 'brand', descanso: 'warn', nao: 'danger', 'sem-dados': 'neutral',
}
export const VERDICT_SHORT: Record<Verdict, string> = {
  sim: 'Recontratar', menor: 'Valor menor', testar: 'Testar +1 dia', descanso: 'Após descanso', nao: 'Não', 'sem-dados': 'Sem dados',
}

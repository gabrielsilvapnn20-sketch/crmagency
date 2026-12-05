import type { Influencer, Priority } from './types'

export type PlanItem = {
  key: string
  title: string
  influencerId?: string
  kind: 'tarefa' | 'retorno'
  priority: Priority
  duration: number
  fixedTime?: string
  time?: string
  overflow?: boolean
  source: 'texto' | 'sistema' | 'existente'
  todoId?: string
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const DURATIONS: [RegExp, number][] = [
  [/\b(gravar|gravacao|grava)\b/, 60],
  [/\b(montar|preparar|editar|criar)\b.*\b(material|roteiro|video|conteudo|kit)\b/, 60],
  [/\b(reuniao|call|chamada de video|meet)\b/, 45],
  [/\b(prospectar|abordar|abordagens|procurar perfis)\b/, 45],
  [/\b(lancar|lançar|conferir|planilha|financeiro|fechar o mes)\b/, 15],
  [/\b(postar|story|stories)\b/, 15],
  [/\b(chamar|responder|mandar|enviar|cobrar|pagar|pix|ligar|avisar|confirmar)\b/, 10],
]

const HIGH = /\b(urgente|sem falta|prioridade|importante|pagar|pix|fechar|hoje ainda)\b/
const LOW = /\b(se der|quando der|talvez|depois|ver se)\b/

/** Lê um texto livre (uma coisa por linha) e transforma em itens do dia. */
export function parseDump(text: string, influencers: Influencer[]): PlanItem[] {
  const lines = text.split(/\n|;|•/).map((l) => l.replace(/^[\s\-*\d.)]+/, '').trim()).filter((l) => l.length > 1)
  return lines.map((raw, k) => {
    let title = raw
    let fixedTime: string | undefined
    const t1 = title.match(/(?:^|\s)(?:[àáa]s|a partir das|depois das)\s*(\d{1,2})(?:[:h](\d{2}))?\s*h?(?![\w])/i) || title.match(/\b(\d{1,2})[:h](\d{2})\b/) || title.match(/\b(\d{1,2})\s?h(?:rs?)?\b(?!\s*(?:de|por)\b)/i)
    if (t1) {
      const h = Number(t1[1]); const m = Number(t1[2] || 0)
      if (h <= 23 && m <= 59) { fixedTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; title = title.replace(t1[0], ' ').replace(/\s(?:[àáa]s|das)\s*$/i, ' ') }
    }
    let duration = 0
    const d1 = title.match(/\b(?:por|durante|leva|uns?)\s*(\d+(?:[.,]\d+)?)\s*(min|minutos|h|hora|horas)\b/i) || title.match(/\((\d+(?:[.,]\d+)?)\s*(min|h)\)/i)
    if (d1) { const v = parseFloat(d1[1].replace(',', '.')); duration = /^h/i.test(d1[2]) ? Math.round(v * 60) : Math.round(v); title = title.replace(d1[0], ' ') }
    const n = norm(title)
    if (!duration) duration = DURATIONS.find(([re]) => re.test(n))?.[1] ?? 30
    const handle = title.match(/@[\w.]+/)?.[0]
    const inf = handle ? influencers.find((i) => i.handle.toLowerCase() === handle.toLowerCase()) : influencers.find((i) => i.name && i.name.length > 2 && new RegExp(`\\b${norm(i.name.split(' ')[0])}\\b`).test(n))
    const kind = /\b(chamar|retomar|voltar a falar|responder)\b/.test(n) && inf ? 'retorno' : 'tarefa'
    const priority: Priority = HIGH.test(n) ? 'alta' : LOW.test(n) ? 'baixa' : 'media'
    title = title.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim()
    title = title.charAt(0).toUpperCase() + title.slice(1)
    return { key: 'txt' + k + raw.length, title, influencerId: inf?.id, kind, priority, duration: Math.max(5, Math.min(240, duration)), fixedTime, source: 'texto' as const }
  })
}

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const RANK: Record<Priority, number> = { alta: 0, media: 1, baixa: 2 }

/**
 * Monta o dia: o que tem horário fica no horário; o resto entra nos espaços livres,
 * primeiro a prioridade alta, depois média, depois baixa, respeitando a ordem dentro de cada uma.
 */
export function schedule(items: PlanItem[], start: string, end: string, gap = 5): PlanItem[] {
  const fixed = items.filter((i) => i.fixedTime).map((i) => ({ ...i, time: i.fixedTime, overflow: false }))
  const busy = fixed.map((i) => [toMin(i.fixedTime!), toMin(i.fixedTime!) + i.duration] as [number, number])
  const flex = items.filter((i) => !i.fixedTime).map((i, k) => ({ i, k })).sort((a, b) => RANK[a.i.priority] - RANK[b.i.priority] || a.k - b.k)
  let cursor = toMin(start)
  const endMin = toMin(end)
  const placed: PlanItem[] = []
  for (const { i } of flex) {
    let t = cursor
    for (let guard = 0; guard < 200; guard++) {
      const clash = busy.find(([a, b]) => t < b && t + i.duration > a)
      if (!clash) break
      t = clash[1] + gap
    }
    if (t + i.duration > endMin) { placed.push({ ...i, time: undefined, overflow: true }); continue }
    busy.push([t, t + i.duration])
    placed.push({ ...i, time: toTime(t), overflow: false })
    cursor = t + i.duration + gap
  }
  return [...fixed, ...placed].sort((a, b) => (a.overflow ? 1 : 0) - (b.overflow ? 1 : 0) || (a.time || '99').localeCompare(b.time || '99'))
}

export const roundUpNow = () => {
  const d = new Date(); const m = d.getHours() * 60 + d.getMinutes()
  return toTime(Math.min(23 * 60, Math.ceil(m / 15) * 15))
}

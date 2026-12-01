import { brl } from './format'
import type { Influencer, Settings } from './types'

export const TEMPLATES: { id: string; label: string; text: string }[] = [
  {
    id: 'aceite',
    label: 'Termo de aceite',
    text: `TERMO DE PARCERIA · {agencia}

Influenciadora: {nome} ({arroba})
Formato: stories no Instagram
Dias: {dias}
Valor: {valor} por dia
Pagamento: 50% antes de começar e 50% após o envio do print
Link exclusivo: {link}

Combinado:
- Postar nos dias acordados usando o link acima
- Enviar o print dos stories no mesmo dia
- Sinalizar #publi nos stories
- Caso a divulgação não aconteça, o valor adiantado é devolvido

Se estiver de acordo, responda ACEITO.`,
  },
  {
    id: 'print',
    label: 'Cobrança de print',
    text: `Oi {nome}, tudo bem? Ainda não recebi o print dos stories de hoje. Assim que você enviar eu libero o restante do pagamento.`,
  },
  {
    id: 'rodada',
    label: 'Proposta de nova rodada',
    text: `Oi {nome}! Seus últimos stories trouxeram um ótimo resultado. Quero fechar mais uma rodada com você: {dias} dias, {valor} por dia, mesmo formato de antes. Posso te mandar o termo?`,
  },
  {
    id: 'pago',
    label: 'Pagamento confirmado',
    text: `{nome}, pagamento de {valor} enviado no Pix. Obrigado pela parceria!`,
  },
  {
    id: 'clube',
    label: 'Apresentação do Clube',
    text: `{nome}, você agora faz parte do Clube de Parceiras {agencia}. Funciona em três níveis:

Nova: seus primeiros dias de divulgação com a gente.
Prata: quando seus stories trazem resultado, você passa a ser chamada para as rodadas.
Ouro: quem entrega sempre certinho e traz resultado recebe 100% adiantado, é chamada primeiro em toda campanha e ganha presentes.

Para subir: postar nos dias combinados, enviar o print e divulgar falando na câmera. Eu acompanho tudo pelo seu link.`,
  },
  {
    id: 'indicacao',
    label: 'Convite de indicação',
    text: `{nome}, se você indicar uma amiga influenciadora e ela fechar e divulgar com a gente, você ganha R$ {bonus} por indicação. É só me mandar o @ dela ou pedir para ela me chamar dizendo que foi você.`,
  },
  {
    id: 'nivel',
    label: 'Subiu de nível',
    text: `Parabéns, {nome}! Você subiu para o nível {nivel} no Clube de Parceiras {agencia}. Seus resultados foram excelentes. A partir de agora: {beneficio}.`,
  },
]

export function fillTemplate(text: string, i: Influencer | undefined, s: Settings, extra: { dias?: number; nivel?: string } = {}) {
  const nivel = extra.nivel || 'Ouro'
  const vars: Record<string, string> = {
    nome: (i?.name || i?.handle || '').split(' ')[0].replace(/^@/, '') || 'tudo bem',
    arroba: i?.handle || '@',
    link: i?.link || '(link)',
    valor: brl(i?.dailyRate || 0),
    dias: String(extra.dias ?? 2),
    agencia: s.agency,
    bonus: String(s.referralBonus),
    nivel,
    beneficio: nivel === 'Ouro' ? 'pagamento 100% adiantado e prioridade em todas as campanhas' : 'você entra nas rodadas semanais',
  }
  return text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m)
}

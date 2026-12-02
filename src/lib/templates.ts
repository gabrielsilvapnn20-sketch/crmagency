import { brl } from './format'
import type { Influencer, Post, Settings } from './types'

export type Template = { id: string; folder: string; label: string; text: string }

export const FOLDERS = ['Fechamento no Direct', 'Chegada', 'Termo e pagamento', 'Véspera', 'Dia da postagem', 'Pós-rodada', 'Vantagens', 'Manter a relação', 'Situações difíceis']

export const TEMPLATES: Template[] = [
  { id: 'fechamento', folder: 'Fechamento no Direct', label: 'Fechar com data', text: 'Fechado então. Tenho data para {data}, {valor} por dia. Te encaixo?' },
  { id: 'pedir_whats', folder: 'Fechamento no Direct', label: 'Pedir o WhatsApp', text: 'Ótimo. Me passa seu WhatsApp que eu te mando tudo por lá ainda hoje.' },

  { id: 'chegada', folder: 'Chegada', label: '1. Salvar o número', text: 'Oi {nome}, aqui é o {meu_nome} da {agencia}, falamos agora no Instagram. Salva esse número como {agencia}, é por aqui que a gente organiza tudo.' },
  { id: 'grupo', folder: 'Chegada', label: '2. Boas-vindas no grupo', text: '{nome}, esse é o seu grupo com a gente. Eu e o {gerente} cuidamos das suas datas e pagamentos. Tudo da divulgação fica aqui.' },
  { id: 'audio_chegada', folder: 'Chegada', label: '3. Tópicos do áudio (não enviar)', text: 'ÁUDIO DE 40 SEGUNDOS, falando, não lendo:\n- Que bom ter você com a gente\n- Sua data: {data}\n- Como funciona: posta no dia, usa o seu link, me manda o link do story\n- Pagamento: metade agora, metade quando mandar o link\n- Vou te mandar um link com seu cadastro e o termo, leva 1 minuto' },
  { id: 'kit', folder: 'Chegada', label: '4. Link do cadastro e termo', text: 'Seu cadastro e o termo: {kit}\nAssim que enviar, já mando o sinal.' },
  { id: 'lembrete_kit', folder: 'Chegada', label: 'Lembrete do cadastro', text: 'Conseguiu preencher? Preciso dele para liberar o sinal e garantir sua data.' },

  { id: 'termo', folder: 'Termo e pagamento', label: 'Termo (se não usar o link)', text: 'Termo da parceria · {agencia}\n\n{nome} ({arroba})\nStories no Instagram em {data}\n{valor} por dia. Metade antes, metade quando você mandar o link do story.\nSeu link: {link}\n\nCombinado: postar na data usando o seu link, colocar #publi e me mandar o link do story no mesmo dia. Se a divulgação não acontecer, o sinal é devolvido.\n\nSe estiver de acordo, responde ACEITO.' },
  { id: 'sinal', folder: 'Termo e pagamento', label: 'Sinal enviado', text: 'Sinal de {sinal} enviado. Amanhã te mando o roteiro e o vídeo de exemplo.' },
  { id: 'pago', folder: 'Termo e pagamento', label: 'Restante pago', text: 'Recebi, ficou muito bom. Restante de {sinal} enviado.' },

  { id: 'vespera', folder: 'Véspera', label: 'Aviso da véspera', text: 'Amanhã é seu dia. Vou te mandar um áudio com o roteiro e o vídeo de exemplo.' },
  { id: 'retorno_video', folder: 'Véspera', label: 'Oferecer retorno do vídeo', text: 'Se quiser, grava e me manda antes de postar que eu te dou um retorno.' },
  { id: 'aberturas', folder: 'Véspera', label: '3 jeitos de abrir', text: 'Três jeitos de abrir o primeiro story. Escolhe o que for mais a sua cara:\n\n1. "Olha o que eu tô jogando essa semana"\n2. "Vocês me perguntaram que jogo é esse, vou mostrar"\n3. "Achei um jogo de estratégia que me prendeu"' },
  { id: 'prazo_ajuda', folder: 'Véspera', label: 'Horário para pedir ajuda', text: 'Se travar em alguma coisa no vídeo, me avisa até as 18h que eu te ajudo.' },

  { id: 'dia', folder: 'Dia da postagem', label: 'Lembrete da manhã', text: 'Hoje é seu dia. Qualquer coisa com o vídeo, me chama.' },
  { id: 'pedir_link', folder: 'Dia da postagem', label: 'Como mandar o link', text: 'Quando postar, me manda o link do story aqui no grupo. É só ir em compartilhar e copiar link.' },
  { id: 'cobrar_link', folder: 'Dia da postagem', label: 'Cobrar o link', text: 'Postou? Me manda o link que eu já libero o restante.' },

  { id: 'resultado_bom', folder: 'Pós-rodada', label: 'Resultado bom', text: 'Seu link trouxe {jogadores} pessoas, foi dos melhores da semana. Quero manter você com data fixa.' },
  { id: 'resultado_fraco', folder: 'Pós-rodada', label: 'Resultado fraco', text: 'Dessa vez veio menos gente que o esperado. Na próxima vamos abrir com você falando, costuma render mais. Te encaixo na semana que vem?' },
  { id: 'rodada', folder: 'Pós-rodada', label: 'Nova data', text: 'Oi {nome}, tudo certo? Abri datas novas e queria você nelas. {valor} por dia, mesmo formato. Te encaixo?' },

  { id: 'fixa', folder: 'Vantagens', label: 'Agenda fixa', text: 'As parceiras que mantêm esse resultado ficam com data toda semana. A partir de agora você está nessa agenda.' },
  { id: 'adiantado', folder: 'Vantagens', label: 'Pagamento adiantado', text: 'Como você está sempre em dia com a gente, a partir de agora te pago tudo adiantado.' },
  { id: 'prioridade', folder: 'Vantagens', label: 'Prioridade', text: 'Campanha nova saiu e você é uma das primeiras que estou chamando.' },
  { id: 'indicacao', folder: 'Vantagens', label: 'Indicação', text: 'Se tiver alguma amiga que trabalha com divulgação, me apresenta. Se ela fechar e divulgar, te mando R$ {bonus}.' },
  { id: 'presente', folder: 'Vantagens', label: 'Presente', text: 'Você foi um dos destaques do mês. Separei um presente pra você, me confirma seu endereço?' },

  { id: 'aquecer', folder: 'Manter a relação', label: 'Sem campanha há um tempo', text: 'Oi {nome}, tudo certo? Semana que vem abro datas novas e queria você nelas.' },
  { id: 'elogio', folder: 'Manter a relação', label: 'Elogio com motivo', text: 'Vi seu story de ontem, ficou ótimo. Esse jeito de falar funciona muito no nosso produto.' },
  { id: 'pesquisa', folder: 'Manter a relação', label: 'Pergunta do mês', text: '{nome}, uma pergunta rápida: o que faria você divulgar mais com a gente?' },

  { id: 'atraso', folder: 'Situações difíceis', label: 'Atrasou', text: 'Vi que não deu no horário. Consegue postar ainda hoje? Me confirma para eu me organizar.' },
  { id: 'calote', folder: 'Situações difíceis', label: 'Não postou e sumiu', text: '{nome}, a divulgação combinada não aconteceu. Como está no termo, preciso da devolução do sinal de {sinal} no Pix [CHAVE]. Se aconteceu algo, me conta.' },
  { id: 'aumento', folder: 'Situações difíceis', label: 'Pediu aumento', text: 'Hoje seu valor é {valor} pelo resultado que seu link traz. Se o resultado subir nas próximas, a gente revê junto.' },
  { id: 'pausa', folder: 'Situações difíceis', label: 'Pausar sem queimar', text: 'Vou pausar essa campanha para você, mas te chamo na próxima que combinar mais com o seu público.' },
  { id: 'pagamento_atrasado', folder: 'Situações difíceis', label: 'Atrasamos o pagamento', text: 'Você tem razão, atrasamos. Acabei de enviar. Não vai se repetir.' },
]

const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const dateLabel = (iso: string) => `${WD[new Date(iso + 'T12:00:00').getDay()]}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}`

export function fillTemplate(text: string, i: Influencer | undefined, s: Settings, posts: Post[] = [], today = '') {
  const mine = i ? posts.filter((p) => p.influencerId === i.id).sort((a, b) => (a.date < b.date ? -1 : 1)) : []
  const next = mine.filter((p) => p.date >= today)
  const lastLogged = mine.filter((p) => p.signups != null && p.date < today)
  const last = lastLogged.length ? lastLogged[lastLogged.length - 1].date : null
  const lastRound = last ? lastLogged.filter((p) => p.date > (() => { const d = new Date(last + 'T12:00:00'); d.setDate(d.getDate() - 6); return d.toISOString().slice(0, 10) })()) : []
  const rate = next[0]?.amount || i?.dailyRate || 0
  const vars: Record<string, string> = {
    nome: (i?.name || i?.handle || '').split(' ')[0].replace(/^@/, '') || '[NOME]',
    arroba: i?.handle || '[@]',
    link: i?.link || '[LINK DELA]',
    valor: rate ? brl(rate) : '[VALOR]',
    sinal: rate ? brl((rate * Math.max(1, next.length || 1)) / 2) : '[VALOR]',
    data: next.length ? next.map((p) => dateLabel(p.date)).join(' e ') : '[DATA]',
    jogadores: lastRound.length ? String(lastRound.reduce((t, p) => t + (p.signups || 0), 0)) : '[X]',
    agencia: s.agency,
    meu_nome: s.myName || '[SEU NOME]',
    gerente: s.managerName || '[GERENTE]',
    bonus: String(s.referralBonus),
    kit: `${typeof location !== 'undefined' ? location.origin : ''}/kit`,
  }
  return text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m)
}

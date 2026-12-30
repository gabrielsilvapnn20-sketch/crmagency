export type Status = 'respondeu' | 'negociando' | 'onboarding' | 'ativa' | 'pausada' | 'bloqueada'

export const STATUSES: { id: Status; label: string; hint: string }[] = [
  { id: 'respondeu', label: 'Respondeu', hint: 'Respondeu no Direct' },
  { id: 'negociando', label: 'Negociando', hint: 'Conversando valores' },
  { id: 'onboarding', label: 'Onboarding', hint: 'Fechou, entrando no WhatsApp' },
  { id: 'ativa', label: 'Ativa', hint: 'Já divulgou com você' },
  { id: 'pausada', label: 'Pausada', hint: 'Sem rodada no momento' },
  { id: 'bloqueada', label: 'Bloqueada', hint: 'Calote ou prejuízo' },
]

export const CHECKLIST = [
  { id: 'whatsapp', label: 'Grupo no WhatsApp criado' },
  { id: 'dados', label: 'Dados e Pix recebidos' },
  { id: 'link', label: 'Link próprio criado' },
  { id: 'audio', label: 'Áudio de boas-vindas enviado' },
  { id: 'aceite', label: 'Termo aceito e sinal pago' },
  { id: 'exemplos', label: 'Roteiro e exemplo enviados' },
] as const

export type Influencer = {
  id: string
  handle: string
  name?: string
  whatsapp?: string
  pix?: string
  niche?: string
  followers?: number
  storyViews?: number
  dailyRate?: number
  link?: string
  source?: string
  referredBy?: string
  status: Status
  checklist?: Record<string, boolean>
  linkRevenueTotal?: number
  linkSignupsTotal?: number
  notes?: string
  announcedLevel?: Level
  manualLevel?: Level
  founder?: boolean
  lastContact?: string
  referralPaid?: boolean
  createdAt: string
  statusSince?: string
}

export type Post = {
  id: string
  influencerId: string
  date: string
  amount: number
  paidPct: 0 | 50 | 100
  revenue: number | null
  signups: number | null
  depositors?: number | null
  proof: boolean
  campaignId?: string
  commissionPct?: number
  period?: 'dia' | 'semana'
  delivery?: 'ok' | 'late' | 'missed'
  spoke?: boolean
}

export type Movement = {
  id: string
  type: 'in' | 'out'
  category: string
  amount: number
  date: string
  description?: string
  influencerId?: string
}

export type Settings = {
  agency: string
  openingBalance: number
  monthlyGoal: number
  margin: number
  minRoi: number
  idleDays: number
  referralBonus: number
  panelDeposits?: number
  myName?: string
  managerName?: string
  coldDays: number
  restDays: number
  templates: Record<string, string>
  kit: Kit
}

export type Kit = {
  title: string
  intro: string
  steps: string[]
  payment: string
  examples: { label: string; url: string }[]
  terms: string
  contact: string
}

export type Contact = { id: string; influencerId: string; date: string; note: string; outcome: 'respondeu' | 'sem-resposta' | 'aceitou' | 'recusou' }
export type IgProfile = { id: string; handle: string; status: 'ativo' | 'aquecendo' | 'caiu'; dailyLimit: number; approaches: Record<string, number>; notes?: string; createdAt: string }
export type Campaign = { id: string; title: string; status: 'ativa' | 'pausada' | 'encerrada'; hook: string; script: string; dos: string; donts: string; examples: { label: string; url: string }[]; createdAt: string }
export type Idea = { id: string; text: string; createdAt: string; done: boolean }
export type CommunityPost = { id: string; date: string; type: 'campanha' | 'prova' | 'ranking' | 'parabens' | 'aviso'; text: string; done: boolean }
export type SocialProof = { id: string; influencerId?: string; date: string; image?: string; caption: string; approved: boolean; used: boolean }
export type Priority = 'alta' | 'media' | 'baixa'
export type Todo = { id: string; date: string; time?: string; title: string; kind: 'tarefa' | 'retorno'; influencerId?: string; note?: string; done: boolean; createdAt: string; priority?: Priority; duration?: number; fixed?: boolean; sysKey?: string }
export type DirectRevenue = { id: string; date: string; amount: number; signups?: number; description?: string }
export type RoutineDay = { id: string; done: Record<string, boolean> }

export type Application = { id: string; createdAt: string; data: Partial<Influencer> }

export type Level = 'ouro' | 'prata' | 'nova' | 'risco' | 'bloqueada'

export const OUT_CATEGORIES = ['Mimo', 'Bônus de indicação', 'Ferramentas', 'Contador e impostos', 'Retirada (pró-labore)', 'Outros'] as const
export const DIRECT_CATEGORY = 'Faturamento do meu link'
export const IN_CATEGORIES = [DIRECT_CATEGORY, 'Saque do painel', 'Aporte', 'Outros'] as const
export const INFLUENCER_COST = ['Mimo', 'Bônus de indicação']

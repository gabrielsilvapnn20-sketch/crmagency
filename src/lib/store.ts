import { create } from 'zustand'
import * as be from './backend'
import { emptyCollections, KINDS, type Collections, type Kind } from './backend'
import { influencerStats, type InfluencerStats } from './metrics'
import { todayISO, uid } from './format'
import type { Application, Influencer, Movement, Post, Settings } from './types'

export const DEFAULT_KIT: Settings['kit'] = {
  title: 'Como funciona a parceria',
  intro: 'Que bom ter você com a gente. Aqui está tudo o que você precisa para a sua divulgação.',
  steps: [
    'A gente combina com você os dias de postagem.',
    'Na véspera você recebe o roteiro e um vídeo de exemplo.',
    'No dia, você posta os stories usando o seu link exclusivo.',
    'Depois de postar, manda o link do story no grupo.',
  ],
  payment: 'Pix: metade quando você aceita o termo, metade quando manda o link do story.',
  examples: [],
  terms: 'Ao aceitar, você concorda em postar nos dias combinados usando o seu link exclusivo, sinalizar #publi, enviar o link do story no mesmo dia e devolver o sinal caso a divulgação não aconteça.',
  contact: '',
}

export const DEFAULT_SETTINGS: Settings = {
  agency: 'Minha Agência',
  openingBalance: 0,
  monthlyGoal: 15000,
  margin: 83,
  minRoi: 30,
  idleDays: 7,
  referralBonus: 20,
  coldDays: 21,
  restDays: 4,
  templates: {},
  kit: DEFAULT_KIT,
}

type State = Collections & {
  ready: boolean
  error: string | null
  settings: Settings
  applications: Application[]
  toast: string | null
  load: () => Promise<void>
  notify: (t: string) => void
  put: <K extends Kind>(kind: K, rec: Collections[K][string]) => Promise<void>
  patch: <K extends Kind>(kind: K, id: string, p: Partial<Collections[K][string]>) => Promise<void>
  del: (kind: Kind, id: string) => Promise<void>
  upsertInfluencer: (i: Partial<Influencer> & { handle: string }) => Promise<string>
  patchInfluencer: (id: string, p: Partial<Influencer>) => Promise<void>
  deleteInfluencer: (id: string) => Promise<void>
  addPosts: (ps: Omit<Post, 'id'>[]) => Promise<void>
  patchPost: (id: string, p: Partial<Post>) => Promise<void>
  deletePost: (id: string) => Promise<void>
  addMovement: (m: Omit<Movement, 'id'>) => Promise<void>
  deleteMovement: (id: string) => Promise<void>
  logContact: (influencerId: string, note: string, outcome: 'respondeu' | 'sem-resposta' | 'aceitou' | 'recusou') => Promise<void>
  saveSettings: (s: Partial<Settings>) => Promise<void>
  refreshApplications: () => Promise<void>
  approveApplication: (a: Application) => Promise<string>
  dismissApplication: (id: string) => Promise<void>
  exportData: () => string
  importData: (json: string) => Promise<void>
  mergeData: (json: string) => Promise<{ influencers: number; posts: number; movements: number }>
}

export const useStore = create<State>((set, get) => {
  const fail = (e: unknown) => get().notify('Não foi possível salvar: ' + ((e as Error)?.message || 'erro'))
  const put: State['put'] = async (kind, rec) => {
    set({ [kind]: { ...get()[kind], [rec.id]: rec } } as Partial<State>)
    await be.save(kind, rec).catch(fail)
  }
  const patch: State['patch'] = async (kind, id, p) => {
    const cur = get()[kind][id]
    if (!cur) return
    await put(kind, { ...cur, ...p } as never)
  }
  const del: State['del'] = async (kind, id) => {
    const { [id]: _, ...rest } = get()[kind] as Record<string, unknown>
    set({ [kind]: rest } as Partial<State>)
    await be.remove(kind, id).catch(fail)
  }

  return {
    ...emptyCollections(),
    ready: false,
    error: null,
    settings: DEFAULT_SETTINGS,
    applications: [],
    toast: null,
    put,
    patch,
    del,

    load: async () => {
      try {
        const s = await be.loadAll()
        const cols = Object.fromEntries(KINDS.map((k) => [k, { ...(s[k] || {}) }])) as unknown as Collections
        const st = { ...DEFAULT_SETTINGS, ...(s.settings || {}) }
        st.kit = { ...DEFAULT_KIT, ...(s.settings?.kit || {}) }
        const oldDefault = s.settings?.margin === 90
        if (oldDefault) st.margin = 83
        set({ ...cols, settings: st, ready: true, error: null })
        if (oldDefault) be.saveSettings(st).catch(() => {})
        get().refreshApplications()
      } catch (e) {
        set({ ready: true, error: (e as Error).message })
      }
    },

    notify: (t) => {
      set({ toast: t })
      setTimeout(() => get().toast === t && set({ toast: null }), 2600)
    },

    upsertInfluencer: async (data) => {
      const id = data.id || uid()
      const handle = data.handle.startsWith('@') ? data.handle.trim() : '@' + data.handle.trim()
      const defaults = { status: 'respondeu' as const, createdAt: todayISO(), statusSince: todayISO(), lastContact: todayISO(), checklist: {} }
      await put('influencers', { ...defaults, ...get().influencers[id], ...data, handle, id } as Influencer)
      return id
    },

    patchInfluencer: async (id, p) => {
      const cur = get().influencers[id]
      if (!cur) return
      const rec = { ...cur, ...p }
      if (p.status && p.status !== cur.status) rec.statusSince = todayISO()
      if (p.handle && !p.handle.startsWith('@')) rec.handle = '@' + p.handle.trim()
      await put('influencers', rec)
    },

    deleteInfluencer: async (id) => {
      const posts = Object.values(get().posts).filter((p) => p.influencerId === id)
      const contacts = Object.values(get().contacts).filter((c) => c.influencerId === id)
      await del('influencers', id)
      for (const p of posts) await del('posts', p.id)
      for (const c of contacts) await del('contacts', c.id)
    },

    addPosts: async (list) => { for (const p of list) await put('posts', { ...p, id: uid() }) },
    patchPost: (id, p) => patch('posts', id, p),
    deletePost: (id) => del('posts', id),
    addMovement: (m) => put('movements', { ...m, id: uid() }),
    deleteMovement: (id) => del('movements', id),

    logContact: async (influencerId, note, outcome) => {
      await put('contacts', { id: uid(), influencerId, date: todayISO(), note, outcome })
      await get().patchInfluencer(influencerId, { lastContact: todayISO() })
    },

    saveSettings: async (p) => {
      const s = { ...get().settings, ...p }
      set({ settings: s })
      await be.saveSettings(s).catch(fail)
    },

    refreshApplications: async () => set({ applications: await be.listApplications() }),

    approveApplication: async (a) => {
      const existing = Object.values(get().influencers).find((i) => i.handle.toLowerCase() === (a.data.handle || '').toLowerCase())
      const accepted = (a.data as { accepted?: boolean }).accepted
      const { accepted: _a, ...data } = a.data as Partial<Influencer> & { accepted?: boolean }
      const id = await get().upsertInfluencer({
        ...existing,
        ...data,
        id: existing?.id,
        handle: data.handle || '@sem-arroba',
        status: existing && existing.status !== 'respondeu' && existing.status !== 'negociando' ? existing.status : 'onboarding',
        checklist: { ...(existing?.checklist || {}), dados: true, ...(accepted ? { aceite: true } : {}) },
      })
      await be.deleteApplication(a.id)
      set({ applications: get().applications.filter((x) => x.id !== a.id) })
      return id
    },

    dismissApplication: async (id) => {
      await be.deleteApplication(id)
      set({ applications: get().applications.filter((x) => x.id !== id) })
    },

    exportData: () => {
      const s = get()
      return JSON.stringify({ version: 3, exportedAt: new Date().toISOString(), ...Object.fromEntries(KINDS.map((k) => [k, s[k]])), settings: s.settings }, null, 1)
    },

    mergeData: async (json) => {
      const d = JSON.parse(json)
      if (!d || typeof d !== 'object') throw new Error('Arquivo inválido')
      const key = (x?: string) => (x || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9]/g, '')
      const idMap: Record<string, string> = {}
      let ni = 0, np = 0, nm = 0
      for (const inc of Object.values(d.influencers || {}) as Influencer[]) {
        const found = Object.values(get().influencers).find((i) => key(i.handle) === key(inc.handle) || (!!inc.name && !!i.name && key(i.name) === key(inc.name)))
        if (found) {
          idMap[inc.id] = found.id
          const fill: Partial<Influencer> = {}
          for (const [k, v] of Object.entries(inc)) if (k !== 'id' && v != null && (found as Record<string, unknown>)[k] == null) (fill as Record<string, unknown>)[k] = v
          if (inc.status && found.status !== 'bloqueada') fill.status = inc.status
          await put('influencers', { ...found, ...fill })
        } else {
          const id = uid(); idMap[inc.id] = id; ni++
          await put('influencers', { ...inc, id })
        }
      }
      const campMap: Record<string, string> = {}
      for (const c of Object.values(d.campaigns || {}) as Collections['campaigns'][string][]) {
        const found = Object.values(get().campaigns).find((x) => x.title.toLowerCase() === c.title.toLowerCase())
        if (found) campMap[c.id] = found.id
        else { const id = uid(); campMap[c.id] = id; await put('campaigns', { ...c, id }) }
      }
      // replaceFor: para essas parceiras, as rodadas do arquivo são a lista completa e substituem as que existem
      const handleKey = (h: string) => Object.values(get().influencers).find((i) => key(i.handle) === key(h) || key(i.name) === key(h))?.id
      for (const h of (d.replaceFor || []) as string[]) {
        const id = handleKey(h)
        if (!id) continue
        for (const p of Object.values(get().posts).filter((x) => x.influencerId === id)) await del('posts', p.id)
      }
      // removeInfluencers: contas repetidas (ex.: segunda conta da mesma pessoa)
      for (const h of (d.removeInfluencers || []) as string[]) {
        const id = handleKey(h)
        if (id) await get().deleteInfluencer(id)
      }
      // influencerUpdates: sobrescreve campos da parceira (ex.: totais do painel)
      for (const u of (d.influencerUpdates || []) as { handle: string; set: Partial<Influencer> }[]) {
        const id = handleKey(u.handle)
        if (id) await put('influencers', { ...get().influencers[id], ...u.set, id })
      }
      // Importar o mesmo arquivo de novo não duplica: a rodada igual (parceira, data, valor, período) é atualizada
      const used = new Set<string>()
      for (const p of Object.values(d.posts || {}) as Post[]) {
        const influencerId = idMap[p.influencerId] || p.influencerId
        if (!get().influencers[influencerId]) continue
        const campaignId = p.campaignId ? campMap[p.campaignId] || p.campaignId : undefined
        const same = Object.values(get().posts).find((x) => !used.has(x.id) && x.influencerId === influencerId && x.date === p.date && x.amount === p.amount && (x.period || 'dia') === (p.period || 'dia'))
        if (same) {
          used.add(same.id)
          const upd: Partial<Post> = {}
          for (const [k, v] of Object.entries(p)) if (k !== 'id' && k !== 'influencerId' && k !== 'campaignId' && v != null) (upd as Record<string, unknown>)[k] = v
          await put('posts', { ...same, ...upd, campaignId: same.campaignId || campaignId })
        } else {
          const id = uid(); used.add(id)
          await put('posts', { ...p, id, influencerId, campaignId }); np++
        }
      }
      for (const m of Object.values(d.movements || {}) as Movement[]) {
        await put('movements', { ...m, id: uid(), influencerId: m.influencerId ? idMap[m.influencerId] || m.influencerId : undefined }); nm++
      }
      for (const x of Object.values(d.direct || {}) as Collections['direct'][string][]) await put('direct', { ...x, id: uid() })
      // Atualizações: completa o resultado da rodada mais recente de uma parceira (ex.: depósitos que chegaram depois)
      for (const u of (d.postUpdates || []) as { handle: string; date?: string; period?: string; campaign?: string; set: Partial<Post> }[]) {
        const inf = Object.values(get().influencers).find((i) => key(i.handle) === key(u.handle) || key(i.name) === key(u.handle))
        if (!inf) continue
        const camp = u.campaign ? Object.values(get().campaigns).find((c) => c.title.toLowerCase() === u.campaign!.toLowerCase())?.id : undefined
        const target = Object.values(get().posts)
          .filter((p) => p.influencerId === inf.id && (!u.date || p.date === u.date) && (!u.period || (p.period || 'dia') === u.period) && (!u.campaign || p.campaignId === camp))
          .sort((x, y) => (x.date < y.date ? 1 : -1))[0]
        if (target) { await put('posts', { ...target, ...u.set, proof: true }); np++ }
      }
      return { influencers: ni, posts: np, movements: nm }
    },

    importData: async (json) => {
      const d = JSON.parse(json)
      if (!d || typeof d !== 'object' || !d.influencers) throw new Error('Arquivo inválido')
      const cols = Object.fromEntries(KINDS.map((k) => [k, d[k] || {}])) as unknown as Collections
      const settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}), kit: { ...DEFAULT_KIT, ...(d.settings?.kit || {}) } }
      await be.replaceAll({ ...cols, settings })
      set({ ...cols, settings })
    },
  }
})

/* Estatísticas derivadas, recalculadas só quando os dados mudam */
let memo: { key: unknown[]; value: Record<string, InfluencerStats> } | null = null
export function useAllStats() {
  const influencers = useStore((s) => s.influencers)
  const posts = useStore((s) => s.posts)
  const movements = useStore((s) => s.movements)
  const settings = useStore((s) => s.settings)
  const key = [influencers, posts, movements, settings]
  if (!memo || memo.key.some((k, i) => k !== key[i])) {
    const ps = Object.values(posts)
    const mv = Object.values(movements)
    const value: Record<string, InfluencerStats> = {}
    for (const i of Object.values(influencers)) value[i.id] = influencerStats(i, ps, mv, settings)
    memo = { key, value }
  }
  return memo.value
}

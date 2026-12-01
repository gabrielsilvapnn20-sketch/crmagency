import { create } from 'zustand'
import * as be from './backend'
import { influencerStats, type InfluencerStats } from './metrics'
import { todayISO, uid } from './format'
import type { Application, Influencer, Movement, Post, Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  agency: 'Minha Agência',
  openingBalance: 0,
  monthlyGoal: 15000,
  margin: 90,
  minRoi: 30,
  idleDays: 7,
  referralBonus: 20,
  templates: {},
}

type State = {
  ready: boolean
  error: string | null
  influencers: Record<string, Influencer>
  posts: Record<string, Post>
  movements: Record<string, Movement>
  settings: Settings
  applications: Application[]
  toast: string | null
  load: () => Promise<void>
  notify: (t: string) => void
  upsertInfluencer: (i: Partial<Influencer> & { handle: string }) => Promise<string>
  patchInfluencer: (id: string, p: Partial<Influencer>) => Promise<void>
  deleteInfluencer: (id: string) => Promise<void>
  addPosts: (ps: Omit<Post, 'id'>[]) => Promise<void>
  patchPost: (id: string, p: Partial<Post>) => Promise<void>
  deletePost: (id: string) => Promise<void>
  addMovement: (m: Omit<Movement, 'id'>) => Promise<void>
  deleteMovement: (id: string) => Promise<void>
  saveSettings: (s: Partial<Settings>) => Promise<void>
  refreshApplications: () => Promise<void>
  approveApplication: (a: Application) => Promise<string>
  dismissApplication: (id: string) => Promise<void>
  exportData: () => string
  importData: (json: string) => Promise<void>
}

const handleErr = (get: () => State) => (e: unknown) => get().notify('Não foi possível salvar: ' + ((e as Error)?.message || 'erro'))

export const useStore = create<State>((set, get) => ({
  ready: false,
  error: null,
  influencers: {},
  posts: {},
  movements: {},
  settings: DEFAULT_SETTINGS,
  applications: [],
  toast: null,

  load: async () => {
    try {
      const s = await be.loadAll()
      set({ influencers: { ...s.influencers }, posts: { ...s.posts }, movements: { ...s.movements }, settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) }, ready: true, error: null })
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
    const defaults = { status: 'respondeu' as const, createdAt: todayISO(), statusSince: todayISO(), checklist: {} }
    const rec = { ...defaults, ...get().influencers[id], ...data, handle, id } as Influencer
    set({ influencers: { ...get().influencers, [id]: rec } })
    await be.save('influencers', rec).catch(handleErr(get))
    return id
  },

  patchInfluencer: async (id, p) => {
    const cur = get().influencers[id]
    if (!cur) return
    const rec = { ...cur, ...p }
    if (p.status && p.status !== cur.status) rec.statusSince = todayISO()
    if (p.handle && !p.handle.startsWith('@')) rec.handle = '@' + p.handle.trim()
    set({ influencers: { ...get().influencers, [id]: rec } })
    await be.save('influencers', rec).catch(handleErr(get))
  },

  deleteInfluencer: async (id) => {
    const { [id]: _, ...rest } = get().influencers
    const posts = Object.values(get().posts).filter((p) => p.influencerId === id)
    const ps = { ...get().posts }
    posts.forEach((p) => delete ps[p.id])
    set({ influencers: rest, posts: ps })
    await be.remove('influencers', id).catch(handleErr(get))
    for (const p of posts) await be.remove('posts', p.id).catch(handleErr(get))
  },

  addPosts: async (list) => {
    const recs = list.map((p) => ({ ...p, id: uid() }))
    const ps = { ...get().posts }
    recs.forEach((r) => (ps[r.id] = r))
    set({ posts: ps })
    for (const r of recs) await be.save('posts', r).catch(handleErr(get))
  },

  patchPost: async (id, p) => {
    const cur = get().posts[id]
    if (!cur) return
    const rec = { ...cur, ...p }
    set({ posts: { ...get().posts, [id]: rec } })
    await be.save('posts', rec).catch(handleErr(get))
  },

  deletePost: async (id) => {
    const { [id]: _, ...rest } = get().posts
    set({ posts: rest })
    await be.remove('posts', id).catch(handleErr(get))
  },

  addMovement: async (m) => {
    const rec = { ...m, id: uid() }
    set({ movements: { ...get().movements, [rec.id]: rec } })
    await be.save('movements', rec).catch(handleErr(get))
  },

  deleteMovement: async (id) => {
    const { [id]: _, ...rest } = get().movements
    set({ movements: rest })
    await be.remove('movements', id).catch(handleErr(get))
  },

  saveSettings: async (p) => {
    const s = { ...get().settings, ...p }
    set({ settings: s })
    await be.saveSettings(s).catch(handleErr(get))
  },

  refreshApplications: async () => set({ applications: await be.listApplications() }),

  approveApplication: async (a) => {
    const id = await get().upsertInfluencer({ ...a.data, handle: a.data.handle || '@sem-arroba', status: 'onboarding', checklist: { dados: true } })
    await be.deleteApplication(a.id)
    set({ applications: get().applications.filter((x) => x.id !== a.id) })
    return id
  },

  dismissApplication: async (id) => {
    await be.deleteApplication(id)
    set({ applications: get().applications.filter((x) => x.id !== id) })
  },

  exportData: () => {
    const { influencers, posts, movements, settings } = get()
    return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), influencers, posts, movements, settings }, null, 1)
  },

  importData: async (json) => {
    const d = JSON.parse(json)
    if (!d || typeof d !== 'object' || !d.influencers) throw new Error('Arquivo inválido')
    const snap = { influencers: d.influencers || {}, posts: d.posts || {}, movements: d.movements || {}, settings: { ...DEFAULT_SETTINGS, ...(d.settings || {}) } }
    await be.replaceAll(snap)
    set({ ...snap })
  },
}))

/* Estatísticas derivadas, memorizadas por referência das coleções */
let memo: { key: unknown[]; value: Record<string, InfluencerStats> } | null = null
export function useAllStats() {
  const { influencers, posts, movements, settings } = useStore()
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

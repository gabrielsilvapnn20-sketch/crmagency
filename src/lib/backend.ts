import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Application, Campaign, CommunityPost, Contact, DirectRevenue, Todo, Idea, IgProfile, Influencer, Kit, Movement, Post, RoutineDay, Settings, SocialProof } from './types'

export type Collections = {
  influencers: Record<string, Influencer>
  posts: Record<string, Post>
  movements: Record<string, Movement>
  contacts: Record<string, Contact>
  profiles: Record<string, IgProfile>
  campaigns: Record<string, Campaign>
  ideas: Record<string, Idea>
  community: Record<string, CommunityPost>
  proofs: Record<string, SocialProof>
  routine: Record<string, RoutineDay>
  direct: Record<string, DirectRevenue>
  todos: Record<string, Todo>
}
export type Kind = keyof Collections
export type Snapshot = Collections & { settings: Partial<Settings> | null }
export const KINDS: Kind[] = ['influencers', 'posts', 'movements', 'contacts', 'profiles', 'campaigns', 'ideas', 'community', 'proofs', 'routine', 'direct', 'todos']
export const emptyCollections = (): Collections => Object.fromEntries(KINDS.map((k) => [k, {}])) as unknown as Collections

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
function makeClient(): SupabaseClient | null {
  const u = url?.trim(), k = key?.trim()
  try { if (localStorage.getItem('cp-force-local') === '1') return null } catch { /* */ }
  if (!u || !k || !/^https:\/\/.+/.test(u)) return null
  try { return createClient(u, k) } catch (e) { console.error('Supabase mal configurado, usando modo local', e); return null }
}
export const supabase: SupabaseClient | null = makeClient()
export const cloud = !!supabase

const LS = 'cp-data-v2'

function readLocal(): Snapshot {
  try {
    const d = JSON.parse(localStorage.getItem(LS) || 'null')
    if (d) return { ...emptyCollections(), settings: null, ...d }
  } catch { /* vazio */ }
  return { ...emptyCollections(), settings: null }
}
function writeLocal(s: Snapshot) {
  try { localStorage.setItem(LS, JSON.stringify(s)) } catch { /* cheio ou bloqueado */ }
}

let local = cloud ? null : readLocal()

export async function loadAll(): Promise<Snapshot> {
  if (!supabase) return local!
  const snap: Snapshot = { ...emptyCollections(), settings: null }
  let from = 0
  for (;;) {
    const { data, error } = await supabase.from('records').select('kind,id,data').range(from, from + 999)
    if (error) throw error
    for (const r of data) {
      if (r.kind === 'settings') snap.settings = r.data
      else if ((KINDS as string[]).includes(r.kind)) (snap as any)[r.kind][r.id] = r.data
    }
    if (data.length < 1000) break
    from += 1000
  }
  return snap
}

export async function save(kind: Kind, rec: { id: string }) {
  if (!supabase) { (local as any)[kind][rec.id] = rec; writeLocal(local!); return }
  const { error } = await supabase.from('records').upsert({ kind, id: rec.id, data: rec, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function remove(kind: Kind, id: string) {
  if (!supabase) { delete (local as any)[kind][id]; writeLocal(local!); return }
  const { error } = await supabase.from('records').delete().match({ kind, id })
  if (error) throw error
}

export async function saveSettings(s: Settings) {
  if (!supabase) { local!.settings = s; writeLocal(local!); return }
  const { error } = await supabase.from('records').upsert({ kind: 'settings', id: 'main', data: s, updated_at: new Date().toISOString() })
  if (error) throw error
  await supabase.from('kit').upsert({ id: 'main', data: { ...s.kit, agency: s.agency, bonus: s.referralBonus } })
}

export async function loadPublicKit(): Promise<(Kit & { agency?: string; bonus?: number }) | null> {
  if (!supabase) {
    const st = local?.settings as Settings | null
    return st?.kit ? { ...st.kit, agency: st.agency, bonus: st.referralBonus } : null
  }
  const { data } = await supabase.from('kit').select('data').eq('id', 'main').maybeSingle()
  return (data?.data as Kit) || null
}

export async function replaceAll(s: Snapshot) {
  if (!supabase) { local = s; writeLocal(s); return }
  const rows = [
    ...KINDS.flatMap((k) => Object.values(s[k]).map((d: any) => ({ kind: k, id: d.id, data: d }))),
    ...(s.settings ? [{ kind: 'settings', id: 'main', data: s.settings }] : []),
  ]
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from('records').upsert(rows.slice(i, i + 500))
    if (error) throw error
  }
}

export async function listApplications(): Promise<Application[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('applications').select('id,data,created_at').order('created_at', { ascending: false })
  if (error) return []
  return data.map((r) => ({ id: r.id, data: r.data, createdAt: r.created_at }))
}

export async function deleteApplication(id: string) {
  if (supabase) await supabase.from('applications').delete().eq('id', id)
}

export async function submitApplication(data: Partial<Influencer>) {
  if (!supabase) throw new Error('offline')
  const { error } = await supabase.from('applications').insert({ data })
  if (error) throw error
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Application, Influencer, Movement, Post, Settings } from './types'

export type Kind = 'influencers' | 'posts' | 'movements'
export type Snapshot = {
  influencers: Record<string, Influencer>
  posts: Record<string, Post>
  movements: Record<string, Movement>
  settings: Partial<Settings> | null
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const cloud = !!supabase

const KINDS: Kind[] = ['influencers', 'posts', 'movements']
const LS = 'cp-data-v2'

function readLocal(): Snapshot {
  try {
    const d = JSON.parse(localStorage.getItem(LS) || 'null')
    if (d) return { influencers: {}, posts: {}, movements: {}, settings: null, ...d }
  } catch { /* vazio */ }
  return { influencers: {}, posts: {}, movements: {}, settings: null }
}
function writeLocal(s: Snapshot) {
  try { localStorage.setItem(LS, JSON.stringify(s)) } catch { /* cheio ou bloqueado */ }
}

let local = cloud ? null : readLocal()

export async function loadAll(): Promise<Snapshot> {
  if (!supabase) return local!
  const snap: Snapshot = { influencers: {}, posts: {}, movements: {}, settings: null }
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

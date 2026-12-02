import { Check, Copy as CopyIcon, MessageSquareText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { todayISO } from '../lib/format'
import { useStore } from '../lib/store'
import { fillTemplate, FOLDERS, TEMPLATES } from '../lib/templates'
import type { Influencer } from '../lib/types'
import { Button } from './ui'

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy'); ta.remove(); return ok
  }
}

export function useTemplate() {
  const settings = useStore((s) => s.settings)
  const posts = useStore((s) => s.posts)
  const notify = useStore((s) => s.notify)
  return async (id: string, i?: Influencer) => {
    const base = settings.templates[id] ?? TEMPLATES.find((t) => t.id === id)?.text ?? ''
    const ok = await copyText(fillTemplate(base, i, settings, Object.values(posts), todayISO()))
    notify(ok ? 'Mensagem copiada' : 'Não foi possível copiar')
  }
}

export function MessageMenu({ influencer, size = 'sm' }: { influencer?: Influencer; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const copy = useTemplate()
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    addEventListener('mousedown', h)
    return () => removeEventListener('mousedown', h)
  }, [])
  return (
    <div className="relative" ref={ref}>
      <Button size={size} onClick={() => setOpen(!open)}><MessageSquareText size={15} /> Mensagens</Button>
      {open && (
        <div className="rise absolute right-0 z-40 mt-1 w-72 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-2xl">
          {FOLDERS.map((f) => (
            <div key={f} className="py-1">
              <div className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-faint">{f}</div>
              {TEMPLATES.filter((t) => t.folder === f).map((t) => (
                <button
                  key={t.id}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-[13.5px] hover:bg-raised"
                  onClick={async () => { await copy(t.id, influencer); setDone(t.id); setTimeout(() => { setDone(null); setOpen(false) }, 700) }}
                >
                  {t.label}
                  {done === t.id ? <Check size={14} className="text-money shrink-0" /> : <CopyIcon size={14} className="text-faint shrink-0" />}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Field, Input } from '../components/ui'
import { cloud, submitApplication } from '../lib/backend'
import { num } from '../lib/format'

export default function Signup() {
  const [f, setF] = useState({ name: '', handle: '', whatsapp: '', pix: '', niche: '', followers: '', storyViews: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    try {
      await submitApplication({ name: f.name.trim(), handle: '@' + f.handle.trim().replace(/^@/, ''), whatsapp: f.whatsapp.trim(), pix: f.pix.trim(), niche: f.niche.trim(), followers: num(f.followers) || undefined, storyViews: num(f.storyViews) || undefined })
      setState('done')
    } catch { setState('error') }
  }
  return (
    <div className="min-h-full grid place-items-center p-5 glow">
      <div className="rise w-full max-w-md">
        <div className="flex items-center gap-3 mb-6"><img src="/favicon.svg" alt="" className="size-9" /><div><div className="font-semibold">Cadastro de parceira</div><div className="text-[13px] text-muted">Leva 1 minuto</div></div></div>
        {state === 'done' ? (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center">
            <CheckCircle2 className="mx-auto text-money" size={40} />
            <p className="font-semibold mt-3">Cadastro enviado!</p>
            <p className="text-sm text-muted mt-1">Pode voltar para o WhatsApp, já vamos te chamar.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-surface p-6">
            <Field label="Nome completo"><Input value={f.name} onChange={set('name')} required autoComplete="name" /></Field>
            <Field label="@ do Instagram"><Input value={f.handle} onChange={set('handle')} required placeholder="@seuperfil" autoCapitalize="none" /></Field>
            <Field label="WhatsApp"><Input value={f.whatsapp} onChange={set('whatsapp')} required inputMode="tel" placeholder="(11) 99999-9999" /></Field>
            <Field label="Chave Pix"><Input value={f.pix} onChange={set('pix')} required /></Field>
            <Field label="Nicho" hint="Ex.: moda, fitness, maternidade, humor"><Input value={f.niche} onChange={set('niche')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Seguidores"><Input value={f.followers} onChange={set('followers')} inputMode="numeric" /></Field>
              <Field label="Views por story" hint="Média dos últimos dias"><Input value={f.storyViews} onChange={set('storyViews')} inputMode="numeric" /></Field>
            </div>
            {state === 'error' && <p className="text-[13px] text-danger">{cloud ? 'Não foi possível enviar. Tente de novo.' : 'Formulário indisponível no momento.'}</p>}
            <Button type="submit" variant="primary" disabled={state === 'sending'}>{state === 'sending' ? 'Enviando…' : 'Enviar cadastro'}</Button>
          </form>
        )}
      </div>
    </div>
  )
}

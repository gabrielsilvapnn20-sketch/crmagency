import { CheckCircle2, PlayCircle } from 'lucide-react'
import StorySequence from '../components/StorySequence'
import { useEffect, useState } from 'react'
import { Button, Field, Input } from '../components/ui'
import { cloud, loadPublicKit, submitApplication } from '../lib/backend'
import { num } from '../lib/format'
import { DEFAULT_KIT } from '../lib/store'
import type { Kit } from '../lib/types'

type PublicKit = Kit & { agency?: string; bonus?: number }

function Section({ n, title, children }: { n?: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">{n != null && <span className="grid place-items-center size-6 rounded-full bg-brand text-white text-[12px]">{n}</span>}{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function Signup() {
  const [kit, setKit] = useState<PublicKit | null>(null)
  const [f, setF] = useState({ name: '', handle: '', whatsapp: '', pix: '', niche: '', followers: '', storyViews: '' })
  const [accepted, setAccepted] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  useEffect(() => { loadPublicKit().then((k) => setKit({ ...DEFAULT_KIT, ...(k || {}) })).catch(() => setKit(DEFAULT_KIT)) }, [])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accepted) return
    setState('sending')
    try {
      await submitApplication({ name: f.name.trim(), handle: '@' + f.handle.trim().replace(/^@/, ''), whatsapp: f.whatsapp.trim(), pix: f.pix.trim(), niche: f.niche.trim(), followers: num(f.followers) || undefined, storyViews: num(f.storyViews) || undefined, accepted: true } as never)
      setState('done')
    } catch { setState('error') }
  }
  if (!kit) return <div className="h-full grid place-items-center text-muted text-sm">Carregando…</div>
  const agency = kit.agency || ''

  return (
    <div className="min-h-full glow">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12 grid gap-4">
        <header className="mb-2">
          <div className="flex items-center gap-2.5"><img src="/favicon.svg" alt="" className="size-8" /><span className="font-semibold">{agency}</span></div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-6 leading-tight">{kit.title}</h1>
          <p className="text-muted mt-3 text-[16px] leading-relaxed">{kit.intro}</p>
        </header>

        <Section n={1} title="Como funciona">
          <ol className="grid gap-3">
            {kit.steps.filter(Boolean).map((s, k) => (
              <li key={k} className="flex gap-3 text-[15px] leading-relaxed"><span className="num text-brand font-semibold w-5 shrink-0">{k + 1}.</span>{s}</li>
            ))}
          </ol>
          <div className="mt-4 rounded-xl bg-money/10 border border-money/25 p-3.5 text-[14.5px]"><span className="font-semibold text-money">Pagamento: </span>{kit.payment}</div>
        </Section>

        <Section n={2} title="Como postar">
          <p className="text-[14.5px] text-muted mb-4">No dia combinado são 3 stories, nessa ordem. Fale do seu jeito: quem fala na câmera traz mais resultado.</p>
          <StorySequence />
          <p className="text-[14px] mt-4 rounded-xl bg-raised/70 p-3.5"><span className="font-medium">Depois de postar:</span> <span className="text-muted">mande o link do story no grupo (compartilhar → copiar link). Coloque #publi e nunca prometa ganho.</span></p>
        </Section>

        {kit.examples.length > 0 && (
          <Section n={3} title="Exemplos reais">
            <p className="text-[14.5px] text-muted mb-3">Stories de parceiras que deram resultado. Use como referência, não precisa copiar.</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {kit.examples.map((e, k) => /\.(mp4|webm|mov)(\?|$)/i.test(e.url)
                ? <video key={k} src={e.url} controls playsInline className="w-full rounded-xl bg-black aspect-[9/16] object-cover" />
                : <a key={k} href={e.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-line p-3.5 hover:border-brand/60 hover:bg-brand/5"><PlayCircle className="text-brand shrink-0" size={26} /><span className="font-medium">{e.label}</span></a>)}
            </div>
          </Section>
        )}

        <Section n={kit.examples.length ? 4 : 3} title="Seu cadastro e o termo">
          {state === 'done' ? (
            <div className="text-center py-6"><CheckCircle2 className="mx-auto text-money" size={44} /><p className="font-semibold mt-3 text-lg">Tudo certo!</p><p className="text-muted mt-1">Pode voltar para o WhatsApp que já vamos te chamar.</p></div>
          ) : (
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Nome completo"><Input value={f.name} onChange={set('name')} required autoComplete="name" /></Field>
                <Field label="@ do Instagram"><Input value={f.handle} onChange={set('handle')} required placeholder="@seuperfil" autoCapitalize="none" /></Field>
                <Field label="WhatsApp"><Input value={f.whatsapp} onChange={set('whatsapp')} required inputMode="tel" placeholder="(11) 99999-9999" /></Field>
                <Field label="Chave Pix"><Input value={f.pix} onChange={set('pix')} required /></Field>
                <Field label="Nicho" hint="moda, fitness, maternidade, humor…"><Input value={f.niche} onChange={set('niche')} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Seguidores"><Input value={f.followers} onChange={set('followers')} inputMode="numeric" /></Field>
                  <Field label="Views/story"><Input value={f.storyViews} onChange={set('storyViews')} inputMode="numeric" /></Field>
                </div>
              </div>
              <div className="rounded-xl border border-line bg-bg/60 p-4 text-[14px] leading-relaxed text-muted whitespace-pre-line">{kit.terms}</div>
              <label className="flex items-start gap-3 text-[14.5px] cursor-pointer"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="size-5 mt-0.5 accent-[rgb(var(--brand))]" required />Li e aceito os termos da parceria.</label>
              {state === 'error' && <p className="text-[13px] text-danger">{cloud ? 'Não foi possível enviar. Tente de novo.' : 'Cadastro indisponível no momento. Avise pelo WhatsApp.'}</p>}
              <Button type="submit" variant="primary" className="h-11 text-[15px]" disabled={state === 'sending' || !accepted}>{state === 'sending' ? 'Enviando…' : 'Aceitar e enviar cadastro'}</Button>
            </form>
          )}
        </Section>
        {kit.contact && <p className="text-center text-[13px] text-muted mt-2">Dúvidas? {kit.contact}</p>}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Button, Field, Input } from '../components/ui'
import { supabase } from '../lib/backend'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    const r = mode === 'in' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password })
    setBusy(false)
    if (r.error) setMsg(r.error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : r.error.message)
    else if (mode === 'up' && !r.data.session) setMsg('Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre.')
  }
  return (
    <div className="min-h-full grid place-items-center p-6 glow">
      <div className="rise w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8"><img src="/favicon.svg" alt="" className="size-9" /><div><div className="font-semibold">Central das Parceiras</div><div className="text-[13px] text-muted">{mode === 'in' ? 'Entre para continuar' : 'Crie seu acesso'}</div></div></div>
        <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-line bg-surface p-6">
          <Field label="E-mail"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
          <Field label="Senha"><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></Field>
          {msg && <p className="text-[13px] text-warn">{msg}</p>}
          <Button type="submit" variant="primary" disabled={busy}>{mode === 'in' ? 'Entrar' : 'Criar conta'}</Button>
          <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')} className="text-[13px] text-muted hover:text-fg">{mode === 'in' ? 'Primeiro acesso? Criar conta' : 'Já tenho conta'}</button>
          <button type="button" onClick={() => { try { localStorage.setItem('cp-force-local', '1') } catch { /* */ } location.reload() }} className="text-[12.5px] text-faint hover:text-fg">Nuvem fora do ar? Usar só neste navegador</button>
        </form>
      </div>
    </div>
  )
}

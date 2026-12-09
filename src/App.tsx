import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { supabase } from './lib/backend'
import { useStore } from './lib/store'
import Dashboard from './pages/Dashboard'
import Finance from './pages/Finance'
import Influencers from './pages/Influencers'
import Login from './pages/Login'
import Pipeline from './pages/Pipeline'
import Profile from './pages/Profile'
import Rounds from './pages/Rounds'
import SettingsPage from './pages/Settings'
import Signup from './pages/Signup'
import Cola from './pages/Cola'
import Agenda from './pages/Agenda'
import MyDay from './pages/MyDay'
import Content from './pages/Content'
import Network from './pages/Network'
import Prospecting from './pages/Prospecting'

function Loader({ text = 'Carregando…' }: { text?: string }) {
  return <div className="h-full grid place-items-center text-muted text-sm">{text}</div>
}

function Private() {
  const { ready, error, load } = useStore()
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) { load(); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [load])

  useEffect(() => { if (supabase && session) load() }, [session, load])

  if (supabase && session === undefined) return <Loader />
  if (supabase && !session) return <Login />
  if (!ready) return <Loader />
  if (error) return (
    <div className="h-full grid place-items-center p-6 text-center">
      <div className="max-w-md">
        <p className="font-semibold">Não consegui falar com o banco de dados na nuvem</p>
        <p className="text-sm text-muted mt-2">{error}. Se o projeto do Supabase foi pausado, entre no supabase.com e clique em Restore. Enquanto isso, dá para usar só neste navegador.</p>
        <div className="flex justify-center gap-2 mt-4">
          <button onClick={() => location.reload()} className="rounded-lg border border-line px-3 h-9 text-sm">Tentar de novo</button>
          <button onClick={() => { try { localStorage.setItem('cp-force-local', '1') } catch { /* */ } location.reload() }} className="rounded-lg bg-brand text-white px-3 h-9 text-sm">Usar só neste navegador</button>
        </div>
      </div>
    </div>
  )
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="parceiras" element={<Influencers />} />
        <Route path="parceiras/:id" element={<Profile />} />
        <Route path="funil" element={<Pipeline />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="meu-dia" element={<MyDay />} />
        <Route path="rede" element={<Network />} />
        <Route path="conteudo" element={<Content />} />
        <Route path="prospeccao" element={<Prospecting />} />
        <Route path="rodadas" element={<Rounds />} />
        <Route path="financeiro" element={<Finance />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/cadastro" element={<Signup />} />
        <Route path="/kit" element={<Signup />} />
        <Route path="/cola" element={<Cola />} />
        <Route path="/*" element={<Private />} />
      </Routes>
    </BrowserRouter>
  )
}

import clsx from 'clsx'
import { Cloud, HardDrive, KanbanSquare, LayoutDashboard, LogOut, Megaphone, Moon, Plus, Settings, Sun, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { cloud, supabase } from '../lib/backend'
import { useStore } from '../lib/store'
import { MovementModal, NewInfluencerModal, NewRoundModal } from './Forms'
import { Button } from './ui'

type UI = { modal: null | 'influencer' | 'round' | 'movement'; roundFor?: string; open: (m: UI['modal'], roundFor?: string) => void; close: () => void }
export const useUI = create<UI>((set) => ({ modal: null, open: (modal, roundFor) => set({ modal, roundFor }), close: () => set({ modal: null, roundFor: undefined }) }))

const NAV = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/parceiras', label: 'Parceiras', icon: Users },
  { to: '/funil', label: 'Funil', icon: KanbanSquare },
  { to: '/rodadas', label: 'Rodadas', icon: Megaphone },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]

function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const d = !dark
    document.documentElement.classList.toggle('dark', d)
    try { localStorage.setItem('cp-theme', d ? 'dark' : 'light') } catch { /* sem storage */ }
    setDark(d)
  }
  return (
    <button onClick={toggle} className="grid place-items-center size-8 rounded-lg text-muted hover:text-fg hover:bg-raised" aria-label="Alternar tema">
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}

export default function Layout() {
  const { settings, toast, applications } = useStore()
  const ui = useUI()
  const nav = useNavigate()
  return (
    <div className="min-h-full lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="hidden lg:flex flex-col border-r border-line bg-surface/60 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 h-16">
          <img src="/favicon.svg" alt="" className="size-7" />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold tracking-tight truncate">{settings.agency}</div>
            <div className="text-[11.5px] text-muted">Central das Parceiras</div>
          </div>
        </div>
        <div className="px-3">
          <Button variant="primary" className="w-full" onClick={() => ui.open('round')}><Plus size={16} /> Nova rodada</Button>
        </div>
        <nav className="flex flex-col gap-0.5 p-3 mt-2">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 h-9 text-[14px] font-medium transition-colors', isActive ? 'bg-brand/10 text-fg' : 'text-muted hover:text-fg hover:bg-raised')}>
              {({ isActive }) => (<><Icon size={17} className={isActive ? 'text-brand' : ''} />{label}{to === '/parceiras' && applications.length > 0 && <span className="ml-auto rounded-full bg-brand px-1.5 text-[11px] text-white num">{applications.length}</span>}</>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto p-3 flex items-center justify-between border-t border-line">
          <span className="flex items-center gap-2 text-[12px] text-muted px-2">
            {cloud ? <Cloud size={14} className="text-money" /> : <HardDrive size={14} className="text-warn" />}
            {cloud ? 'Sincronizado' : 'Só neste navegador'}
          </span>
          <div className="flex">
            <ThemeToggle />
            {supabase && <button onClick={() => supabase!.auth.signOut()} className="grid place-items-center size-8 rounded-lg text-muted hover:text-fg hover:bg-raised" aria-label="Sair"><LogOut size={16} /></button>}
          </div>
        </div>
      </aside>

      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 h-14 border-b border-line bg-bg/85 backdrop-blur">
        <div className="flex items-center gap-2"><img src="/favicon.svg" alt="" className="size-6" /><span className="font-semibold text-[15px]">{settings.agency}</span></div>
        <div className="flex items-center gap-1"><ThemeToggle /><Button size="sm" variant="primary" onClick={() => ui.open('round')}><Plus size={15} /> Rodada</Button></div>
      </header>

      <main className="min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-28 lg:pb-10 max-w-[1320px] w-full mx-auto">
        <Outlet />
      </main>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-6 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium', isActive ? 'text-brand' : 'text-muted')}>
            <Icon size={19} />{label}
          </NavLink>
        ))}
      </nav>

      <NewInfluencerModal open={ui.modal === 'influencer'} onClose={ui.close} onCreated={(id) => nav('/parceiras/' + id)} />
      <NewRoundModal key={ui.roundFor || 'any'} open={ui.modal === 'round'} onClose={ui.close} influencerId={ui.roundFor} />
      <MovementModal open={ui.modal === 'movement'} onClose={ui.close} />

      {toast && (
        <div className="rise fixed z-[60] left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 rounded-xl bg-fg text-bg px-4 py-2.5 text-sm font-medium shadow-xl">{toast}</div>
      )}
    </div>
  )
}

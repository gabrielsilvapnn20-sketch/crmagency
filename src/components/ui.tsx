import clsx from 'clsx'
import { X } from 'lucide-react'
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { initials } from '../lib/format'
import type { Level, Status } from '../lib/types'
import { STATUSES } from '../lib/types'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' }
export function Button({ variant = 'secondary', size = 'md', className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
        size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-sm',
        variant === 'primary' && 'bg-brand text-brand-fg hover:bg-brand/90 shadow-[0_0_0_1px_rgb(var(--brand)),0_6px_20px_-6px_rgb(var(--brand)/0.6)]',
        variant === 'secondary' && 'bg-surface border border-line text-fg hover:bg-raised',
        variant === 'ghost' && 'text-muted hover:text-fg hover:bg-raised',
        variant === 'danger' && 'text-danger hover:bg-danger/10 border border-transparent hover:border-danger/30',
        className,
      )}
    />
  )
}

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={clsx('rounded-2xl border border-line bg-surface shadow-card', className)}>{children}</div>
}

export function CardHeader({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
        {sub && <p className="text-[13px] text-muted mt-0.5">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

const inputCls = 'h-9 rounded-lg border border-line bg-bg/60 px-3 text-sm text-fg placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-brand/50 focus:border-brand/60 transition'
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={clsx(inputCls, !/(^|\s)w-/.test(className || '') && 'w-full', className)} />
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={clsx(inputCls, 'pr-8', !/(^|\s)w-/.test(className || '') && 'w-full', className)} />
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...p} className={clsx(inputCls, 'w-full h-auto py-2 leading-relaxed', className)} />
)

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx('flex flex-col gap-1.5', className)}>
      <span className="text-[12.5px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-faint">{hint}</span>}
    </label>
  )
}

const tones = {
  neutral: 'bg-raised text-muted border-line',
  brand: 'bg-brand/10 text-brand border-brand/25',
  money: 'bg-money/10 text-money border-money/25',
  warn: 'bg-warn/10 text-warn border-warn/25',
  danger: 'bg-danger/10 text-danger border-danger/25',
  gold: 'bg-gold/10 text-gold border-gold/30',
  silver: 'bg-silver/10 text-silver border-silver/30',
}
export type Tone = keyof typeof tones
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[12px] font-medium whitespace-nowrap', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export const LEVELS: Record<Level, { label: string; tone: Tone }> = {
  ouro: { label: 'Ouro', tone: 'gold' },
  prata: { label: 'Prata', tone: 'silver' },
  nova: { label: 'Nova', tone: 'brand' },
  risco: { label: 'Em risco', tone: 'danger' },
  bloqueada: { label: 'Bloqueada', tone: 'neutral' },
}
export const LevelBadge = ({ level }: { level: Level }) => <Badge tone={LEVELS[level].tone} dot>{LEVELS[level].label}</Badge>

const statusTone: Record<Status, Tone> = { respondeu: 'neutral', negociando: 'warn', onboarding: 'brand', ativa: 'money', pausada: 'silver', bloqueada: 'danger' }
export const StatusBadge = ({ status }: { status: Status }) => <Badge tone={statusTone[status]}>{STATUSES.find((s) => s.id === status)?.label}</Badge>

const hues = [262, 330, 200, 160, 25, 290, 215, 345]
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const h = hues[[...name].reduce((t, c) => t + c.charCodeAt(0), 0) % hues.length]
  return (
    <span
      className="inline-grid place-items-center rounded-full font-semibold text-white shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${h} 80% 62%), hsl(${h + 30} 75% 48%))` }}
    >
      {initials(name)}
    </span>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={clsx('rise w-full rounded-2xl border border-line bg-surface shadow-2xl max-h-[90vh] overflow-auto', wide ? 'max-w-2xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line sticky top-0 bg-surface z-10">
          <h2 className="font-semibold tracking-tight">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-fg rounded-md p-1 hover:bg-raised" aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[] }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-bg/60 p-0.5 overflow-x-auto max-w-full">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={clsx('px-3 h-8 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors', value === o.id ? 'bg-surface text-fg shadow-sm border border-line' : 'text-muted hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-12 px-6">
      {icon && <div className="mb-3 grid place-items-center size-11 rounded-xl bg-brand/10 text-brand">{icon}</div>}
      <p className="font-medium">{title}</p>
      {text && <p className="text-sm text-muted mt-1 max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-muted mt-1">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Delta({ value, suffix = '' }: { value: number | null; suffix?: string }) {
  if (value == null || !isFinite(value)) return null
  return <span className={clsx('num text-[12px] font-medium', value >= 0 ? 'text-money' : 'text-danger')}>{value >= 0 ? '▲' : '▼'} {Math.abs(Math.round(value * 100))}%{suffix}</span>
}

export function Progress({ value, tone = 'brand' }: { value: number; tone?: 'brand' | 'money' }) {
  return (
    <div className="h-2 rounded-full bg-raised overflow-hidden">
      <div className={clsx('h-full rounded-full transition-all', tone === 'brand' ? 'bg-brand' : 'bg-money')} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  )
}

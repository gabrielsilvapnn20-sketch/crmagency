import clsx from 'clsx'
import { Link2, Mic } from 'lucide-react'

const STEPS = [
  { n: 1, title: 'Você falando', text: 'Abra com uma frase forte nos 3 primeiros segundos. Fale como fala com uma amiga.', example: '"Olha o que eu tô jogando essa semana"' },
  { n: 2, title: 'A tela do jogo', text: 'Grave a tela mostrando uma partida rápida e como funciona.', example: '"É de estratégia, você vai pegando o jeito"' },
  { n: 3, title: 'O seu link', text: 'Adesivo de link com o SEU link e uma chamada direta.', example: '"Testa aqui embaixo e me conta"' },
]

function Phone({ n }: { n: number }) {
  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[150px] rounded-[18px] border-[3px] border-fg/80 bg-gradient-to-b from-brand/25 to-brand/5 overflow-hidden">
      <div className="absolute inset-x-2 top-1.5 flex gap-1">{[1, 2, 3].map((k) => <span key={k} className={clsx('h-[3px] flex-1 rounded-full', k <= n ? 'bg-fg/80' : 'bg-fg/25')} />)}</div>
      {n === 1 && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="grid place-items-center">
            <div className="size-14 rounded-full bg-gradient-to-br from-[#f6c7a8] to-[#d99a77]" />
            <div className="-mt-1 h-10 w-20 rounded-t-[40px] bg-brand/80" />
          </div>
          <span className="absolute bottom-4 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[9px] font-medium text-white"><Mic size={10} />falando</span>
        </div>
      )}
      {n === 2 && (
        <div className="absolute inset-x-3 top-8 bottom-5 rounded-lg bg-surface/90 border border-line p-1.5 grid grid-cols-4 gap-1 content-start">
          {Array.from({ length: 16 }, (_, k) => <span key={k} className={clsx('aspect-square rounded', [1, 6, 11, 12].includes(k) ? 'bg-brand' : [3, 9].includes(k) ? 'bg-money' : 'bg-raised')} />)}
          <span className="col-span-4 mt-1 h-3 rounded bg-brand/60" />
        </div>
      )}
      {n === 3 && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-white px-1.5 py-1 text-[9px] font-bold text-[#3b5bdb] shadow-lg"><Link2 size={10} />TESTA AQUI</span>
          <span className="absolute top-[24%] whitespace-nowrap text-[9px] font-semibold text-fg">o link tá aqui 👇</span>
        </div>
      )}
    </div>
  )
}

export default function StorySequence({ compact }: { compact?: boolean }) {
  return (
    <div className={clsx('grid gap-4', compact ? 'grid-cols-3' : 'sm:grid-cols-3')}>
      {STEPS.map((s) => (
        <div key={s.n} className={clsx('flex gap-3', !compact && 'sm:flex-col')}>
          <div className={clsx('shrink-0', compact ? 'w-full' : 'w-[96px] sm:w-full')}><Phone n={s.n} /></div>
          <div className={clsx(compact && 'hidden')}>
            <div className="flex items-center gap-2 mt-1"><span className="grid place-items-center size-5 rounded-full bg-brand text-white text-[11px] font-semibold">{s.n}</span><span className="font-semibold">{s.title}</span></div>
            <p className="text-[14px] text-muted mt-1.5 leading-relaxed">{s.text}</p>
            <p className="text-[13.5px] mt-1.5 italic">{s.example}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export { STEPS }

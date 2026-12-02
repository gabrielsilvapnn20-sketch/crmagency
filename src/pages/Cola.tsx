import { useEffect, useState } from 'react'
import { STEPS } from '../components/StorySequence'
import { loadPublicKit } from '../lib/backend'
import { Link2, Mic } from 'lucide-react'

/** Imagem "cola" 9:16 para mandar no grupo: abra no celular e tire print. */
export default function Cola() {
  const [agency, setAgency] = useState('')
  useEffect(() => { loadPublicKit().then((k) => setAgency((k as { agency?: string } | null)?.agency || '')).catch(() => {}) }, [])
  const art = [
    <div key={1} className="relative size-full grid place-items-center"><div className="grid place-items-center"><div className="size-[64px] rounded-full bg-gradient-to-br from-[#f6c7a8] to-[#d99a77]" /><div className="-mt-2 h-12 w-24 rounded-t-[50px] bg-[#8062ff]" /></div><span className="absolute bottom-5 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white"><Mic size={12} />falando</span></div>,
    <div key={2} className="absolute inset-x-4 top-10 bottom-6 rounded-xl bg-[#17171f] border border-white/10 p-2 grid grid-cols-4 gap-1.5 content-start">{Array.from({ length: 16 }, (_, k) => <span key={k} className={`aspect-square rounded-md ${[1, 6, 11, 12].includes(k) ? 'bg-[#8062ff]' : [3, 9].includes(k) ? 'bg-[#34d371]' : 'bg-white/10'}`} />)}<span className="col-span-4 mt-2 h-5 rounded-md bg-[#8062ff]/70" /></div>,
    <div key={3} className="relative size-full grid place-items-center"><span className="absolute top-[28%] text-[13px] font-semibold text-white">o link tá aqui 👇</span><span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3 py-2 text-[13px] font-bold text-[#3b5bdb] shadow-xl"><Link2 size={14} />TESTA AQUI</span></div>,
  ]
  return (
    <div className="min-h-full grid place-items-center bg-[#0b0b10] p-0 sm:p-6">
      <div id="cola" className="relative w-[1080px] max-w-full aspect-[9/16] overflow-hidden bg-[#0b0b10] text-white" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(900px 600px at 10% 0%, rgba(128,98,255,.35), transparent 70%), radial-gradient(700px 500px at 100% 100%, rgba(52,211,113,.15), transparent 70%)' }} />
        <div className="relative h-full flex flex-col px-[7%] py-[7%]" style={{ fontSize: 'min(2.6vw, 28px)' }}>
          <div className="flex items-center gap-3 opacity-80"><img src="/favicon.svg" alt="" className="w-[1.6em]" /><span className="font-semibold tracking-tight">{agency}</span></div>
          <h1 className="mt-[5%] font-semibold tracking-tight leading-[1.05]" style={{ fontSize: '2.9em' }}>Seus stories<br />de hoje</h1>
          <p className="mt-[2%] text-white/70" style={{ fontSize: '1.15em' }}>3 stories, nessa ordem. Fale do seu jeito.</p>
          <div className="mt-[6%] flex flex-col justify-center gap-[3.5%] flex-1">
            {STEPS.map((s, k) => (
              <div key={s.n} className="grid grid-cols-[23%_1fr] gap-[5%] items-center">
                <div className="relative aspect-[9/16] rounded-[1em] border-[0.18em] border-white/85 overflow-hidden" style={{ background: 'linear-gradient(180deg, rgba(128,98,255,.45), rgba(128,98,255,.08))' }}>
                  <div className="absolute inset-x-[6%] top-[3%] flex gap-[3%]">{[1, 2, 3].map((j) => <span key={j} className={`h-[0.18em] flex-1 rounded-full ${j <= s.n ? 'bg-white' : 'bg-white/30'}`} />)}</div>
                  {art[k]}
                </div>
                <div>
                  <div className="flex items-center gap-[0.5em]"><span className="grid place-items-center rounded-full bg-[#8062ff] font-semibold" style={{ width: '1.5em', height: '1.5em', fontSize: '1em' }}>{s.n}</span><span className="font-semibold" style={{ fontSize: '1.45em' }}>{s.title}</span></div>
                  <p className="mt-[0.5em] text-white/75 leading-snug" style={{ fontSize: '1.05em' }}>{s.text}</p>
                  <p className="mt-[0.5em] italic" style={{ fontSize: '1.05em' }}>{s.example}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-[4%] rounded-[0.8em] border border-white/15 bg-white/5 px-[4%] py-[3%] text-white/85 leading-snug" style={{ fontSize: '1em' }}>
            <b className="text-white">Depois de postar:</b> mande o link do story no grupo (compartilhar → copiar link). Coloque <b className="text-white">#publi</b> e nunca prometa ganho.
          </div>
        </div>
      </div>
    </div>
  )
}

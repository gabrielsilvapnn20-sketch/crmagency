import { postCost } from '../lib/metrics'
import clsx from 'clsx'
import { Check, Copy, ImagePlus, Lightbulb, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { copyText } from '../components/Copy'
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Segmented, Select, Textarea } from '../components/ui'
import { addDays, brl, shortDate, todayISO, uid } from '../lib/format'
import { weekStart, WEEKDAYS } from '../lib/planner'
import { useAllStats, useStore } from '../lib/store'
import type { Campaign, CommunityPost, SocialProof } from '../lib/types'

export function briefingText(c: Campaign, link?: string) {
  return [
    `ROTEIRO: ${c.title}`,
    c.hook && `\nComo começar:\n${c.hook}`,
    c.script && `\nO que falar:\n${c.script}`,
    c.dos && `\nFaça:\n${c.dos}`,
    c.donts && `\nNão faça:\n${c.donts}`,
    `\nAdesivo de link com o seu link${link ? `: ${link}` : ''}. Coloque #publi e nunca prometa ganho.`,
    c.examples.length ? `\nExemplos:\n${c.examples.map((e) => `${e.label}: ${e.url}`).join('\n')}` : '',
    '\nQuando postar, me manda o link do story aqui no grupo.',
  ].filter(Boolean).join('\n')
}

function CampaignModal({ c, onClose }: { c: Campaign | null; onClose: () => void }) {
  const { put, del } = useStore()
  const [f, setF] = useState<Campaign>(c || { id: uid(), title: '', status: 'ativa', hook: '', script: '', dos: '', donts: '', examples: [], createdAt: todayISO() })
  const [ex, setEx] = useState({ label: '', url: '' })
  const set = (k: keyof Campaign) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  return (
    <Modal open onClose={onClose} title={c ? 'Editar roteiro' : 'Novo roteiro'} wide>
      <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (!f.title.trim()) return; await put('campaigns', f); onClose() }}>
        <div className="grid grid-cols-[minmax(0,1fr)_140px] gap-3">
          <Field label="Nome"><Input autoFocus value={f.title} onChange={set('title')} placeholder="Ex.: Dezembro · jogando no sofá" required /></Field>
          <Field label="Situação"><Select value={f.status} onChange={set('status')}><option value="ativa">Ativo</option><option value="pausada">Pausado</option><option value="encerrada">Encerrado</option></Select></Field>
        </div>
        <Field label="Gancho (como abrir o primeiro story)"><Textarea rows={2} value={f.hook} onChange={set('hook')} placeholder="Ex.: Gente, olha o que eu descobri ontem…" /></Field>
        <Field label="O que falar"><Textarea rows={4} value={f.script} onChange={set('script')} /></Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Faça"><Textarea rows={3} value={f.dos} onChange={set('dos')} placeholder="Falar na câmera, mostrar a tela…" /></Field>
          <Field label="Não faça"><Textarea rows={3} value={f.donts} onChange={set('donts')} placeholder="Prometer ganho, só repostar…" /></Field>
        </div>
        <div>
          <span className="text-[12.5px] font-medium text-muted">Vídeos de exemplo (link do Drive, Instagram ou YouTube)</span>
          <ul className="grid gap-1.5 mt-2">{f.examples.map((x, k) => (
            <li key={k} className="flex items-center gap-2 text-[13.5px] rounded-lg border border-line px-3 py-1.5"><span className="font-medium">{x.label}</span><span className="text-muted truncate flex-1">{x.url}</span><button type="button" onClick={() => setF({ ...f, examples: f.examples.filter((_, j) => j !== k) })} className="text-faint hover:text-danger" aria-label="Remover"><X size={14} /></button></li>
          ))}</ul>
          <div className="flex gap-2 mt-2"><Input value={ex.label} onChange={(e) => setEx({ ...ex, label: e.target.value })} placeholder="Nome (ex.: Exemplo 1)" className="w-40" /><Input value={ex.url} onChange={(e) => setEx({ ...ex, url: e.target.value })} placeholder="https://…" /><Button type="button" onClick={() => { if (!ex.url.trim()) return; setF({ ...f, examples: [...f.examples, { label: ex.label.trim() || `Exemplo ${f.examples.length + 1}`, url: ex.url.trim() }] }); setEx({ label: '', url: '' }) }}>Adicionar</Button></div>
        </div>
        <div className="flex justify-between gap-2">
          {c ? <Button type="button" variant="danger" onClick={async () => { await del('campaigns', c.id); onClose() }}><Trash2 size={15} />Apagar</Button> : <span />}
          <div className="flex gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" variant="primary">Salvar</Button></div>
        </div>
      </form>
    </Modal>
  )
}

function Scripts() {
  const { campaigns, posts, settings, notify } = useStore()
  const [edit, setEdit] = useState<Campaign | null | 'new'>(null)
  const list = Object.values(campaigns).sort((a, b) => (a.status === b.status ? (a.createdAt < b.createdAt ? 1 : -1) : a.status === 'ativa' ? -1 : 1))
  const m = settings.margin / 100
  return (
    <>
      <div className="flex justify-end mb-3"><Button variant="primary" onClick={() => setEdit('new')}><Plus size={16} />Novo roteiro</Button></div>
      {list.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => {
            const ps = Object.values(posts).filter((p) => p.campaignId === c.id)
            const logged = ps.filter((p) => p.revenue != null)
            const cost = logged.reduce((t, p) => t + postCost(p), 0)
            const rev = logged.reduce((t, p) => t + (p.revenue || 0), 0)
            return (
              <Card key={c.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><h3 className="font-semibold truncate">{c.title}</h3><p className="text-[13px] text-muted mt-0.5 line-clamp-2">{c.hook || c.script || 'Sem texto ainda'}</p></div>
                  <Badge tone={c.status === 'ativa' ? 'money' : 'neutral'}>{c.status === 'ativa' ? 'Ativo' : c.status === 'pausada' ? 'Pausado' : 'Encerrado'}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-4 text-[13px]">
                  <div><div className="text-muted">Dias de story</div><div className="num font-semibold">{ps.length}</div></div>
                  <div><div className="text-muted">Faturou</div><div className="num font-semibold">{brl(rev)}</div></div>
                  <div><div className="text-muted">Retorno por R$1</div><div className={clsx('num font-semibold', cost && rev * m < cost && 'text-danger')}>{cost ? `R$ ${(rev / cost).toFixed(2).replace('.', ',')}` : '—'}</div></div>
                </div>
                <div className="flex gap-2 mt-4"><Button size="sm" onClick={() => setEdit(c)}>Editar</Button><Button size="sm" onClick={async () => notify((await copyText(briefingText(c))) ? 'Roteiro copiado' : 'Não foi possível copiar')}><Copy size={14} />Copiar roteiro</Button></div>
              </Card>
            )
          })}
        </div>
      ) : <Card><Empty icon={<Sparkles size={20} />} title="Nenhum roteiro" text="Crie o roteiro de cada campanha: gancho, o que falar e vídeos de exemplo. Cada rodada fica ligada a um roteiro e você descobre qual vende mais." action={<Button variant="primary" onClick={() => setEdit('new')}><Plus size={16} />Criar roteiro</Button>} /></Card>}
      {edit && <CampaignModal c={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  )
}

const TYPES: Record<CommunityPost['type'], { label: string; tone: 'brand' | 'money' | 'gold' | 'warn' | 'neutral' }> = {
  campanha: { label: 'Campanha', tone: 'brand' }, prova: { label: 'Prova social', tone: 'money' }, ranking: { label: 'Ranking', tone: 'gold' }, parabens: { label: 'Parabéns', tone: 'warn' }, aviso: { label: 'Aviso', tone: 'neutral' },
}

function Community() {
  const { community, campaigns, influencers, posts, settings, put, patch, del, notify } = useStore()
  const stats = useAllStats()
  const today = todayISO()
  const [week, setWeek] = useState(weekStart(today))
  const [draft, setDraft] = useState<{ date: string; type: CommunityPost['type']; text: string }>({ date: today, type: 'aviso', text: '' })
  const days = Array.from({ length: 7 }, (_, k) => addDays(week, k))
  const items = Object.values(community).filter((c) => c.date >= week && c.date <= days[6])

  const suggest = async () => {
    const camp = Object.values(campaigns).find((c) => c.status === 'ativa')
    const weekPosts = Object.values(posts).filter((p) => p.date >= addDays(week, -7) && p.date < week && p.revenue != null)
    const byInf: Record<string, number> = {}
    weekPosts.forEach((p) => (byInf[p.influencerId] = (byInf[p.influencerId] || 0) + (p.revenue || 0)))
    const top = Object.entries(byInf).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id], k) => `${k + 1}º ${influencers[id]?.handle}`)
    const ups = Object.values(influencers).filter((i) => { const l = stats[i.id]?.level; return (l === 'ouro' || l === 'prata') && l !== (i.announcedLevel || 'nova') })
    const list: Omit<CommunityPost, 'id'>[] = [
      { date: days[0], type: 'campanha', text: `Campanha da semana${camp ? `: ${camp.title}` : ''}. Quem quer divulgar? Me chama no privado que eu monto os dias. Ouro tem prioridade.`, done: false },
      { date: days[2], type: 'prova', text: 'Olha o resultado dos stories dessa semana! Quem fala na câmera e mostra o jogo é quem mais traz gente.', done: false },
      { date: days[4], type: 'ranking', text: top.length ? `Ranking da semana passada:\n${top.join('\n')}\nParabéns, meninas!` : 'Ranking da semana: lance os resultados para gerar automaticamente.', done: false },
    ]
    if (ups.length) list.push({ date: days[4], type: 'parabens', text: `Destaques da semana: ${ups.map((i) => i.handle).join(', ')}. Resultado consistente e entrega em dia. Obrigado pela parceria.`, done: false })
    for (const p of list) await put('community', { ...p, id: uid() })
    notify('Sugestões da semana criadas')
  }

  return (
    <>
      <Card className="p-4 mb-4">
        <form className="grid sm:grid-cols-[150px_150px_minmax(0,1fr)_auto] gap-3 items-end" onSubmit={async (e) => { e.preventDefault(); if (!draft.text.trim()) return; await put('community', { ...draft, id: uid(), done: false }); setDraft({ ...draft, text: '' }) }}>
          <Field label="Dia"><Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
          <Field label="Tipo"><Select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as CommunityPost['type'] })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label="O que postar na Comunidade"><Input value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} placeholder="Texto do post" /></Field>
          <Button type="submit">Agendar</Button>
        </form>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2"><Button size="sm" onClick={() => setWeek(addDays(week, -7))}>‹</Button><span className="text-[14px] font-medium">{shortDate(week)} – {shortDate(days[6])}</span><Button size="sm" onClick={() => setWeek(addDays(week, 7))}>›</Button></div>
        <Button size="sm" variant="primary" onClick={suggest}><Sparkles size={14} />Sugerir posts da semana</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d, k) => (
          <Card key={d} className={clsx('p-2.5 min-h-[140px]', d === today && 'border-brand/60')}>
            <div className="text-[12px] text-muted px-1">{WEEKDAYS[k]} · {shortDate(d)}</div>
            <div className="grid gap-1.5 mt-2">
              {items.filter((c) => c.date === d).map((c) => (
                <div key={c.id} className={clsx('rounded-lg border border-line p-2 text-[12.5px]', c.done && 'opacity-50')}>
                  <Badge tone={TYPES[c.type].tone}>{TYPES[c.type].label}</Badge>
                  <p className="mt-1.5 whitespace-pre-line line-clamp-5">{c.text}</p>
                  <div className="flex gap-1 mt-1.5">
                    <button onClick={async () => notify((await copyText(c.text)) ? 'Texto copiado' : 'Não foi possível copiar')} className="p-1 rounded text-muted hover:text-fg hover:bg-raised" aria-label="Copiar"><Copy size={13} /></button>
                    <button onClick={() => patch('community', c.id, { done: !c.done })} className={clsx('p-1 rounded hover:bg-raised', c.done ? 'text-money' : 'text-muted hover:text-fg')} aria-label="Postado"><Check size={13} /></button>
                    <button onClick={() => del('community', c.id)} className="p-1 rounded text-faint hover:text-danger hover:bg-danger/10 ml-auto" aria-label="Apagar"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}

async function compress(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 900 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.72)
}

function Proofs() {
  const { proofs, influencers, put, patch, del, notify } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Omit<SocialProof, 'id'>>({ date: todayISO(), caption: '', approved: true, used: false })
  const list = Object.values(proofs).sort((a, b) => (a.date < b.date ? 1 : -1))
  return (
    <>
      <Card className="p-4 mb-4">
        <form className="grid sm:grid-cols-[auto_200px_minmax(0,1fr)_auto] gap-3 items-end" onSubmit={async (e) => { e.preventDefault(); if (!draft.image && !draft.caption.trim()) return; await put('proofs', { ...draft, id: uid() }); setDraft({ date: todayISO(), caption: '', approved: true, used: false }) }}>
          <div>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setDraft({ ...draft, image: await compress(f) }) } catch { notify('Imagem inválida') } e.target.value = '' }} />
            <button type="button" onClick={() => file.current?.click()} className="grid place-items-center size-[72px] rounded-xl border border-dashed border-line text-muted hover:text-fg hover:border-brand overflow-hidden">
              {draft.image ? <img src={draft.image} alt="" className="size-full object-cover" /> : <ImagePlus size={20} />}
            </button>
          </div>
          <Field label="Parceira"><Select value={draft.influencerId || ''} onChange={(e) => setDraft({ ...draft, influencerId: e.target.value || undefined })}><option value="">—</option>{Object.values(influencers).sort((a, b) => a.handle.localeCompare(b.handle)).map((i) => <option key={i.id} value={i.id}>{i.handle}</option>)}</Select></Field>
          <Field label="Legenda / resultado"><Input value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} placeholder="Ex.: 32 jogadores em 1 dia" /></Field>
          <Button type="submit" variant="primary">Guardar</Button>
        </form>
        <p className="text-[12.5px] text-muted mt-3">Guarde os melhores prints e resultados (com autorização da parceira). Toda semana pegue daqui o que postar na Comunidade e nos perfis.</p>
      </Card>
      {list.length ? (
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4 xl:grid-cols-5">
          {list.map((p) => (
            <Card key={p.id} className={clsx('overflow-hidden', p.used && 'opacity-60')}>
              {p.image ? <img src={p.image} alt="" className="aspect-[9/12] w-full object-cover bg-raised" /> : <div className="aspect-[9/12] grid place-items-center bg-raised text-faint text-sm p-4 text-center">{p.caption}</div>}
              <div className="p-3">
                <div className="text-[13px] font-medium truncate">{p.influencerId ? influencers[p.influencerId]?.handle : 'Sem parceira'}</div>
                <div className="text-[12px] text-muted truncate">{p.caption || shortDate(p.date)}</div>
                <div className="flex gap-1 mt-2">
                  <button onClick={() => patch('proofs', p.id, { used: !p.used })} className={clsx('text-[11.5px] rounded px-1.5 py-0.5', p.used ? 'bg-money/10 text-money' : 'bg-raised text-muted hover:text-fg')}>{p.used ? 'Já postei' : 'Marcar postado'}</button>
                  <button onClick={() => del('proofs', p.id)} className="ml-auto p-1 rounded text-faint hover:text-danger" aria-label="Apagar"><Trash2 size={13} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : <Card><Empty icon={<ImagePlus size={20} />} title="Nenhuma prova social guardada" /></Card>}
    </>
  )
}

function Ideas() {
  const { ideas, put, patch, del } = useStore()
  const [text, setText] = useState('')
  const list = Object.values(ideas).sort((a, b) => (a.done === b.done ? (a.createdAt < b.createdAt ? 1 : -1) : a.done ? 1 : -1))
  return (
    <Card>
      <form className="flex gap-2 p-4 border-b border-line" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; await put('ideas', { id: uid(), text: text.trim(), createdAt: todayISO(), done: false }); setText('') }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Teve uma ideia de roteiro, gancho ou ação? Anote aqui e aperte Enter" /><Button type="submit">Anotar</Button>
      </form>
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-4 py-2.5">
              <input type="checkbox" checked={i.done} onChange={() => patch('ideas', i.id, { done: !i.done })} className="size-4 accent-[rgb(var(--brand))]" />
              <span className={clsx('flex-1 text-[14px]', i.done && 'line-through text-muted')}>{i.text}</span>
              <span className="text-[12px] text-faint">{shortDate(i.createdAt)}</span>
              <button onClick={() => del('ideas', i.id)} className="p-1 rounded text-faint hover:text-danger" aria-label="Apagar"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      ) : <Empty icon={<Lightbulb size={20} />} title="Nenhuma ideia anotada" />}
    </Card>
  )
}

export default function Content() {
  const [tab, setTab] = useState<'roteiros' | 'comunidade' | 'provas' | 'ideias'>('roteiros')
  return (
    <div className="rise">
      <PageHeader title="Conteúdo" sub="Roteiros das campanhas, posts da Comunidade, prova social e ideias." />
      <div className="mb-4"><Segmented value={tab} onChange={setTab} options={[{ id: 'roteiros', label: 'Roteiros' }, { id: 'comunidade', label: 'Comunidade' }, { id: 'provas', label: 'Prova social' }, { id: 'ideias', label: 'Ideias' }]} /></div>
      {tab === 'roteiros' && <Scripts />}
      {tab === 'comunidade' && <Community />}
      {tab === 'provas' && <Proofs />}
      {tab === 'ideias' && <Ideas />}
    </div>
  )
}

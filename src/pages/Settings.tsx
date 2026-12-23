import { Cloud, Copy, Download, HardDrive, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { copyText } from '../components/Copy'
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, Textarea } from '../components/ui'
import { cloud } from '../lib/backend'
import { num, todayISO } from '../lib/format'
import { useStore } from '../lib/store'
import { FOLDERS, TEMPLATES } from '../lib/templates'
import { askPermission, chime, getPrefs, setPrefs, show, supported } from '../lib/notify'
import type { Settings } from '../lib/types'

function NumbersForm() {
  const { settings, saveSettings, notify } = useStore()
  const [f, setF] = useState(settings)
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'agency' ? e.target.value : e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveSettings({ agency: String(f.agency).trim() || 'Minha Agência', openingBalance: num(f.openingBalance), monthlyGoal: num(f.monthlyGoal), margin: num(f.margin) || 83, minRoi: num(f.minRoi), idleDays: num(f.idleDays) || 7, referralBonus: num(f.referralBonus), myName: String(f.myName || '').trim() || undefined, managerName: String(f.managerName || '').trim() || undefined, coldDays: num(f.coldDays) || 21, restDays: num(f.restDays) || 4 })
    notify('Ajustes salvos')
  }
  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 px-5 pb-5">
      <Field label="Nome da agência"><Input value={f.agency} onChange={set('agency')} /></Field>
      <Field label="Seu nome" hint="Usado nas mensagens: {meu_nome}"><Input value={f.myName || ''} onChange={set('myName')} /></Field>
      <Field label="Nome do gerente" hint="Usado nas mensagens: {gerente}"><Input value={f.managerName || ''} onChange={set('managerName')} /></Field>
      <Field label="Saldo inicial do caixa (R$)" hint="Quanto tinha na conta quando começou a usar"><Input inputMode="decimal" value={f.openingBalance} onChange={set('openingBalance')} /></Field>
      <Field label="Meta mensal de faturamento (R$)"><Input inputMode="decimal" value={f.monthlyGoal} onChange={set('monthlyGoal')} /></Field>
      <Field label="Quanto do faturamento fica com você (%)" hint="Ex.: 83 se você recebe R$ 83 a cada R$ 100 que o link fatura"><Input inputMode="decimal" value={f.margin} onChange={set('margin')} /></Field>
      <Field label="Lucro mínimo por cachê (%)" hint="Define o teto de cachê de cada parceira"><Input inputMode="decimal" value={f.minRoi} onChange={set('minRoi')} /></Field>
      <Field label="Dias parada para chamar de novo"><Input inputMode="numeric" value={f.idleDays} onChange={set('idleDays')} /></Field>
      <Field label="Bônus por indicação (R$)"><Input inputMode="decimal" value={f.referralBonus} onChange={set('referralBonus')} /></Field>
      <Field label="Dias sem contato para esfriar" hint="Aparece na Rede para você chamar"><Input inputMode="numeric" value={f.coldDays} onChange={set('coldDays')} /></Field>
      <Field label="Descanso entre rodadas (dias)" hint="Para não cansar o público dela"><Input inputMode="numeric" value={f.restDays} onChange={set('restDays')} /></Field>
      <div className="flex items-end justify-end"><Button type="submit" variant="primary">Salvar</Button></div>
    </form>
  )
}

function NotifyCard() {
  const [p, setP] = useState(getPrefs())
  const [perm, setPerm] = useState(supported() ? Notification.permission : 'unsupported')
  const enable = async () => { const r = await askPermission(); setPerm(r); setP(setPrefs({ enabled: true })); chime() }
  return (
    <div className="grid gap-4 px-5 pb-5">
      <div className="flex flex-wrap items-center gap-2">
        {p.enabled ? <Button onClick={() => setP(setPrefs({ enabled: false }))}>Desativar</Button> : <Button variant="primary" onClick={enable}>Ativar notificações neste aparelho</Button>}
        <Button onClick={() => show('Teste de notificação', 'Assim você vai ser avisado do que fazer com as parceiras.', 'teste')}>Testar som e aviso</Button>
        <span className="text-[12.5px] text-muted">{perm === 'granted' ? 'Notificações do navegador permitidas' : perm === 'denied' ? 'O navegador bloqueou: libere no cadeado ao lado do endereço' : perm === 'unsupported' ? 'Este navegador não mostra notificações, só toca o som' : 'Clique em Ativar e depois em Permitir'}</span>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Resumo do dia"><Input type="time" value={p.morning} onChange={(e) => setP(setPrefs({ morning: e.target.value }))} /></Field>
        <Field label="Aviso da véspera" hint="Quem posta amanhã"><Input type="time" value={p.evening} onChange={(e) => setP(setPrefs({ evening: e.target.value }))} /></Field>
        <label className="flex items-center gap-2 text-[14px] mt-6"><input type="checkbox" checked={p.sound} onChange={(e) => setP(setPrefs({ sound: e.target.checked }))} className="size-4 accent-[rgb(var(--brand))]" />Tocar som</label>
      </div>
      <p className="text-[12.5px] text-muted">Os avisos chegam enquanto o sistema estiver aberto numa aba (pode ficar minimizado). Também avisa na hora quando chega cadastro novo, alguém manda o link para pagar ou o retorno de uma parceira cai.</p>
    </div>
  )
}

function KitEditor() {
  const { settings, saveSettings, notify } = useStore()
  const [k, setK] = useState(settings.kit)
  const [ex, setEx] = useState({ label: '', url: '' })
  const save = async () => { await saveSettings({ kit: { ...k, steps: k.steps.map((x) => x.trim()).filter(Boolean) } }); notify('Kit salvo') }
  return (
    <div className="grid gap-4 px-5 pb-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Título"><Input value={k.title} onChange={(e) => setK({ ...k, title: e.target.value })} /></Field>
        <Field label="Contato para dúvidas" hint="Aparece no rodapé"><Input value={k.contact} onChange={(e) => setK({ ...k, contact: e.target.value })} placeholder="Ex.: chame no WhatsApp da agência" /></Field>
      </div>
      <Field label="Boas-vindas"><Textarea rows={2} value={k.intro} onChange={(e) => setK({ ...k, intro: e.target.value })} /></Field>
      <Field label="Como funciona (um passo por linha)"><Textarea rows={5} value={k.steps.join('\n')} onChange={(e) => setK({ ...k, steps: e.target.value.split('\n') })} /></Field>
      <Field label="Regra de pagamento"><Input value={k.payment} onChange={(e) => setK({ ...k, payment: e.target.value })} /></Field>
      <div>
        <span className="text-[12.5px] font-medium text-muted">Vídeos de exemplo (link do Drive, Instagram, YouTube ou .mp4)</span>
        <ul className="grid gap-1.5 mt-2">{k.examples.map((x, j) => (
          <li key={j} className="flex items-center gap-2 text-[13.5px] rounded-lg border border-line px-3 py-1.5"><span className="font-medium">{x.label}</span><span className="text-muted truncate flex-1">{x.url}</span><button onClick={() => setK({ ...k, examples: k.examples.filter((_, i) => i !== j) })} className="text-faint hover:text-danger text-[12px]">remover</button></li>
        ))}</ul>
        <div className="flex gap-2 mt-2"><Input value={ex.label} onChange={(e) => setEx({ ...ex, label: e.target.value })} placeholder="Nome" className="w-40" /><Input value={ex.url} onChange={(e) => setEx({ ...ex, url: e.target.value })} placeholder="https://…" /><Button onClick={() => { if (!ex.url.trim()) return; setK({ ...k, examples: [...k.examples, { label: ex.label.trim() || `Exemplo ${k.examples.length + 1}`, url: ex.url.trim() }] }); setEx({ label: '', url: '' }) }}>Adicionar</Button></div>
      </div>
      <Field label="Termo de aceite"><Textarea rows={4} value={k.terms} onChange={(e) => setK({ ...k, terms: e.target.value })} /></Field>
      <div className="flex justify-end gap-2"><a href="/cola" target="_blank" rel="noreferrer"><Button>Imagem dos 3 stories</Button></a><a href="/kit" target="_blank" rel="noreferrer"><Button>Ver como ela vê</Button></a><Button variant="primary" onClick={save}>Salvar kit</Button></div>
    </div>
  )
}

function Templates() {
  const { settings, saveSettings, notify } = useStore()
  const [sel, setSel] = useState(TEMPLATES[0].id)
  const t = TEMPLATES.find((x) => x.id === sel)!
  const current = settings.templates[sel] ?? t.text
  const [text, setText] = useState(current)
  const pick = (id: string) => { setSel(id); setText(settings.templates[id] ?? TEMPLATES.find((x) => x.id === id)!.text) }
  return (
    <div className="grid md:grid-cols-[230px_minmax(0,1fr)] gap-4 px-5 pb-5">
      <div className="md:max-h-[420px] md:overflow-y-auto">
        <Select value={sel} onChange={(e) => pick(e.target.value)} className="md:hidden">
          {FOLDERS.map((f) => <optgroup key={f} label={f}>{TEMPLATES.filter((x) => x.folder === f).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</optgroup>)}
        </Select>
        <ul className="hidden md:block">
          {FOLDERS.map((f) => (
            <li key={f} className="mb-2">
              <div className="px-3 pb-1 text-[11px] font-medium text-faint">{f}</div>
              {TEMPLATES.filter((x) => x.folder === f).map((x) => (
                <button key={x.id} onClick={() => pick(x.id)} className={`w-full text-left rounded-lg px-3 py-1.5 text-[13.5px] ${sel === x.id ? 'bg-brand/10 text-fg font-medium' : 'text-muted hover:bg-raised hover:text-fg'}`}>{x.label}{settings.templates[x.id] != null && <span className="ml-1 text-brand">•</span>}</button>
              ))}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-3">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} className="font-mono text-[13px]" />
        <p className="text-[12.5px] text-muted">Campos automáticos: {'{nome} {arroba} {valor} {sinal} {data} {jogadores} {link} {kit} {agencia} {meu_nome} {gerente} {bonus}'}. {'{data}'} usa os próximos dias agendados dela; {'{jogadores}'} usa a última rodada.</p>
        <div className="flex justify-end gap-2">
          {settings.templates[sel] != null && <Button variant="ghost" onClick={async () => { const { [sel]: _, ...rest } = settings.templates; await saveSettings({ templates: rest }); setText(t.text); notify('Modelo original restaurado') }}><RotateCcw size={15} />Original</Button>}
          <Button variant="primary" disabled={text === current} onClick={async () => { await saveSettings({ templates: { ...settings.templates, [sel]: text } }); notify('Modelo salvo') }}>Salvar modelo</Button>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const { exportData, importData, mergeData, notify } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const mergeFile = useRef<HTMLInputElement>(null)
  const formUrl = `${location.origin}/kit`
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }))
    a.download = `backup-central-parceiras-${todayISO()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="rise grid gap-4">
      <PageHeader title="Ajustes" />
      <Card><CardHeader title="Números da operação" sub="Usados em todos os cálculos de lucro, meta e teto de cachê" /><NumbersForm /></Card>
      <Card><CardHeader title="Notificações" sub="Resumo do dia, aviso da véspera e pendências urgentes, com som" /><NotifyCard /></Card>
      <Card><CardHeader title="Kit da Parceira" sub="A página que você manda na chegada: como funciona, como postar, exemplos, cadastro e termo. Tudo em um link." /><KitEditor /></Card>
      <Card><CardHeader title="Modelos de mensagem" sub="Escreva do seu jeito. Os campos entre chaves são preenchidos com os dados da parceira." /><Templates /></Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Link do Kit da Parceira" sub="Mande no WhatsApp depois que ela fechar. O cadastro e o aceite caem em Parceiras → Cadastros." />
          <div className="px-5 pb-5 grid gap-3">
            <div className="flex gap-2"><Input readOnly value={formUrl} onFocus={(e) => e.target.select()} /><Button onClick={async () => notify((await copyText(formUrl)) ? 'Link copiado' : 'Não foi possível copiar')}><Copy size={15} /></Button></div>
            {!cloud && <p className="text-[12.5px] text-warn">Funciona somente com o banco na nuvem ativado (veja o README).</p>}
          </div>
        </Card>
        <Card>
          <CardHeader title="Dados e backup" sub={cloud ? 'Sincronizado na nuvem (Supabase)' : 'Modo local: os dados ficam só neste navegador'} right={cloud ? <Cloud size={18} className="text-money" /> : <HardDrive size={18} className="text-warn" />} />
          <div className="px-5 pb-5 flex flex-wrap gap-2">
            <Button onClick={download}><Download size={15} />Baixar backup</Button>
            <Button onClick={() => file.current?.click()}><Upload size={15} />Restaurar backup</Button>
            <Button onClick={() => mergeFile.current?.click()}><Upload size={15} />Importar lançamentos (somar)</Button>
            <input ref={mergeFile} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const r = await mergeData(await f.text()); notify(`Importado: ${r.influencers} parceira(s) nova(s), ${r.posts} rodada(s), ${r.movements} lançamento(s)`) } catch { notify('Arquivo inválido') } e.target.value = '' }} />
            {(() => { try { return localStorage.getItem('cp-force-local') === '1' } catch { return false } })() && <Button onClick={() => { try { localStorage.removeItem('cp-force-local') } catch { /* */ } location.reload() }}>Voltar a usar a nuvem</Button>}
            <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { await importData(await f.text()); notify('Backup restaurado') } catch { notify('Arquivo inválido') } e.target.value = '' }} />
          </div>
        </Card>
      </div>
    </div>
  )
}

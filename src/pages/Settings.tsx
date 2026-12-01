import { Cloud, Copy, Download, HardDrive, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { copyText } from '../components/Copy'
import { Button, Card, CardHeader, Field, Input, PageHeader, Textarea } from '../components/ui'
import { cloud } from '../lib/backend'
import { num, todayISO } from '../lib/format'
import { useStore } from '../lib/store'
import { TEMPLATES } from '../lib/templates'
import type { Settings } from '../lib/types'

function NumbersForm() {
  const { settings, saveSettings, notify } = useStore()
  const [f, setF] = useState(settings)
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'agency' ? e.target.value : e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveSettings({ agency: String(f.agency).trim() || 'Minha Agência', openingBalance: num(f.openingBalance), monthlyGoal: num(f.monthlyGoal), margin: num(f.margin) || 90, minRoi: num(f.minRoi), idleDays: num(f.idleDays) || 7, referralBonus: num(f.referralBonus) })
    notify('Ajustes salvos')
  }
  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 px-5 pb-5">
      <Field label="Nome da agência"><Input value={f.agency} onChange={set('agency')} /></Field>
      <Field label="Saldo inicial do caixa (R$)" hint="Quanto tinha na conta quando começou a usar"><Input inputMode="decimal" value={f.openingBalance} onChange={set('openingBalance')} /></Field>
      <Field label="Meta mensal de faturamento (R$)"><Input inputMode="decimal" value={f.monthlyGoal} onChange={set('monthlyGoal')} /></Field>
      <Field label="Sua margem (%)" hint="Quanto do faturamento fica com você"><Input inputMode="decimal" value={f.margin} onChange={set('margin')} /></Field>
      <Field label="Lucro mínimo por cachê (%)" hint="Define o teto de cachê de cada parceira"><Input inputMode="decimal" value={f.minRoi} onChange={set('minRoi')} /></Field>
      <Field label="Dias parada para chamar de novo"><Input inputMode="numeric" value={f.idleDays} onChange={set('idleDays')} /></Field>
      <Field label="Bônus por indicação (R$)"><Input inputMode="decimal" value={f.referralBonus} onChange={set('referralBonus')} /></Field>
      <div className="flex items-end justify-end"><Button type="submit" variant="primary">Salvar</Button></div>
    </form>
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
    <div className="grid md:grid-cols-[200px_minmax(0,1fr)] gap-4 px-5 pb-5">
      <ul className="flex md:flex-col gap-1 overflow-x-auto">
        {TEMPLATES.map((x) => (
          <li key={x.id}><button onClick={() => pick(x.id)} className={`w-full text-left whitespace-nowrap rounded-lg px-3 py-2 text-[13.5px] ${sel === x.id ? 'bg-brand/10 text-fg font-medium' : 'text-muted hover:bg-raised hover:text-fg'}`}>{x.label}{settings.templates[x.id] != null && <span className="ml-1 text-brand">•</span>}</button></li>
        ))}
      </ul>
      <div className="grid gap-3">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} className="font-mono text-[13px]" />
        <p className="text-[12.5px] text-muted">Campos automáticos: {'{nome} {arroba} {valor} {dias} {link} {agencia} {bonus} {nivel} {beneficio}'}</p>
        <div className="flex justify-end gap-2">
          {settings.templates[sel] != null && <Button variant="ghost" onClick={async () => { const { [sel]: _, ...rest } = settings.templates; await saveSettings({ templates: rest }); setText(t.text); notify('Modelo original restaurado') }}><RotateCcw size={15} />Original</Button>}
          <Button variant="primary" disabled={text === current} onClick={async () => { await saveSettings({ templates: { ...settings.templates, [sel]: text } }); notify('Modelo salvo') }}>Salvar modelo</Button>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const { exportData, importData, notify } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const formUrl = `${location.origin}/cadastro`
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
      <Card><CardHeader title="Modelos de mensagem" sub="Escreva do seu jeito. Os campos entre chaves são preenchidos com os dados da parceira." /><Templates /></Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title="Formulário de cadastro" sub="Envie para a parceira depois que ela fechar: ela preenche e os dados caem em Parceiras → Cadastros" />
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
            <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { await importData(await f.text()); notify('Backup restaurado') } catch { notify('Arquivo inválido') } e.target.value = '' }} />
          </div>
        </Card>
      </div>
    </div>
  )
}

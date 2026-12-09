import { Component, type ReactNode } from 'react'

/** Mostra o erro na tela em vez de deixar a página em branco. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#0b0b10', color: '#ececf1', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>O sistema encontrou um erro</h1>
          <p style={{ color: '#9898a8', lineHeight: 1.5 }}>Tire um print desta tela e mande para quem cuida do sistema. Seus dados não foram apagados.</p>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#18181f', border: '1px solid #26262f', borderRadius: 10, padding: 12, fontSize: 12.5 }}>{String(this.state.error.message || this.state.error)}</pre>
          <button onClick={() => location.reload()} style={{ marginTop: 12, background: '#7c5cff', color: '#fff', border: 0, borderRadius: 8, padding: '10px 16px', fontWeight: 600, cursor: 'pointer' }}>Recarregar</button>
        </div>
      </div>
    )
  }
}

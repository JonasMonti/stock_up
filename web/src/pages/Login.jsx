import { useState } from 'react';
import { useAuth } from '../auth.jsx';

const DEMO = [
  { label: 'Representante', desc: 'acesso total', email: 'rep@stockup.pt', password: 'rep123' },
  { label: 'Colaborador', desc: 'só vendas', email: 'colab@stockup.pt', password: 'colab123' }
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fill(d) { setEmail(d.email); setPassword(d.password); setError(''); }

  return (
    <div className="login-wrap">
      <aside className="login-aside">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <div className="brand-name">StockUp</div>
            <div className="brand-sub">Securnet</div>
          </div>
        </div>
        <div className="login-pitch">
          <h2>O inventário, as vendas e as contas — num só painel.</h2>
          <p>Cada movimento de stock fica registado. Cada venda atualiza o inventário. Os números acompanham a operação em tempo real, no PC e no telemóvel.</p>
          <div className="login-stats">
            <div className="login-stat"><div className="n">1</div><div className="l">base de dados partilhada</div></div>
            <div className="login-stat"><div className="n">2</div><div className="l">perfis de acesso</div></div>
            <div className="login-stat"><div className="n">∞</div><div className="l">dispositivos</div></div>
          </div>
        </div>
      </aside>

      <div className="login-form-side">
        <div className="login-card">
          <h1>Iniciar sessão</h1>
          <p className="lead">Entre com a sua conta para aceder à sua área.</p>

          <form onSubmit={submit}>
            {error && <div className="error-line">{error}</div>}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="username"
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@stockup.pt" required />
            </div>
            <div className="field">
              <label htmlFor="pw">Palavra-passe</label>
              <input id="pw" className="input" type="password" autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={busy}>
              {busy ? 'A entrar…' : 'Entrar'}
            </button>
          </form>

          <div className="demo-keys">
            <span className="muted" style={{ fontSize: 12 }}>Contas de demonstração — clique para preencher:</span>
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="demo-key" onClick={() => fill(d)}>
                <div>
                  <strong>{d.label}</strong> <span className="muted">· {d.desc}</span><br />
                  <span className="mono">{d.email}</span>
                </div>
                <span className="spacer" />
                <span className="mono">↵</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

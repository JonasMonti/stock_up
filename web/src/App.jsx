import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import Relatorios from './pages/Relatorios.jsx';
import Stock from './pages/Stock.jsx';
import Vendas from './pages/Vendas.jsx';
import Despesas from './pages/Despesas.jsx';
import Utilizadores from './pages/Utilizadores.jsx';

function Splash() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--ink-faint)' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="brand-mark" style={{ margin: '0 auto 12px' }}>S</div>
        A carregar…
      </div>
    </div>
  );
}

// Gate a route by auth, and optionally by the representante role.
function Guard({ children, repOnly }) {
  const { user, isRep } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (repOnly && !isRep) return <Navigate to="/vendas" replace />;
  return children;
}

export default function App() {
  const { user, loading, isRep } = useAuth();
  if (loading) return <Splash />;

  const home = isRep ? '/relatorios' : '/vendas';

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={home} replace /> : <Login />} />
      <Route path="/" element={<Navigate to={user ? home : '/login'} replace />} />
      <Route path="/relatorios" element={<Guard repOnly><Relatorios /></Guard>} />
      <Route path="/stock" element={<Guard repOnly><Stock /></Guard>} />
      <Route path="/vendas" element={<Guard><Vendas /></Guard>} />
      <Route path="/despesas" element={<Guard repOnly><Despesas /></Guard>} />
      <Route path="/utilizadores" element={<Guard repOnly><Utilizadores /></Guard>} />
      <Route path="*" element={<Navigate to={user ? home : '/login'} replace />} />
    </Routes>
  );
}

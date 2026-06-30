import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Icon } from '../icons.jsx';
import { initials } from '../format.js';

const NAV = [
  { to: '/relatorios', label: 'Relatórios', icon: 'reports', repOnly: true },
  { to: '/stock', label: 'Stock', icon: 'stock', repOnly: true },
  { to: '/vendas', label: 'Vendas', icon: 'sales', repOnly: false },
  { to: '/despesas', label: 'Despesas', icon: 'expenses', repOnly: true },
  { to: '/utilizadores', label: 'Utilizadores', icon: 'users', repOnly: true }
];

export default function Layout({ title, crumb, actions, children }) {
  const { user, isRep, logout } = useAuth();
  const items = NAV.filter((n) => isRep || !n.repOnly);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <div className="brand-name">StockUp</div>
            <div className="brand-sub">Securnet</div>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-label">{isRep ? 'Gestão' : 'Operação'}</div>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{initials(user?.name)}</div>
            <div style={{ minWidth: 0 }}>
              <div className="user-chip-name">{user?.name}</div>
              <div className="user-chip-role">{isRep ? 'Representante' : 'Colaborador'}</div>
            </div>
          </div>
          <button className="btn-logout" onClick={logout}>Terminar sessão</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            {crumb && <div className="crumb">{crumb}</div>}
            <h1>{title}</h1>
          </div>
          <div className="topbar-actions">{actions}</div>
        </header>
        <main className="content">{children}</main>
      </div>

      <nav className="bottomnav">
        {items.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => 'bn-item' + (isActive ? ' active' : '')}>
            <Icon name={n.icon} /> {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

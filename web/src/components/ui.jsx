import { Icon } from '../icons.jsx';

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty">
      <h4>{title}</h4>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Loading({ rows = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 40 }} />
      ))}
    </div>
  );
}

export function RoleBadge({ role }) {
  const rep = role === 'representante';
  return <span className={'role-badge ' + (rep ? 'role-rep' : 'role-col')}>{rep ? 'Representante' : 'Colaborador'}</span>;
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder || 'Pesquisar…'} />
    </div>
  );
}

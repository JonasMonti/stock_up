import { useEffect, useState } from 'react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import { EmptyState, Loading, RoleBadge } from '../components/ui.jsx';
import { Icon } from '../icons.jsx';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import { dateOnly, initials } from '../format.js';

export default function Utilizadores() {
  const toast = useToast();
  const { user } = useAuth();
  const [users, setUsers] = useState(null);
  const [editing, setEditing] = useState(null);

  async function load() {
    setUsers(null);
    try { setUsers(await api.get('/users')); }
    catch (e) { toast.err(e.message); setUsers([]); }
  }
  useEffect(() => { load(); }, []);

  async function toggle(u) {
    try { await api.put(`/users/${u.id}`, { active: u.active ? 0 : 1 }); load(); }
    catch (e) { toast.err(e.message); }
  }

  return (
    <Layout title="Utilizadores" crumb="Gestão"
      actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Novo utilizador</button>}>

      <div className="notice" style={{ marginBottom: 18 }}>
        <strong>Permissões:</strong> o perfil <em>Representante</em> acede a tudo (stock, vendas, despesas, relatórios e utilizadores).
        O <em>Colaborador</em> acede apenas a Vendas.
      </div>

      <div className="card">
        {users === null ? <Loading /> : users.length === 0 ? (
          <EmptyState title="Sem utilizadores" />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Desde</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ opacity: u.active ? 1 : .55 }}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <div className="avatar" style={{ background: 'var(--surface-2)', color: 'var(--ink)' }}>{initials(u.name)}</div>
                        <span className="strong">{u.name}{u.id === user.id && <span className="muted"> · você</span>}</span>
                      </div>
                    </td>
                    <td className="mono cell-sub">{u.email}</td>
                    <td><RoleBadge role={u.role} /></td>
                    <td className="num cell-sub">{dateOnly(u.created_at)}</td>
                    <td><span className={'badge ' + (u.active ? 'badge-pos' : 'badge-neg')}>{u.active ? 'Ativo' : 'Inativo'}</span></td>
                    <td className="r">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <button className="btn btn-sm btn-ghost" onClick={() => setEditing(u)} aria-label="Editar"><Icon name="edit" size={15} /></button>
                        {u.id !== user.id && (
                          <button className="btn btn-sm btn-ghost" onClick={() => toggle(u)}>{u.active ? 'Desativar' : 'Ativar'}</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && <UserForm subject={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />}
    </Layout>
  );
}

function UserForm({ subject, onClose, onDone }) {
  const toast = useToast();
  const isNew = !subject.id;
  const [f, setF] = useState({ name: subject.name || '', email: subject.email || '', password: '', role: subject.role || 'colaborador' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function save() {
    if (!f.name || (isNew && (!f.email || !f.password))) return toast.err('Preencha os campos obrigatórios.');
    setBusy(true);
    try {
      if (isNew) await api.post('/users', f);
      else await api.put(`/users/${subject.id}`, { name: f.name, role: f.role, password: f.password || undefined });
      toast.ok(isNew ? 'Utilizador criado.' : 'Utilizador atualizado.');
      onDone();
    } catch (e) { toast.err(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Modal title={isNew ? 'Novo utilizador' : 'Editar utilizador'} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
      </>}>
      <div className="field"><label>Nome</label><input className="input" value={f.name} onChange={set('name')} autoFocus /></div>
      <div className="field"><label>Email</label><input className="input mono" type="email" value={f.email} onChange={set('email')} disabled={!isNew} placeholder="nome@stockup.pt" /></div>
      <div className="form-row">
        <div className="field"><label>Perfil</label>
          <select className="select" value={f.role} onChange={set('role')}>
            <option value="colaborador">Colaborador — só vendas</option>
            <option value="representante">Representante — acesso total</option>
          </select></div>
        <div className="field"><label>{isNew ? 'Palavra-passe' : 'Nova palavra-passe'}</label>
          <input className="input" type="password" value={f.password} onChange={set('password')} placeholder={isNew ? 'Defina uma palavra-passe' : 'Deixe vazio para manter'} /></div>
      </div>
    </Modal>
  );
}

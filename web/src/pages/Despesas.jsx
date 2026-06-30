import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import { EmptyState, Loading } from '../components/ui.jsx';
import { Icon } from '../icons.jsx';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { money, dateOnly, todayISO, daysAgoISO } from '../format.js';

const CATEGORIES = ['Fornecedores', 'Salários', 'Renda', 'Combustível', 'Equipamento', 'Marketing', 'Serviços', 'Geral'];

export default function Despesas() {
  const toast = useToast();
  const [expenses, setExpenses] = useState(null);
  const [from, setFrom] = useState(daysAgoISO(29));
  const [to, setTo] = useState(todayISO());
  const [editing, setEditing] = useState(null);

  async function load() {
    setExpenses(null);
    try { setExpenses(await api.get(`/expenses?from=${from}&to=${to}`)); }
    catch (e) { toast.err(e.message); setExpenses([]); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [from, to]);

  const { total, byCat } = useMemo(() => {
    const list = expenses || [];
    const total = list.reduce((s, x) => s + x.amount, 0);
    const map = {};
    list.forEach((x) => { map[x.category] = (map[x.category] || 0) + x.amount; });
    const byCat = Object.entries(map).sort((a, b) => b[1] - a[1]);
    return { total, byCat };
  }, [expenses]);

  async function remove(e) {
    if (!confirm('Remover esta despesa?')) return;
    try { await api.del(`/expenses/${e.id}`); toast.ok('Despesa removida.'); load(); }
    catch (err) { toast.err(err.message); }
  }

  return (
    <Layout title="Despesas" crumb="Gestão"
      actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Nova despesa</button>}>

      <div className="grid-2-1" style={{ marginBottom: 18 }}>
        <div className="kpi is-neg">
          <div className="kpi-label">Total no período</div>
          <div className="kpi-value neg">{money(total)}</div>
          <div className="kpi-sub">{(expenses || []).length} registos</div>
        </div>
        <div className="card card-pad">
          <div className="kpi-label" style={{ marginBottom: 8 }}>Por categoria</div>
          {byCat.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Sem dados.</div> :
            byCat.slice(0, 4).map(([cat, val]) => (
              <div key={cat} className="hbar-row" style={{ gridTemplateColumns: '1fr', borderBottom: 'none', padding: '5px 0' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}><span style={{ fontSize: 13 }}>{cat}</span><span className="num strong">{money(val)}</span></div>
                <div className="hbar-track"><div className="hbar-fill" style={{ width: `${(val / total) * 100}%` }} /></div>
              </div>
            ))}
        </div>
      </div>

      <div className="toolbar">
        <div className="row">
          <label className="muted" style={{ fontSize: 13 }}>De</label>
          <input type="date" className="input" style={{ width: 'auto' }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <label className="muted" style={{ fontSize: 13 }}>a</label>
          <input type="date" className="input" style={{ width: 'auto' }} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <div className="card">
        {expenses === null ? <Loading /> : expenses.length === 0 ? (
          <EmptyState title="Sem despesas neste período"
            action={<button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Registar despesa</button>} />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Registado por</th><th className="r">Valor</th><th></th></tr></thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="num">{dateOnly(e.expense_date)}</td>
                    <td className="strong">{e.description}</td>
                    <td><span className="badge">{e.category}</span></td>
                    <td className="cell-sub">{e.user_name}</td>
                    <td className="r num strong">{money(e.amount)}</td>
                    <td className="r">
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <button className="btn btn-sm btn-ghost" onClick={() => setEditing(e)} aria-label="Editar"><Icon name="edit" size={15} /></button>
                        <button className="btn btn-sm btn-ghost" onClick={() => remove(e)} aria-label="Remover"><Icon name="trash" size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && <ExpenseForm expense={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />}
    </Layout>
  );
}

function ExpenseForm({ expense, onClose, onDone }) {
  const toast = useToast();
  const isNew = !expense.id;
  const [f, setF] = useState({
    description: expense.description || '', category: expense.category || 'Geral',
    amount: expense.amount ?? '', expense_date: expense.expense_date || todayISO()
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function save() {
    if (!f.description || !Number(f.amount)) return toast.err('Indique descrição e valor.');
    setBusy(true);
    try {
      const body = { ...f, amount: Number(f.amount) };
      if (isNew) await api.post('/expenses', body);
      else await api.put(`/expenses/${expense.id}`, body);
      toast.ok(isNew ? 'Despesa registada.' : 'Despesa atualizada.');
      onDone();
    } catch (e) { toast.err(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Modal title={isNew ? 'Nova despesa' : 'Editar despesa'} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
      </>}>
      <div className="field"><label>Descrição</label><input className="input" value={f.description} onChange={set('description')} placeholder="Ex.: Compra de material" autoFocus /></div>
      <div className="form-row-3">
        <div className="field"><label>Valor (€)</label><input className="input num" type="number" step="0.01" value={f.amount} onChange={set('amount')} /></div>
        <div className="field"><label>Categoria</label>
          <select className="select" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="field"><label>Data</label><input className="input num" type="date" value={f.expense_date} onChange={set('expense_date')} /></div>
      </div>
    </Modal>
  );
}

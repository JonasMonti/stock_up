import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import { EmptyState, Loading, SearchBox } from '../components/ui.jsx';
import { Icon } from '../icons.jsx';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { money, qty, dateTime } from '../format.js';

const UNITS = ['un', 'rolo', 'm', 'kg', 'cx', 'par'];

export default function Stock() {
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [editing, setEditing] = useState(null);   // product or {} for new
  const [moving, setMoving] = useState(null);      // product for movement

  async function load() {
    setProducts(null);
    try { setProducts(await api.get('/products')); }
    catch (e) { toast.err(e.message); setProducts([]); }
  }
  useEffect(() => { load(); }, []);

  const view = useMemo(() => {
    let list = products || [];
    const q = search.toLowerCase();
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    if (onlyLow) list = list.filter((p) => p.stock_qty <= p.min_stock);
    return list;
  }, [products, search, onlyLow]);

  const lowCount = (products || []).filter((p) => p.stock_qty <= p.min_stock).length;
  const stockValue = (products || []).reduce((s, p) => s + p.stock_qty * p.cost_price, 0);

  return (
    <Layout title="Stock" crumb="Gestão"
      actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Novo produto</button>}>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 18 }}>
        <div className="kpi is-brand"><div className="kpi-label">Referências ativas</div><div className="kpi-value">{(products || []).length}</div></div>
        <div className="kpi"><div className="kpi-label">Valor de stock (custo)</div><div className="kpi-value sm">{money(stockValue)}</div></div>
        <div className={'kpi ' + (lowCount ? 'is-neg' : 'is-pos')}>
          <div className="kpi-label">Abaixo do mínimo</div>
          <div className={'kpi-value ' + (lowCount ? 'neg' : 'pos')}>{lowCount}</div>
        </div>
      </div>

      <div className="toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Procurar produto, SKU ou categoria…" />
        <button className={'btn btn-sm' + (onlyLow ? ' btn-dark' : '')} onClick={() => setOnlyLow((v) => !v)}>
          <Icon name="alert" size={15} /> Só stock baixo {lowCount ? `(${lowCount})` : ''}
        </button>
      </div>

      <div className="card">
        {products === null ? <Loading /> : view.length === 0 ? (
          <EmptyState title="Sem produtos" action={<button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Adicionar produto</button>}>
            Adicione referências para começar a gerir o inventário.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr>
                <th>Produto</th><th>Categoria</th><th className="r">Custo</th><th className="r">Venda</th>
                <th className="r">Margem</th><th className="r">Stock</th><th></th>
              </tr></thead>
              <tbody>
                {view.map((p) => {
                  const low = p.stock_qty <= p.min_stock;
                  const margin = p.sale_price > 0 ? ((p.sale_price - p.cost_price) / p.sale_price) * 100 : 0;
                  return (
                    <tr key={p.id}>
                      <td><div className="strong">{p.name}</div><div className="cell-sub mono">{p.sku}</div></td>
                      <td><span className="badge">{p.category}</span></td>
                      <td className="r num">{money(p.cost_price)}</td>
                      <td className="r num strong">{money(p.sale_price)}</td>
                      <td className="r num" style={{ color: margin >= 0 ? 'var(--pos)' : 'var(--neg)' }}>{margin.toFixed(0)}%</td>
                      <td className="r">
                        <span className={'badge ' + (low ? 'badge-neg' : 'badge-pos')}>
                          {qty(p.stock_qty)} {p.unit}
                        </span>
                        {low && <div className="cell-sub" style={{ color: 'var(--neg)' }}>mín. {qty(p.min_stock)}</div>}
                      </td>
                      <td className="r">
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <button className="btn btn-sm" onClick={() => setMoving(p)}>Stock</button>
                          <button className="btn btn-sm btn-ghost" onClick={() => setEditing(p)} aria-label="Editar"><Icon name="edit" size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && <ProductForm product={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />}
      {moving && <StockMove product={moving} onClose={() => setMoving(null)} onDone={() => { setMoving(null); load(); }} />}
    </Layout>
  );
}

function ProductForm({ product, onClose, onDone }) {
  const toast = useToast();
  const isNew = !product.id;
  const [f, setF] = useState({
    sku: product.sku || '', name: product.name || '', category: product.category || 'Geral',
    unit: product.unit || 'un', cost_price: product.cost_price ?? '', sale_price: product.sale_price ?? '',
    stock_qty: product.stock_qty ?? '', min_stock: product.min_stock ?? ''
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function save() {
    if (!f.sku || !f.name) return toast.err('SKU e nome são obrigatórios.');
    setBusy(true);
    try {
      const body = { ...f, cost_price: Number(f.cost_price) || 0, sale_price: Number(f.sale_price) || 0,
        stock_qty: Number(f.stock_qty) || 0, min_stock: Number(f.min_stock) || 0 };
      if (isNew) await api.post('/products', body);
      else await api.put(`/products/${product.id}`, body);
      toast.ok(isNew ? 'Produto criado.' : 'Produto atualizado.');
      onDone();
    } catch (e) { toast.err(e.message); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm(`Remover "${product.name}"?`)) return;
    try { await api.del(`/products/${product.id}`); toast.ok('Produto removido.'); onDone(); }
    catch (e) { toast.err(e.message); }
  }

  return (
    <Modal title={isNew ? 'Novo produto' : 'Editar produto'} onClose={onClose}
      footer={<>
        {!isNew && <button className="btn btn-danger" onClick={remove} style={{ marginRight: 'auto' }}><Icon name="trash" size={15} /> Remover</button>}
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button>
      </>}>
      <div className="form-row">
        <div className="field"><label>SKU</label><input className="input mono" value={f.sku} onChange={set('sku')} disabled={!isNew} placeholder="CAM-001" /></div>
        <div className="field"><label>Categoria</label><input className="input" value={f.category} onChange={set('category')} /></div>
      </div>
      <div className="field"><label>Nome</label><input className="input" value={f.name} onChange={set('name')} placeholder="Designação do produto" /></div>
      <div className="form-row-3">
        <div className="field"><label>Preço custo (€)</label><input className="input num" type="number" step="0.01" value={f.cost_price} onChange={set('cost_price')} /></div>
        <div className="field"><label>Preço venda (€)</label><input className="input num" type="number" step="0.01" value={f.sale_price} onChange={set('sale_price')} /></div>
        <div className="field"><label>Unidade</label>
          <select className="select" value={f.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
      </div>
      <div className="form-row">
        <div className="field"><label>{isNew ? 'Stock inicial' : 'Stock atual'}</label>
          <input className="input num" type="number" step="0.01" value={f.stock_qty} onChange={set('stock_qty')} disabled={!isNew} />
          {!isNew && <span className="hint">Use o botão "Stock" para movimentos.</span>}</div>
        <div className="field"><label>Stock mínimo</label><input className="input num" type="number" step="0.01" value={f.min_stock} onChange={set('min_stock')} /></div>
      </div>
    </Modal>
  );
}

function StockMove({ product, onClose, onDone }) {
  const toast = useToast();
  const [type, setType] = useState('entrada');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [movements, setMovements] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get(`/products/${product.id}/movements`).then(setMovements).catch(() => {}); }, [product.id]);

  async function save() {
    if (!Number(amount)) return toast.err('Indique uma quantidade.');
    setBusy(true);
    try {
      await api.post(`/products/${product.id}/stock`, { type, qty: Number(amount), reason });
      toast.ok('Stock atualizado.');
      onDone();
    } catch (e) { toast.err(e.message); }
    finally { setBusy(false); }
  }

  const TYPES = [{ k: 'entrada', l: 'Entrada (+)' }, { k: 'saida', l: 'Saída (−)' }, { k: 'ajuste', l: 'Ajuste (=)' }];
  return (
    <Modal title={`Stock · ${product.name}`} onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Fechar</button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? 'A guardar…' : 'Aplicar movimento'}</button>
      </>}>
      <div className="notice" style={{ marginBottom: 16 }}>
        Stock atual: <strong className="num">{qty(product.stock_qty)} {product.unit}</strong>
      </div>
      <div className="form-row-3">
        <div className="field"><label>Tipo</label>
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t.k} value={t.k}>{t.l}</option>)}</select></div>
        <div className="field"><label>Quantidade</label><input className="input num" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></div>
        <div className="field"><label>Motivo</label><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Opcional" /></div>
      </div>
      <label className="muted" style={{ fontSize: 12.5, fontWeight: 600 }}>Histórico recente</label>
      <div style={{ marginTop: 8, maxHeight: 200, overflowY: 'auto' }}>
        {movements.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Sem movimentos.</div> :
          <table className="tbl">
            <tbody>
              {movements.map((m) => (
                <tr key={m.id}>
                  <td><span className={'badge ' + (m.type === 'venda' || m.type === 'saida' ? 'badge-neg' : 'badge-pos')}>{m.type}</span></td>
                  <td className="num">{qty(m.qty)}</td>
                  <td className="cell-sub">{m.reason || '—'}</td>
                  <td className="cell-sub num r">{dateTime(m.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>}
      </div>
    </Modal>
  );
}

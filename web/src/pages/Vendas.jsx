import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout.jsx';
import Modal from '../components/Modal.jsx';
import { EmptyState, Loading, SearchBox } from '../components/ui.jsx';
import { Icon } from '../icons.jsx';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { money, qty, dateTime, todayISO, daysAgoISO } from '../format.js';

const PAYMENTS = ['Numerário', 'Multibanco', 'MB Way', 'Transferência', 'A crédito'];

export default function Vendas() {
  const toast = useToast();
  const [sales, setSales] = useState(null);
  const [from, setFrom] = useState(daysAgoISO(29));
  const [to, setTo] = useState(todayISO());
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState(null);

  async function load() {
    setSales(null);
    try { setSales(await api.get(`/sales?from=${from}&to=${to}`)); }
    catch (e) { toast.err(e.message); setSales([]); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [from, to]);

  const totals = useMemo(() => {
    const list = sales || [];
    return { count: list.length, revenue: list.reduce((s, x) => s + x.total, 0) };
  }, [sales]);

  return (
    <Layout
      title="Vendas"
      crumb="Operação"
      actions={<button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /> Nova venda</button>}
    >
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 18 }}>
        <div className="kpi is-pos">
          <div className="kpi-label">Receita no período</div>
          <div className="kpi-value pos">{money(totals.revenue)}</div>
        </div>
        <div className="kpi is-brand">
          <div className="kpi-label">Nº de vendas</div>
          <div className="kpi-value">{totals.count}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Ticket médio</div>
          <div className="kpi-value sm">{money(totals.count ? totals.revenue / totals.count : 0)}</div>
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
        {sales === null ? <Loading /> : sales.length === 0 ? (
          <EmptyState title="Sem vendas neste período"
            action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" size={16} /> Registar a primeira venda</button>}>
            Ajuste as datas ou registe uma nova venda.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Data</th><th>Cliente</th><th>Itens</th><th>Pagamento</th><th>Vendedor</th><th className="r">Total</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} style={{ cursor: 'pointer' }} onClick={() => setDetailId(s.id)}>
                    <td className="num">{dateTime(s.created_at)}</td>
                    <td className="strong">{s.customer}</td>
                    <td>{s.items_count}</td>
                    <td><span className="badge">{s.payment_method}</span></td>
                    <td className="cell-sub">{s.user_name}</td>
                    <td className="r strong num">{money(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && <NewSale onClose={() => setCreating(false)} onDone={() => { setCreating(false); load(); }} />}
      {detailId && <SaleDetail id={detailId} onClose={() => setDetailId(null)} />}
    </Layout>
  );
}

function NewSale({ onClose, onDone }) {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [lines, setLines] = useState([]); // { product, qty }
  const [customer, setCustomer] = useState('');
  const [payment, setPayment] = useState(PAYMENTS[0]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/products').then(setProducts).catch((e) => toast.err(e.message)); }, []);

  const inCart = (id) => lines.find((l) => l.product.id === id);
  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
  });

  function addLine(p) {
    const existing = inCart(p.id);
    if (existing) return updateQty(p.id, existing.qty + 1);
    setLines((cur) => [...cur, { product: p, qty: 1 }]);
  }
  function updateQty(id, q) {
    setLines((cur) => cur.map((l) => l.product.id === id ? { ...l, qty: Math.max(0, q) } : l).filter((l) => l.qty > 0));
  }
  const total = lines.reduce((s, l) => s + l.product.sale_price * l.qty, 0);

  async function submit() {
    if (lines.length === 0) return toast.err('Adicione pelo menos um produto.');
    setBusy(true);
    try {
      await api.post('/sales', {
        customer: customer || 'Cliente',
        payment_method: payment,
        note,
        items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty, unit_price: l.product.sale_price }))
      });
      toast.ok('Venda registada e stock atualizado.');
      onDone();
    } catch (e) { toast.err(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Modal title="Nova venda" wide onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" onClick={submit} disabled={busy || lines.length === 0}>
          {busy ? 'A guardar…' : `Registar venda · ${money(total)}`}
        </button>
      </>}>
      <div className="grid-2-1" style={{ alignItems: 'start' }}>
        <div>
          <div style={{ marginBottom: 12 }}><SearchBox value={search} onChange={setSearch} placeholder="Procurar produto ou SKU…" /></div>
          <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)' }}>
            {filtered.length === 0 ? <div className="muted" style={{ padding: 16, fontSize: 13 }}>Sem produtos.</div> :
              filtered.map((p) => {
                const out = p.stock_qty <= 0;
                return (
                  <button key={p.id} type="button" disabled={out} onClick={() => addLine(p)}
                    style={{ display: 'flex', width: '100%', textAlign: 'left', gap: 10, padding: '10px 12px',
                      border: 'none', borderBottom: '1px solid var(--line-soft)', background: inCart(p.id) ? 'var(--warn-bg)' : 'transparent',
                      opacity: out ? .5 : 1, cursor: out ? 'not-allowed' : 'pointer', alignItems: 'center' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.name}</div>
                      <div className="cell-sub mono">{p.sku} · stock {qty(p.stock_qty)} {p.unit}</div>
                    </div>
                    <span className="num strong">{money(p.sale_price)}</span>
                  </button>
                );
              })}
          </div>
        </div>

        <div>
          <div className="field"><label>Cliente</label>
            <input className="input" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Cliente" /></div>
          <div className="field"><label>Pagamento</label>
            <select className="select" value={payment} onChange={(e) => setPayment(e.target.value)}>
              {PAYMENTS.map((p) => <option key={p}>{p}</option>)}
            </select></div>

          <label className="muted" style={{ fontSize: 12.5, fontWeight: 600 }}>Carrinho</label>
          <div style={{ marginTop: 8, marginBottom: 12, minHeight: 60 }}>
            {lines.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Selecione produtos à esquerda.</div> :
              lines.map((l) => (
                <div key={l.product.id} className="row" style={{ justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--line-soft)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.product.name}</div>
                    <div className="cell-sub num">{money(l.product.sale_price)}</div>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button className="btn btn-sm btn-ghost" onClick={() => updateQty(l.product.id, l.qty - 1)}>−</button>
                    <input className="input num" style={{ width: 48, textAlign: 'center', padding: '5px' }}
                      value={l.qty} onChange={(e) => updateQty(l.product.id, Number(e.target.value) || 0)} />
                    <button className="btn btn-sm btn-ghost" onClick={() => updateQty(l.product.id, l.qty + 1)}>+</button>
                  </div>
                  <div className="num strong" style={{ width: 78, textAlign: 'right' }}>{money(l.product.sale_price * l.qty)}</div>
                </div>
              ))}
          </div>
          <div className="row" style={{ justifyContent: 'space-between', paddingTop: 8, borderTop: '2px solid var(--ink)' }}>
            <strong>Total</strong>
            <strong className="num" style={{ fontSize: 19 }}>{money(total)}</strong>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SaleDetail({ id, onClose }) {
  const [sale, setSale] = useState(null);
  useEffect(() => { api.get(`/sales/${id}`).then(setSale).catch(() => {}); }, [id]);
  return (
    <Modal title={`Venda #${id}`} onClose={onClose}
      footer={<button className="btn" onClick={onClose}>Fechar</button>}>
      {!sale ? <Loading rows={3} /> : (
        <>
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div><div className="kpi-label">Cliente</div><div className="strong">{sale.customer}</div></div>
            <div><div className="kpi-label">Data</div><div className="num">{dateTime(sale.created_at)}</div></div>
            <div><div className="kpi-label">Pagamento</div><div><span className="badge">{sale.payment_method}</span></div></div>
            <div><div className="kpi-label">Vendedor</div><div>{sale.user_name}</div></div>
          </div>
          <table className="tbl">
            <thead><tr><th>Produto</th><th className="r">Qt.</th><th className="r">Preço</th><th className="r">Subtotal</th></tr></thead>
            <tbody>
              {sale.items.map((it) => (
                <tr key={it.id}>
                  <td><div className="strong">{it.product_name}</div><div className="cell-sub mono">{it.sku}</div></td>
                  <td className="r num">{qty(it.qty)}</td>
                  <td className="r num">{money(it.unit_price)}</td>
                  <td className="r num strong">{money(it.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {sale.note && <p className="muted" style={{ fontSize: 13, marginTop: 12 }}><strong>Nota:</strong> {sale.note}</p>}
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '2px solid var(--ink)' }}>
            <strong>Total</strong><strong className="num" style={{ fontSize: 20 }}>{money(sale.total)}</strong>
          </div>
        </>
      )}
    </Modal>
  );
}

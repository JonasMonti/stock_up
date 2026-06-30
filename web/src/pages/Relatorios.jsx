import { useEffect, useState } from 'react';
import Layout from '../components/Layout.jsx';
import { Loading } from '../components/ui.jsx';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { money, qty, todayISO, daysAgoISO } from '../format.js';

const RANGES = [
  { label: '7 dias', days: 6 },
  { label: '30 dias', days: 29 },
  { label: '90 dias', days: 89 }
];

export default function Relatorios() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [days, setDays] = useState(29);
  const from = daysAgoISO(days);
  const to = todayISO();

  useEffect(() => {
    setData(null);
    api.get(`/reports/summary?from=${from}&to=${to}`).then(setData).catch((e) => toast.err(e.message));
    /* eslint-disable-next-line */
  }, [days]);

  const k = data?.kpis;
  const maxDay = Math.max(1, ...((data?.salesByDay || []).map((d) => d.revenue)));
  const maxProd = Math.max(1, ...((data?.topProducts || []).map((p) => p.revenue)));

  return (
    <Layout title="Relatórios" crumb="Gestão"
      actions={
        <div className="row" style={{ gap: 4 }}>
          {RANGES.map((r) => (
            <button key={r.days} className={'btn btn-sm' + (days === r.days ? ' btn-dark' : '')} onClick={() => setDays(r.days)}>{r.label}</button>
          ))}
        </div>
      }>

      {!data ? <Loading rows={6} /> : (
        <div className="stack">
          {/* KPI row */}
          <div className="kpi-grid">
            <div className="kpi is-pos">
              <div className="kpi-label">Receita</div>
              <div className="kpi-value pos">{money(k.revenue)}</div>
              <div className="kpi-sub">{k.salesCount} vendas</div>
            </div>
            <div className="kpi is-neg">
              <div className="kpi-label">Despesas</div>
              <div className="kpi-value neg">{money(k.expenses)}</div>
              <div className="kpi-sub">+ custo mercadoria {money(k.cogs)}</div>
            </div>
            <div className="kpi is-brand">
              <div className="kpi-label">Margem bruta</div>
              <div className="kpi-value sm">{money(k.grossProfit)}</div>
              <div className="kpi-sub">receita − custo mercadoria</div>
            </div>
            <div className={'kpi ' + (k.netResult >= 0 ? 'is-pos' : 'is-neg')}>
              <div className="kpi-label">Resultado líquido</div>
              <div className={'kpi-value sm ' + (k.netResult >= 0 ? 'pos' : 'neg')}>{money(k.netResult)}</div>
              <div className="kpi-sub">após despesas</div>
            </div>
          </div>

          {/* Sales over time */}
          <div className="card">
            <div className="card-head"><h3>Vendas por dia</h3><span className="spacer" />
              <span className="badge badge-brand dot">Receita</span></div>
            <div className="card-pad">
              {data.salesByDay.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Sem vendas no período.</div> : (
                <div className="bars">
                  {data.salesByDay.map((d) => (
                    <div className="bar-col" key={d.day} title={`${d.day}: ${money(d.revenue)}`}>
                      <div className="bar accent" style={{ height: `${(d.revenue / maxDay) * 100}%` }} />
                      <span className="bar-x">{d.day.slice(8)}/{d.day.slice(5, 7)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid-2-1">
            {/* Top products */}
            <div className="card">
              <div className="card-head"><h3>Produtos mais vendidos</h3></div>
              <div className="card-pad">
                {data.topProducts.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Sem dados.</div> :
                  data.topProducts.map((p) => (
                    <div className="hbar-row" key={p.sku}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                        <div className="hbar-track"><div className="hbar-fill" style={{ width: `${(p.revenue / maxProd) * 100}%` }} /></div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="num strong">{money(p.revenue)}</div>
                        <div className="cell-sub num">{qty(p.qty)} un</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Inventory + expenses split */}
            <div className="stack">
              <div className="card card-pad">
                <div className="kpi-label">Inventário</div>
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
                  <span className="muted" style={{ fontSize: 13 }}>Valor em stock (custo)</span><span className="num strong">{money(k.stockValue)}</span>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  <span className="muted" style={{ fontSize: 13 }}>Referências ativas</span><span className="num strong">{k.skus}</span>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                  <span className="muted" style={{ fontSize: 13 }}>Abaixo do mínimo</span>
                  <span className={'badge ' + (k.lowStock ? 'badge-neg' : 'badge-pos')}>{k.lowStock}</span>
                </div>
              </div>
              <div className="card card-pad">
                <div className="kpi-label" style={{ marginBottom: 10 }}>Despesas por categoria</div>
                {data.expensesByCategory.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Sem despesas.</div> :
                  data.expensesByCategory.map((c) => (
                    <div className="row" key={c.category} style={{ justifyContent: 'space-between', padding: '5px 0' }}>
                      <span className="badge">{c.category}</span><span className="num strong">{money(c.total)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

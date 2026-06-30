import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();
router.use(requireAuth, requireRole('representante'));

// Aggregated dashboard for a date range (defaults to last 30 days).
router.get('/summary', (req, res) => {
  const to = req.query.to || new Date().toISOString().slice(0, 10);
  const from = req.query.from || new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);

  const salesAgg = db.prepare(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total),0) AS revenue
     FROM sales WHERE date(created_at) BETWEEN ? AND ?`
  ).get(from, to);

  const expensesAgg = db.prepare(
    `SELECT COUNT(*) AS count, COALESCE(SUM(amount),0) AS total
     FROM expenses WHERE expense_date BETWEEN ? AND ?`
  ).get(from, to);

  // Cost of goods sold over the range, from sale_items joined to product cost.
  const cogs = db.prepare(
    `SELECT COALESCE(SUM(si.qty * p.cost_price),0) AS cogs
     FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id
     WHERE date(s.created_at) BETWEEN ? AND ?`
  ).get(from, to).cogs;

  const inventory = db.prepare(
    `SELECT COUNT(*) AS skus,
            COALESCE(SUM(stock_qty * cost_price),0) AS stock_value,
            SUM(CASE WHEN stock_qty <= min_stock THEN 1 ELSE 0 END) AS low_stock
     FROM products WHERE active = 1`
  ).get();

  const salesByDay = db.prepare(
    `SELECT date(created_at) AS day, COALESCE(SUM(total),0) AS revenue, COUNT(*) AS count
     FROM sales WHERE date(created_at) BETWEEN ? AND ?
     GROUP BY day ORDER BY day`
  ).all(from, to);

  const topProducts = db.prepare(
    `SELECT p.name, p.sku, SUM(si.qty) AS qty, SUM(si.line_total) AS revenue
     FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id
     WHERE date(s.created_at) BETWEEN ? AND ?
     GROUP BY p.id ORDER BY revenue DESC LIMIT 8`
  ).all(from, to);

  const expensesByCategory = db.prepare(
    `SELECT category, COALESCE(SUM(amount),0) AS total FROM expenses
     WHERE expense_date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC`
  ).all(from, to);

  const revenue = salesAgg.revenue;
  const grossProfit = revenue - cogs;
  const netResult = revenue - cogs - expensesAgg.total;

  res.json({
    range: { from, to },
    kpis: {
      revenue, salesCount: salesAgg.count,
      expenses: expensesAgg.total, expensesCount: expensesAgg.count,
      cogs, grossProfit, netResult,
      stockValue: inventory.stock_value, skus: inventory.skus, lowStock: inventory.low_stock
    },
    salesByDay, topProducts, expensesByCategory
  });
});

export default router;

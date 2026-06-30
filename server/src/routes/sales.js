import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

// Both roles may view and create sales.
router.get('/', (req, res) => {
  const { from, to } = req.query;
  let sql = `SELECT s.*, u.name AS user_name,
               (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) AS items_count
             FROM sales s LEFT JOIN users u ON u.id = s.user_id WHERE 1=1`;
  const params = [];
  if (from) { sql += ' AND date(s.created_at) >= ?'; params.push(from); }
  if (to) { sql += ' AND date(s.created_at) <= ?'; params.push(to); }
  sql += ' ORDER BY s.created_at DESC LIMIT 500';
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const sale = db.prepare(
    `SELECT s.*, u.name AS user_name FROM sales s LEFT JOIN users u ON u.id = s.user_id WHERE s.id = ?`
  ).get(Number(req.params.id));
  if (!sale) return res.status(404).json({ error: 'Venda não encontrada.' });
  sale.items = db.prepare(
    `SELECT si.*, p.name AS product_name, p.sku FROM sale_items si
     JOIN products p ON p.id = si.product_id WHERE si.sale_id = ?`
  ).all(sale.id);
  res.json(sale);
});

router.post('/', (req, res) => {
  const { customer, payment_method, note, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Adicione pelo menos um produto à venda.' });
  }

  // Validate stock and prices up front.
  const products = new Map();
  for (const it of items) {
    const qty = Number(it.qty);
    if (!it.product_id || !qty || qty <= 0) {
      return res.status(400).json({ error: 'Cada linha precisa de um produto e quantidade positiva.' });
    }
    const p = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(Number(it.product_id));
    if (!p) return res.status(400).json({ error: 'Produto inválido na venda.' });
    if (p.stock_qty < qty) {
      return res.status(400).json({ error: `Stock insuficiente para ${p.name} (disponível: ${p.stock_qty}).` });
    }
    products.set(Number(it.product_id), p);
  }

  const tx = db.transaction(() => {
    const saleInfo = db.prepare(
      'INSERT INTO sales (user_id, customer, total, payment_method, note) VALUES (?, ?, 0, ?, ?)'
    ).run(req.user.id, (customer || 'Cliente').trim(), payment_method || 'Numerário', note || null);
    const saleId = saleInfo.lastInsertRowid;
    let total = 0;
    for (const it of items) {
      const p = products.get(Number(it.product_id));
      const qty = Number(it.qty);
      const unitPrice = it.unit_price != null ? Number(it.unit_price) : p.sale_price;
      const lineTotal = +(unitPrice * qty).toFixed(2);
      total += lineTotal;
      db.prepare('INSERT INTO sale_items (sale_id, product_id, qty, unit_price, line_total) VALUES (?, ?, ?, ?, ?)')
        .run(saleId, p.id, qty, unitPrice, lineTotal);
      db.prepare("UPDATE products SET stock_qty = stock_qty - ?, updated_at = datetime('now') WHERE id = ?")
        .run(qty, p.id);
      db.prepare('INSERT INTO stock_movements (product_id, type, qty, reason, user_id) VALUES (?, ?, ?, ?, ?)')
        .run(p.id, 'venda', qty, `Venda #${saleId}`, req.user.id);
    }
    db.prepare('UPDATE sales SET total = ? WHERE id = ?').run(+total.toFixed(2), saleId);
    return saleId;
  });

  const saleId = tx();
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId);
  sale.items = db.prepare(
    `SELECT si.*, p.name AS product_name, p.sku FROM sale_items si
     JOIN products p ON p.id = si.product_id WHERE si.sale_id = ?`
  ).all(saleId);
  res.status(201).json(sale);
});

export default router;

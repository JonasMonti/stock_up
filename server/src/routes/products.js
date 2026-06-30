import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();
router.use(requireAuth);

// Both roles can list products (colaborador needs them to register sales).
router.get('/', (req, res) => {
  const { search, lowStock } = req.query;
  let sql = 'SELECT * FROM products WHERE active = 1';
  const params = [];
  if (search) {
    sql += ' AND (name LIKE ? OR sku LIKE ? OR category LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (lowStock === '1') sql += ' AND stock_qty <= min_stock';
  sql += ' ORDER BY name';
  res.json(db.prepare(sql).all(...params));
});

// Everything below is representante-only.
router.use(requireRole('representante'));

function validateProduct(b) {
  if (!b.sku || !b.name) return 'SKU e nome são obrigatórios.';
  if (b.sale_price != null && Number(b.sale_price) < 0) return 'O preço de venda não pode ser negativo.';
  return null;
}

router.post('/', (req, res) => {
  const b = req.body || {};
  const err = validateProduct(b);
  if (err) return res.status(400).json({ error: err });
  const exists = db.prepare('SELECT id FROM products WHERE sku = ?').get(b.sku.trim());
  if (exists) return res.status(409).json({ error: 'Já existe um produto com este SKU.' });
  const info = db.prepare(
    `INSERT INTO products (sku, name, category, unit, cost_price, sale_price, stock_qty, min_stock)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    b.sku.trim(), b.name.trim(), b.category || 'Geral', b.unit || 'un',
    Number(b.cost_price) || 0, Number(b.sale_price) || 0,
    Number(b.stock_qty) || 0, Number(b.min_stock) || 0
  );
  const id = info.lastInsertRowid;
  if (Number(b.stock_qty) > 0) {
    db.prepare('INSERT INTO stock_movements (product_id, type, qty, reason, user_id) VALUES (?, ?, ?, ?, ?)')
      .run(id, 'entrada', Number(b.stock_qty), 'Stock inicial', req.user.id);
  }
  res.status(201).json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Produto não encontrado.' });
  const b = req.body || {};
  db.prepare(
    `UPDATE products SET name = ?, category = ?, unit = ?, cost_price = ?, sale_price = ?,
       min_stock = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    b.name ?? current.name, b.category ?? current.category, b.unit ?? current.unit,
    b.cost_price ?? current.cost_price, b.sale_price ?? current.sale_price,
    b.min_stock ?? current.min_stock, id
  );
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

// Stock adjustment with movement log.
router.post('/:id/stock', (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) return res.status(404).json({ error: 'Produto não encontrado.' });
  const { type, qty, reason } = req.body || {};
  const amount = Number(qty);
  if (!['entrada', 'saida', 'ajuste'].includes(type) || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Indique um tipo válido e uma quantidade positiva.' });
  }
  let newQty = product.stock_qty;
  if (type === 'entrada') newQty += amount;
  else if (type === 'saida') newQty -= amount;
  else if (type === 'ajuste') newQty = amount;
  if (newQty < 0) return res.status(400).json({ error: 'O stock não pode ficar negativo.' });

  const tx = db.transaction(() => {
    db.prepare("UPDATE products SET stock_qty = ?, updated_at = datetime('now') WHERE id = ?").run(newQty, id);
    db.prepare('INSERT INTO stock_movements (product_id, type, qty, reason, user_id) VALUES (?, ?, ?, ?, ?)')
      .run(id, type, amount, reason || null, req.user.id);
  });
  tx();
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

router.get('/:id/movements', (req, res) => {
  const rows = db.prepare(
    `SELECT m.*, u.name AS user_name FROM stock_movements m
     LEFT JOIN users u ON u.id = m.user_id
     WHERE m.product_id = ? ORDER BY m.created_at DESC LIMIT 100`
  ).all(Number(req.params.id));
  res.json(rows);
});

router.delete('/:id', (req, res) => {
  db.prepare("UPDATE products SET active = 0, updated_at = datetime('now') WHERE id = ?").run(Number(req.params.id));
  res.json({ ok: true });
});

export default router;

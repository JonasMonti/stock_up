import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();
router.use(requireAuth, requireRole('representante'));

router.get('/', (req, res) => {
  const { from, to } = req.query;
  let sql = `SELECT e.*, u.name AS user_name FROM expenses e
             LEFT JOIN users u ON u.id = e.user_id WHERE 1=1`;
  const params = [];
  if (from) { sql += ' AND e.expense_date >= ?'; params.push(from); }
  if (to) { sql += ' AND e.expense_date <= ?'; params.push(to); }
  sql += ' ORDER BY e.expense_date DESC, e.id DESC LIMIT 500';
  res.json(db.prepare(sql).all(...params));
});

router.post('/', (req, res) => {
  const { category, description, amount, expense_date } = req.body || {};
  if (!description || !amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Indique uma descrição e um valor positivo.' });
  }
  const info = db.prepare(
    `INSERT INTO expenses (user_id, category, description, amount, expense_date)
     VALUES (?, ?, ?, ?, ?)`
  ).run(req.user.id, category || 'Geral', description.trim(), Number(amount),
        expense_date || new Date().toISOString().slice(0, 10));
  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Despesa não encontrada.' });
  const { category, description, amount, expense_date } = req.body || {};
  db.prepare('UPDATE expenses SET category = ?, description = ?, amount = ?, expense_date = ? WHERE id = ?')
    .run(category ?? current.category, description ?? current.description,
         amount ?? current.amount, expense_date ?? current.expense_date, id);
  res.json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

export default router;

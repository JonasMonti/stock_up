import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();
router.use(requireAuth, requireRole('representante'));

router.get('/', (_req, res) => {
  const users = db.prepare(
    'SELECT id, name, email, role, active, created_at FROM users ORDER BY name'
  ).all();
  res.json(users);
});

router.post('/', (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Preencha nome, email, palavra-passe e perfil.' });
  }
  if (!['representante', 'colaborador'].includes(role)) {
    return res.status(400).json({ error: 'Perfil inválido.' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (exists) return res.status(409).json({ error: 'Já existe uma conta com este email.' });
  const info = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), email.toLowerCase().trim(), bcrypt.hashSync(password, 10), role);
  res.status(201).json(db.prepare('SELECT id, name, email, role, active, created_at FROM users WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Utilizador não encontrado.' });
  const { name, role, active, password } = req.body || {};
  db.prepare('UPDATE users SET name = ?, role = ?, active = ? WHERE id = ?').run(
    name ?? current.name,
    role ?? current.role,
    active === undefined ? current.active : (active ? 1 : 0),
    id
  );
  if (password) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), id);
  }
  res.json(db.prepare('SELECT id, name, email, role, active, created_at FROM users WHERE id = ?').get(id));
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'Não pode desativar a sua própria conta.' });
  db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { migrate } from './db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import productRoutes from './routes/products.js';
import salesRoutes from './routes/sales.js';
import expenseRoutes from './routes/expenses.js';
import reportRoutes from './routes/reports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;

migrate();

const app = express();

// Atrás de um túnel reverso (Tailscale Funnel / Cloudflare), o IP real do cliente
// vem em X-Forwarded-For. Necessário para o limitador de tentativas por IP.
app.set('trust proxy', 1);

// CORS: por predefinição aberto (dev e app nativa, que não envia Origin). Se
// STOCKUP_ORIGINS estiver definido (lista separada por vírgulas), restringe o
// acesso do browser a essas origens.
const allowedOrigins = (process.env.STOCKUP_ORIGINS || '')
  .split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors(allowedOrigins.length ? {
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
} : undefined));

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'StockUp API' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/reports', reportRoutes);

// Serve the built frontend in production, if present.
const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Ocorreu um erro no servidor.' });
});

app.listen(PORT, () => {
  console.log(`StockUp API a correr em http://localhost:${PORT}`);
});

import jwt from 'jsonwebtoken';

const DEV_SECRET = 'stockup-dev-secret-change-me';
const SECRET = process.env.STOCKUP_SECRET || DEV_SECRET;
const TOKEN_TTL = '12h';

// Em produção (servidor exposto na internet) recusa arrancar com o segredo de dev:
// um segredo conhecido permitiria a qualquer pessoa forjar tokens válidos.
if (process.env.NODE_ENV === 'production' && SECRET === DEV_SECRET) {
  throw new Error('STOCKUP_SECRET não está definido. Defina um segredo forte em produção.');
}

export function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Sessão necessária. Inicie sessão para continuar.' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'A sessão expirou. Inicie sessão novamente.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Sem permissão para esta área.' });
    }
    next();
  };
}

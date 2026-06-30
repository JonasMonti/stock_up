// Limitador de tentativas em memória, por IP. Sem dependências externas.
// Pensado para proteger o login de força-bruta quando a API está exposta na internet.
// (Em memória = reinicia com o processo; suficiente para um servidor único.)
export function rateLimit({ windowMs = 15 * 60 * 1000, max = 10 } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || 'desconhecido';
    let entry = hits.get(ip);

    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const retry = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retry));
      return res.status(429).json({ error: 'Demasiadas tentativas. Tente novamente mais tarde.' });
    }

    // Limpeza preguiçosa para o mapa não crescer indefinidamente.
    if (hits.size > 5000) {
      for (const [key, val] of hits) if (now > val.resetAt) hits.delete(key);
    }
    next();
  };
}

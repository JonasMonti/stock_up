const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' });
const num = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 });

export const money = (v) => eur.format(Number(v) || 0);
export const qty = (v) => num.format(Number(v) || 0);

export function dateTime(s) {
  if (!s) return '—';
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z');
  return d.toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function dateOnly(s) {
  if (!s) return '—';
  const d = new Date(s.length <= 10 ? s + 'T00:00:00' : s);
  return d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
export function todayISO() { return new Date().toISOString().slice(0, 10); }
export function daysAgoISO(n) { return new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); }
export function initials(name) {
  return (name || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

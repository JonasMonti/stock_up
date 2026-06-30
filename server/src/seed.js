import bcrypt from 'bcryptjs';
import { db, migrate } from './db.js';

migrate();

const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
if (userCount > 0) {
  console.log('A base de dados já tem dados. Seed ignorado.');
  process.exit(0);
}

const insertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
);
insertUser.run('Ana Representante', 'rep@stockup.pt', bcrypt.hashSync('rep123', 10), 'representante');
insertUser.run('Bruno Colaborador', 'colab@stockup.pt', bcrypt.hashSync('colab123', 10), 'colaborador');

const insertProduct = db.prepare(
  `INSERT INTO products (sku, name, category, unit, cost_price, sale_price, stock_qty, min_stock)
   VALUES (@sku, @name, @category, @unit, @cost_price, @sale_price, @stock_qty, @min_stock)`
);
const products = [
  { sku: 'CAM-001', name: 'Câmara IP Dome 4MP', category: 'Videovigilância', unit: 'un', cost_price: 38.0, sale_price: 79.9, stock_qty: 24, min_stock: 6 },
  { sku: 'NVR-008', name: 'Gravador NVR 8 canais', category: 'Videovigilância', unit: 'un', cost_price: 95.0, sale_price: 189.0, stock_qty: 7, min_stock: 3 },
  { sku: 'CAB-UTP', name: 'Cabo UTP Cat6 (rolo 305m)', category: 'Cablagem', unit: 'rolo', cost_price: 42.0, sale_price: 89.0, stock_qty: 12, min_stock: 4 },
  { sku: 'ALM-CTR', name: 'Central de Alarme Híbrida', category: 'Alarmes', unit: 'un', cost_price: 110.0, sale_price: 219.0, stock_qty: 4, min_stock: 5 },
  { sku: 'SEN-PIR', name: 'Sensor PIR sem fios', category: 'Alarmes', unit: 'un', cost_price: 9.5, sale_price: 24.9, stock_qty: 60, min_stock: 15 },
  { sku: 'SWT-08P', name: 'Switch PoE 8 portas', category: 'Redes', unit: 'un', cost_price: 48.0, sale_price: 99.0, stock_qty: 3, min_stock: 4 },
  { sku: 'FNT-12V', name: 'Fonte alimentação 12V 5A', category: 'Acessórios', unit: 'un', cost_price: 7.0, sale_price: 18.5, stock_qty: 40, min_stock: 10 },
  { sku: 'DSC-2TB', name: 'Disco rígido 2TB Surveillance', category: 'Acessórios', unit: 'un', cost_price: 55.0, sale_price: 109.0, stock_qty: 9, min_stock: 4 }
];
const seedProducts = db.transaction((rows) => rows.forEach((p) => insertProduct.run(p)));
seedProducts(products);

console.log('Seed concluído.');
console.log('  Representante  rep@stockup.pt / rep123   (acesso total)');
console.log('  Colaborador    colab@stockup.pt / colab123  (só vendas)');
process.exit(0);

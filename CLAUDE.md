# StockUp — notas para o agente

App de gestão de stock/vendas/despesas/relatórios. Monorepo simples com três pacotes.

## Estrutura
- `server/` — API Express + SQLite (`node:sqlite`, sem deps nativas). Entrada: `src/index.js`.
  - `src/db.js` schema + helper `db.transaction(fn)`. `src/auth.js` JWT + `requireAuth`/`requireRole`.
  - `src/routes/*` — auth, users, products, sales, expenses, reports.
  - `npm run seed` cria BD + dados demo. BD em `server/stockup.db` (ignorada no git).
- `web/` — React + Vite. `src/App.jsx` faz o routing com guardas por perfil.
  - `src/auth.jsx` contexto de sessão; `src/api.js` cliente fetch com token Bearer.
  - Páginas em `src/pages/`, design system em `src/styles.css`.
- `mobile/` — app nativa Expo (React Native). **Segundo cliente da mesma API**, não toca no SQLite.
  - `src/api.js` cliente fetch com URL base **absoluto e configurável** (`expo-secure-store` guarda token + URL do servidor). `src/auth.js` espelha o `web`. Ecrãs em `src/screens/`.
  - Perfis iguais ao web: separadores filtrados em `App.js` (colaborador só vê Vendas).
  - Correr: `npx expo start` + Expo Go. Detalhes em `mobile/README.md`.

## Perfis
- `representante`: acesso total. `colaborador`: só `/vendas`.
- Regra aplicada no servidor (`requireRole('representante')`) e no cliente (`Guard repOnly`, nav filtrada).

## Regras
- Requer Node 24+ (usa `node:sqlite`). Parâmetros SQLite não aceitam `undefined` nem `boolean` — usar `null`/`0`/`1`.
- Vendas reduzem stock e geram `stock_movements` numa transação.
- Valores monetários sempre em monospace tabular (classe `.num`/`.mono`), moeda EUR (`src/format.js`).

# StockUp

Aplicação de gestão de **stock, vendas, despesas e relatórios** para PC e telemóvel.
Uma única base de dados partilhada (SQLite) servida por uma API. Há **três clientes** dessa
mesma API — todos partilham a base de dados porque partilham o servidor:

- **`server/`** — API Express + SQLite (fonte única da base de dados).
- **`web/`** — web app responsiva e instalável (PWA) para PC e telemóvel.
- **`mobile/`** — app nativa iOS/Android (Expo). Ver `mobile/README.md`.

## Perfis de acesso

| Perfil | Acesso |
|---|---|
| **Representante** | Tudo: Stock, Vendas, Despesas, Relatórios, Utilizadores |
| **Colaborador** | Apenas Vendas |

As permissões são aplicadas no servidor (rotas protegidas por perfil) **e** na interface
(navegação e rotas filtradas). Entre com a sua conta para ver a sua área.

## Tecnologias

- **Backend**: Node + Express + SQLite nativo (`node:sqlite`), JWT + bcrypt. Sem dependências nativas.
- **Frontend**: React + Vite, responsivo, PWA. Tipografia Space Grotesk / Inter / IBM Plex Mono.

## Como correr (desenvolvimento)

```bash
# 1) API + base de dados
cd server
npm install
npm run seed     # cria a BD e contas/produtos de demonstração (só na 1.ª vez)
npm start        # http://localhost:4000

# 2) Frontend (noutro terminal)
cd web
npm install
npm run dev      # http://localhost:5173  (faz proxy de /api -> :4000)
```

Abra **http://localhost:5173**.

## Produção (um só processo)

```bash
cd web && npm install && npm run build   # gera web/dist
cd ../server && npm install && npm start  # serve a API e o frontend em :4000
```

## Contas de demonstração

| Perfil | Email | Palavra-passe |
|---|---|---|
| Representante | `rep@stockup.pt` | `rep123` |
| Colaborador | `colab@stockup.pt` | `colab123` |

## Instalar no telemóvel

Estando o telemóvel na mesma rede, aceda a `http://IP-DO-PC:5173` (dev) ou `:4000` (produção)
e use "Adicionar ao ecrã principal". A app abre em ecrã inteiro e partilha a mesma base de dados.

## Configuração

- `STOCKUP_SECRET` — segredo JWT (defina em produção).
- `STOCKUP_DB` — caminho do ficheiro SQLite (predefinição: `server/stockup.db`).
- `PORT` — porta da API (predefinição: 4000).

## Descarregar a app Android

Página de download: **https://jonasmonti.github.io/stock_up/**

APK direto (última versão): **https://github.com/JonasMonti/stock_up/releases/latest/download/StockUp.apk**

> Por predefinição a app liga ao servidor configurado no build. O endereço pode ser
> alterado dentro da app (ecrã de login → "Servidor"). Ver `DEPLOY.md` para pôr o
> servidor acessível na internet (Tailscale Funnel) e recompilar/apontar a app.

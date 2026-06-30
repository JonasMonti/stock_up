# StockUp — App móvel (nativa)

App nativa iOS/Android em **Expo (React Native)**. É um **segundo cliente** da mesma API
do `server/` — partilha a base de dados porque partilha o servidor, tal como o `web/`.
Não abre o ficheiro SQLite diretamente.

## O que inclui

- **Login** com a mesma conta do web, token guardado em `expo-secure-store`.
- **Vendas** — lista por período (hoje / 7 / 30 dias), nova venda (carrinho + stock),
  detalhe da venda. Disponível para os dois perfis.
- **Stock** e **Relatórios** — apenas para o perfil `representante` (mesmas regras do web).
- Configuração do **endereço do servidor** dentro da app (ecrã de login → "Servidor").

## Como correr (desenvolvimento)

Pré-requisito: o `server/` a correr (ver `../README.md`).

```bash
cd mobile
npm install
npx expo start
```

Depois:

1. Instala a app **Expo Go** no telemóvel (App Store / Play Store).
2. Garante que o telemóvel e o PC estão **na mesma rede Wi-Fi**.
3. Lê o QR code que aparece no terminal com a Expo Go.
4. No ecrã de login, abre **"Servidor"** e mete o endereço da API com o **IP do PC**
   (não `localhost`), ex.: `http://192.168.1.50:4000`.
   - Descobre o IP do PC com `ip addr` (Linux) ou `ipconfig` (Windows).
5. Entra com uma conta de demonstração (`rep@stockup.pt` / `rep123`).

## Configuração

- O URL predefinido da API está em `app.json` → `expo.extra.apiUrl`.
- Pode ser alterado em tempo de execução no ecrã de login (guardado no dispositivo).
- Quando o servidor estiver na cloud/Tailscale, basta apontar este endereço para lá —
  o resto da app não muda.

## Build nativo (mais tarde)

Para gerar APK/IPA instaláveis (sem Expo Go) usa-se o EAS Build:
`npx eas build -p android` / `-p ios`. Fica para a fase de distribuição.

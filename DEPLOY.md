# StockUp — Servidor em casa na internet + app instalável

Guia para pôr o **servidor de casa acessível na internet** (via Tailscale Funnel, grátis,
sem domínio, contorna o CGNAT) e gerar a **app móvel instalável** (sem Expo Go).

Arquitetura:

```
  Internet ──► Tailscale Funnel ──► server/ (API, em casa) ──► stockup.db (fica na máquina)
   web + app móvel        URL https fixo            ▲ só a API é exposta; a BD nunca
```

A base de dados continua a ser **uma só, partilhada**, e nunca é exposta diretamente —
tudo passa pela API.

---

## 1. Preparar a máquina (Raspberry Pi / mini-PC, Linux)

```bash
# Node 24+ (necessário: o servidor usa node:sqlite). Ex.: via nvm
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install 24
node --version          # confirmar >= 24

# sqlite3 CLI (para os backups)
sudo apt update && sudo apt install -y sqlite3

# Copiar o projeto para a máquina (ex.: ~/stockup) e instalar
cd ~/stockup/server && npm install
cd ~/stockup/web && npm install && npm run build   # gera web/dist (o site de PC)
```

## 2. Configurar e arrancar a API

```bash
cd ~/stockup/server
cp .env.example .env
# Editar .env:
#  - NODE_ENV=production
#  - STOCKUP_SECRET=<segredo aleatório>   (obrigatório; senão o servidor recusa arrancar)
#    Gerar:  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
node --env-file-if-exists=.env src/seed.js   # 1.ª vez: cria a BD + contas demo
```

Arrancar como serviço (arranca no boot, reinicia se falhar):

```bash
# Ajustar User/WorkingDirectory/caminho do node em stockup.service (use `which node`)
sudo cp stockup.service /etc/systemd/system/stockup.service
sudo systemctl daemon-reload
sudo systemctl enable --now stockup
journalctl -u stockup -f        # ver logs / confirmar "StockUp API a correr"
```

O servidor (API **+ site de PC**) fica em `http://localhost:4000` na máquina.

## 3. Expor na internet com Tailscale Funnel

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up                       # login na conta Tailscale
sudo tailscale funnel --bg 4000         # expõe :4000 publicamente em HTTPS
tailscale funnel status                 # mostra o URL público: https://<maquina>.<tailnet>.ts.net
```

Notas:
- Pode ser preciso ativar **HTTPS/MagicDNS** e **Funnel** no painel da Tailscale — os
  comandos indicam o link quando necessário.
- O URL `https://<maquina>.<tailnet>.ts.net` é **fixo** e tem **HTTPS automático**.
- Testar: abrir esse URL no browser → deve aparecer o site StockUp.

## 4. Backups automáticos

```bash
crontab -e
# Adicionar (backup diário às 02:00, guarda os últimos 30):
0 2 * * * /home/pi/stockup/server/scripts/backup.sh /home/pi/stockup-backups >> /home/pi/stockup-backup.log 2>&1
```

> Recomendação: copiar a pasta de backups para fora da máquina (outro disco / nuvem).

---

## 5. App móvel instalável (sem Expo Go) — EAS Build

A app já lê o URL do servidor do build (`STOCKUP_API_URL`) e permite alterá-lo no login.

```bash
npm install -g eas-cli
cd ~/stockup/mobile
eas login                       # conta Expo (grátis)
eas build:configure
```

Pôr o URL do Funnel no `eas.json` (perfis `preview` e `production`), no campo
`env.STOCKUP_API_URL`, ex.: `https://stockup-pi.tailxxxx.ts.net`.

### Android (grátis)
```bash
eas build -p android --profile preview      # gera um APK na cloud da Expo
```
No fim dá um link para transferir o **APK**. No telemóvel, transferir e instalar
(ativar "instalar de fontes desconhecidas"). Pronto — app nativa, sem Expo Go.

### iPhone (requer conta Apple Developer ~99€/ano)
```bash
eas build -p ios --profile preview          # pede credenciais Apple
```
Sem a conta Apple Developer não é possível instalar uma app própria num iPhone
(limitação da Apple, não do projeto). Com ela, instala-se via TestFlight ou ad-hoc.

---

## Checklist de segurança (porque está público)

- [ ] `STOCKUP_SECRET` forte e único no `.env` (o servidor recusa arrancar sem ele em produção).
- [ ] `NODE_ENV=production`.
- [ ] Trocar as palavras-passe das contas demo (ou removê-las).
- [ ] Login já tem limite de tentativas por IP (força-bruta).
- [ ] Backups a correr e testados (restaurar um para confirmar).
- [ ] Manter a máquina e o Node atualizados.
- [ ] (Opcional) Restringir quem acede via **Tailscale ACLs** ou **Funnel** só nas rotas necessárias.

import Constants from 'expo-constants';

// URL predefinido do servidor StockUp. Pode ser alterado dentro da app (ecrã de
// login → "Servidor"), o que é guardado de forma persistente. Em produção isto
// passará a ser o nome/endereço do servidor (LAN, Tailscale ou domínio).
//
// Numa build neutra este valor vem vazio — a app pede o endereço no 1.º arranque
// (ecrã de login → "Servidor") e guarda-o. Pode ser pré-preenchido no build via
// STOCKUP_API_URL (ver app.config.js).
//
// Nota: a partir do telemóvel, "localhost" refere-se ao próprio telemóvel — usa o
// IP do PC na rede local (ex.: http://192.168.1.50:4000) ou o URL público.
export const DEFAULT_API_URL = Constants.expoConfig?.extra?.apiUrl || '';

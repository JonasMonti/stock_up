import Constants from 'expo-constants';

// URL predefinido do servidor StockUp. Pode ser alterado dentro da app (ecrã de
// login → "Servidor"), o que é guardado de forma persistente. Em produção isto
// passará a ser o nome/endereço do servidor (LAN, Tailscale ou domínio).
//
// Nota: a partir do telemóvel, "localhost" refere-se ao próprio telemóvel — para
// desenvolvimento usa o IP do PC na rede local (ex.: http://192.168.1.50:4000).
export const DEFAULT_API_URL =
  Constants.expoConfig?.extra?.apiUrl || 'http://localhost:4000';

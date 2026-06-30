import * as SecureStore from 'expo-secure-store';
import { DEFAULT_API_URL } from './config';

// Equivalente nativo de web/src/api.js. Diferenças face ao web:
//  - O URL base é absoluto e configurável (o nativo não tem origem própria).
//  - O token e o URL do servidor são guardados em expo-secure-store.
const TOKEN_KEY = 'stockup_token';
const URL_KEY = 'stockup_api_url';

let token = null;
let baseUrl = DEFAULT_API_URL;

// Lê token e URL persistidos. Chamar uma vez no arranque, antes de qualquer pedido.
export async function initApi() {
  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
    const savedUrl = await SecureStore.getItemAsync(URL_KEY);
    if (savedUrl) baseUrl = savedUrl;
  } catch {
    // Armazenamento indisponível — seguimos com os valores predefinidos.
  }
  return { token, baseUrl };
}

export function getBaseUrl() { return baseUrl; }

export async function setBaseUrl(url) {
  baseUrl = String(url || '').trim().replace(/\/+$/, '');
  await SecureStore.setItemAsync(URL_KEY, baseUrl);
}

export function getToken() { return token; }

export async function setToken(t) {
  token = t || null;
  if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request(method, path, body) {
  if (!baseUrl) {
    const err = new Error('Defina primeiro o endereço do servidor (toque em "Servidor").');
    err.noServer = true;
    throw err;
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('Não foi possível ligar ao servidor. Verifique o endereço e a ligação à rede.');
    err.network = true;
    throw err;
  }

  let data = null;
  try { data = await res.json(); } catch { /* sem corpo */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || 'Pedido falhou.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b),
  put: (p, b) => request('PUT', p, b),
  del: (p) => request('DELETE', p),
};

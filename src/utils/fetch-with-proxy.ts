import { Dispatcher, ProxyAgent, fetch as undiciFetch } from "undici";

let proxyAgent: ProxyAgent | undefined;
let initialized = false;

/**
 * Собирает HTTP-URL прокси из переменных окружения:
 *   PROXY_IP, PROXY_PORT, PROXY_LOGIN (опц.), PROXY_PASSWORD (опц.)
 * Поддерживает Basic-auth: http://login:password@ip:port
 */
const buildProxyUrl = (): string | null => {
  const ip = process.env.PROXY_IP;
  const port = process.env.PROXY_PORT;

  if (!ip || !port) {
    return null;
  }

  const portNumber = Number(port);
  if (!Number.isInteger(portNumber) || portNumber <= 0 || portNumber > 65535) {
    console.error(`[Proxy] Некорректный PROXY_PORT: ${port}`);
    return null;
  }

  const login = process.env.PROXY_LOGIN;
  const password = process.env.PROXY_PASSWORD;

  const auth =
    login && password
      ? `${encodeURIComponent(login)}:${encodeURIComponent(password)}@`
      : "";

  return `http://${auth}${ip}:${portNumber}`;
};

/**
 * Возвращает кешированный ProxyAgent (или undefined, если прокси не настроен).
 */
const getProxyAgent = (): Dispatcher | undefined => {
  if (initialized) return proxyAgent;
  initialized = true;

  const proxyUrl = buildProxyUrl();
  if (!proxyUrl) {
    console.log("[Proxy] HTTP-прокси не настроен (PROXY_IP / PROXY_PORT)");
    return undefined;
  }

  try {
    proxyAgent = new ProxyAgent(proxyUrl);
    console.log(
      `[Proxy] Используется HTTP-прокси: ${proxyUrl.replace(/\/\/.*@/, "//***@")}`,
    );
    return proxyAgent;
  } catch (error) {
    console.error("[Proxy] Не удалось создать ProxyAgent:", error);
    proxyAgent = undefined;
    return undefined;
  }
};

/**
 * Аналог нативного fetch, но с автоматическим проксированием через HTTP-прокси
 * (если заданы PROXY_IP и PROXY_PORT).
 */
export const fetchWithProxy = async (
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> => {
  const agent = getProxyAgent();

  const undiciInit: any = { ...init };
  if (agent) {
    undiciInit.dispatcher = agent;
  }

  return undiciFetch(input as any, undiciInit) as unknown as Promise<Response>;
};

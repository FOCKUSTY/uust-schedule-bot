import { Agent, Dispatcher, fetch as undiciFetch } from "undici";
import { SocksProxyAgent } from "socks-proxy-agent";

let dispatcher: Dispatcher | undefined;
let initialized = false;

/**
 * Собирает SOCKS5-URL из переменных окружения:
 *   PROXY_IP, PROXY_PORT, PROXY_LOGIN (опц.), PROXY_PASSWORD (опц.)
 */
const buildSocksUrl = (): string | null => {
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

  return `socks5://${auth}${ip}:${port}`;
}

/**
 * Возвращает undici-диспетчер, работающий через SOCKS5-прокси.
 * Если PROXY_IP/PROXY_PORT не заданы — прокси не используется.
 */
const getDispatcher = (): Dispatcher | undefined => {
  if (initialized) return dispatcher;
  initialized = true;

  const proxyUrl = buildSocksUrl();
  if (!proxyUrl) {
    console.log("[Proxy] SOCKS-прокси не настроен (PROXY_IP / PROXY_PORT)");
    return undefined;
  }

  try {
    const socksAgent = new SocksProxyAgent(proxyUrl);

    dispatcher = new Agent({
      connect: (opts, callback) => {
        socksAgent
          .connect({} as never, {
            host: opts.hostname,
            port:
              typeof opts.port === "string"
                ? parseInt(opts.port, 10)
                : opts.port,
            secureEndpoint: opts.protocol === "https:",
            servername: opts.servername ?? opts.hostname,
          })
          .then((socket) => callback(null, socket))
          .catch((error) => callback(error, null));
      },
    });

    console.log(
      `[Proxy] Используется SOCKS5-прокси: ${proxyUrl.replace(/\/\/.*@/, "//***@")}`,
    );
    return dispatcher;
  } catch (error) {
    console.error("[Proxy] Не удалось создать SOCKS5-диспетчер:", error);
    dispatcher = undefined;
    return undefined;
  }
}

/**
 * Аналог нативного fetch, но с автоматическим проксированием через SOCKS5
 * (если заданы PROXY_IP и PROXY_PORT).
 */
export const fetchWithProxy = async (
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> => {
  const agent = getDispatcher();

  const undiciInit: any = { ...init };
  if (agent) {
    undiciInit.dispatcher = agent;
  }

  return undiciFetch(input as any, undiciInit) as unknown as Promise<Response>;
}

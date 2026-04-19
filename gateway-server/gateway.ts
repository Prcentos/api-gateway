import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { jwt } from "@elysiajs/jwt";
import { readFileSync, existsSync, watch } from "fs";
import { join } from "path";
import { createServer as createProxyServer } from "http";
import { request as proxyRequest } from "http";
import * as yaml from "yaml";
import chokidar from "chokidar";
import { initLogger, getLogger } from "./utils/logger";
import { initMonitor, getMonitor } from "./utils/monitor";

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function parseWindowMs(window: string): number {
  const num = parseInt(window);
  if (window.endsWith("s")) return num * 1000;
  if (window.endsWith("m")) return num * 60000;
  if (window.endsWith("h")) return num * 3600000;
  if (window.endsWith("d")) return num * 86400000;
  return 60000;
}

interface GatewayConfig {
  server: {
    startPort: number;
    maxAttempts: number;
    timeoutMs: number;
    host: string;
  };
  jwt: {
    secret: string;
    issuer: string;
    expiresIn: string;
  };
  cors: {
    origin: string;
    methods: string[];
    headers: string[];
    credentials: boolean;
  };
  rateLimit: {
    global: { max: number; window: string };
    routes: { path: string; max: number; window: string }[];
  };
  routes: {
    path: string;
    target: string;
    auth: boolean;
    timeoutMs: number;
  }[];
  logger: {
    splitByDay: boolean;
    logDir: string;
    level: string;
  };
  monitor: {
    enabled: boolean;
    metricsPath: string;
  };
}

let config: GatewayConfig;
let app: Elysia;
let logger: ReturnType<typeof getLogger>;
let monitor: ReturnType<typeof getMonitor>;

function loadConfig(configPath: string = "/app/config/gateway.yaml"): GatewayConfig {
  if (!existsSync(configPath)) {
    throw new Error(`Config file not found: ${configPath}`);
  }

  const configFile = readFileSync(configPath, "utf-8");
  const parsed = yaml.parse(configFile);

  const config: GatewayConfig = {
    server: {
      startPort: parsed.server?.startPort || 3000,
      maxAttempts: parsed.server?.maxAttempts || 10,
      timeoutMs: parsed.server?.timeoutMs || 5000,
      host: parsed.server?.host || "0.0.0.0",
    },
    jwt: {
      secret: process.env.JWT_SECRET || "default-secret-change-in-production",
      issuer: parsed.jwt?.issuer || "gateway",
      expiresIn: parsed.jwt?.expiresIn || "24h",
    },
    cors: {
      origin: parsed.cors?.origin || "*",
      methods: parsed.cors?.methods || ["GET", "POST", "PUT", "DELETE", "PATCH"],
      headers: parsed.cors?.headers || ["Content-Type", "Authorization"],
      credentials: parsed.cors?.credentials ?? true,
    },
    rateLimit: {
      global: parsed.rateLimit?.global || { max: 100, window: "1m" },
      routes: parsed.rateLimit?.routes || [],
    },
    routes: parsed.routes || [],
    logger: {
      splitByDay: parsed.logger?.splitByDay ?? true,
      logDir: parsed.logger?.logDir || "/app/logs",
      level: parsed.logger?.level || "info",
    },
    monitor: {
      enabled: parsed.monitor?.enabled ?? true,
      metricsPath: parsed.monitor?.metricsPath || "/gateway/metrics",
    },
  };

  return config;
}

async function findAvailablePort(startPort: number, maxAttempts: number): Promise<number> {
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    const available = await checkPortAvailable(port);
    if (available) {
      return port;
    }
    logger.warn(`Port ${port} is in use, trying next port`);
  }
  throw new Error(`No available port found after ${maxAttempts} attempts`);
}

function checkPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createProxyServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close();
      resolve(true);
    });
    server.listen(port, "0.0.0.0");
  });
}

function setupWatchConfig(): void {
  const configPath = "/app/config/gateway.yaml";

  if (!existsSync(configPath)) {
    return;
  }

  chokidar.watch(configPath).on("change", async (path) => {
    logger.info(`Config file changed: ${path}`);
    try {
      config = loadConfig();
      logger.info("Config reloaded successfully");
    } catch (error) {
      logger.error(`Failed to reload config: ${error}`);
    }
  });
}

function createProxyHandler(target: string, timeout: number) {
  return async ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    const targetUrl = target + url.pathname;

    const startTime = Date.now();

    return new Promise((resolve) => {
      const req = proxyRequest(targetUrl, {
        method: request.method,
        headers: Object.fromEntries(
          Object.entries(request.headers).filter(([, v]) => v !== null)
        ),
        timeout,
      }, (res) => {
        const responseTime = Date.now() - startTime;
        monitor.recordRequest(url.pathname, res.statusCode || 500, responseTime);

        const headers = new Headers();
        res.headers && Object.entries(res.headers).forEach(([k, v]) => {
          if (v) headers.set(k, v);
        });

        resolve(
          new Response(res, {
            status: res.statusCode,
            headers,
          })
        );
      });

      req.on("error", (error) => {
        const responseTime = Date.now() - startTime;
        monitor.recordRequest(url.pathname, 502, responseTime);
        logger.error(`Proxy error: ${error.message}`);

        resolve(
          new Response(JSON.stringify({ error: "Bad Gateway" }), {
            status: 502,
            headers: { "Content-Type": "application/json" },
          })
        );
      });

      req.on("timeout", () => {
        req.destroy();
        const responseTime = Date.now() - startTime;
        monitor.recordRequest(url.pathname, 504, responseTime);
        logger.error("Proxy timeout");

        resolve(
          new Response(JSON.stringify({ error: "Gateway Timeout" }), {
            status: 504,
            headers: { "Content-Type": "application/json" },
          })
        );
      });

      request.body && request.arrayBuffer().then((body) => {
        req.write(Buffer.from(body));
      });

      req.end();
    });
  };
}

async function createApp(): Promise<Elysia> {
  app = new Elysia()
    .use(
      cors({
        origin: config.cors.origin,
        methods: config.cors.methods,
        headers: config.cors.headers,
        credentials: config.cors.credentials,
      })
    )
    .use(
      jwt({
        name: "jwt",
        secret: config.jwt.secret,
        issuer: config.jwt.issuer,
        expiring: config.jwt.expiresIn,
      })
    )
    .use(
      ({ request, error, path }) => {
        const ip = request.headers.get("x-forwarded-for") || request.headers.get("cf-connecting-ip") || "unknown";
        const key = `${ip}:${path}`;
        const now = Date.now();
        const windowMs = parseWindowMs(config.rateLimit.global.window);
        
        let record = rateLimitStore.get(key);
        if (!record || now > record.resetTime) {
          record = { count: 0, resetTime: now + windowMs };
          rateLimitStore.set(key, record);
        }
        
        record.count++;
        
        if (record.count > config.rateLimit.global.max) {
          return error(429, "Too Many Requests");
        }
      }
    )
    .get("/gateway/health", () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
    }))
    .get("/gateway/monitor", ({ error }) => {
      const data = monitor.getData();
      return {
        totalRequests: data.totalRequests,
        successRequests: data.successRequests,
        failedRequests: data.failedRequests,
        qps: data.qps,
        avgResponseTime: data.avgResponseTime.toFixed(2),
        uptime: Math.floor((Date.now() - data.startTime) / 1000),
      };
    })
    .get("/gateway/metrics", () => {
      return monitor.getMetrics();
    })
    .get("/gateway/admin/config", ({ error }) => {
      return {
        routes: config.routes,
        cors: config.cors,
        rateLimit: config.rateLimit,
      };
    })
    .post(
      "/gateway/admin/reload",
      async ({ request, error }) => {
        try {
          config = loadConfig();
          return { success: true, message: "Config reloaded" };
        } catch (e: any) {
          return error(500, e.message);
        }
      },
      {
        beforeHandle: async ({ cookie: { auth }, error }) => {
          const token = auth?.value;
          if (!token) {
            return error(401, "Unauthorized");
          }
        },
      }
    );

  for (const route of config.routes) {
    const method = route.auth ? "all" : "get";

    if (route.auth) {
      app = app.all(route.path + "/:path*", async ({ request, path, error, cookie: { auth } }) => {
        const token = auth?.value;

        if (!token) {
          return error(401, "Unauthorized");
        }

        const decoded = await app.jwt.verify(token);
        if (!decoded) {
          return error(401, "Invalid token");
        }

        const proxyHandler = createProxyHandler(route.target, route.timeoutMs);
        return proxyHandler({ request: request as any });
      });
    } else {
      app = app.all(route.path + "/:path*", ({ request }) => {
        const proxyHandler = createProxyHandler(route.target, route.timeoutMs);
        return proxyHandler({ request: request as any });
      });
    }
  }

  return app;
}

async function start(): Promise<void> {
  try {
    config = loadConfig();
  } catch (e: any) {
    console.error("Failed to load config:", e.message);
    process.exit(1);
  }

  logger = initLogger(config.logger);
  monitor = initMonitor();

  logger.info("Starting gateway...");

  const port = await findAvailablePort(config.server.startPort, config.server.maxAttempts);

  setupWatchConfig();

  await createApp();

  app.listen({
    port,
    hostname: config.server.host,
  });

  logger.info(`Gateway listening on ${config.server.host}:${port}`);
  console.log(`Gateway is running at http://${config.server.host}:${port}`);
}

start().catch((e) => {
  console.error("Failed to start gateway:", e);
  process.exit(1);
});

export { app, config, logger, monitor };
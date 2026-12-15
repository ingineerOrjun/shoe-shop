// Runs the /api routes inside the Vite dev and preview servers, so `npm run dev` needs no Netlify CLI.
import type { Plugin, ViteDevServer, PreviewServer } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";

type Loader = () => Promise<{ handle: (req: Request, ip?: string) => Promise<Response> }>;

function middleware(load: Loader) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? "/";
    if (!url.startsWith("/api/") && !url.startsWith("/sitemap.xml")) return next();
    try {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v); else if (v) headers.set(k, v.join(", "));
      const request = new Request(`http://${req.headers.host}${url}`, {
        method: req.method, headers,
        body: ["GET", "HEAD"].includes(req.method ?? "GET") ? undefined : Buffer.concat(chunks),
      });
      const { handle } = await load();
      const response = await handle(request, req.socket.remoteAddress ?? "local");
      res.statusCode = response.status;
      response.headers.forEach((v, k) => res.setHeader(k, v));
      const setCookie = response.headers.getSetCookie?.();
      if (setCookie?.length) res.setHeader("set-cookie", setCookie);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) {
      console.error(e);
      res.statusCode = 500;
      res.end("Server error");
    }
  };
}

export function apiPlugin(): Plugin {
  return {
    name: "reelo-api",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(middleware(() => server.ssrLoadModule("/server/api.ts") as any));
    },
    configurePreviewServer(server: PreviewServer) {
      let mod: ReturnType<Loader> | null = null;
      server.middlewares.use(middleware(() => (mod ??= import("vite").then(async ({ createServer }) => {
        const vite = await createServer({ root: server.config.root, server: { middlewareMode: true, hmr: false }, appType: "custom", configFile: false });
        return vite.ssrLoadModule("/server/api.ts") as any;
      }))));
    },
  };
}

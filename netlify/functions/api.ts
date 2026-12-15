// Netlify Function serving every /api route (see server/api.ts) and /sitemap.xml
import type { Config, Context } from "@netlify/functions";
import { handle } from "../../server/api.js";

export default (req: Request, context: Context) => handle(req, context.ip);

export const config: Config = {
  path: ["/api/*", "/sitemap.xml"],
};

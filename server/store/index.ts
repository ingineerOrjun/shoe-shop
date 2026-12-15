import type { Store } from "../types.js";
import { localStore } from "./local.js";
import { supabaseStore } from "./supabase.js";

let store: Store | null = null;

/** Supabase when SUPABASE_URL is set, otherwise the local JSON file in .data/ */
export function getStore(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return (store = supabaseStore(url, key));
  if (url && !key) throw new Error("SUPABASE_URL is set but SUPABASE_SERVICE_ROLE_KEY is missing.");
  if (process.env.NETLIFY || process.env.CONTEXT === "production") {
    throw new Error("No database configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify.");
  }
  return (store = localStore());
}

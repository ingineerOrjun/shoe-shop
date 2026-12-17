import type { Store } from "../types.js";
import { localStore } from "./local.js";
import { supabaseStore } from "./supabase.js";
import { localMode } from "../runtime.js";

let store: Store | null = null;

/**
 * Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
 * The local JSON file only in local mode (REELO_LOCAL_STORE=1). Anything else is a configuration error.
 */
export function getStore(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) return (store = supabaseStore(url, key));
  if (url || key) throw new Error("Database misconfigured: set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  if (localMode()) return (store = localStore());
  throw new Error("No database configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
}

// Production store: Supabase Postgres + Supabase Storage (bucket "photos").
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server only, never sent to the browser).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { StoreRefusal, type ImageFile, type NewOrder, type Order, type OrderOptions, type OrderStatus, type Photo, type Product, type ProductInput, type StockChange, type Store } from "../types.js";
import { productSlots } from "../catalog.js";

const BUCKET = "photos";
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
const PRODUCT_COLUMNS = "id,name,style,art_type,price,sale_price,genders,uses,description,available,is_new,is_sample,position,created_at,product_colours(name,position),product_sizes(size),product_stock(colour,size,quantity)";
const ORDER_COLUMNS = "*,order_items(product_id,product_name,colour,size,quantity,unit_price,id)";

const REFUSALS = ["out_of_stock", "rate_limited", "stock_changed", "bad_transition", "unknown_variant"] as const;
function fail(what: string, error: { message: string } | null): never {
  // Refusals raised by the SQL functions ("out_of_stock:volt|Ember|41") become StoreRefusal
  const m = error?.message?.match(/^(\w+)(?::(.*))?$/);
  const code = REFUSALS.find(c => c === m?.[1]);
  if (code) throw new StoreRefusal(code, m?.[2] ?? "");
  throw new Error(`Supabase ${what} failed: ${error?.message ?? "unknown error"}`);
}

function toProduct(r: any): Product {
  return {
    id: r.id, name: r.name, style: r.style, type: r.art_type, price: r.price, salePrice: r.sale_price,
    colours: (r.product_colours ?? []).sort((a: any, b: any) => a.position - b.position).map((c: any) => c.name),
    genders: r.genders ?? [], uses: r.uses ?? [],
    sizes: (r.product_sizes ?? []).map((s: any) => s.size).sort((a: number, b: number) => a - b),
    description: r.description, available: r.available, isNew: r.is_new, isSample: r.is_sample,
    position: r.position, createdAt: r.created_at,
    stock: (r.product_stock ?? []).map((x: any) => ({ colour: x.colour, size: x.size, quantity: x.quantity })),
  };
}
function toOrder(r: any): Order {
  return {
    id: r.id, number: Number(r.number), createdAt: r.created_at, status: r.status,
    customerName: r.customer_name, phone: r.phone, fulfilment: r.fulfilment, address: r.address,
    paymentMethod: r.payment_method, total: r.total,
    items: (r.order_items ?? []).sort((a: any, b: any) => a.id - b.id).map((i: any) => ({
      productId: i.product_id, productName: i.product_name, colour: i.colour, size: i.size, quantity: i.quantity, unitPrice: i.unit_price,
    })),
  };
}

export function supabaseStore(url: string, key: string): Store {
  const db: SupabaseClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  async function removePhotos(slots: string[]) {
    const { data, error } = await db.from("photos").delete().in("slot", slots).select("path,thumb_path");
    if (error) fail("photo delete", error);
    const paths = (data ?? []).flatMap(r => [r.path, r.thumb_path]);
    if (paths.length) await db.storage.from(BUCKET).remove(paths); // leftover files are harmless, so errors are ignored
  }

  return {
    kind: "supabase",
    async listProducts() {
      const { data, error } = await db.from("products").select(PRODUCT_COLUMNS).order("position").order("name");
      if (error) fail("product list", error);
      return data.map(toProduct);
    },
    async getProduct(id) {
      const { data, error } = await db.from("products").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle();
      if (error) fail("product read", error);
      return data ? toProduct(data) : null;
    },
    async saveProduct(p: ProductInput) {
      const { error } = await db.rpc("save_product", { p });
      if (error) fail("product save", error);
      return (await this.getProduct(p.id))!;
    },
    async setStock(productId: string, changes: StockChange[]) {
      const { error } = await db.rpc("set_stock", { pid: productId, changes });
      if (error) fail("stock save", error);
    },
    async deleteProduct(id) {
      await removePhotos(productSlots(id));
      const { error } = await db.from("products").delete().eq("id", id);
      if (error) fail("product delete", error);
    },
    async deleteSampleProducts() {
      const { data, error } = await db.from("products").select("id").eq("is_sample", true);
      if (error) fail("sample list", error);
      for (const { id } of data) await this.deleteProduct(id);
      return data.length;
    },
    async listPhotos() {
      const { data, error } = await db.from("photos").select("slot,url,thumb");
      if (error) fail("photo list", error);
      return data as Photo[];
    },
    async savePhoto(slot: string, large: ImageFile, small: ImageFile) {
      const stamp = Date.now().toString(36);
      const path = `${slot}/${stamp}-l.${EXT[large.type]}`;
      const thumbPath = `${slot}/${stamp}-s.${EXT[small.type]}`;
      const opts = { cacheControl: "31536000", upsert: false };
      for (const [p, f] of [[path, large], [thumbPath, small]] as const) {
        const { error } = await db.storage.from(BUCKET).upload(p, f.bytes, { ...opts, contentType: f.type });
        if (error) fail("photo upload", error);
      }
      const pub = (p: string) => db.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
      const { data: old } = await db.from("photos").select("path,thumb_path").eq("slot", slot).maybeSingle();
      const photo = { slot, url: pub(path), thumb: pub(thumbPath) };
      const { error } = await db.from("photos").upsert({ ...photo, path, thumb_path: thumbPath, updated_at: new Date().toISOString() });
      if (error) fail("photo save", error);
      if (old) await db.storage.from(BUCKET).remove([old.path, old.thumb_path]);
      return photo;
    },
    async deletePhoto(slot) { await removePhotos([slot]); },
    async createOrder(o: NewOrder, opts: OrderOptions) {
      const { data, error } = await db.rpc("create_order", {
        o: { ...o, idempotencyKey: opts.idempotencyKey, clientHash: opts.clientHash },
        max_per_client: opts.maxPerClientPerHour, max_per_phone: opts.maxPerPhonePerHour,
      });
      if (error) fail("order save", error);
      const { data: full, error: e2 } = await db.from("orders").select(ORDER_COLUMNS).eq("id", (data as any).id).single();
      if (e2) fail("order read", e2);
      return { order: toOrder(full), duplicate: Boolean((data as any).duplicate) };
    },
    async listOrders() {
      const { data, error } = await db.from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false }).limit(500);
      if (error) fail("order list", error);
      return data.map(toOrder);
    },
    async updateOrderStatus(id: string, status: OrderStatus) {
      const { error } = await db.rpc("set_order_status", { oid: id, new_status: status });
      if (error?.message === "order_not_found") return null;
      if (error) fail("order update", error);
      const { data, error: e2 } = await db.from("orders").select(ORDER_COLUMNS).eq("id", id).maybeSingle();
      if (e2) fail("order read", e2);
      return data ? toOrder(data) : null;
    },
    async countLoginFailures(clientHash: string, sinceMs: number) {
      const { count, error } = await db.from("login_attempts").select("id", { count: "exact", head: true })
        .eq("client_hash", clientHash).gt("created_at", new Date(sinceMs).toISOString());
      if (error) fail("login check", error);
      return count ?? 0;
    },
    async recordLoginFailure(clientHash: string) {
      const { error } = await db.from("login_attempts").insert({ client_hash: clientHash });
      if (error) fail("login record", error);
      // Keep the table small: forget attempts older than a day
      await db.from("login_attempts").delete().lt("created_at", new Date(Date.now() - 86_400_000).toISOString());
    },
    async clearLoginFailures(clientHash: string) {
      const { error } = await db.from("login_attempts").delete().eq("client_hash", clientHash);
      if (error) fail("login clear", error);
    },
  };
}

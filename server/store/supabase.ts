// Production store: Supabase Postgres + Supabase Storage (bucket "photos").
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server only, never sent to the browser).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ImageFile, NewOrder, Order, OrderStatus, Photo, Product, ProductInput, Store } from "../types.js";
import { productSlots } from "../catalog.js";

const BUCKET = "photos";
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
const PRODUCT_COLUMNS = "id,name,style,art_type,price,sale_price,genders,uses,description,available,is_new,is_sample,position,created_at,product_colours(name,position),product_sizes(size)";
const ORDER_COLUMNS = "*,order_items(product_id,product_name,colour,size,quantity,unit_price,id)";

function fail(what: string, error: { message: string } | null): never {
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
    async createOrder(o: NewOrder) {
      const { data, error } = await db.rpc("create_order", { o });
      if (error) fail("order save", error);
      const { data: full, error: e2 } = await db.from("orders").select(ORDER_COLUMNS).eq("id", (data as any).id).single();
      if (e2) fail("order read", e2);
      return toOrder(full);
    },
    async listOrders() {
      const { data, error } = await db.from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false }).limit(500);
      if (error) fail("order list", error);
      return data.map(toOrder);
    },
    async updateOrderStatus(id: string, status: OrderStatus) {
      const { data, error } = await db.from("orders").update({ status }).eq("id", id).select(ORDER_COLUMNS).maybeSingle();
      if (error) fail("order update", error);
      return data ? toOrder(data) : null;
    },
  };
}

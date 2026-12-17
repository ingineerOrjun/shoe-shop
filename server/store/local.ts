// Local development store: one JSON file plus an uploads folder in .data/ (or LOCAL_DATA_DIR).
// Only used when REELO_LOCAL_STORE=1 (dev server, tests, npm start). Never in production: see store/index.ts.
// It follows the same rules as the SQL functions in supabase/migrations: stock, limits, duplicates, statuses.
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { StoreRefusal, canMoveOrder, type ImageFile, type NewOrder, type Order, type OrderOptions, type OrderStatus, type Photo, type Product, type ProductInput, type StockChange, type StockRow, type Store } from "../types.js";
import { SAMPLE_PRODUCTS, sampleStock } from "../../scripts/sample-products.js";
import { productSlots } from "../catalog.js";

interface StoredOrder extends Order { clientHash: string; idempotencyKey: string | null }
interface Db { products: Product[]; photos: Photo[]; orders: StoredOrder[]; nextOrder: number; loginFailures: { clientHash: string; at: number }[] }
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export const LOCAL_FILES_ROUTE = "/api/files/";
const HOUR = 3600_000;

// Resolved when used, so loading this file on Netlify (where it is never used) cannot fail
const projectRoot = () => fileURLToPath(new URL("../../", import.meta.url));

/** One row per listed colour x size, keeping existing counts */
function syncStock(colours: string[], sizes: number[], old: StockRow[] = []): StockRow[] {
  return colours.flatMap(colour => sizes.map(size => ({ colour, size, quantity: old.find(r => r.colour === colour && r.size === size)?.quantity ?? 0 })));
}
const publicOrder = ({ clientHash, idempotencyKey, ...o }: StoredOrder): Order => o;

export function localStore(dir = path.resolve(projectRoot(), process.env.LOCAL_DATA_DIR || ".data")): Store & { readFile(name: string): Promise<{ bytes: Uint8Array; type: string } | null> } {
  const file = path.resolve(dir, "db.json");
  const uploads = path.resolve(dir, "uploads");
  let queue: Promise<unknown> = Promise.resolve();
  let created: Promise<void> | null = null;
  let tmpCount = 0;

  // First run: start with the sample products (and sample stock) so the site has something to show
  async function ensureFile() {
    if (await fs.access(file).then(() => true, () => false)) return;
    await (created ??= save({
      products: SAMPLE_PRODUCTS.map(p => ({ ...p, createdAt: p.createdAt ?? new Date().toISOString(), stock: sampleStock(p) })),
      photos: [], orders: [], nextOrder: 1, loginFailures: [],
    }).finally(() => { created = null; }));
  }
  async function load(): Promise<Db> {
    await ensureFile();
    const db: Db = JSON.parse(await fs.readFile(file, "utf8"));
    // Files written before stock existed: every variant starts at 0
    for (const p of db.products) p.stock = syncStock(p.colours, p.sizes, p.stock);
    db.loginFailures ??= [];
    return db;
  }
  async function save(db: Db) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${++tmpCount}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.rename(tmp, file);
  }
  /** Runs read-modify-write steps one at a time, like a database transaction. A throw saves nothing. */
  function tx<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
    const run = queue.then(async () => { const db = await load(); const out = await fn(db); await save(db); return out; });
    queue = run.catch(() => {});
    return run;
  }
  const read = async () => { await queue; return load(); };
  const byPosition = (a: Product, b: Product) => a.position - b.position || a.name.localeCompare(b.name);
  async function removeFiles(p?: Photo) {
    for (const u of p ? [p.url, p.thumb] : []) await fs.rm(path.join(uploads, path.basename(u)), { force: true });
  }

  return {
    kind: "local",
    async listProducts() { return (await read()).products.sort(byPosition); },
    async getProduct(id) { return (await read()).products.find(p => p.id === id) ?? null; },
    saveProduct(input: ProductInput) {
      return tx(db => {
        const i = db.products.findIndex(p => p.id === input.id);
        const prev = db.products[i];
        const p: Product = { ...input, createdAt: input.createdAt ?? prev?.createdAt ?? new Date().toISOString(), stock: syncStock(input.colours, input.sizes, prev?.stock) };
        if (i < 0) db.products.push(p); else db.products[i] = p;
        return p;
      });
    },
    setStock(productId: string, changes: StockChange[]) {
      return tx(db => {
        const p = db.products.find(x => x.id === productId);
        if (!p) throw new StoreRefusal("unknown_variant", productId);
        for (const c of changes) {
          const row = p.stock.find(r => r.colour === c.colour && r.size === c.size);
          if (!row) throw new StoreRefusal("unknown_variant", `${c.colour}|${c.size}`);
          if (c.expected !== undefined && row.quantity !== c.expected) throw new StoreRefusal("stock_changed", `${c.colour}|${c.size}`);
        }
        for (const c of changes) p.stock.find(r => r.colour === c.colour && r.size === c.size)!.quantity = c.quantity;
      });
    },
    async deleteProduct(id) {
      const gone = await tx(db => {
        db.products = db.products.filter(p => p.id !== id);
        const photos = db.photos.filter(p => productSlots(id).includes(p.slot));
        db.photos = db.photos.filter(p => !photos.includes(p));
        return photos;
      });
      for (const p of gone) await removeFiles(p);
    },
    async deleteSampleProducts() {
      const ids = (await read()).products.filter(p => p.isSample).map(p => p.id);
      for (const id of ids) await this.deleteProduct(id);
      return ids.length;
    },
    async listPhotos() { return (await read()).photos; },
    async savePhoto(slot: string, large: ImageFile, small: ImageFile) {
      await fs.mkdir(uploads, { recursive: true });
      const stamp = Date.now().toString(36);
      const names = [`${slot}-${stamp}-l.${EXT[large.type]}`, `${slot}-${stamp}-s.${EXT[small.type]}`];
      await fs.writeFile(path.join(uploads, names[0]), large.bytes);
      await fs.writeFile(path.join(uploads, names[1]), small.bytes);
      const photo: Photo = { slot, url: LOCAL_FILES_ROUTE + names[0], thumb: LOCAL_FILES_ROUTE + names[1] };
      const old = await tx(db => {
        const prev = db.photos.find(p => p.slot === slot);
        db.photos = [...db.photos.filter(p => p.slot !== slot), photo];
        return prev;
      });
      await removeFiles(old);
      return photo;
    },
    async deletePhoto(slot) {
      const old = await tx(db => { const prev = db.photos.find(p => p.slot === slot); db.photos = db.photos.filter(p => p.slot !== slot); return prev; });
      await removeFiles(old);
    },
    createOrder(o: NewOrder, opts: OrderOptions) {
      return tx(db => {
        if (opts.idempotencyKey) {
          const first = db.orders.find(x => x.idempotencyKey === opts.idempotencyKey);
          if (first) return { order: publicOrder(first), duplicate: true };
        }
        const since = Date.now() - HOUR;
        const recent = db.orders.filter(x => Date.parse(x.createdAt) > since);
        if (recent.filter(x => x.clientHash === opts.clientHash).length >= opts.maxPerClientPerHour
          || recent.filter(x => x.phone === o.phone && x.status !== "cancelled").length >= opts.maxPerPhonePerHour) {
          throw new StoreRefusal("rate_limited");
        }
        // Check every line first, then take the pairs: all or nothing
        const rows = o.items.map(i => {
          const row = db.products.find(p => p.id === i.productId)?.stock.find(r => r.colour === i.colour && r.size === i.size);
          if (!row || row.quantity < i.quantity) throw new StoreRefusal("out_of_stock", `${i.productId}|${i.colour}|${i.size}`);
          return row;
        });
        o.items.forEach((i, n) => { rows[n].quantity -= i.quantity; });
        const order: StoredOrder = { ...o, id: randomUUID(), number: db.nextOrder++, status: "new", createdAt: new Date().toISOString(), clientHash: opts.clientHash, idempotencyKey: opts.idempotencyKey };
        db.orders.push(order);
        return { order: publicOrder(order), duplicate: false };
      });
    },
    async listOrders() { return (await read()).orders.slice().sort((a, b) => b.number - a.number).map(publicOrder); },
    updateOrderStatus(id: string, status: OrderStatus) {
      return tx(db => {
        const o = db.orders.find(x => x.id === id);
        if (!o) return null;
        if (o.status === status) return publicOrder(o);
        if (!canMoveOrder(o.status, status)) throw new StoreRefusal("bad_transition", `${o.status}>${status}`);
        if (status === "cancelled") {
          for (const i of o.items) {
            const row = db.products.find(p => p.id === i.productId)?.stock.find(r => r.colour === i.colour && r.size === i.size);
            if (row) row.quantity += i.quantity; // variants deleted since the order are skipped
          }
        }
        o.status = status;
        return publicOrder(o);
      });
    },
    async countLoginFailures(clientHash, sinceMs) { return (await read()).loginFailures.filter(f => f.clientHash === clientHash && f.at > sinceMs).length; },
    recordLoginFailure(clientHash) {
      return tx(db => { db.loginFailures = [...db.loginFailures.filter(f => f.at > Date.now() - 24 * HOUR), { clientHash, at: Date.now() }]; });
    },
    clearLoginFailures(clientHash) { return tx(db => { db.loginFailures = db.loginFailures.filter(f => f.clientHash !== clientHash); }); },
    async readFile(name: string) {
      const safe = path.basename(name);
      const ext = safe.split(".").pop() as string;
      const type = Object.entries(EXT).find(([, e]) => e === ext)?.[0];
      if (!type || safe !== name) return null;
      try { return { bytes: new Uint8Array(await fs.readFile(path.join(uploads, safe))), type }; } catch { return null; }
    },
  };
}

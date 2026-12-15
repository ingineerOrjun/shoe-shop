// Local development store: one JSON file plus an uploads folder in .data/ (or LOCAL_DATA_DIR).
// Used when SUPABASE_URL is not set. Not for production: Netlify's servers do not keep files.
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import type { ImageFile, NewOrder, Order, OrderStatus, Photo, Product, ProductInput, Store } from "../types.js";
import { SAMPLE_PRODUCTS } from "../../scripts/sample-products.js";
import { productSlots } from "../catalog.js";

interface Db { products: Product[]; photos: Photo[]; orders: Order[]; nextOrder: number }
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export const LOCAL_FILES_ROUTE = "/api/files/";

// Resolved when used, so loading this file on Netlify (where it is never used) cannot fail
const projectRoot = () => fileURLToPath(new URL("../../", import.meta.url));

export function localStore(dir = path.resolve(projectRoot(), process.env.LOCAL_DATA_DIR || ".data")): Store & { readFile(name: string): Promise<{ bytes: Uint8Array; type: string } | null> } {
  const file = path.resolve(dir, "db.json");
  const uploads = path.resolve(dir, "uploads");
  let queue: Promise<unknown> = Promise.resolve();
  let created: Promise<void> | null = null;
  let tmpCount = 0;

  // First run: start with the sample products so the site has something to show. Runs once.
  async function ensureFile() {
    if (await fs.access(file).then(() => true, () => false)) return;
    await (created ??= save({ products: SAMPLE_PRODUCTS.map(p => ({ ...p, createdAt: p.createdAt ?? new Date().toISOString() })), photos: [], orders: [], nextOrder: 1 })
      .finally(() => { created = null; }));
  }
  async function load(): Promise<Db> {
    await ensureFile();
    return JSON.parse(await fs.readFile(file, "utf8"));
  }
  async function save(db: Db) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${++tmpCount}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.rename(tmp, file);
  }
  /** Runs read-modify-write steps one at a time */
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
        const p: Product = { ...input, createdAt: input.createdAt ?? db.products[i]?.createdAt ?? new Date().toISOString() };
        if (i < 0) db.products.push(p); else db.products[i] = p;
        return p;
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
    createOrder(o: NewOrder) {
      return tx(db => {
        const order: Order = { ...o, id: randomUUID(), number: db.nextOrder++, status: "new", createdAt: new Date().toISOString() };
        db.orders.push(order);
        return order;
      });
    },
    async listOrders() { return (await read()).orders.slice().sort((a, b) => b.number - a.number); },
    updateOrderStatus(id: string, status: OrderStatus) {
      return tx(db => { const o = db.orders.find(x => x.id === id); if (o) o.status = status; return o ?? null; });
    },
    async readFile(name: string) {
      const safe = path.basename(name);
      const ext = safe.split(".").pop() as string;
      const type = Object.entries(EXT).find(([, e]) => e === ext)?.[0];
      if (!type || safe !== name) return null;
      try { return { bytes: new Uint8Array(await fs.readFile(path.join(uploads, safe))), type }; } catch { return null; }
    },
  };
}

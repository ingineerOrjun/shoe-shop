import { COLORS } from "../src/art.js";
import { STYLES, USES, GENDERS, ART_TYPES } from "../src/data.js";
import type { ClientProduct, Product, ProductInput } from "./types.js";

export const COLOUR_NAMES = Object.keys(COLORS);
export const ID_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
/** Photo slots used by the site. Product views: p-<id>, p-<id>-2 (pair), -3 (detail), -4 (sole). */
export const SITE_SLOTS = ["hero", "feature", "campaign", "everyday", "story", "store", "cat-men", "cat-women", "cat-sports", "cat-casual", "cat-sneakers", "cat-kids"];
export const isValidSlot = (s: string) => SITE_SLOTS.includes(s) || /^p-[a-z0-9-]{1,40}$/.test(s);
/** Photo slots for one product: side, pair, detail, sole */
export const productSlots = (id: string) => ["p-" + id, "p-" + id + "-2", "p-" + id + "-3", "p-" + id + "-4"];
/** p-volt-3 -> volt */
export const slotProduct = (s: string) => (s.startsWith("p-") ? s.slice(2).replace(/-[234]$/, "") : null);

export const salePriceOf = (p: Product) => (p.salePrice != null && p.salePrice < p.price ? p.salePrice : null);
/** The price a customer pays for one pair */
export const unitPrice = (p: Product) => salePriceOf(p) ?? p.price;

export function toClient(p: Product): ClientProduct {
  const sale = salePriceOf(p);
  return {
    id: p.id, name: p.name, style: p.style, type: p.type,
    price: sale ?? p.price, was: sale != null ? p.price : null,
    cols: p.colours, gender: p.genders, uses: p.uses, sizes: p.sizes,
    added: Date.parse(p.createdAt), desc: p.description, isNew: p.isNew, sample: p.isSample,
    // No pairs of any colour or size: shown as unavailable
    available: p.available && p.stock.some(r => r.quantity > 0),
    soldOut: p.stock.filter(r => r.quantity <= 0).map(r => `${r.colour}|${r.size}`),
  };
}

export class InputError extends Error {
  constructor(message: string, public field?: string) { super(message); }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const int = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
function list(v: unknown, allowed: string[], field: string, label: string, min = 1): string[] {
  const l = Array.isArray(v) ? [...new Set(v.map(str))] : [];
  if (l.length < min) throw new InputError(`Choose at least ${min} ${label}.`, field);
  const bad = l.find(x => !allowed.includes(x));
  if (bad) throw new InputError(`"${bad}" is not a known ${label.replace(/s$/, "")}.`, field);
  return allowed.filter(x => l.includes(x));
}

/** Checks a product from the admin form. Throws InputError with a readable message. */
export function parseProduct(body: any, existing?: Product | null): ProductInput {
  const id = str(body?.id).toLowerCase();
  if (!ID_RE.test(id) || /-[234]$/.test(id)) throw new InputError("Use 1 to 40 lowercase letters, numbers and dashes for the link name, for example stride-volt.", "id");
  const name = str(body.name);
  if (name.length < 2 || name.length > 80) throw new InputError("Give the product a name of 2 to 80 characters.", "name");
  const style = str(body.style);
  if (!STYLES.includes(style)) throw new InputError("Choose a category.", "style");
  const type = str(body.type);
  if (!ART_TYPES.includes(type)) throw new InputError("Choose a drawing to show when there is no photo.", "type");
  const price = int(body.price);
  if (!Number.isInteger(price) || price < 1 || price > 1_000_000) throw new InputError("Enter the regular price in whole rupees.", "price");
  const rawSale = body.salePrice;
  let salePrice: number | null = null;
  if (rawSale !== null && rawSale !== undefined && String(rawSale).trim() !== "") {
    salePrice = int(rawSale);
    if (!Number.isInteger(salePrice) || salePrice < 1) throw new InputError("Enter the sale price in whole rupees, or leave it empty.", "salePrice");
    if (salePrice >= price) throw new InputError("The sale price must be lower than the regular price.", "salePrice");
  }
  const colours = list(body.colours, COLOUR_NAMES, "colours", "colours");
  const genders = list(body.genders, GENDERS, "genders", "genders");
  const uses = list(body.uses, USES, "uses", "uses");
  const sizes = [...new Set((Array.isArray(body.sizes) ? body.sizes : []).map(int))].sort((a, b) => (a as number) - (b as number)) as number[];
  if (!sizes.length || sizes.some(s => !Number.isInteger(s) || s < 15 || s > 50)) throw new InputError("Add at least one EU size between 15 and 50.", "sizes");
  const description = str(body.description);
  if (description.length > 1000) throw new InputError("Keep the description under 1,000 characters.", "description");
  const position = Number.isInteger(int(body.position)) ? int(body.position) : existing?.position ?? 1000;
  if (position < 0 || position > 1_000_000) throw new InputError("Use a display order between 0 and 1,000,000.", "position");
  return {
    id, name, style, type, price, salePrice, colours, genders, uses, sizes, description,
    available: body.available !== false,
    isNew: body.isNew === true,
    isSample: existing?.isSample ?? false,
    position,
    createdAt: existing?.createdAt,
  };
}

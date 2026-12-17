import { InputError, unitPrice } from "./catalog.js";
import type { NewOrder, Order, OrderItem, Product, Store } from "./types.js";
import { PAYMENT_METHODS } from "./payments.js";

const npr = (n: number) => "NPR " + n.toLocaleString("en-IN");

export const MAX_QTY = 9;
const MAX_LINES = 20;
/** Orders allowed per hour from one connection, and per phone number (cancelled ones excepted). Settings can change them. */
const limit = (v: string | undefined, d: number) => (v && /^\d{1,5}$/.test(v) && Number(v) > 0 ? Number(v) : d);
export const orderLimits = () => ({
  maxPerClientPerHour: limit(process.env.ORDER_LIMIT_PER_CONNECTION, 5),
  maxPerPhonePerHour: limit(process.env.ORDER_LIMIT_PER_PHONE, 3),
});

/** The one-time checkout key: a UUID, or none */
export function idempotencyKey(v: unknown): string | null {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v) ? v.toLowerCase() : null;
}

export const soldOutMessage = (p: Pick<Product, "name">, colour: string, size: number, left: number) =>
  left > 0
    ? `Only a few pairs of ${p.name}, ${colour}, EU ${size} are left. Lower the quantity in your bag and try again.`
    : `${p.name}, ${colour}, EU ${size} has just sold out. Remove it from your bag or choose another size.`;

/** 98XXXXXXXX style Nepali mobile number. Accepts spaces, dashes and a +977 / 977 prefix. */
export function normalisePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.replace(/[\s-]/g, "").replace(/^(\+?977)/, "");
  return /^9\d{9}$/.test(s) ? s : null;
}

/**
 * Validates an order from the browser. Prices come from the database; prices sent by the browser are ignored.
 * Throws InputError with a message the customer can act on.
 */
export async function buildOrder(body: any, store: Store): Promise<NewOrder> {
  if (!body || typeof body !== "object") throw new InputError("The order could not be read. Reload the page and try again.");
  const customerName = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (customerName.length < 2 || customerName.length > 80) throw new InputError("Enter your full name.", "name");
  const phone = normalisePhone(body.phone);
  if (!phone) throw new InputError("Enter a 10-digit mobile number starting with 9, for example 98XXXXXXXX.", "phone");
  const fulfilment = body.fulfilment === "delivery" ? "delivery" : body.fulfilment === "pickup" ? "pickup" : null;
  if (!fulfilment) throw new InputError("Choose pickup or delivery.", "fulfilment");
  const address = typeof body.address === "string" ? body.address.trim() : "";
  if (fulfilment === "delivery" && address.length < 5) throw new InputError("Add a delivery address.", "address");
  if (address.length > 300) throw new InputError("Keep the address under 300 characters.", "address");
  const paymentMethod = body.paymentMethod ?? "cash";
  if (!PAYMENT_METHODS.includes(paymentMethod)) throw new InputError("Only cash payment is available at the moment.");

  const lines = Array.isArray(body.items) ? body.items : [];
  if (!lines.length) throw new InputError("Your bag is empty.");
  if (lines.length > MAX_LINES) throw new InputError(`Order at most ${MAX_LINES} different items at a time.`);

  const products = new Map((await store.listProducts()).map(p => [p.id, p]));
  const merged = new Map<string, OrderItem>();
  for (const l of lines) {
    const p = products.get(String(l?.id));
    if (!p) throw new InputError("One of the shoes in your bag is no longer listed. Remove it and try again.");
    if (!p.available) throw new InputError(`${p.name} is not available right now. Remove it and try again.`);
    if (!p.colours.includes(l.col)) throw new InputError(`Choose a listed colour for ${p.name}.`);
    const size = Number(l.size);
    if (!p.sizes.includes(size)) throw new InputError(`EU ${l.size} is not listed for ${p.name}.`);
    const q = l.q; // a whole number, not text: nothing is guessed from loose input
    if (typeof q !== "number" || !Number.isInteger(q) || q < 1 || q > MAX_QTY) throw new InputError(`Choose 1 to ${MAX_QTY} pairs of ${p.name}.`);
    const key = `${p.id}|${l.col}|${size}`;
    const prev = merged.get(key);
    const quantity = (prev?.quantity ?? 0) + q;
    if (quantity > MAX_QTY) throw new InputError(`Choose 1 to ${MAX_QTY} pairs of ${p.name}, EU ${size}.`);
    // Friendly early check; the store takes the stock atomically and has the final say
    const left = p.stock.find(r => r.colour === l.col && r.size === size)?.quantity ?? 0;
    if (left < quantity) throw new InputError(soldOutMessage(p, l.col, size, left), "stock");
    merged.set(key, { productId: p.id, productName: p.name, colour: l.col, size, quantity, unitPrice: unitPrice(p) });
  }
  const items = [...merged.values()];
  const total = items.reduce((n, i) => n + i.quantity * i.unitPrice, 0);
  // The bag showed one total; if prices changed since, ask the customer to look again rather than charge silently
  if (typeof body.expectedTotal === "number" && body.expectedTotal !== total) {
    throw new InputError(`Prices have changed since you added these shoes. Your new total is ${npr(total)}. Check your bag and place the order again.`, "price_changed");
  }
  return { customerName, phone, fulfilment, address: fulfilment === "delivery" ? address : "", paymentMethod, items, total };
}

/** Plain-text summary for the customer and the shop */
export function orderText(o: Order | NewOrder): string {
  return [
    "number" in o ? `Order #${o.number}` : null,
    `Name: ${o.customerName}`,
    `Mobile: ${o.phone}`,
    o.fulfilment === "pickup" ? "Pick up at the shop" : `Delivery in Kathmandu Valley: ${o.address}`,
    ...o.items.map(i => `${i.quantity} x ${i.productName}, ${i.colour}, EU ${i.size}, ${npr(i.quantity * i.unitPrice)}`),
    `Total: ${npr(o.total)} (cash${o.fulfilment === "delivery" ? ", delivery charge to be confirmed" : ""})`,
  ].filter(Boolean).join("\n");
}

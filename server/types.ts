export interface Product {
  id: string;
  name: string;
  style: string;
  /** Which drawn shoe to show when there is no photo: runner, court, boot, flat, sandal, kids */
  type: string;
  /** Regular price in NPR */
  price: number;
  /** Sale price in NPR, or null when not on sale */
  salePrice: number | null;
  colours: string[];
  genders: string[];
  uses: string[];
  sizes: number[];
  description: string;
  available: boolean;
  isNew: boolean;
  /** Demonstration product from the seed script */
  isSample: boolean;
  /** Featured order, lowest first */
  position: number;
  createdAt: string;
  /** Pairs in stock for every listed colour x size */
  stock: StockRow[];
}
export interface StockRow { colour: string; size: number; quantity: number }
/** An owner's stock edit. `expected` is the count the owner saw; the save is refused if it changed. */
export interface StockChange { colour: string; size: number; quantity: number; expected?: number }
export type ProductInput = Omit<Product, "createdAt" | "stock"> & { createdAt?: string };

/** What the browser gets: the same shape the prototype used */
export interface ClientProduct {
  id: string; name: string; style: string; type: string;
  price: number; was: number | null;
  cols: string[]; gender: string[]; uses: string[]; sizes: number[];
  added: number; available: boolean; desc: string; isNew: boolean;
  /** Demonstration product from the seed script */
  sample: boolean;
  /** "Colour|size" variants with no pairs left. Exact counts are never sent to shoppers. */
  soldOut: string[];
}

/** A photo slot ("hero", "p-volt", "p-volt-2"...) with a large image and a small one for cards */
export interface Photo { slot: string; url: string; thumb: string }

export const ORDER_STATUSES = ["new", "confirmed", "ready", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type Fulfilment = "pickup" | "delivery";

export interface OrderItem {
  productId: string;
  productName: string;
  colour: string;
  size: number;
  quantity: number;
  /** Price per pair in NPR, read from the database when the order was placed */
  unitPrice: number;
}
export interface NewOrder {
  customerName: string;
  phone: string;
  fulfilment: Fulfilment;
  address: string;
  /** Only "cash" for now. eSewa and Khalti will be added later (see server/payments.ts). */
  paymentMethod: string;
  items: OrderItem[];
  total: number;
}
export interface OrderOptions {
  /** One-time key from the checkout; a repeat returns the first order */
  idempotencyKey: string | null;
  /** Keyed hash of the customer's IP address (never the raw address) */
  clientHash: string;
  maxPerClientPerHour: number;
  maxPerPhonePerHour: number;
}
/** Order statuses can move freely, except that "cancelled" is final (its pairs went back to stock) */
export const canMoveOrder = (from: OrderStatus, to: OrderStatus) => from !== "cancelled" && ORDER_STATUSES.includes(to);

/** A refusal from the store that the customer or owner can act on */
export class StoreRefusal extends Error {
  constructor(public code: "out_of_stock" | "rate_limited" | "stock_changed" | "bad_transition" | "unknown_variant", public detail = "") {
    super(code + (detail ? ":" + detail : ""));
  }
}

export interface Order extends NewOrder {
  id: string;
  number: number;
  status: OrderStatus;
  createdAt: string;
}

export interface Store {
  readonly kind: "local" | "supabase";
  listProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  saveProduct(p: ProductInput): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  deleteSampleProducts(): Promise<number>;
  listPhotos(): Promise<Photo[]>;
  /** Stores the large and small image and points the slot at them, replacing any old files */
  savePhoto(slot: string, large: ImageFile, small: ImageFile): Promise<Photo>;
  deletePhoto(slot: string): Promise<void>;
  /** Owner stock edits. Throws StoreRefusal("stock_changed") if a count moved since the owner saw it. */
  setStock(productId: string, changes: StockChange[]): Promise<void>;
  /** Takes stock and saves the order in one step. Throws StoreRefusal for out_of_stock / rate_limited. */
  createOrder(o: NewOrder, opts: OrderOptions): Promise<{ order: Order; duplicate: boolean }>;
  listOrders(): Promise<Order[]>;
  /** Throws StoreRefusal("bad_transition") when leaving "cancelled". Cancelling returns the pairs to stock. */
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null>;
  /** Failed owner sign-ins for this client since the given time (shared by every server instance) */
  countLoginFailures(clientHash: string, sinceMs: number): Promise<number>;
  recordLoginFailure(clientHash: string): Promise<void>;
  clearLoginFailures(clientHash: string): Promise<void>;
}

export interface ImageFile { bytes: Uint8Array; type: "image/webp" | "image/jpeg" | "image/png" }

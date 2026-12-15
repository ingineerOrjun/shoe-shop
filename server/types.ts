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
}
export type ProductInput = Omit<Product, "createdAt"> & { createdAt?: string };

/** What the browser gets: the same shape the prototype used */
export interface ClientProduct {
  id: string; name: string; style: string; type: string;
  price: number; was: number | null;
  cols: string[]; gender: string[]; uses: string[]; sizes: number[];
  added: number; available: boolean; desc: string; isNew: boolean;
  /** Demonstration product from the seed script */
  sample: boolean;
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
  createOrder(o: NewOrder): Promise<Order>;
  listOrders(): Promise<Order[]>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null>;
}

export interface ImageFile { bytes: Uint8Array; type: "image/webp" | "image/jpeg" | "image/png" }

// Adds the SAMPLE products to the database (Supabase if SUPABASE_URL is set, otherwise .data/).
//   npm run seed          add or refresh the sample products
//   npm run seed:remove   delete every sample product (and its photos), keep your own products
import { getStore } from "../server/store/index.js";
import { SAMPLE_PRODUCTS } from "./sample-products.js";

const store = getStore();
if (process.argv.includes("--remove")) {
  const n = await store.deleteSampleProducts();
  console.log(`Removed ${n} sample products from the ${store.kind} database.`);
} else {
  for (const p of SAMPLE_PRODUCTS) await store.saveProduct(p);
  console.log(`Added ${SAMPLE_PRODUCTS.length} SAMPLE products to the ${store.kind} database. Remove them with: npm run seed:remove`);
}

// Adds the SAMPLE products to the database (Supabase if SUPABASE_URL is set, otherwise .data/).
//   npm run seed          add or refresh the sample products
//   npm run seed:remove   delete every sample product (and its photos), keep your own products
process.env.REELO_LOCAL_STORE ??= "1"; // seeding from your computer may use the local store
import { getStore } from "../server/store/index.js";
import { SAMPLE_PRODUCTS, sampleStock } from "./sample-products.js";

const store = getStore();
if (process.argv.includes("--remove")) {
  const n = await store.deleteSampleProducts();
  console.log(`Removed ${n} sample products from the ${store.kind} database.`);
} else {
  for (const p of SAMPLE_PRODUCTS) {
    await store.saveProduct(p);
    await store.setStock(p.id, sampleStock(p)); // sample counts, not real stock
  }
  console.log(`Added ${SAMPLE_PRODUCTS.length} SAMPLE products to the ${store.kind} database. Remove them with: npm run seed:remove`);
}

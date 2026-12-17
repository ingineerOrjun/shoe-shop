// SAMPLE DATA FOR DEMONSTRATION ONLY.
// These shoes, prices, sizes and colours are made up. They are not real stock.
// Seeded with isSample = true. Remove them all with: npm run seed:remove
import type { ProductInput, StockRow } from "../server/types.js";

const r = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// id, name, style, art, price, original price (sale), colours, gender, uses, sizes, age rank (higher = newer), available, description
type Row = [string, string, string, string, number, number | null, string[], string[], string[], number[], number, boolean, string];
const rows: Row[] = [
  ["volt","Stride Volt","Running","runner",4490,null,["Ember","Midnight","Steel"],["Men","Women"],["Running","Gym"],r(38,44),12,true,"A cushioned runner with a padded collar and a grippy lugged sole."],
  ["court","Court 01","Sneakers","court",3690,null,["Ivory","Black","Rose"],["Men","Women"],["Everyday","College"],r(36,44),7,true,"A low court sneaker with a reinforced toe and flat cupsole."],
  ["pace","Pace Runner","Running","runner",3490,3990,["Midnight","Steel"],["Men"],["Running","Gym"],r(39,45),5,true,"A light trainer for short runs and long days on your feet."],
  ["ease","Ease Ballet","Casual","flat",1990,null,["Black","Rose","Tan"],["Women"],["Office","Everyday"],r(35,41),11,true,"A soft flat with a bow detail and a low heel."],
  ["ridge","Ridge Mid","Boots","boot",5290,null,["Tan","Black"],["Men"],["Outdoor","Everyday"],r(39,45),3,true,"An ankle-high lace-up with a deep lug sole."],
  ["spark","Little Spark","Sneakers","kids",1790,null,["Ember","Midnight"],["Kids"],["School","Play"],r(26,34),8,true,"A kids' sneaker with a strap that little hands can manage."],
  ["breeze","Breeze Strap","Sandals","sandal",1290,1590,["Midnight","Tan","Black"],["Men","Women"],["Everyday","Outdoor"],r(36,44),2,true,"A strapped sandal with a contoured footbed."],
  ["metro","Metro Low","Sneakers","court",2990,null,["Steel","Midnight","Ember"],["Women","Men"],["Everyday","College"],r(36,43),10,true,"A clean low-top that goes with most of your wardrobe."],
  ["tempo","Tempo Knit","Running","runner",3290,3990,["Black","Ember","Ivory"],["Women"],["Running","Gym"],r(35,41),9,true,"A breathable knit-look runner for training days."],
  ["campus","Campus Classic","Casual","court",2490,null,["Black","Ivory","Tan"],["Men","Women"],["College","Everyday"],r(36,44),4,false,"An easy everyday pair for classes and errands."],
  ["summit","Summit Trek","Boots","boot",5990,6490,["Black","Tan"],["Men","Women"],["Outdoor"],r(37,44),6,true,"A sturdy boot with a padded ankle for uneven ground."],
  ["mini","Mini Trail","Sandals","sandal",990,null,["Ember","Midnight"],["Kids"],["Play","Everyday"],r(24,33),1,true,"A light sandal for warm days."],
];

// The prototype showed a sale as "price now" + "was". The database stores the regular price and an optional sale price.
// "New" in the prototype meant age rank 9 or more; here it is a flag the owner can switch on and off.
const base = Date.UTC(2026, 0, 1);
export const SAMPLE_PRODUCTS: ProductInput[] = rows.map(([id, name, style, type, now, was, colours, genders, uses, sizes, age, available, description], i) => ({
  id, name, style, type,
  price: was ?? now,
  salePrice: was ? now : null,
  colours, genders, uses, sizes, description, available,
  isNew: age >= 9,
  isSample: true,
  position: i,
  createdAt: new Date(base + age * 86_400_000).toISOString(),
}));

// SAMPLE STOCK: 4 pairs of every colour and size, with a few sold out so the "sold out" display can be seen.
const SOLD_OUT: Record<string, string[]> = { volt: ["Ember|44", "Midnight|38"], court: ["Rose|*"], summit: ["Tan|37"] };
export function sampleStock(p: Pick<ProductInput, "id" | "colours" | "sizes">): StockRow[] {
  const out = SOLD_OUT[p.id] ?? [];
  return p.colours.flatMap(colour => p.sizes.map(size => ({
    colour, size, quantity: out.includes(`${colour}|${size}`) || out.includes(`${colour}|*`) ? 0 : 4,
  })));
}

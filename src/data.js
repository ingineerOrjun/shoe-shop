// Shared catalogue helpers. Products come from the database (see server/), loaded once at startup.
export const MAPS="https://www.google.com/maps/search/?api=1&query=27.6775096%2C85.338333&query_place_id=ChIJnVFfKwAZ6zkRhgSBwkHAE-Y";
export const rs=n=>"NPR "+n.toLocaleString("en-IN");

// Live catalogue. `PRODUCTS` is a live binding: importers see the new list after setCatalog().
export let PRODUCTS=[];
export let PHOTOS={};
export function setCatalog({products,photos}){PRODUCTS=products.map((p,i)=>({...p,rank:i}));PHOTOS=photos||{}}
export const byId=id=>PRODUCTS.find(p=>p.id===id);
// Preferred ids that still exist, topped up from the catalogue order
export const pick=(ids,n=ids.length)=>{const l=ids.map(byId).filter(Boolean);for(const p of PRODUCTS){if(l.length>=n)break;if(!l.includes(p))l.push(p)}return l.slice(0,n)};

export const isSport=p=>p.uses.includes("Running")||p.uses.includes("Gym");
export const isEveryday=p=>p.uses.includes("Everyday")||p.uses.includes("College");
export const off=p=>p.was?Math.round((1-p.price/p.was)*100):0;
export const PRICES=[["u2","Under 2,000",0,1999],["2-4","2,000 to 3,999",2000,3999],["4p","4,000 and above",4000,1e9]];
export const STYLES=["Running","Sneakers","Casual","Boots","Sandals"];
export const USES=["Everyday","College","Office","School","Running","Gym","Outdoor","Play"];
export const GENDERS=["Men","Women","Kids"];
export const ART_TYPES=["runner","court","boot","flat","sandal","kids"];
export const EMPTY={style:[],gender:[],size:[],price:[],color:[],avail:false,sport:false,everyday:false,isNew:false,sale:false,saved:false};
export function applyFilters(f,wish,sort){
  const l=PRODUCTS.filter(p=>(!f.style.length||f.style.includes(p.style))&&(!f.gender.length||f.gender.some(g=>p.gender.includes(g)))&&(!f.size.length||f.size.some(s=>p.sizes.includes(s)))
    &&(!f.price.length||PRICES.some(([k,,a,b])=>f.price.includes(k)&&p.price>=a&&p.price<=b))&&(!f.color.length||p.cols.some(c=>f.color.includes(c)))
    &&(!f.avail||p.available)&&(!f.sport||isSport(p))&&(!f.everyday||isEveryday(p))&&(!f.isNew||p.isNew)&&(!f.sale||p.was)&&(!f.saved||wish.includes(p.id)));
  return l.sort({featured:(a,b)=>a.rank-b.rank,newest:(a,b)=>b.added-a.added,low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price}[sort]);
}
export const PRESETS={all:["All footwear",{}],men:["Men's footwear",{gender:["Men"]}],women:["Women's footwear",{gender:["Women"]}],kids:["Kids' footwear",{gender:["Kids"]}],sports:["Sports collection",{sport:true}],casual:["Casual shoes",{style:["Casual","Sandals"]}],sneakers:["Sneakers",{style:["Sneakers"]}],everyday:["Everyday footwear",{everyday:true}],new:["New arrivals",{isNew:true}],sale:["Sale",{sale:true}],saved:["Saved pairs",{saved:true}]};

/** True when this colour and size has no pairs left (the server sends only which variants are sold out) */
export const soldOut=(p,col,size)=>Boolean(p?.soldOut?.includes(col+"|"+size));
/** A random one-time key for one checkout, so a repeated submit cannot create a second order */
export function checkoutKey(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}

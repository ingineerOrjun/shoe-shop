export const MAPS="https://www.google.com/maps/search/?api=1&query=27.6775096%2C85.338333&query_place_id=ChIJnVFfKwAZ6zkRhgSBwkHAE-Y";
export const rs=n=>"NPR "+n.toLocaleString("en-IN");
const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// Sample data. id, name, style, art, price, was, colours, gender, uses, sizes, added (higher = newer), available
const rows=[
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
export const PRODUCTS=rows.map(([id,name,style,type,price,was,cols,gender,uses,sizes,added,available,desc],i)=>({id,name,style,type,price,was,cols,gender,uses,sizes,added,available,desc,rank:i,isNew:added>=9}));
export const byId=id=>PRODUCTS.find(p=>p.id===id);
export const isSport=p=>p.uses.includes("Running")||p.uses.includes("Gym");
export const isEveryday=p=>p.uses.includes("Everyday")||p.uses.includes("College");
export const off=p=>p.was?Math.round((1-p.price/p.was)*100):0;
export const PRICES=[["u2","Under 2,000",0,1999],["2-4","2,000 to 3,999",2000,3999],["4p","4,000 and above",4000,1e9]];
export const STYLES=["Running","Sneakers","Casual","Boots","Sandals"];
export const USES=["Everyday","College","Office","School","Running","Gym","Outdoor","Play"];
export const EMPTY={style:[],gender:[],size:[],price:[],color:[],avail:false,sport:false,everyday:false,isNew:false,sale:false,saved:false};
export function applyFilters(f,wish,sort){
  const l=PRODUCTS.filter(p=>(!f.style.length||f.style.includes(p.style))&&(!f.gender.length||f.gender.some(g=>p.gender.includes(g)))&&(!f.size.length||f.size.some(s=>p.sizes.includes(s)))
    &&(!f.price.length||PRICES.some(([k,,a,b])=>f.price.includes(k)&&p.price>=a&&p.price<=b))&&(!f.color.length||p.cols.some(c=>f.color.includes(c)))
    &&(!f.avail||p.available)&&(!f.sport||isSport(p))&&(!f.everyday||isEveryday(p))&&(!f.isNew||p.isNew)&&(!f.sale||p.was)&&(!f.saved||wish.includes(p.id)));
  return l.sort({featured:(a,b)=>a.rank-b.rank,newest:(a,b)=>b.added-a.added,low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price}[sort]);
}
export const PRESETS={all:["All footwear",{}],men:["Men's footwear",{gender:["Men"]}],women:["Women's footwear",{gender:["Women"]}],kids:["Kids' footwear",{gender:["Kids"]}],sports:["Sports collection",{sport:true}],casual:["Casual shoes",{style:["Casual","Sandals"]}],sneakers:["Sneakers",{style:["Sneakers"]}],everyday:["Everyday footwear",{everyday:true}],new:["New arrivals",{isNew:true}],sale:["Sale",{sale:true}],saved:["Saved pairs",{saved:true}]};

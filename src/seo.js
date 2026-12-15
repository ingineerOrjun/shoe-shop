// Page titles, descriptions and structured data. Shared by the browser (on navigation) and the server (first load).
import { PRESETS, rs } from "./data.js";

export const SITE_NAME="Reelo Juta Ghar";
export const OG_IMAGE="/og-image.png";
const HOME_DESC="Sneakers, sports, casual and kids' footwear at Reelo Juta Ghar, Sahyoginagar Marga, Koteshwor, Kathmandu. Browse online, then pick up in store or ask for delivery.";

/** Meta for a path. `products` is the client catalogue, `photos` the slot map. */
export function pageMeta(pathname,products,photos={}){
  const parts=pathname.replace(/\/+$/,"").split("/").filter(Boolean);
  const base={title:`${SITE_NAME} | Footwear shop in Koteshwor, Kathmandu`,description:HOME_DESC,image:photos.hero?.url||OG_IMAGE,status:200,index:true,product:null};
  if(!parts.length)return base;
  if(parts[0]==="shop"&&parts.length<=2){
    const key=parts[1]||"all";const preset=PRESETS[key];
    if(!preset||(parts[1]&&key==="all"))return notFound(base);
    return {...base,title:`${preset[0]} | ${SITE_NAME}`,description:`${preset[0]} at Reelo Juta Ghar in Koteshwor, Kathmandu. Filter by size, price and colour, then order for pickup or delivery.`,index:key!=="saved"};
  }
  if(parts[0]==="product"&&parts.length===2){
    const p=products.find(x=>x.id===parts[1]);
    if(!p)return notFound(base);
    const sizes=p.sizes.length?`EU ${p.sizes[0]} to ${p.sizes.at(-1)}`:"";
    return {...base,title:`${p.name}, ${p.style} | ${SITE_NAME}`,
      description:[p.desc,`${rs(p.price)}.`,`Colours: ${p.cols.join(", ")}.`,sizes&&`Sizes ${sizes}.`].filter(Boolean).join(" ").slice(0,300),
      image:photos["p-"+p.id]?.url||OG_IMAGE,product:p,index:!p.sample};
  }
  if(parts[0]==="finder"&&parts.length===1)return {...base,title:`Find your perfect pair | ${SITE_NAME}`,description:"Answer four quick questions (category, use, budget and size) and see the pairs that fit."};
  if(parts[0]==="admin")return {...base,title:`Owner area | ${SITE_NAME}`,index:false};
  return notFound(base);
}
const notFound=base=>({...base,title:`Page not found | ${SITE_NAME}`,status:404,index:false});

/** Structured data built only from real fields. Sample products get none. */
export function jsonLd(meta,origin,pathname){
  const store={"@type":"ShoeStore","@id":origin+"/#store",name:SITE_NAME,url:origin+"/",
    address:{"@type":"PostalAddress",streetAddress:"Sahyoginagar Marga, Koteshwor",addressLocality:"Kathmandu",postalCode:"44600",addressCountry:"NP"},
    geo:{"@type":"GeoCoordinates",latitude:27.6775096,longitude:85.338333},
    hasMap:"https://www.google.com/maps/search/?api=1&query=27.6775096%2C85.338333&query_place_id=ChIJnVFfKwAZ6zkRhgSBwkHAE-Y"};
  const p=meta.product;
  if(!p)return pathname==="/"?{"@context":"https://schema.org",...store}:null;
  if(p.sample)return null;
  const abs=u=>u.startsWith("http")?u:origin+u;
  return {"@context":"https://schema.org","@type":"Product",name:p.name,description:p.desc||undefined,sku:p.id,category:p.style,
    image:meta.image!==OG_IMAGE?[abs(meta.image)]:undefined,color:p.cols.join(", "),
    offers:{"@type":"Offer",url:origin+pathname,priceCurrency:"NPR",price:String(p.price),
      availability:p.available?"https://schema.org/InStock":"https://schema.org/OutOfStock",
      itemCondition:"https://schema.org/NewCondition",seller:{"@type":"Organization",name:SITE_NAME}}};
}

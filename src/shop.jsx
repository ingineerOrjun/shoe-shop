import { PRODUCTS, rs, off, pick, applyFilters, EMPTY, PRICES, STYLES, USES, PRESETS, soldOut } from "./data.js";
import { COLORS } from "./art.js";
import { Icon, Media, Art, Dialog, Photos } from "./ui.jsx";
import { Badge, Button, Eyebrow, Studio } from "./ds.jsx";
import { StageHero, CategoryStrip, ComingSoon, FinderBand, Crumbs } from "./pages.jsx";
import { Heart, useTilt, useActionState, StateButton, Switch, MenuSelect } from "./interact.jsx";
import { useState, useEffect, useContext } from "react";

export const Price=({p})=><span className="price">{rs(p.price)}{p.was&&<s aria-label={"Original price "+rs(p.was)}>{rs(p.was)}</s>}</span>;

export function Card({p,ctx}){
  const saved=ctx.wish.includes(p.id);const [open,setOpen]=useState(false);const tilt=useTilt();const [st,setSt]=useActionState(1600);
  return <article className="card">
    <div className="shot" ref={tilt}>
      <a href={"/product/"+p.id} aria-label={p.name}>
        <Media slot={"p-"+p.id} label={p.name}><Art type={p.type} col={p.cols[0]} label={p.name}/></Media>
        <Media slot={"p-"+p.id+"-2"} label={p.name+" pair"} className="alt"><Art kind="pair" type={p.type} col={p.cols[0]} label={p.name}/></Media>
      </a>
      <span className="tags">{p.was&&<Badge tone="sale">{off(p)}% off</Badge>}{p.isNew&&<Badge tone="new">New</Badge>}{!p.available&&<Badge tone="muted">Unavailable</Badge>}</span>
      <button className={"heart"+(saved?" on":"")} aria-pressed={saved} aria-label={"Save "+p.name} onClick={()=>ctx.toggle(p.id)}><Heart on={saved}/></button>
      <button className="quick" onClick={()=>ctx.quick(p.id)}>Quick view</button>
    </div>
    <div className="info"><span className="ds-cat">{p.style}</span><h3><a href={"/product/"+p.id}>{p.name}</a></h3><Price p={p}/>
      <span className="ds-meta"><Swatches cols={p.cols}/><span className="kind">EU {p.sizes[0]}–{p.sizes.at(-1)}</span></span></div>
    {open?<div className="pick" role="group" aria-label={"Choose a size for "+p.name+" in "+p.cols[0]}>{p.sizes.map(s=>{const out=soldOut(p,p.cols[0],s);return <button key={s} disabled={out} aria-label={out?`EU ${s}, sold out`:undefined} onClick={()=>{ctx.add(p.id,p.cols[0],s);setOpen(false);setSt("success")}}>{s}</button>})}</div>:null}
    <StateButton className="btn add" state={st} labels={{success:"Added to bag"}} disabled={!p.available} aria-expanded={open} onClick={()=>setOpen(!open)}>{!p.available?"Unavailable":open?"Choose a size":"Add to bag"}</StateButton>
  </article>;
}
/** Colour availability as small dots; one accessible label for the whole set */
export const Swatches=({cols})=><span className="ds-dots" role="img" aria-label={cols.length+(cols.length===1?" colour: ":" colours: ")+cols.join(", ")}>{cols.map(c=><i key={c} style={{background:(COLORS[c]||COLORS.Steel)[0]}}/>)}</span>;
export const Rail=({items,ctx,label})=><div className="rail" tabIndex="0" aria-label={label}>{items.map(p=><Card key={p.id} p={p} ctx={ctx}/>)}</div>;

const toggleIn=(f,k,v)=>({...f,[k]:f[k].includes(v)?f[k].filter(x=>x!==v):[...f[k],v]});
function Group({title,k,options,f,set,cls="checks"}){
  return <details open><summary>{title}{f[k].length>0&&<b>{f[k].length}</b>}</summary><div className={cls}>{options.map(([v,label,extra])=><button key={v} aria-pressed={f[k].includes(v)} onClick={()=>set(toggleIn(f,k,v))}>{extra}{label}</button>)}</div></details>;
}
function Filters({f,set}){
  const sizes=[...new Set(PRODUCTS.flatMap(p=>p.sizes))].sort((a,b)=>a-b);
  return <div className="filters">
    <Group title="Category" k="style" f={f} set={set} options={STYLES.map(s=>[s,s])}/>
    <Group title="Gender" k="gender" f={f} set={set} options={["Men","Women","Kids"].map(s=>[s,s])}/>
    <Group title="Size (EU)" k="size" cls="szs" f={f} set={set} options={sizes.map(s=>[s,s])}/>
    <Group title="Price (NPR)" k="price" f={f} set={set} options={PRICES.map(([k,l])=>[k,l])}/>
    <Group title="Colour" k="color" f={f} set={set} options={Object.keys(COLORS).map(c=>[c,c,<i key="i" style={{background:COLORS[c][0]}}/>])}/>
    <details open><summary>Availability</summary><div className="switches"><Switch checked={f.avail} onChange={v=>set({...f,avail:v})}>{PRODUCTS.some(p=>p.sample)?"Available only (sample data)":"Available only"}</Switch><Switch checked={f.sale} onChange={v=>set({...f,sale:v})}>On sale</Switch></div></details>
  </div>;
}
// Artwork and one neutral line per collection. No claims about stock, quality or popularity.
const STAGE={all:["runner","Ember","MOVE","Every pair in one place."],men:["boot","Tan","MEN","Running, casual, boots and more."],women:["flat","Rose","WOMEN","From everyday flats to running pairs."],kids:["kids","Midnight","KIDS","Pairs for school, play and weekends."],sports:["runner","Midnight","SPORT","For running and the gym."],casual:["sandal","Tan","EASY","Casual shoes and sandals."],sneakers:["court","Ivory","COURT","Sneakers for every day."],everyday:["court","Ivory","DAILY","For college, errands and everything between."],new:["runner","Steel","NEW","The latest pairs added to the shop."],sale:["runner","Ember","SALE","Pairs with a reduced price."],saved:["court","Ivory","SAVED","The pairs you want to come back to."]};
const SLOTS=["men","women","sports","casual","kids"];
export function Shop({preset,ctx}){
  const [title,base]=PRESETS[preset]||PRESETS.all;
  const [f,set]=useState({...EMPTY,...base});const [sort,setSort]=useState(preset==="new"?"newest":"featured");const [drawer,setDrawer]=useState(false);
  const list=applyFilters(f,ctx.wish,sort);
  const drop=(k,v)=>()=>set(toggleIn(f,k,v));
  const chips=[...f.style.map(v=>[v,drop("style",v)]),...f.gender.map(v=>[v,drop("gender",v)]),...f.size.map(v=>["EU "+v,drop("size",v)]),...f.price.map(k=>["NPR "+PRICES.find(x=>x[0]===k)[1],drop("price",k)]),...f.color.map(v=>[v,drop("color",v)]),...(f.avail?[["Available only",()=>set({...f,avail:false})]]:[]),...(f.sale?[["On sale",()=>set({...f,sale:false})]]:[])];
  const active=chips.length;const saved=preset==="saved";const [type,scol,word,intro]=STAGE[preset]||STAGE.all;
  const hero=<><StageHero crumbs={preset==="all"?[["Footwear"]]:[["Footwear","/shop"],[title]]} title={title} intro={intro} status={PRODUCTS.length&&!(saved&&!list.length)?`${list.length} ${list.length===1?"pair":"pairs"}`:undefined} type={type} col={scol} word={word} slot={SLOTS.includes(preset)?"cat-"+preset:undefined}/><CategoryStrip current={preset}/></>;
  if(!PRODUCTS.length)return <>{hero}<ComingSoon/></>;
  if(saved&&!list.length)return <>{hero}<section className="wrap pg-soon"><Eyebrow>Your list</Eyebrow><h2>No saved pairs yet.</h2><p>Tap the heart on any shoe to keep it here, on this device.</p><Button href="/shop" arrow>Show all footwear</Button></section>
    <section className="wrap sec pg-related"><div className="head"><h2>Start with these</h2></div><Rail items={[...PRODUCTS].sort((a,b)=>b.added-a.added).slice(0,4)} ctx={ctx} label="New pairs"/></section></>;
  return <>{hero}<section className={"wrap shop"+(saved?" is-saved":"")}>
    <div className="toolbar"><button className="fbtn" onClick={()=>setDrawer(true)}><Icon n="filter"/>Filters{active>0&&<b>{active}</b>}</button>
      {active>0&&<div className="chips">{chips.map(([t,fn])=><button key={t} className="chip" aria-label={"Remove filter "+t} onClick={fn}>{t}<Icon n="close"/></button>)}<button className="rm" onClick={()=>set({...EMPTY})}>Clear all</button></div>}
      <div className="sort"><MenuSelect label="Sort" value={sort} onChange={setSort} options={[["featured","Featured"],["newest","Newest"],["low","Price, low to high"],["high","Price, high to low"]]}/></div></div>
    <div className="shopgrid">{!saved&&<aside aria-label="Filters"><Filters f={f} set={set}/></aside>}
      <div>{list.length?<div className="grid three">{list.map(p=><Card key={p.id} p={p} ctx={ctx}/>)}</div>:<div className="emptybox"><h2>No pairs match these filters</h2><p>Try removing a filter.</p><button className="btn dark" onClick={()=>set({...EMPTY})}>Show all footwear</button></div>}
      {PRODUCTS.some(p=>p.sample)&&<p className="demo">Demonstration collection. Products, prices and availability are samples.</p>}</div></div>
    <Dialog open={drawer} onClose={()=>setDrawer(false)} className="drawer left" label="Filters"><div className="pad"><h2>Filters</h2><Filters f={f} set={set}/><div className="stickyfoot"><button className="btn line" onClick={()=>set({...EMPTY})}>Clear</button><button className="btn orange" onClick={()=>setDrawer(false)}>Show {list.length} {list.length===1?"pair":"pairs"}</button></div></div></Dialog>
  </section>{!saved&&<FinderBand/>}</>;
}

// What we can say today; the owner still has to supply the bracketed parts
const FUL=[["store","Pick up in Koteshwor","Pickup timing: [To be added]"],["truck","Delivery in Kathmandu Valley","Time and charge: [To be added]"],["swap","Exchange","Exchange policy: [To be added]"]];
const VIEWS=[["side","Side",""],["pair","Pair","-2"],["detail","Detail","-3"],["sole","Sole","-4"]];
export function Buy({p,ctx,full}){
  const [col,setCol]=useState(p.cols[0]);const [size,setSize]=useState(null);const [shot,setShot]=useState(0);const [msg,setMsg]=useState("");const [guide,setGuide]=useState(false);
  const {photos}=useContext(Photos);const saved=ctx.wish.includes(p.id);const [st,setSt]=useActionState(1800);
  const add=()=>{if(!size){setMsg("Choose a size first.");setSt("error");document.getElementById("sizes-"+p.id)?.scrollIntoView({block:"center",behavior:"smooth"});return}ctx.add(p.id,col,size);setSt("success")};
  const [kind,label,suf]=VIEWS[shot];
  const pic=(k,s,l)=>col===p.cols[0]?<Media slot={"p-"+p.id+s} label={p.name+" "+l}><Art kind={k} type={p.type} col={col} label={p.name}/></Media>:<div className="media"><Art kind={k} type={p.type} col={col} label={p.name}/></div>;
  return <div className={"buy"+(full?" full":"")}>
    <div className="gallery"><div className={"stage v-"+kind}>{full&&<span className="stage-word" aria-hidden="true">{p.style}</span>}<div className="stage-view" key={kind+col}>{pic(kind,suf,label)}</div>{full&&<span className="stage-n" aria-hidden="true">0{shot+1} / 04</span>}</div>
      <div className="thumbs">{VIEWS.map(([k,l,s],i)=><button key={k} aria-pressed={i===shot} aria-label={l+" view"} onClick={()=>setShot(i)}>{col===p.cols[0]&&photos["p-"+p.id+s]?<img src={photos["p-"+p.id+s].thumb} alt="" loading="lazy"/>:<Art kind={k} type={p.type} col={col} label={l}/>}<span>{l}</span></button>)}</div></div>
    <div className="buyinfo"><p className="eyebrow">{p.gender.join(" and ")} / {p.style}</p>{full?<h1>{p.name}</h1>:<h2>{p.name}</h2>}<Price p={p}/>{p.was&&<i className="tag">{off(p)}% off{p.sample?" (sample offer)":""}</i>}
      <p className="buy-desc">{p.desc}</p>
      <h4>Colour: {col}</h4><div className="swatches">{p.cols.map(c=><button key={c} aria-pressed={c===col} aria-label={c} onClick={()=>{setCol(c);if(size&&soldOut(p,c,size))setSize(null)}}><Art type={p.type} col={c} label={c}/></button>)}</div>
      <div className="szhead" id={"sizes-"+p.id}><h4>Size (EU)</h4><button className="rm" onClick={()=>setGuide(true)}>Size guide</button></div>
      <div className="sizes">{p.sizes.map(s=>{const out=soldOut(p,col,s);return <button key={s} aria-pressed={s===size} disabled={out} aria-label={out?`EU ${s}, sold out in ${col}`:undefined} onClick={()=>{setSize(s);setMsg("")}}>{s}</button>})}</div>
      <p role="alert" className="warn">{msg}</p>
      <div className="buyrow"><StateButton className="btn orange" state={p.available?st:"idle"} labels={{success:"Added to bag"}} disabled={!p.available} onClick={add}>{p.available?"Add to bag":"Unavailable"}</StateButton><button className={"heartbtn"+(saved?" on":"")} aria-pressed={saved} aria-label={"Save "+p.name} onClick={()=>ctx.toggle(p.id)}><Heart on={saved}/></button></div>
      <p className="kind">{p.sample?(p.available?"Listed as available in this sample catalogue. Confirm your size with the shop.":"Marked unavailable in this sample catalogue."):(p.available?"Listed as available. Confirm your size with the shop.":"Not available right now.")}</p>
      {full&&<ul className="ful">{FUL.map(([n,t,d])=><li key={n}><Icon n={n}/><span><b>{t}</b>{d}</span></li>)}</ul>}
      {!full&&<a className="more" href={"/product/"+p.id} onClick={ctx.closeQuick}>View full details</a>}
    </div>
    {full&&p.available&&<div className="sticky"><span><b>{p.name}</b><span>{rs(p.price)}{size?", EU "+size:""}</span></span><button className="btn orange" onClick={add}>{size?"Add to bag":"Select size"}</button></div>}
    <Dialog open={guide} onClose={()=>setGuide(false)} className="modal" label="Size guide"><div className="pad"><h2>Size guide</h2><p>Stand on paper, mark your heel and longest toe, and measure the distance. Measure both feet and use the longer one.</p>
      <div className="scroll"><table><thead><tr><th>EU size</th><th>Foot length, approx. cm</th></tr></thead><tbody>{p.sizes.map(s=><tr key={s} className={s===size?"on":""}><td>{s}</td><td>{(s/1.5-1.5).toFixed(1)}</td></tr>)}</tbody></table></div><p className="kind">General estimate. Fit varies by shoe, so try on in store when you can.</p></div></Dialog>
  </div>;
}
export function Product({p,ctx}){
  const related=PRODUCTS.filter(x=>x.id!==p.id&&x.gender.some(g=>p.gender.includes(g))).sort((a,b)=>(b.style===p.style)-(a.style===p.style)).slice(0,4);
  return <><section className="pdp"><div className="wrap"><Crumbs items={[["Footwear","/shop"],[p.name]]}/><Buy key={p.id} p={p} ctx={ctx} full/></div></section>
    <section className="pdp-more" aria-labelledby="more-title"><div className="wrap pdp-more-in">
      <Media slot={"p-"+p.id+"-2"} label={p.name+" pair"} className="pdp-more-media" sizes="(max-width:1000px) 100vw, 55vw"><Studio kind="pair" type={p.type} col={p.cols[0]} label={p.name}/></Media>
      <div className="pdp-more-text"><Eyebrow className="on-dark">Product information</Eyebrow><h2 id="more-title">The details.</h2>
        <dl className="specs"><div><dt>Best for</dt><dd>{p.uses.join(", ")}</dd></div><div><dt>Style</dt><dd>{p.style}</dd></div><div><dt>Colours</dt><dd>{p.cols.join(", ")}</dd></div><div><dt>Sizes</dt><dd>EU {p.sizes[0]}–{p.sizes.at(-1)}</dd></div><div><dt>Materials and care</dt><dd>[To be added]</dd></div></dl></div>
    </div></section>
    {related.length>0&&<section className="wrap sec pg-related"><div className="head"><h2>You may also like</h2></div><Rail items={related} ctx={ctx} label="Related products"/></section>}</>;
}

export function Finder({ctx}){
  const [step,setStep]=useState(0);const [a,setA]=useState({});
  const Q=[["style","What kind of footwear?",[["any","Surprise me"],...STYLES.map(s=>[s,s])]],["use","Where will you wear them?",[["any","Anywhere"],...USES.map(s=>[s,s])]],["budget","What is your budget?",[["any","Any budget"],...PRICES.map(([k,l])=>[k,"NPR "+l])]],["size","Your EU size?",[["any","Not sure"],...[...new Set(PRODUCTS.flatMap(p=>p.sizes))].sort((x,y)=>x-y).map(s=>[s,s])]]];
  const match=keys=>PRODUCTS.filter(p=>keys.every(k=>{const v=a[k];if(v===undefined||v==="any")return true;if(k==="style")return p.style===v;if(k==="use")return p.uses.includes(v);if(k==="size")return p.sizes.includes(v);const r=PRICES.find(x=>x[0]===v);return p.price>=r[2]&&p.price<=r[3]}));
  const done=step===Q.length;const all=match(["style","use","budget","size"]);
  const near=all.length?all:match(["budget","size"]);
  const art=done&&near[0]?near[0]:pick([["court","volt","metro","breeze"][step]||"volt"],1)[0];
  if(!PRODUCTS.length)return <><StageHero crumbs={[["Product finder"]]} title="Find your pair" intro="The finder opens when the first pairs are online." word="FIND" type="court" col="Ivory"/><ComingSoon/></>;
  const left=match(Q.slice(0,step).map(x=>x[0])).length;
  return <><section className={"finder"+(done?" is-done":"")}><div className="wrap">
    <Crumbs items={[["Product finder"]]} dark/>
    <h1>Find your perfect pair</h1>
    <ol className="steps" aria-label="Progress">{["Category","Use","Budget","Size"].map((t,i)=><li key={t} className={i===step?"now":i<step?"done":""}><button disabled={i>step} onClick={()=>setStep(i)}>{t}{a[Q[i][0]]!==undefined&&i<step&&<small>{Q[i][2].find(o=>o[0]===a[Q[i][0]])[1]}</small>}</button></li>)}</ol>
    {!done?<div className="q"><div><h2>{Q[step][1]}</h2><div className={"opts"+(step===3?" nums":"")}>{Q[step][2].map(([v,l])=><button key={v} aria-pressed={a[Q[step][0]]===v} onClick={()=>{setA({...a,[Q[step][0]]:v});setStep(step+1)}}>{l}</button>)}</div>{step>0&&<button className="rm" onClick={()=>setStep(step-1)}>Back</button>}</div>
      <div className="qart" data-word={["STYLE","PLACE","PRICE","SIZE"][step]}>{art&&<Art type={art.type} col={art.cols[0]} label={art.name}/>}<span>{left} {left===1?"pair":"pairs"} still in the running</span></div></div>:null}
  </div></section>
  {done&&<section className="wrap finder-res"><h2>{all.length?`${all.length} ${all.length===1?"match":"matches"} for you`:near.length?"No exact match. Closest pairs for your budget and size":"Nothing fits that budget and size yet"}</h2>
      {near.length>0&&<div className="grid">{near.map(p=><Card key={p.id} p={p} ctx={ctx}/>)}</div>}<button className="btn line" style={{marginTop:28}} onClick={()=>{setA({});setStep(0)}}>Start again</button></section>}</>;
}

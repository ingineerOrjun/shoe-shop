import { PRODUCTS, byId, rs, MAPS, isSport, isEveryday, PRESETS } from "./data.js";
import { Icon, Logo, Media, Art, Dialog, Bag, Photos } from "./ui.jsx";
import { Card, Rail, Shop, Product, Buy, Finder, Price } from "./shop.jsx";
import { Story, Trust, Social } from "./brand.jsx";
import { useState, useEffect, useRef } from "react";
import { Routes, Route, useLocation, useNavigate, useParams } from "react-router-dom";
import { toPath, routeKey, legacyPath, useLinkInterceptor } from "./nav.js";

const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const NAV=[["Men","shop-men"],["Women","shop-women"],["Sports","shop-sports"],["Casual","shop-casual"],["Kids","shop-kids"],["New Arrivals","shop-new"],["Sale","shop-sale"],["Find your pair","finder"],["About","story"]];
const HOME=["home","story","visit","latest","categories"];
const CATS=[["shop-men","Men","boot","Tan","#232b3d"],["shop-women","Women","flat","Rose","#dcd8cf"],["shop-sports","Sports","runner","Ivory","#e84b2c"],["shop-casual","Casual","sandal","Tan","#8b929c"],["shop-sneakers","Sneakers","court","Ember","#111827"],["shop-kids","Kids","kids","Midnight","#e9e6df"]];
const SLOT={"shop-men":"cat-men","shop-women":"cat-women","shop-sports":"cat-sports","shop-casual":"cat-casual","shop-sneakers":"cat-sneakers","shop-kids":"cat-kids"};
const SLIDES=[{p:"volt",col:"Ember",word:"MOVE"},{p:"metro",col:"Ivory",word:"CITY"},{p:"summit",col:"Tan",word:"ROAM"}];

function Hero(){
  const [i,setI]=useState(0);const s=SLIDES[i],p=byId(s.p);
  return <section id="home" className="hero">
    <Media slot="hero" className="herobg" label="Reelo campaign">
      <div className="scene"><span className="ghost" aria-hidden="true">{s.word}</span><span className="beam"/><span className="slab"/>
        <div className="herofloat" key={i}><Art type={p.type} col={s.col} label={p.name}/></div><span className="floor"/></div>
    </Media>
    <div className="wrap herotext">
      <p className="tagline">Step into your style.</p>
      <h1>Find your<br/>next <em>move.</em></h1>
      <p>Discover footwear that matches your lifestyle. From everyday comfort to sporty street style, find your perfect pair at Reelo.</p>
      <div className="btns"><a className="btn orange" href="/shop">Explore collection <Icon n="arrow"/></a><a className="btn line" href="/#visit">Visit our store</a></div>
    </div>
    <div className="wrap herobar"><a href={"/product/"+p.id}><b>{p.name}</b><span>{rs(p.price)}</span><Icon n="arrow"/></a>
      <div role="group" aria-label="Featured shoe">{SLIDES.map((x,n)=><button key={x.p} aria-pressed={n===i} aria-label={"Show "+byId(x.p).name} onClick={()=>setI(n)}><span/></button>)}</div></div>
  </section>;
}
const Band=({id,title,sub,href,tone,type,col,label})=><a className={"band "+tone} href={href}><Media slot={id} label={label}><div className="bandscene"><Art type={type} col={col} label={label}/></div></Media><div className="bandtext"><h2>{title}</h2><p>{sub}</p><span>Shop now <Icon n="arrow"/></span></div></a>;

function Home({ctx}){
  const [tab,setTab]=useState("Trending");
  const sets={Trending:["court","volt","spark","metro","ease","pace"],"New arrivals":[...PRODUCTS].sort((a,b)=>b.added-a.added).slice(0,6).map(p=>p.id),"On sale":PRODUCTS.filter(p=>p.was).map(p=>p.id)};
  const feat=byId("volt");
  return <>
    <Hero/>
    <section id="categories" className="wrap sec reveal">
      <div className="head"><h2>Shop by category</h2><a href="/shop">All footwear</a></div>
      <div className="cats">{CATS.map(([href,name,type,col,bg])=><a key={href} href={toPath(href)} className={"cat "+href}><Media slot={SLOT[href]} label={name}><div className="catscene" style={{background:bg}}><Art type={type} col={col} label={name}/></div></Media><span className="catlabel">{name}<Icon n="arrow"/></span></a>)}</div>
    </section>
    <section id="latest" className="wrap sec tight reveal">
      <div className="head"><h2>The latest moves</h2><div className="tabs">{Object.keys(sets).map(k=><button key={k} aria-pressed={k===tab} onClick={()=>setTab(k)}>{k}</button>)}</div></div>
      <Rail key={tab} items={sets[tab].map(byId)} ctx={ctx} label={tab}/>
    </section>
    <section className="feature reveal"><div className="featart"><Media slot="feature" label={feat.name}><div className="featscene"><span aria-hidden="true">VOLT</span><Art kind="pair" type="runner" col="Ember" label={feat.name}/></div></Media></div>
      <div className="feattext"><p className="tagline">Featured pair</p><h2>{feat.name}</h2><p>{feat.desc}</p><Price p={feat}/><div className="btns"><a className="btn orange" href="/product/volt">View the shoe</a><button className="btn line" onClick={()=>ctx.quick("volt")}>Quick view</button></div></div></section>
    <section className="wrap sec reveal">
      <Band id="campaign" tone="orange" href="/shop/sports" title={<>Your style.<br/>Your game.<br/>Your rules.</>} sub="Discover footwear that keeps up with your energy." type="runner" col="Midnight" label="Sports collection"/>
      <div className="head sub"><h3>Sports collection</h3><a href="/shop/sports">View all</a></div>
      <Rail items={PRODUCTS.filter(isSport)} ctx={ctx} label="Sports collection"/>
    </section>
    <section className="wrap sec tight reveal">
      <Band id="everyday" tone="steel" href="/shop/everyday" title={<>Every day,<br/>sorted.</>} sub="Pairs for class, work and weekend errands." type="court" col="Black" label="Everyday footwear"/>
      <div className="head sub"><h3>Everyday footwear</h3><a href="/shop/everyday">View all</a></div>
      <Rail items={PRODUCTS.filter(isEveryday)} ctx={ctx} label="Everyday footwear"/>
    </section>
    <section className="teaser reveal"><div className="wrap"><div><h2>Find your perfect pair</h2><p>Four quick questions: category, use, budget and size.</p></div><a className="btn dark" href="/finder">Start the finder <Icon n="arrow"/></a></div></section>
    <Story/>
    <Trust/>
    <section id="visit" className="visit"><div className="wrap">
      <div className="visitgrid"><div><h2>Come find your perfect fit.</h2>
        <dl><dt>Store</dt><dd>Reelo Juta Ghar</dd><dt>Location</dt><dd>Sahyoginagar Marga, Koteshwor, Kathmandu, Nepal<br/><small>Plus code M8HQ+28G</small></dd><dt>Phone and WhatsApp</dt><dd className="ph">[To be added]</dd><dt>Opening hours</dt><dd className="ph">[To be added]</dd><dt>Email</dt><dd className="ph">[To be added]</dd></dl>
        <a className="btn orange" href={MAPS} target="_blank" rel="noopener">Get directions <Icon n="arrow"/></a></div>
      <a className="map" href={MAPS} target="_blank" rel="noopener" aria-label="Open the store in Google Maps">
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 90L410 40M-10 210L410 250M90 -10L130 310M290 -10L250 310" stroke="#3a4257" strokeWidth="14"/><path d="M-10 150L410 140M190 -10L200 310" stroke="#2b3347" strokeWidth="7"/><circle cx="196" cy="140" r="34" fill="#e84b2c" opacity=".25"/><path d="M196 144s-18-17-18-31a18 18 0 0 1 36 0c0 14-18 31-18 31z" fill="#e84b2c"/><circle cx="196" cy="113" r="6" fill="#fff"/></svg>
        <span>Illustrative map. Opens Google Maps.</span></a>
      <Media slot="store" className="storefront" label="Reelo Juta Ghar storefront"><div className="frontph"><svg viewBox="0 0 120 90" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 34h100M18 34v48h84V34M14 34l8-22h76l8 22M30 82V50h24v32M66 50h26v18H66z"/></svg><span>[Store photograph to be added]</span></div></Media></div>
      <div className="policies">{[["Store pickup","Order online and collect in Koteshwor. Pickup timing: [to be added]"],["Delivery","Kathmandu Valley on request. Charge and timing: [to be added]"],["Exchange","Exchange window and conditions: [to be added]"]].map(([t,d])=><div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
    </div></section>
    <Social/>
  </>;
}

function Search({onClose}){
  const [q,setQ]=useState("");const t=q.trim().toLowerCase();
  const list=t?PRODUCTS.filter(p=>[p.name,p.style,...p.uses,...p.gender,...p.cols].join(" ").toLowerCase().split(/\s+/).some(w=>w.startsWith(t))||p.name.toLowerCase().includes(t)):PRODUCTS.filter(p=>p.isNew);
  return <div className="pad"><h2>Search</h2><input autoFocus type="search" className="q" placeholder="Name, colour, use or style" aria-label="Search shoes" value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="sugg">{["Running","College","Office","Boots","Kids","Black"].map(s=><button key={s} onClick={()=>setQ(s)}>{s}</button>)}</div>
    <h4>{t?`${list.length} ${list.length===1?"result":"results"}`:"New in"}</h4>
    <div className="results">{list.map(p=><a key={p.id} href={"/product/"+p.id} onClick={onClose}><div className="thumb"><Art type={p.type} col={p.cols[0]} label={p.name}/></div><span><b>{p.name}</b><span className="kind">{p.style}</span></span><span className="price">{rs(p.price)}</span></a>)}{!list.length&&<p>No shoes match "{q}". Try a suggestion above.</p>}</div></div>;
}

function NotFound(){return <section className="wrap shop"><p className="crumbs"><a href="/">Home</a> / Not found</p><div className="emptybox"><h3>Page not found</h3><p>This page does not exist or has moved.</p><a className="btn dark" href="/shop">Show all footwear</a></div></section>}
function ShopRoute({ctx}){const {preset}=useParams();return PRESETS[preset]&&preset!=="all"?<Shop key={preset} preset={preset} ctx={ctx}/>:<NotFound/>}
function ProductRoute({ctx}){const {id}=useParams();const p=byId(id);return p?<Product p={p} ctx={ctx}/>:<NotFound/>}
function App(){
  const loc=useLocation();const navigate=useNavigate();const r=routeKey(loc);useLinkInterceptor(navigate);
  const [bag,setBag]=useState(()=>store.get("reelo-bag2",[]).filter(l=>byId(l.id)));
  const [wish,setWish]=useState(()=>store.get("reelo-wish",[]));
  const [panel,setPanel]=useState(null);const [quick,setQuick]=useState(null);const [toast,setToast]=useState("");
  const [cap,setCap]=useState({});const [photos,setPhotos]=useState({});const [editing,setEditing]=useState(false);const [orders,setOrders]=useState(null);const [ordersErr,setOrdersErr]=useState(false);
  const first=useRef(true);
  useEffect(()=>store.set("reelo-bag2",bag),[bag]);useEffect(()=>store.set("reelo-wish",wish),[wish]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),3500);return()=>clearTimeout(t)},[toast]);
  useEffect(()=>{const to=legacyPath(loc);if(to)navigate(to,{replace:true})},[loc.key]);
  useEffect(()=>{setPanel(null);setQuick(null)},[loc.key]);
  useEffect(()=>{const el=HOME.includes(r)&&r!=="home"&&document.getElementById(r);if(el)el.scrollIntoView();else if(!first.current)scrollTo({top:0,behavior:"instant"});first.current=false},[loc.key]);
  useEffect(()=>{(async()=>{if(!window.claude?.use)return;const [db,user,assets]=await Promise.all(["db","user","assets"].map(n=>window.claude.use(n)));
    if(!db)return;const me=user?await user.id():null;const owner=user?await user.isOwner():false;const edit=user?await user.canEdit():false;
    setCap({db,me,owner,canEdit:edit&&!!assets,assets});
    db.collection("photos").onSnapshot(s=>setPhotos(Object.fromEntries(s.docs.map(d=>[d.id,d.data().asset]).filter(([,a])=>/^[A-Za-z0-9_-]+$/.test(a||"")))),()=>{});
    if(owner)db.collection("orders").onSnapshot(s=>{setOrdersErr(false);setOrders(s.docs.flatMap(d=>d.data().list||[]).sort((a,b)=>b.at-a.at))},()=>setOrdersErr(true));
  })()},[]);
  async function upload(slot,file){setToast("Uploading photo");try{const a=await cap.assets.upload(file);await cap.db.doc("photos/"+slot).set({asset:a.id});setToast("Photo added")}catch(e){setToast("Upload failed. Try a smaller JPEG or PNG.")}}
  const add=(id,col,size)=>{setBag(b=>{const i=b.findIndex(l=>l.id===id&&l.col===col&&l.size===size);return i<0?[...b,{id,col,size,q:1}]:b.map((l,j)=>j===i?{...l,q:Math.min(l.q+1,9)}:l)});setQuick(null);setPanel("bag");setToast(byId(id).name+", EU "+size+" added to your bag")};
  const setQty=(i,q)=>setBag(b=>q<1?b.filter((_,j)=>j!==i):b.map((l,j)=>j===i?{...l,q:Math.min(q,9)}:l));
  const toggle=id=>{setToast(wish.includes(id)?"Removed from saved":"Saved to your list");setWish(w=>w.includes(id)?w.filter(x=>x!==id):[...w,id])};
  const ctx={wish,toggle,add,quick:setQuick,closeQuick:()=>setQuick(null)};
  const count=bag.reduce((n,l)=>n+l.q,0);
  const page=<Routes><Route path="/" element={<Home ctx={ctx}/>}/><Route path="/shop" element={<Shop key="all" preset="all" ctx={ctx}/>}/><Route path="/shop/:preset" element={<ShopRoute ctx={ctx}/>}/><Route path="/product/:id" element={<ProductRoute ctx={ctx}/>}/><Route path="/finder" element={<Finder ctx={ctx}/>}/><Route path="*" element={<NotFound/>}/></Routes>;
  const close=name=>()=>setPanel(p=>p===name?null:p);
  return <Photos.Provider value={{photos,editing,upload}}>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();document.getElementById("main").focus()}}>Skip to content</a>
    <div className="announce">Find your next favorite pair. Visit Reelo Juta Ghar, Koteshwor.</div>
    <header className="top"><div className="wrap bar">
      <button className="icon burger" onClick={()=>setPanel("menu")} aria-label="Open menu"><Icon n="menu"/></button>
      <a href="/" aria-label="Reelo home"><Logo/></a>
      <nav aria-label="Main">{NAV.map(([t,id])=><a key={id} href={toPath(id)} aria-current={r===id?"page":undefined}>{t}</a>)}</nav>
      <div className="acts"><button className="icon" onClick={()=>setPanel("search")} aria-label="Search"><Icon n="search"/></button>
        <a className="icon saved" href="/shop/saved" aria-label={`Saved, ${wish.length} items`}><Icon n="heart"/>{wish.length>0&&<b>{wish.length}</b>}</a>
        <button className="icon" onClick={()=>setPanel("bag")} aria-label={`Shopping bag, ${count} items`}><Icon n="bag"/>{count>0&&<b key={count}>{count}</b>}</button></div>
    </div></header>
    <main id="main" tabIndex="-1">{page}</main>
    <footer><div className="wrap foot">
      <div><Logo/><p>Footwear for every journey, from Koteshwor, Kathmandu.</p></div>
      <div><h4>Shop</h4>{[["Men","shop-men"],["Women","shop-women"],["Sports","shop-sports"],["Casual","shop-casual"],["Kids","shop-kids"],["New arrivals","shop-new"]].map(([t,h])=><a key={h} href={toPath(h)}>{t}</a>)}</div>
      <div><h4>Customer support</h4><a href="/finder">Find your pair</a><p>Delivery: [to be added]<br/>Exchange: [to be added]<br/>Phone: [to be added]</p></div>
      <div><h4>Visit</h4><p>Sahyoginagar Marga<br/>Koteshwor, Kathmandu</p><a href={MAPS} target="_blank" rel="noopener">Get directions</a><a href="/#visit">Store details</a></div>
    </div><div className="wrap legal"><span>© 2026 Reelo Juta Ghar. Concept website with sample products.</span>
      {cap.owner&&<button onClick={()=>setPanel("orders")}>View orders</button>}{cap.canEdit&&<button aria-pressed={editing} onClick={()=>{setEditing(!editing);if(!editing){navigate("/");scrollTo(0,0);setToast("Upload buttons are now on each picture")}}}>{editing?"Done adding photos":"Add your photos"}</button>}</div></footer>
    <Dialog open={panel==="menu"} onClose={close("menu")} className="drawer left" label="Menu"><div className="pad menu"><Logo/>{[["Home","home"],["All footwear","shop"],...NAV,["Saved","shop-saved"],["Visit our store","visit"]].map(([t,id],i)=><a key={id} href={toPath(id)} style={{"--i":i}} onClick={()=>setPanel(null)}>{t}</a>)}</div></Dialog>
    <Dialog open={panel==="bag"} onClose={close("bag")} className="drawer" label="Shopping bag"><Bag bag={bag} setQty={setQty} db={cap.db} me={cap.me} clear={()=>setBag([])} onClose={()=>setPanel(null)} onShop={()=>{setPanel(null);navigate("/shop")}}/></Dialog>
    <Dialog open={panel==="search"} onClose={close("search")} className="modal" label="Search"><Search onClose={()=>setPanel(null)}/></Dialog>
    <Dialog open={panel==="orders"} onClose={close("orders")} className="drawer" label="Orders"><div className="pad"><h2>Orders</h2>{ordersErr?<p>Orders could not load. Reload the page to try again.</p>:orders===null?<p>Loading orders.</p>:orders.length?orders.map((o,i)=><div className="box" key={i}>{new Date(o.at).toLocaleString()+"\n"+o.text}</div>):<p>No orders yet. New orders appear here.</p>}</div></Dialog>
    <Dialog open={!!quick} onClose={()=>setQuick(null)} className="modal wide" label="Quick view">{quick&&<Buy key={quick} p={byId(quick)} ctx={ctx}/>}</Dialog>
    <div className="toast" role="status">{toast}</div>
  </Photos.Provider>;
}
export default App;

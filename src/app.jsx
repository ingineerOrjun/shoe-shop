import { PRODUCTS, PHOTOS, byId, rs, MAPS, PRESETS } from "./data.js";
import { Icon, Logo, Art, Dialog, Bag, Photos } from "./ui.jsx";
import { Shop, Product, Buy, Finder } from "./shop.jsx";
import Home from "./home.jsx";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Routes, Route, useLocation, useNavigate, useParams } from "react-router-dom";
import { toPath, routeKey, legacyPath, useLinkInterceptor } from "./nav.js";
import { pageMeta } from "./seo.js";

const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
// Header: shopping categories only. Finder, story and store live in the menu, the hero and the footer.
const NAV=[["Men","shop-men"],["Women","shop-women"],["Kids","shop-kids"],["Sports","shop-sports"],["Casual","shop-casual"],["New Arrivals","shop-new"],["Sale","shop-sale"]];
const MENU=[["Shop",[["All footwear","shop"],...NAV]],["Explore",[["Find your pair","finder"],["Our story","story"],["Visit the store","visit"],["Saved","shop-saved"]]]];
const HOME=["home","story","visit","latest","categories"];

// Search: same matching as before, now an expanding field in the header with results in a panel below it
const match=t=>t?PRODUCTS.filter(p=>[p.name,p.style,...p.uses,...p.gender,...p.cols].join(" ").toLowerCase().split(/\s+/).some(w=>w.startsWith(t))||p.name.toLowerCase().includes(t)):PRODUCTS.filter(p=>p.isNew);
function HeaderSearch({host,navigate}){
  const [open,setOpen]=useState(false);const [q,setQ]=useState("");const t=q.trim().toLowerCase();const list=match(t);
  const box=useRef(null);const input=useRef(null);const btn=useRef(null);const panel=useRef(null);const loc=useLocation();
  const close=(focus)=>{setOpen(false);if(focus)btn.current?.focus()};
  useEffect(()=>{setOpen(false)},[loc.key]);
  useEffect(()=>{if(!open)return;input.current?.focus();
    const down=e=>{if(!box.current?.contains(e.target)&&!panel.current?.contains(e.target))close(false)};
    const esc=e=>{if(e.key==="Escape"){e.preventDefault();close(true)}};
    document.addEventListener("pointerdown",down);document.addEventListener("keydown",esc);
    return()=>{document.removeEventListener("pointerdown",down);document.removeEventListener("keydown",esc)}},[open]);
  const key=e=>{if(e.key==="Enter"&&list[0]){e.preventDefault();navigate("/product/"+list[0].id)}
    else if(e.key==="ArrowDown"){e.preventDefault();panel.current?.querySelector(".results a")?.focus()}};
  const results=<div className="hs-panel" ref={panel} role="region" aria-label="Search results"><div className="wrap hs-inner">
    <div className="sugg" aria-label="Suggestions">{["Running","College","Office","Boots","Kids","Black"].map(x=><button key={x} type="button" onClick={()=>{setQ(x);input.current?.focus()}}>{x}</button>)}</div>
    <p className="hs-count" role="status">{t?`${list.length} ${list.length===1?"result":"results"}`:"New in"}</p>
    <div className="results">{list.slice(0,8).map(p=><a key={p.id} href={"/product/"+p.id}><div className="thumb"><Art type={p.type} col={p.cols[0]} label={p.name}/></div><span><b>{p.name}</b><span className="kind">{p.style}</span></span><span className="price">{rs(p.price)}</span></a>)}
      {!list.length&&<p className="hs-none">No shoes match "{q}". Try a suggestion above.</p>}</div>
  </div></div>;
  return <div className={"hs"+(open?" open":"")} ref={box} role="search">
    <button ref={btn} type="button" className="icon hs-btn" aria-label="Search" aria-expanded={open} onClick={()=>open?close(true):setOpen(true)} tabIndex={open?-1:0}><Icon n="search"/></button>
    <div className="hs-field" aria-hidden={!open||undefined}>
      <Icon n="search"/>
      <input ref={input} type="search" aria-label="Search shoes" placeholder="Search name, colour, use or style" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={key} tabIndex={open?0:-1} enterKeyHint="search"/>
      <button type="button" className="hs-clear" aria-label={q?"Clear search":"Close search"} tabIndex={open?0:-1} onClick={()=>{if(q){setQ("");input.current?.focus()}else close(true)}}><Icon n="close"/></button>
    </div>
    {open&&host.current&&createPortal(results,host.current)}
  </div>;
}

function NotFound(){return <section className="wrap shop"><p className="crumbs"><a href="/">Home</a> / Not found</p><div className="emptybox"><h3>Page not found</h3><p>This page does not exist or has moved.</p><a className="btn dark" href="/shop">Show all footwear</a></div></section>}
function ShopRoute({ctx}){const {preset}=useParams();return PRESETS[preset]&&preset!=="all"?<Shop key={preset} preset={preset} ctx={ctx}/>:<NotFound/>}
function ProductRoute({ctx}){const {id}=useParams();const p=byId(id);return p?<Product p={p} ctx={ctx}/>:<NotFound/>}
function App(){
  const loc=useLocation();const navigate=useNavigate();const r=routeKey(loc);useLinkInterceptor(navigate);
  const [bag,setBag]=useState(()=>store.get("reelo-bag2",[]).filter(l=>{const p=byId(l.id);return p&&p.cols.includes(l.col)&&p.sizes.includes(l.size)}));
  const [wish,setWish]=useState(()=>store.get("reelo-wish",[]));
  const [panel,setPanel]=useState(null);const [quick,setQuick]=useState(null);const [toast,setToast]=useState("");
  const first=useRef(true);const head=useRef(null);
  useEffect(()=>store.set("reelo-bag2",bag),[bag]);useEffect(()=>store.set("reelo-wish",wish),[wish]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),3500);return()=>clearTimeout(t)},[toast]);
  useEffect(()=>{const to=legacyPath(loc);if(to)navigate(to,{replace:true})},[loc.key]);
  useEffect(()=>{setPanel(null);setQuick(null)},[loc.key]);
  useEffect(()=>{const m=pageMeta(loc.pathname,PRODUCTS,PHOTOS);document.title=m.title;document.querySelector('meta[name="description"]')?.setAttribute("content",m.description)},[loc.pathname]);
  useEffect(()=>{const el=HOME.includes(r)&&r!=="home"&&document.getElementById(r);if(el)el.scrollIntoView();else if(!first.current)scrollTo({top:0,behavior:"instant"});first.current=false},[loc.key]);
  const add=(id,col,size)=>{setBag(b=>{const i=b.findIndex(l=>l.id===id&&l.col===col&&l.size===size);return i<0?[...b,{id,col,size,q:1}]:b.map((l,j)=>j===i?{...l,q:Math.min(l.q+1,9)}:l)});setQuick(null);setPanel("bag");setToast(byId(id).name+", EU "+size+" added to your bag")};
  const setQty=(i,q)=>setBag(b=>q<1?b.filter((_,j)=>j!==i):b.map((l,j)=>j===i?{...l,q:Math.min(q,9)}:l));
  const toggle=id=>{setToast(wish.includes(id)?"Removed from saved":"Saved to your list");setWish(w=>w.includes(id)?w.filter(x=>x!==id):[...w,id])};
  const ctx={wish,toggle,add,quick:setQuick,closeQuick:()=>setQuick(null)};
  const count=bag.reduce((n,l)=>n+l.q,0);
  const page=<Routes><Route path="/" element={<Home ctx={ctx}/>}/><Route path="/shop" element={<Shop key="all" preset="all" ctx={ctx}/>}/><Route path="/shop/:preset" element={<ShopRoute ctx={ctx}/>}/><Route path="/product/:id" element={<ProductRoute ctx={ctx}/>}/><Route path="/finder" element={<Finder ctx={ctx}/>}/><Route path="*" element={<NotFound/>}/></Routes>;
  const close=name=>()=>setPanel(p=>p===name?null:p);
  return <Photos.Provider value={{photos:PHOTOS}}>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();document.getElementById("main").focus()}}>Skip to content</a>
    <div className="announce"><p><span className="long">Footwear store in Koteshwor, Kathmandu · Order online, pick up in store</span><span className="short">Koteshwor · Pick up in store</span> <a href="/#visit">Visit us</a></p></div>
    <header className="top" ref={head}><div className="wrap bar ds-header">
      <button className="icon burger" onClick={()=>setPanel("menu")} aria-label="Open menu"><Icon n="menu"/></button>
      <a href="/" aria-label="Reelo Juta Ghar home"><Logo/></a>
      <nav aria-label="Main" className="ds-nav">{NAV.map(([t,id])=><a key={id} href={toPath(id)} aria-current={r===id?"page":undefined}>{t}</a>)}</nav>
      <div className="acts"><HeaderSearch host={head} navigate={navigate}/>
        <a className="icon saved" href="/shop/saved" aria-label={`Saved, ${wish.length} items`}><Icon n="heart"/>{wish.length>0&&<b>{wish.length}</b>}</a>
        <button className="icon" onClick={()=>setPanel("bag")} aria-label={`Shopping bag, ${count} items`}><Icon n="bag"/>{count>0&&<b key={count}>{count}</b>}</button></div>
    </div></header>
    <main id="main" tabIndex="-1">{page}</main>
    <footer className="ds-footer"><div className="wrap foot">
      <div className="foot-brand"><Logo/><p>Footwear for every move, every mood and every day. From Koteshwor, Kathmandu.</p><address>Sahyoginagar Marga<br/>Koteshwor, Kathmandu, Nepal</address><a className="foot-dir" href={MAPS} target="_blank" rel="noopener">Get directions <Icon n="arrow"/></a></div>
      <nav aria-label="Shop"><h4>Shop</h4>{[["All footwear","shop"],["Men","shop-men"],["Women","shop-women"],["Sports","shop-sports"],["Casual","shop-casual"],["Kids","shop-kids"],["New arrivals","shop-new"],["Sale","shop-sale"]].map(([t,h])=><a key={h} href={toPath(h)}>{t}</a>)}</nav>
      <nav aria-label="Explore"><h4>Explore</h4><a href="/finder">Find your pair</a><a href="/#story">Our story</a><a href="/#visit">Visit us</a><a href="/shop/saved">Saved</a></nav>
      <div><h4>Help</h4><dl className="foot-help"><dt>Contact</dt><dd>[To be added]</dd><dt>Delivery</dt><dd>[To be added]</dd><dt>Exchange</dt><dd>[To be added]</dd></dl></div>
      <div><h4>Follow</h4><p className="foot-soc">Instagram <small>[link to be added]</small></p><p className="foot-soc">Facebook <small>[link to be added]</small></p></div>
    </div><div className="wrap legal"><span>© {new Date().getFullYear()} Reelo Juta Ghar.{PRODUCTS.some(p=>p.sample)?" Concept website with sample products.":""}</span></div></footer>
    <Dialog open={panel==="menu"} onClose={close("menu")} className="drawer left" label="Menu"><nav className="pad menu" aria-label="Menu"><a href="/" className="menu-logo" aria-label="Reelo Juta Ghar home" onClick={()=>setPanel(null)}><Logo/></a>{MENU.map(([g,items],gi)=><div key={g} className="menu-group"><h2>{g}</h2>{items.map(([t,id],i)=><a key={id} href={toPath(id)} aria-current={r===id?"page":undefined} style={{"--i":gi*9+i}} onClick={()=>setPanel(null)}>{t}</a>)}</div>)}</nav></Dialog>
    <Dialog open={panel==="bag"} onClose={close("bag")} className="drawer" label="Shopping bag"><Bag bag={bag} setQty={setQty} clear={()=>setBag([])} onClose={()=>setPanel(null)} onShop={()=>{setPanel(null);navigate("/shop")}}/></Dialog>
    <Dialog open={!!quick} onClose={()=>setQuick(null)} className="modal wide" label="Quick view">{quick&&<Buy key={quick} p={byId(quick)} ctx={ctx}/>}</Dialog>
    <div className="toast" role="status">{toast}</div>
  </Photos.Provider>;
}
export default App;

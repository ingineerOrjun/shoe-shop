// Owner area at /admin: orders, products, photos. Loaded only when someone opens /admin.
import { useEffect, useMemo, useState } from "react";
import "./admin.css";
import { request } from "./api.js";
import { Logo, Art } from "./ui.jsx";
import { Studio } from "./ds.jsx";
import { StateButton, useActionState, HoldButton } from "./interact.jsx";
// 02 Skeleton handoff: shown only while the list is really loading; an error replaces it
const Rows=({n=3,label})=><div className="adm-skel" role="status" aria-label={label}>{Array.from({length:n},(_,i)=><div key={i} className="ds-skeleton adm-skel-row"/>)}</div>;
import { COLORS } from "./art.js";
import { rs, STYLES, USES, GENDERS, ART_TYPES, setCatalog } from "./data.js";

const STATUSES=["new","confirmed","ready","delivered","cancelled"];
const VIEWS=[["","Side"],["-2","Pair"],["-3","Detail"],["-4","Sole"]];
// Labels match Homepage V2. "feature", "everyday", "story" and "cat-sneakers" are kept for existing uploads but not shown on the home page now.
const SITE_SLOTS=[["hero","Home page, campaign hero (wide)"],["campaign","Home page, \"Made for the way you move\""],["store","Home page, store photograph"],["cat-men","Category tile: Men"],["cat-women","Category tile: Women"],["cat-sports","Category tile: Sports"],["cat-casual","Category tile: Casual"],["cat-kids","Category tile: Kids"],["feature","Not shown now: old featured pair"],["everyday","Not shown now: old everyday banner"],["story","Not shown now: old about image"],["cat-sneakers","Not shown now: Sneakers tile"]];
const when=iso=>new Date(iso).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});

// Keeps the storefront in step after a change
async function refreshCatalog(){const r=await request("/api/catalog?fresh="+Date.now());if(r.ok)setCatalog(r.data);return r.ok?r.data:null}

// Shrinks a photo in the browser before upload: a large and a small WebP (JPEG where WebP is not supported)
async function resize(file,max){
  const img=await createImageBitmap(file);const scale=Math.min(1,max/Math.max(img.width,img.height));
  const c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  const blob=t=>new Promise(r=>c.toBlob(r,t,0.82));
  const webp=await blob("image/webp");return webp?.type==="image/webp"?webp:await blob("image/jpeg");
}
async function uploadPhoto(slot,file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type))return {ok:false,data:{error:"Use a JPEG, PNG or WebP photo."}};
  const form=new FormData();form.append("large",await resize(file,1600));form.append("small",await resize(file,600));
  return request("/api/admin/photos/"+slot,{method:"POST",form});
}

function Login({onDone,configured}){
  const [err,setErr]=useState("");const [busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setErr("");
    const r=await request("/api/admin/login",{method:"POST",body:{password:e.target.password.value}});setBusy(false);
    if(r.ok)onDone();else{setErr(r.data.error);e.target.password.select()}}
  return <div className="adm-login"><div className="adm-login-art" aria-hidden="true"><Studio type="runner" col="Ember" kind="pair" word="REELO"/></div><div className="adm-login-form"><Logo/><h1>Shop owner sign in</h1>
    {!configured&&<p className="adm-note">Sign-in is switched off until ADMIN_PASSWORD is set on the server. See the README.</p>}
    <form onSubmit={submit}><label>Password<input name="password" type="password" required autoComplete="current-password" autoFocus/></label>
      <p role="alert" className="adm-err">{err}</p><button className="btn orange wide" disabled={busy}>{busy?"Signing in":"Sign in"}</button></form>
    <a href="/">Back to the shop</a></div></div>;
}

function Orders(){
  const [list,setList]=useState(null);const [err,setErr]=useState("");const [show,setShow]=useState("open");
  async function load(){const r=await request("/api/admin/orders");if(r.ok){setList(r.data);setErr("")}else setErr(r.data.error)}
  useEffect(()=>{load();const t=setInterval(load,60000);return()=>clearInterval(t)},[]);
  async function setStatus(o,status){
    if(status==="cancelled"&&!confirm(`Cancel order #${o.number}? Its pairs go back into stock. A cancelled order cannot be reopened.`))return;
    const r=await request("/api/admin/orders/"+o.id,{method:"PATCH",body:{status}});
    if(r.ok){setList(l=>l.map(x=>x.id===o.id?r.data:x));setErr("")}else setErr(r.data.error)}
  if(!list)return err?<p role="alert" className="adm-err">{err}</p>:<section><div className="adm-bar"><h2>Orders</h2></div><Rows label="Loading orders"/></section>;
  const counts=Object.fromEntries(STATUSES.map(s=>[s,list.filter(o=>o.status===s).length]));
  const shown=list.filter(o=>show==="all"||(show==="open"?!["delivered","cancelled"].includes(o.status):o.status===show));
  return <section>
    <div className="adm-bar"><h2>Orders</h2><button className="btn line" onClick={load}>Refresh</button></div>
    <div className="adm-filters" role="group" aria-label="Show orders">{[["open","Open"],...STATUSES.map(s=>[s,s[0].toUpperCase()+s.slice(1)]),["all","All"]].map(([k,l])=><button key={k} aria-pressed={show===k} onClick={()=>setShow(k)}>{l}{counts[k]!==undefined?` (${counts[k]})`:""}</button>)}</div>
    {err&&<p role="alert" className="adm-err">{err}</p>}
    {!shown.length&&<p>No orders here yet. New orders appear here and in Telegram if it is set up.</p>}
    <div className="adm-orders">{shown.map(o=><article key={o.id} className={"adm-order s-"+o.status}>
      <header><b>#{o.number}</b><span>{when(o.createdAt)}</span>
        <label>Status <select value={o.status} disabled={o.status==="cancelled"} onChange={e=>setStatus(o,e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select></label></header>
      <p><b>{o.customerName}</b> · <a href={"tel:+977"+o.phone}>{o.phone}</a></p>
      <p>{o.fulfilment==="pickup"?"Pick up at the shop":<>Delivery: {o.address}</>}</p>
      <ul>{o.items.map((i,n)=><li key={n}><span>{i.quantity} × {i.productName}, {i.colour}, EU {i.size}</span><span>{rs(i.quantity*i.unitPrice)}</span></li>)}</ul>
      <p className="adm-total">Total {rs(o.total)} · {o.paymentMethod}{o.fulfilment==="delivery"?" · plus delivery charge":""}</p>
    </article>)}</div>
  </section>;
}

function PhotoSlot({slot,label,photo,art,onChange}){
  const [busy,setBusy]=useState(false);const [err,setErr]=useState("");
  async function pick(e){const f=e.target.files[0];e.target.value="";if(!f)return;setBusy(true);setErr("");
    const r=await uploadPhoto(slot,f).catch(()=>({ok:false,data:{error:"That file could not be read. Try a JPEG or PNG."}}));setBusy(false);
    if(r.ok)onChange();else setErr(r.data.error)}
  async function remove(){setBusy(true);
    const r=await request("/api/admin/photos/"+slot,{method:"DELETE"});setBusy(false);if(r.ok)onChange();else setErr(r.data.error)}
  return <div className="adm-photo"><div className="adm-thumb">{photo?<img src={photo.thumb} alt=""/>:art}</div>
    <span>{label}</span>
    <label className="btn line">{busy?"Uploading":photo?"Replace":"Upload"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={pick}/></label>
    {photo&&<HoldButton className="rm" onConfirm={remove} disabled={busy} confirmText={`Remove the photo for "${label}"? The drawing will show again.`}>Remove</HoldButton>}
    {err&&<p role="alert" className="adm-err">{err}</p>}</div>;
}

// Pairs in stock for each colour and size. Each change carries the count the owner saw,
// so a sale made while editing is never overwritten.
function Stock({product,onSaved}){
  const start=()=>Object.fromEntries(product.stock.map(r=>[r.colour+"|"+r.size,String(r.quantity)]));
  const [q,setQ]=useState(start);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState("");const [err,setErr]=useState("");const [st,setSt]=useActionState();
  useEffect(()=>{setQ(start())},[product]);
  const was=Object.fromEntries(product.stock.map(r=>[r.colour+"|"+r.size,r.quantity]));
  const changed=Object.keys(q).filter(k=>q[k]!==String(was[k]));
  const bad=changed.find(k=>!/^\d{1,6}$/.test(q[k]));
  async function save(){setBusy(true);setSt("loading");setErr("");setMsg("");
    const changes=changed.map(k=>{const [colour,size]=k.split("|");return {colour,size:Number(size),quantity:Number(q[k]),expected:was[k]}});
    const r=await request("/api/admin/products/"+product.id+"/stock",{method:"PUT",body:{changes}});setBusy(false);
    if(r.ok){setSt("success");setMsg("Stock saved.");onSaved(r.data)}else{setSt("error");setErr(r.data.error);if(r.status===409)onSaved(null)}}
  const total=product.stock.reduce((n,r)=>n+r.quantity,0);
  return <><h3>Stock</h3><p className="adm-note">Pairs in the shop for each colour and size. Orders take pairs off; cancelled orders put them back. Shoppers see only "sold out", never the count. {total} pairs in total.</p>
    <div className="adm-stock"><table><thead><tr><th scope="col">Colour</th>{product.sizes.map(s=><th key={s} scope="col">EU {s}</th>)}</tr></thead>
      <tbody>{product.colours.map(c=><tr key={c}><th scope="row">{c}</th>{product.sizes.map(s=>{const k=c+"|"+s;return <td key={s}>
        <input type="number" inputMode="numeric" min="0" step="1" aria-label={`${c}, EU ${s}, pairs`} className={q[k]==="0"?"zero":undefined} value={q[k]??""} onChange={e=>setQ(x=>({...x,[k]:e.target.value}))}/></td>})}</tr>)}</tbody></table></div>
    {bad&&<p role="alert" className="adm-err">Enter whole numbers of pairs, 0 or more.</p>}
    {err&&<p role="alert" className="adm-err">{err}</p>}
    <div className="adm-actions"><StateButton type="button" className="btn orange" state={st} labels={{loading:"Saving"}} disabled={busy||!changed.length||Boolean(bad)} onClick={save}>{changed.length?`Save stock (${changed.length} changed)`:"Save stock"}</StateButton><span role="status">{msg}</span></div></>;
}

const blank={id:"",name:"",style:"Running",type:"runner",price:"",salePrice:"",colours:[],genders:[],uses:[],sizes:[],description:"",available:true,isNew:true,position:1000};
function ProductForm({initial,isNew,photos,onSaved,onCancel,onPhotos,onStock}){
  const [p,setP]=useState(()=>({...blank,...initial,salePrice:initial?.salePrice??"",sizesText:(initial?.sizes||[]).join(", ")}));
  const [err,setErr]=useState({});const [busy,setBusy]=useState(false);const [st,setSt]=useActionState();
  const set=(k,v)=>setP(x=>({...x,[k]:v}));
  const toggle=(k,v)=>setP(x=>({...x,[k]:x[k].includes(v)?x[k].filter(y=>y!==v):[...x[k],v]}));
  const slug=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40);
  function sizes(text){const out=new Set();for(const part of text.split(/[\s,]+/).filter(Boolean)){const m=part.match(/^(\d+)-(\d+)$/);
    if(m)for(let i=+m[1];i<=+m[2]&&i-+m[1]<40;i++)out.add(i);else out.add(Number(part))}return [...out]}
  async function save(e){e.preventDefault();setBusy(true);setSt("loading");setErr({});
    const body={...p,sizes:sizes(p.sizesText),isNewProduct:isNew};delete body.sizesText;
    const r=await request("/api/admin/products/"+encodeURIComponent(p.id||"-"),{method:"PUT",body});setBusy(false);
    if(r.ok){setSt("success");onSaved(r.data)}else{setSt("error");setErr({[r.data.field||"form"]:r.data.error})}}
  const E=({f})=>err[f]?<p role="alert" className="adm-err">{err[f]}</p>:null;
  const checks=(k,opts)=><div className="adm-checks">{opts.map(o=><label key={o}><input type="checkbox" checked={p[k].includes(o)} onChange={()=>toggle(k,o)}/>{o}</label>)}</div>;
  return <form className="adm-form" onSubmit={save}>
    <h2>{isNew?"Add a product":"Edit "+initial.name}</h2>
    <div className="adm-grid">
      <label>Name<input value={p.name} required maxLength={80} onChange={e=>{set("name",e.target.value);if(isNew)set("id",slug(e.target.value))}}/></label><E f="name"/>
      <label>Link name<input value={p.id} required disabled={!isNew} pattern="[a-z0-9-]+" onChange={e=>set("id",slug(e.target.value))}/><small>Shows in the address: /product/{p.id||"…"}</small></label><E f="id"/>
      <label>Category<select value={p.style} onChange={e=>set("style",e.target.value)}>{STYLES.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Drawing when there is no photo<select value={p.type} onChange={e=>set("type",e.target.value)}>{ART_TYPES.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Regular price (NPR)<input type="number" inputMode="numeric" min="1" step="1" required value={p.price} onChange={e=>set("price",e.target.value)}/></label><E f="price"/>
      <label>Sale price (NPR, optional)<input type="number" inputMode="numeric" min="1" step="1" value={p.salePrice} onChange={e=>set("salePrice",e.target.value)}/><small>Leave empty when not on sale</small></label><E f="salePrice"/>
    </div>
    <fieldset><legend>Colours</legend>{checks("colours",Object.keys(COLORS))}<E f="colours"/></fieldset>
    <fieldset><legend>For</legend>{checks("genders",GENDERS)}<E f="genders"/></fieldset>
    <fieldset><legend>Good for</legend>{checks("uses",USES)}<E f="uses"/></fieldset>
    <label>EU sizes<input value={p.sizesText} required placeholder="38-44 or 38, 39, 40" onChange={e=>set("sizesText",e.target.value)}/></label><E f="sizes"/>
    <label>Description<textarea rows="3" maxLength={1000} value={p.description} onChange={e=>set("description",e.target.value)}/></label><E f="description"/>
    <div className="adm-checks"><label className="adm-switch"><input type="checkbox" role="switch" className="sw" checked={p.available} onChange={e=>set("available",e.target.checked)}/>Available to order</label>
      <label className="adm-switch"><input type="checkbox" role="switch" className="sw" checked={p.isNew} onChange={e=>set("isNew",e.target.checked)}/>Show as new</label>
      <label>Order on the site <input type="number" className="adm-small" value={p.position} onChange={e=>set("position",e.target.value)}/></label></div>
    <E f="form"/>
    <div className="adm-actions"><StateButton className="btn orange" state={st} labels={{loading:"Saving",success:"Saved"}} disabled={busy}>Save product</StateButton><button type="button" className="btn line" onClick={onCancel}>Cancel</button></div>
    {!isNew&&<Stock product={initial} onSaved={onStock}/>}
    {!isNew&&<><h3>Photos</h3><p className="adm-note">Photos show for the first colour. Without a photo the drawing is used.</p>
      <div className="adm-photos">{VIEWS.map(([s,l])=><PhotoSlot key={s} slot={"p-"+initial.id+s} label={l} photo={photos["p-"+initial.id+s]} art={<Art kind={["side","pair","detail","sole"][VIEWS.findIndex(v=>v[0]===s)]} type={initial.type} col={initial.colours[0]} label={l}/>} onChange={onPhotos}/>)}</div></>}
  </form>;
}

function Products({photos,onPhotos}){
  const [list,setList]=useState(null);const [edit,setEdit]=useState(null);const [err,setErr]=useState("");const [q,setQ]=useState("");
  async function load(){const r=await request("/api/admin/products");if(r.ok)setList(r.data);else setErr(r.data.error)}
  useEffect(()=>{load()},[]);
  async function after(){await load();await refreshCatalog();onPhotos()}
  async function quick(p,patch){const r=await request("/api/admin/products/"+p.id,{method:"PUT",body:{...p,...patch}});if(r.ok)after();else setErr(r.data.error)}
  async function del(p){
    const r=await request("/api/admin/products/"+p.id,{method:"DELETE"});if(r.ok){setEdit(null);after()}else setErr(r.data.error)}
  async function removeSamples(){
    const r=await request("/api/admin/products/remove-samples",{method:"POST"});if(r.ok)after();else setErr(r.data.error)}
  const shown=useMemo(()=>(list||[]).filter(p=>!q||p.name.toLowerCase().includes(q.toLowerCase())),[list,q]);
  if(edit)return <ProductForm key={edit.id||"new"} initial={edit.id?edit:null} isNew={!edit.id} photos={photos} onPhotos={onPhotos}
    onSaved={async saved=>{await after();setEdit(saved)}} onCancel={()=>setEdit(null)}
    onStock={async saved=>{await after();if(saved)setEdit(saved);else{const r=await request("/api/admin/products");const fresh=r.ok&&r.data.find(x=>x.id===edit.id);if(fresh)setEdit(fresh)}}}/>;
  if(!list)return err?<p role="alert" className="adm-err">{err}</p>:<section><div className="adm-bar"><h2>Products</h2></div><Rows n={5} label="Loading products"/></section>;
  return <section>
    <div className="adm-bar"><h2>Products ({list.length})</h2><button className="btn orange" onClick={()=>setEdit({})}>Add product</button></div>
    {list.some(p=>p.isSample)&&<p className="adm-note">{list.filter(p=>p.isSample).length} products are samples, not real stock. <HoldButton className="rm danger" onConfirm={removeSamples} confirmText={`Delete all ${list.filter(p=>p.isSample).length} sample products and their photos? Your own products stay.`}>Delete all sample products</HoldButton></p>}
    {err&&<p role="alert" className="adm-err">{err}</p>}
    <input type="search" className="q" placeholder="Find a product" aria-label="Find a product" value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="adm-table" role="table" aria-label="Products">{shown.map(p=><div key={p.id} role="row" className="adm-row">
      <div className="adm-thumb sm">{photos["p-"+p.id]?<img src={photos["p-"+p.id].thumb} alt=""/>:<Art type={p.type} col={p.colours[0]} label={p.name}/>}</div>
      <div role="cell"><b>{p.name}</b>{p.isSample&&<i className="tag grey">Sample</i>}<br/><small>{p.style} · EU {p.sizes[0]}–{p.sizes.at(-1)} · {p.colours.join(", ")}</small><br/><small>{(()=>{const n=p.stock.reduce((a,r)=>a+r.quantity,0),out=p.stock.filter(r=>r.quantity<=0).length;return n?`${n} pairs in stock${out?`, ${out} sold out`:""}`:"No stock entered: shows as unavailable"})()}</small></div>
      <div role="cell">{p.salePrice?<><b>{rs(p.salePrice)}</b> <s>{rs(p.price)}</s></>:rs(p.price)}</div>
      <label role="cell" className="adm-avail adm-switch"><input type="checkbox" role="switch" className="sw" checked={p.available} onChange={e=>quick(p,{available:e.target.checked})}/>Available</label>
      <div role="cell" className="adm-rowacts"><button className="btn line" onClick={()=>setEdit(p)}>Edit</button><HoldButton className="rm danger" onConfirm={()=>del(p)} confirmText={`Delete "${p.name}" and its photos? Past orders keep their details. This cannot be undone.`}>Delete</HoldButton></div>
    </div>)}</div>
  </section>;
}

function SitePhotos({photos,onPhotos}){
  return <section><div className="adm-bar"><h2>Site photos</h2></div><p className="adm-note">Photos for banners and categories. Without a photo the drawing is used.</p>
    <div className="adm-photos">{SITE_SLOTS.map(([s,l])=><PhotoSlot key={s} slot={s} label={l} photo={photos[s]} art={<span className="adm-none">Drawing</span>} onChange={onPhotos}/>)}</div></section>;
}

export default function Admin(){
  const [session,setSession]=useState(null);const [tab,setTab]=useState("orders");const [photos,setPhotos]=useState({});
  async function check(){const r=await request("/api/admin/session");setSession(r.ok?r.data:{signedIn:false,configured:true})}
  async function loadPhotos(){const c=await refreshCatalog();if(c)setPhotos(c.photos)}
  useEffect(()=>{document.title="Owner area | Reelo Juta Ghar";check()},[]);
  useEffect(()=>{if(session?.signedIn)loadPhotos()},[session?.signedIn]);
  if(!session)return <main className="adm"><p>Loading.</p></main>;
  if(!session.signedIn)return <main className="adm"><Login configured={session.configured} onDone={check}/></main>;
  return <main className="adm">
    <header className="adm-top"><a href="/" aria-label="View the shop"><Logo/></a><nav role="tablist" aria-label="Owner area">{[["orders","Orders"],["products","Products"],["photos","Site photos"]].map(([k,l])=><button key={k} role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{l}</button>)}</nav>
      <div><a href="/" className="rm">View shop</a><button className="rm" onClick={async()=>{await request("/api/admin/logout",{method:"POST"});check()}}>Sign out</button></div></header>
    {session.store==="local"&&<p className="adm-note">Local test database (.data/). Set SUPABASE_URL to use the real one.</p>}
    {tab==="orders"?<Orders/>:tab==="products"?<Products photos={photos} onPhotos={loadPhotos}/>:<SitePhotos photos={photos} onPhotos={loadPhotos}/>}
  </main>;
}

import { view } from "./art.js";
import { rs, byId, checkoutKey, soldOut } from "./data.js";
import { postOrder } from "./api.js";
import { StateButton, useActionState } from "./interact.jsx";
import { useState, useEffect, useRef, useMemo, createContext, useContext } from "react";
export const Photos=createContext({photos:{}});
const ICON={search:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",bag:"M5 8h14l-1 13H6zM9 9V6a3 3 0 0 1 6 0v3",heart:"M12 20S4 15 4 9.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15 12 20 12 20z",menu:"M3 7h18M3 12h18M3 17h12",close:"M5 5l14 14M19 5L5 19",arrow:"M4 12h15M13 6l6 6-6 6",filter:"M4 6h16M7 12h10M10 18h4",store:"M4 10h16v10H4zM3 10l2-6h14l2 6M10 20v-6h4v6",truck:"M2 6h12v11H2zM14 10h4l4 4v3h-8M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",swap:"M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"};
export const Icon=({n,fill})=><svg className="ic" viewBox="0 0 24 24" aria-hidden="true" fill={fill?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[n]}/></svg>;
export const Logo=()=><span className="logo"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#e84b2c"/><path d="M13 32V11h9c9 0 9 12 0 12h-9M21 23c3 5 6 9 12 8" fill="none" stroke="#f5f3ee" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/></svg><span>REELO<small>JUTA GHAR</small></span></span>;

// A photo slot: shows the uploaded photo, otherwise the illustration.
// 02 Skeleton handoff: while a real photo downloads, the slot shimmers at its final size, then the photo fades in.
// A failed photo falls back to the illustration; it never leaves a skeleton behind.
export function Media({slot,className="",children,label,sizes="(max-width:700px) 50vw, 25vw"}){
  const {photos}=useContext(Photos);const [bad,setBad]=useState(null);const [done,setDone]=useState(null);const ph=photos[slot];const id=ph?.url;
  const show=id&&bad!==id;const loading=show&&done!==id;
  return <div className={"media "+className+(loading?" is-loading":"")+(show&&!loading?" is-loaded":"")}>
    {show?<img ref={el=>{if(el?.complete&&el.naturalWidth&&done!==id)setDone(id)}} src={ph.url} srcSet={`${ph.thumb} 600w, ${ph.url} 1600w`} sizes={sizes} alt={label} loading={slot==="hero"?"eager":"lazy"} fetchpriority={slot==="hero"?"high":undefined} decoding="async" onLoad={()=>setDone(id)} onError={()=>setBad(id)}/>:children}
  </div>;
}
export const Art=({type,col,label,kind="side",className="art"})=>{const html=useMemo(()=>view(kind,type,col,label||type),[kind,type,col,label]);return <div className={className} dangerouslySetInnerHTML={{__html:html}}/>};
export function Dialog({open,onClose,className,label,children}){
  const ref=useRef();
  useEffect(()=>{const d=ref.current;if(open&&!d.open){d.showModal();d.querySelector("[data-autofocus]")?.focus()}if(!open&&d.open)d.close()},[open]);
  return <dialog ref={ref} className={className} aria-label={label} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()}>{open&&<div className="inner"><button className="x" onClick={onClose} aria-label="Close"><Icon n="close"/></button>{children}</div>}</dialog>;
}

// Where the shopper is: bag, details, done
const BagHead=({title,at})=><div className="bag-head"><h2>{title}</h2><ol aria-label="Checkout steps">{["Bag","Details","Done"].map((t,i)=><li key={t} className={i<=at?"on":""} aria-current={i===at?"step":undefined}>{t}</li>)}</ol></div>;
export function Bag({bag,setQty,clear,onShop,onClose}){
  const [step,setStep]=useState("bag");const [result,setResult]=useState(null);const [err,setErr]=useState("");const [busy,setBusy]=useState(false);const [copied,setCopied]=useState("");const [st,setSt]=useActionState(2400);
  const total=bag.reduce((n,l)=>n+l.q*byId(l.id).price,0);const box=useRef();
  // One key per checkout: a double tap or a retry after a lost answer returns the same order instead of a second one
  const key=useRef(null);
  async function place(e){e.preventDefault();const form=e.target;const f=Object.fromEntries(new FormData(form));setErr("");
    if(f.mode==="delivery"&&!f.address.trim()){setErr("Add a delivery address.");setSt("error");form.address.focus();return}
    const text=[`Name: ${f.name.trim()}`,`Mobile: ${f.phone.trim()}`,f.mode==="delivery"?"Delivery in Kathmandu Valley: "+f.address.trim():"Pick up at the shop",...bag.map(l=>`${l.q} x ${byId(l.id).name}, ${l.col}, EU ${l.size}, ${rs(l.q*byId(l.id).price)}`),`Total: ${rs(total)} (cash)`].join("\n");
    if(busy)return;setBusy(true);setSt("loading");key.current??=checkoutKey();
    const r=await postOrder({name:f.name,phone:f.phone,fulfilment:f.mode,address:f.address,website:f.website,paymentMethod:"cash",idempotencyKey:key.current,expectedTotal:total,items:bag.map(({id,col,size,q})=>({id,col,size,q}))});
    setBusy(false);setSt("idle");
    if(r.ok){key.current=null;setResult({sent:true,text:r.data.text,number:r.data.number});setStep("done");clear();return}
    if(r.status>=400&&r.status<500&&r.data.error){setErr(r.data.error);setSt("error");const el=r.data.field&&form.elements[r.data.field==="fulfilment"?"mode":r.data.field];el?.focus?.();return}
    setResult({sent:false,text});setStep("done")}
  const copy=()=>{const fail=()=>{getSelection().selectAllChildren(box.current);setCopied("Selected. Copy it from your menu.")};navigator.clipboard?navigator.clipboard.writeText(result.text).then(()=>setCopied("Copied"),fail):fail()};
  if(step==="done")return <div className="pad"><BagHead title={result.sent?"Order placed":"Order not sent yet"} at={result.sent?2:1}/><p>{result.sent?`Thank you. Your order number is ${result.number}. The shop will call you to confirm.`:"We could not reach the shop just now. Copy the order and give it to the shop, or try again later."}</p><div className="box" ref={box}>{result.text}</div><button className="btn dark" onClick={copy}>Copy order</button> <span role="status">{copied}</span></div>;
  if(!bag.length)return <div className="pad bag-empty"><BagHead title="Your bag" at={0}/><div className="bag-empty-box"><Icon n="bag"/><p><b>Your bag is empty.</b><br/>Pairs you add will wait here.</p><button className="btn orange" onClick={onShop}>Explore collection</button></div></div>;
  return <div className="pad"><BagHead title={step==="bag"?"Your bag":"Checkout"} at={step==="bag"?0:1}/>
    {step==="bag"?<>{bag.map((l,i)=>{const p=byId(l.id);return <div className="line-item" key={l.id+l.col+l.size}><div className="thumb"><Art type={p.type} col={l.col} label={p.name}/></div><div><b>{p.name}</b><span className="kind">{l.col}, EU {l.size}</span>{soldOut(p,l.col,l.size)&&<span className="warn">Sold out. Remove it to check out.</span>}<div className="qty"><button onClick={()=>setQty(i,l.q-1)} aria-label="One less">&minus;</button>{l.q}<button onClick={()=>setQty(i,l.q+1)} aria-label="One more">+</button><button className="rm" onClick={()=>setQty(i,0)}>Remove</button></div></div><span className="price">{rs(p.price*l.q)}</span></div>})}
      <p className="sub"><span>Subtotal</span><span>{rs(total)}</span></p><p className="sub"><span>Delivery</span><span>[To be confirmed]</span></p><p className="total"><span>Total before delivery</span><span>{rs(total)}</span></p><button className="btn orange wide" onClick={()=>setStep("pay")}>Proceed to checkout</button><button className="btn line wide" style={{marginTop:8}} onClick={onClose}>Continue shopping</button></>
    :<form onSubmit={place}><ul className="co-items" aria-label="In this order">{bag.map(l=>{const p=byId(l.id);return <li key={l.id+l.col+l.size}><Art type={p.type} col={l.col} label={p.name}/><span><b>{p.name}</b><span className="kind">{l.col}, EU {l.size}, qty {l.q}</span></span></li>})}</ul><label>Full name<input name="name" required maxLength="80" autoComplete="name"/></label><label>Mobile number<input name="phone" type="tel" required pattern="(\+977[ \-]?)?9[0-9]{9}" title="10-digit mobile number starting with 9" autoComplete="tel"/></label>
      <label>How do you want it?<select name="mode"><option value="pickup">Pick up at the shop</option><option value="delivery">Delivery in Kathmandu Valley</option></select></label><input name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" className="hp"/><label>Delivery address (if delivery)<textarea name="address" rows="2" maxLength="300"/></label>
      <p className="total"><span>Total, paid in cash</span><span>{rs(total)}</span></p><p className="kind">Delivery charge is confirmed by the shop.</p><p role="alert" className={err?"form-err":undefined}>{err}</p>
      <StateButton className="btn orange wide" state={busy?"loading":st} labels={{loading:"Placing order"}} disabled={busy}>Place order</StateButton><button type="button" className="rm" onClick={()=>setStep("bag")}>Back to bag</button></form>}
  </div>;
}


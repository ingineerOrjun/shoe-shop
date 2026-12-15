import { view } from "./art.js";
import { rs, byId } from "./data.js";
import { useState, useEffect, useRef, useMemo, createContext, useContext } from "react";
export const Photos=createContext({photos:{},editing:false,upload:()=>{}});
const ICON={search:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",bag:"M5 8h14l-1 13H6zM9 9V6a3 3 0 0 1 6 0v3",heart:"M12 20S4 15 4 9.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15 12 20 12 20z",menu:"M3 7h18M3 12h18M3 17h12",close:"M5 5l14 14M19 5L5 19",arrow:"M4 12h15M13 6l6 6-6 6",filter:"M4 6h16M7 12h10M10 18h4"};
export const Icon=({n,fill})=><svg className="ic" viewBox="0 0 24 24" aria-hidden="true" fill={fill?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[n]}/></svg>;
export const Logo=()=><span className="logo"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#e84b2c"/><path d="M13 32V11h9c9 0 9 12 0 12h-9M21 23c3 5 6 9 12 8" fill="none" stroke="#f5f3ee" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/></svg><span>REELO<small>JUTA GHAR</small></span></span>;

// A photo slot: shows the uploaded photo, otherwise the illustration
export function Media({slot,className="",children,label}){
  const {photos,editing,upload}=useContext(Photos);const [bad,setBad]=useState(null);const id=photos[slot];
  return <div className={"media "+className}>
    {id&&bad!==id?<img src={"/_blob/"+id} alt={label} loading={slot==="hero"?"eager":"lazy"} onError={()=>setBad(id)}/>:children}
    {editing&&<label className="up" onClick={e=>e.stopPropagation()}>{id?"Replace photo":"Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>e.target.files[0]&&upload(slot,e.target.files[0])}/></label>}
  </div>;
}
export const Art=({type,col,label,kind="side",className="art"})=>{const html=useMemo(()=>view(kind,type,col,label||type),[kind,type,col,label]);return <div className={className} dangerouslySetInnerHTML={{__html:html}}/>};
export function Dialog({open,onClose,className,label,children}){
  const ref=useRef();
  useEffect(()=>{const d=ref.current;if(open&&!d.open)d.showModal();if(!open&&d.open)d.close()},[open]);
  return <dialog ref={ref} className={className} aria-label={label} onClose={onClose} onClick={e=>e.target===ref.current&&onClose()}>{open&&<div className="inner"><button className="x" onClick={onClose} aria-label="Close"><Icon n="close"/></button>{children}</div>}</dialog>;
}

export function Bag({bag,setQty,db,me,clear,onShop,onClose}){
  const [step,setStep]=useState("bag");const [result,setResult]=useState(null);const [err,setErr]=useState("");const [busy,setBusy]=useState(false);const [copied,setCopied]=useState("");
  const total=bag.reduce((n,l)=>n+l.q*byId(l.id).price,0);const box=useRef();
  async function place(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
    if(f.mode!=="Pick up at the shop"&&!f.address.trim()){setErr("Add a delivery address.");return}
    const text=[`Name: ${f.name.trim()}`,`Mobile: ${f.phone.trim()}`,f.mode+(f.address.trim()?": "+f.address.trim():""),...bag.map(l=>`${l.q} x ${byId(l.id).name}, ${l.col}, EU ${l.size}, ${rs(l.q*byId(l.id).price)}`),`Total: ${rs(total)} (cash)`].join("\n");
    setBusy(true);let sent=false;
    if(db&&me){try{const ref=db.doc("orders/"+me),snap=await ref.get();const list=snap.exists?[...(snap.data().list||[])]:[];list.push({at:Date.now(),text});await ref.set({list:list.slice(-20)});sent=true}catch(x){}}
    setBusy(false);setResult({sent,text});setStep("done");if(sent)clear()}
  const copy=()=>{const fail=()=>{getSelection().selectAllChildren(box.current);setCopied("Selected. Copy it from your menu.")};navigator.clipboard?navigator.clipboard.writeText(result.text).then(()=>setCopied("Copied"),fail):fail()};
  if(step==="done")return <div className="pad"><h2>{result.sent?"Order placed":"Order not sent yet"}</h2><p>{result.sent?"Your order is saved for the shop to see.":"This view cannot send orders. Copy the order and give it to the shop."}</p><div className="box" ref={box}>{result.text}</div><button className="btn dark" onClick={copy}>Copy order</button> <span role="status">{copied}</span></div>;
  if(!bag.length)return <div className="pad"><h2>Your bag</h2><p>Your bag is empty.</p><button className="btn orange" onClick={onShop}>Explore collection</button></div>;
  return <div className="pad"><h2>{step==="bag"?"Your bag":"Checkout"}</h2>
    {step==="bag"?<>{bag.map((l,i)=>{const p=byId(l.id);return <div className="line-item" key={l.id+l.col+l.size}><div className="thumb"><Art type={p.type} col={l.col} label={p.name}/></div><div><b>{p.name}</b><span className="kind">{l.col}, EU {l.size}</span><div className="qty"><button onClick={()=>setQty(i,l.q-1)} aria-label="One less">&minus;</button>{l.q}<button onClick={()=>setQty(i,l.q+1)} aria-label="One more">+</button><button className="rm" onClick={()=>setQty(i,0)}>Remove</button></div></div><span className="price">{rs(p.price*l.q)}</span></div>})}
      <p className="sub"><span>Subtotal</span><span>{rs(total)}</span></p><p className="sub"><span>Delivery</span><span>[To be confirmed]</span></p><p className="total"><span>Total before delivery</span><span>{rs(total)}</span></p><button className="btn orange wide" onClick={()=>setStep("pay")}>Proceed to checkout</button><button className="btn line wide" style={{marginTop:8}} onClick={onClose}>Continue shopping</button></>
    :<form onSubmit={place}><label>Full name<input name="name" required maxLength="80" autoComplete="name"/></label><label>Mobile number<input name="phone" type="tel" required pattern="(\+977[ \-]?)?9[0-9]{9}" title="10-digit mobile number starting with 9" autoComplete="tel"/></label>
      <label>How do you want it?<select name="mode"><option>Pick up at the shop</option><option>Delivery in Kathmandu Valley</option></select></label><label>Delivery address (if delivery)<textarea name="address" rows="2" maxLength="300"/></label>
      <p className="total"><span>Total, paid in cash</span><span>{rs(total)}</span></p><p className="kind">Delivery charge is confirmed by the shop.</p><p role="alert">{err}</p>
      <button className="btn orange wide" disabled={busy}>{busy?"Placing order":"Place order"}</button><button type="button" className="rm" onClick={()=>setStep("bag")}>Back to bag</button></form>}
  </div>;
}


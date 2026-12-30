// Premium interactions: one small set of reusable pieces, no animation library.
// Pointer effects run only with a fine pointer and no reduced-motion preference. Styles in interact.css.
import { useState, useRef, useEffect, useLayoutEffect, useId } from "react";

const mq=q=>typeof matchMedia==="function"&&matchMedia(q).matches;
export const finePointer=()=>mq("(hover:hover) and (pointer:fine)")&&!mq("(prefers-reduced-motion:reduce)");
const clamp=(v,a)=>Math.max(-a,Math.min(a,v));

/* 06 Magnetic: the element drifts a few pixels toward the pointer, then settles back. */
export function useMagnetic(strength=.3,max=8){
  const ref=useRef(null);
  useEffect(()=>{const el=ref.current;if(!el||!finePointer())return;let raf=0;
    const set=(x,y)=>{el.style.setProperty("--mx",x+"px");el.style.setProperty("--my",y+"px")};
    const move=e=>{const r=el.getBoundingClientRect();const x=clamp((e.clientX-r.left-r.width/2)*strength,max),y=clamp((e.clientY-r.top-r.height/2)*strength,max);cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>set(x,y))};
    const leave=()=>{cancelAnimationFrame(raf);set(0,0)};
    el.addEventListener("pointermove",move);el.addEventListener("pointerleave",leave);
    return()=>{cancelAnimationFrame(raf);el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",leave)}},[strength,max]);
  return ref;
}

/* 08 Velocity tilt: up to 3deg from pointer position, nudged by how fast the pointer moves. */
export function useTilt(max=3){
  const ref=useRef(null);
  useEffect(()=>{const el=ref.current;if(!el||!finePointer())return;let raf=0,last=null;
    const move=e=>{const r=el.getBoundingClientRect();const nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
      const vx=last?e.clientX-last:0;last=e.clientX;
      const ry=clamp(nx*max*1.6+vx*.08,max),rx=clamp(-ny*max*1.6,max);
      cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{el.classList.add("tilting");el.style.setProperty("--rx",rx.toFixed(2)+"deg");el.style.setProperty("--ry",ry.toFixed(2)+"deg")})};
    const leave=()=>{cancelAnimationFrame(raf);last=null;el.classList.remove("tilting");el.style.setProperty("--rx","0deg");el.style.setProperty("--ry","0deg")};
    el.addEventListener("pointermove",move);el.addEventListener("pointerleave",leave);
    return()=>{cancelAnimationFrame(raf);el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",leave)}},[max]);
  return ref;
}

/* 10 Liquid heart: outline when unsaved; a wave fills it when saved and drains when removed. */
const HEART="M12 20S4 15 4 9.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15 12 20 12 20z";
export function Heart({on}){
  const id="lh"+useId().replace(/[^a-z0-9]/gi,"");
  return <svg className={"ic lheart"+(on?" on":"")} viewBox="0 0 24 24" aria-hidden="true">
    <defs><clipPath id={id}><path d={HEART}/></clipPath></defs>
    <g clipPath={`url(#${id})`}><path className="lheart-fill" d="M-14 13q3-2.2 6 0t6 0 6 0 6 0 6 0 6 0 6 0V32H-14z"/></g>
    <path d={HEART} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>;
}

/* 07 Button to progress: idle → loading → success | error. Success is shown only after the action has really completed. */
export function useActionState(ms=1800){
  const [state,setState]=useState("idle");const t=useRef();
  useEffect(()=>()=>clearTimeout(t.current),[]);
  const set=s=>{clearTimeout(t.current);setState(s);if(s==="success"||s==="error")t.current=setTimeout(()=>setState("idle"),ms)};
  return [state,set];
}
const Check=()=><svg viewBox="0 0 24 24" className="sb-check" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;
export function StateButton({state="idle",labels={},className="",children,disabled,...rest}){
  const label=labels[state]??children;
  return <button {...rest} className={className+" sbtn is-"+state} disabled={disabled||state==="loading"} aria-busy={state==="loading"||undefined}>
    <span className="sb-ic" aria-hidden="true">{state==="loading"?<i className="sb-spin"/>:state==="success"?<Check/>:state==="error"?<b>!</b>:null}</span>
    <span className="sb-label">{label}</span>
  </button>;
}

/* 09 Hold to confirm, for permanent deletions only. Pointer: hold for `ms`; letting go early cancels.
   Keyboard (and screen readers): Enter or Space opens the browser's confirm dialog instead.
   The animation only asks; the server still checks the owner's session and the request as before. */
export function HoldButton({onConfirm,confirmText,children,className="",ms=1400,disabled}){
  const [holding,setHolding]=useState(false);const [busy,setBusy]=useState(false);const t=useRef();const fired=useRef(false);const viaPointer=useRef(false);
  useEffect(()=>()=>clearTimeout(t.current),[]);
  async function run(){if(fired.current)return;fired.current=true;setBusy(true);try{await onConfirm()}finally{fired.current=false;setBusy(false)}}
  const start=e=>{if(disabled||busy||e.button>0)return;viaPointer.current=true;e.currentTarget.setPointerCapture?.(e.pointerId);setHolding(true);t.current=setTimeout(()=>{setHolding(false);run()},ms)};
  const stop=()=>{clearTimeout(t.current);setHolding(false)};
  const click=e=>{if(viaPointer.current&&e.detail>0){viaPointer.current=false;return}viaPointer.current=false;if(!busy&&confirm(confirmText))run()};
  return <button type="button" className={"hold "+className+(holding?" holding":"")} style={{"--hold":ms+"ms"}} disabled={disabled||busy}
    onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onClick={click} onContextMenu={e=>e.preventDefault()}
    aria-label={`${children}. Press and hold to confirm, or press Enter`}>
    <span className="hold-fill" aria-hidden="true"/><span className="hold-label">{busy?"Working":holding?"Keep holding":children}</span>
  </button>;
}

/* 03 Tab pill glide: real tabs (role=tab, arrow keys, Home/End) with an indicator that glides to the active tab. */
export function Tabs({items,value,onChange,label,idBase}){
  const track=useRef(null);const [pill,setPill]=useState(null);
  const measure=()=>{const el=track.current?.querySelector(`[data-i="${value}"]`);if(el)setPill({x:el.offsetLeft,w:el.offsetWidth})};
  // Keep the active tab visible inside its own scroller only; never scroll the page
  useLayoutEffect(()=>{measure();const tr=track.current,el=tr?.querySelector(`[data-i="${value}"]`);if(!el)return;
    if(el.offsetLeft<tr.scrollLeft)tr.scrollLeft=el.offsetLeft-8;else if(el.offsetLeft+el.offsetWidth>tr.scrollLeft+tr.clientWidth)tr.scrollLeft=el.offsetLeft+el.offsetWidth-tr.clientWidth+8},[value]);
  useEffect(()=>{if(!track.current||typeof ResizeObserver!=="function")return;const ro=new ResizeObserver(measure);ro.observe(track.current);document.fonts?.ready.then(measure);return()=>ro.disconnect()},[value]);
  const key=e=>{const n=items.length;const to={ArrowRight:(value+1)%n,ArrowLeft:(value-1+n)%n,Home:0,End:n-1}[e.key];if(to===undefined)return;e.preventDefault();onChange(to);track.current.querySelector(`[data-i="${to}"]`)?.focus()};
  return <div className="tabs" role="tablist" aria-label={label} ref={track} onKeyDown={key}>
    {pill&&<span className="tabs-pill" aria-hidden="true" style={{transform:`translateX(${pill.x}px)`,width:pill.w}}/>}
    {items.map((t,i)=><button key={t} type="button" role="tab" data-i={i} id={idBase+"-tab-"+i} aria-selected={i===value} aria-controls={idBase+"-panel"} tabIndex={i===value?0:-1} onClick={()=>onChange(i)}>{t}</button>)}
  </div>;
}

/* 04 Toggle squash: a switch for genuine on/off values. */
export function Switch({checked,onChange,children}){
  return <button type="button" role="switch" aria-checked={checked} className="switch" onClick={()=>onChange(!checked)}>
    <span className="sw-track" aria-hidden="true"><span className="sw-thumb"/></span><span>{children}</span>
  </button>;
}

/* 05 Origin-aware menu: a listbox that opens from its trigger, flips above when there is no room below,
   stays inside the viewport, and becomes a bottom sheet on phones. Escape, outside click and Tab close it. */
export function MenuSelect({label,value,options,onChange}){
  const [open,setOpen]=useState(false);const [active,setActive]=useState(0);const [pos,setPos]=useState(null);
  const btn=useRef(null);const list=useRef(null);const lid="ms"+useId().replace(/[^a-z0-9]/gi,"");
  const current=options.find(o=>o[0]===value)||options[0];
  function place(){const r=btn.current.getBoundingClientRect();const vw=innerWidth,vh=innerHeight;
    if(vw<=700){setPos({sheet:true});return}
    const w=Math.max(r.width,240),h=options.length*44+16,gap=8;const below=vh-r.bottom>h+gap||r.top<h+gap;
    const left=Math.min(Math.max(8,r.right-w),vw-w-8);
    setPos({left,width:w,top:below?r.bottom+gap:undefined,bottom:below?undefined:vh-r.top+gap,origin:`${r.left+r.width/2-left}px ${below?"0":"100%"}`,dir:below?"down":"up"})}
  const openMenu=()=>{place();setActive(Math.max(0,options.findIndex(o=>o[0]===value)));setOpen(true)};
  const close=(focus=true)=>{setOpen(false);if(focus)btn.current?.focus()};
  const choose=i=>{onChange(options[i][0]);close()};
  useEffect(()=>{if(!open)return;list.current?.focus();
    const down=e=>{if(!list.current?.contains(e.target)&&!btn.current?.contains(e.target))close(false)};
    const off=()=>close(false);
    document.addEventListener("pointerdown",down);addEventListener("resize",off);addEventListener("scroll",off,{passive:true});
    return()=>{document.removeEventListener("pointerdown",down);removeEventListener("resize",off);removeEventListener("scroll",off)}},[open]);
  const key=e=>{const n=options.length;
    if(e.key==="ArrowDown"){e.preventDefault();setActive(a=>(a+1)%n)}else if(e.key==="ArrowUp"){e.preventDefault();setActive(a=>(a-1+n)%n)}
    else if(e.key==="Home"){e.preventDefault();setActive(0)}else if(e.key==="End"){e.preventDefault();setActive(n-1)}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(active)}else if(e.key==="Escape"){e.preventDefault();close()}else if(e.key==="Tab")close(false)};
  return <div className="msel">
    <button ref={btn} type="button" className="msel-btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={open?lid:undefined}
      onClick={()=>open?close():openMenu()} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();openMenu()}}}>
      <span className="msel-k">{label}</span> <span className="msel-v">{current[1]}</span><svg className="msel-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    {open&&pos&&<>{pos.sheet&&<div className="msel-scrim" aria-hidden="true"/>}
      <ul ref={list} id={lid} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={lid+"-"+active} onKeyDown={key}
        className={"msel-list"+(pos.sheet?" sheet":" pop "+pos.dir)} style={pos.sheet?undefined:{left:pos.left,width:pos.width,top:pos.top,bottom:pos.bottom,transformOrigin:pos.origin}}>
        {pos.sheet&&<li className="msel-title" role="presentation">{label}</li>}
        {options.map(([v,l],i)=><li key={v} id={lid+"-"+i} role="option" aria-selected={v===value} className={i===active?"act":undefined} onPointerEnter={()=>setActive(i)} onClick={()=>choose(i)}>{l}</li>)}
      </ul></>}
  </div>;
}

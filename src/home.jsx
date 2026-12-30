// Homepage V2: campaign hero, categories, featured collections, editorial, store. Styles in home.css.
import { useState } from "react";
import { PRODUCTS, pick, rs, isSport, isEveryday } from "./data.js";
import { Icon, Media } from "./ui.jsx";
import { Card } from "./shop.jsx";
import { Tabs } from "./interact.jsx";
import { Button, Eyebrow, SectionHead, SampleNote, EmptyState, Studio } from "./ds.jsx";
import { Editorial, StoreVisit } from "./brand.jsx";

function Hero(){
  const p=pick(["volt"],1)[0];
  return <section id="home" className="hm-hero" aria-labelledby="hero-title">
    <div className="wrap hm-hero-grid">
      <Eyebrow className="on-dark">Step into your style.</Eyebrow>
      <h1 id="hero-title" className="hm-display"><span className="l1">Find your</span> <span className="l2">next <em>move.</em></span></h1>
      <Media slot="hero" className="hm-hero-media" label="Reelo campaign" sizes="(max-width:1360px) 100vw, 1360px">
        <Studio type={p?.type||"runner"} col={p?.cols[0]||"Ember"} kind="pair" word="MOVE" label={p?.name||"Reelo footwear"}/>
      </Media>
      <div className="hm-hero-foot">
        <p className="hm-lede">Footwear for every move, every mood and every day.</p>
        <div className="btns hm-ctas"><Button href="/shop" arrow magnetic>Explore collection</Button><Button href="/finder" variant="outline">Find your style</Button></div>
        {p&&<a className="hm-pick" href={"/product/"+p.id}><span className="hm-pick-k">In the spotlight</span><b>{p.name}</b><span className="price">{rs(p.price)}</span><Icon n="arrow"/></a>}
      </div>
    </div>
  </section>;
}

const CATS=[["men","Men","boot","Tan","dark"],["women","Women","flat","Rose","stone"],["sports","Sports","runner","Ember","orange"],["casual","Casual","sandal","Tan","steel"],["kids","Kids","kids","Midnight","white"]];
function Categories(){
  return <section id="categories" className="wrap hm-sec" aria-labelledby="cat-title">
    <SectionHead id="cat-title" eyebrow="Shop by category" title="Every step, covered." link="/shop" linkLabel="All footwear"/>
    <div className="hm-cats">{CATS.map(([k,name,type,col,tone],i)=><a key={k} href={"/shop/"+k} className={"hm-cat hm-cat-"+k+" tone-"+tone} aria-label={"Shop "+name}>
      <Media slot={"cat-"+k} label={name+" footwear"} sizes="(max-width:700px) 100vw, 40vw"><Studio type={type} col={col} tone={tone}/></Media>
      <span className="hm-cat-text" aria-hidden="true"><span className="hm-cat-num">0{i+1}</span><span className="hm-cat-name">{name}</span><span className="hm-cat-go"><Icon n="arrow"/></span></span>
    </a>)}</div>
  </section>;
}

// Presentation groupings of the current catalogue. Not claims about sales or popularity.
const COLLECTIONS=[
  ["New arrivals","/shop/new",()=>[...PRODUCTS].sort((a,b)=>b.added-a.added)],
  ["Everyday essentials","/shop/everyday",()=>PRODUCTS.filter(isEveryday)],
  ["Sport & performance","/shop/sports",()=>PRODUCTS.filter(isSport)],
];
function Collections({ctx}){
  const [tab,setTab]=useState(0);const [label,href,get]=COLLECTIONS[tab];const items=get().slice(0,4);
  const sample=PRODUCTS.some(p=>p.sample);
  return <section id="latest" className="wrap hm-sec" aria-labelledby="col-title">
    <SectionHead id="col-title" eyebrow="Featured collections" title="The latest moves." link={href} linkLabel={"View all "+label.toLowerCase()}>
      <div className="hm-tabs"><Tabs label="Choose a collection" idBase="col" items={COLLECTIONS.map(c=>c[0])} value={tab} onChange={setTab}/></div>
    </SectionHead>
    {sample&&<SampleNote>Sample products shown for design preview. Names and prices are illustrative, not REELO stock.</SampleNote>}
    {items.length?<div className="hm-products" key={tab} id="col-panel" role="tabpanel" aria-labelledby={"col-tab-"+tab}>{items.map(p=><Card key={p.id} p={p} ctx={ctx}/>)}</div>
      :<EmptyState title="New stock is on its way" text="Visit us in Koteshwor, Kathmandu to see what is in store." action="Visit the store" href="/#visit"/>}
  </section>;
}

export default function Home({ctx}){
  return <><Hero/><Categories/><Collections ctx={ctx}/><Editorial/><StoreVisit/></>;
}

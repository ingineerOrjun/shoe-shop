// Inner-page building blocks: the midnight title stage used by every page below the homepage. Styles in pages.css.
import { Fragment } from "react";
import { Icon, Media } from "./ui.jsx";
import { Button, Eyebrow, Studio } from "./ds.jsx";
import { StoreVisit } from "./brand.jsx";

export const Crumbs=({items,dark})=><nav className={"crumbs"+(dark?" on-dark":"")} aria-label="Breadcrumb"><a href="/">Home</a>{items.map(([t,href])=><Fragment key={t}><i aria-hidden="true">/</i>{href?<a href={href}>{t}</a>:<span aria-current="page">{t}</span>}</Fragment>)}</nav>;

/** Title stage: breadcrumb, oversized title (one word per line) and a studio shoe, or the owner's photo for that slot.
    The picture is decoration, so assistive technology skips it. */
export function StageHero({crumbs,eyebrow,title,intro,status,type="runner",col="Ember",kind="side",word,slot,children}){
  return <section className="pg-hero"><div className="wrap pg-hero-in">
    <div className="pg-art" aria-hidden="true"><Media slot={slot} label="" sizes="(max-width:700px) 100vw, 55vw"><Studio type={type} col={col} kind={kind} word={word}/></Media></div>
    <Crumbs items={crumbs} dark/>
    <div className="pg-text">{eyebrow&&<Eyebrow className="on-dark">{eyebrow}</Eyebrow>}
      <h1 className="pg-title">{title.split(" ").map((w,i)=><Fragment key={i}>{i>0&&" "}<span>{w}</span></Fragment>)}</h1>
      {(intro||status)&&<div className="shophead">{intro&&<p>{intro}</p>}{status&&<span role="status">{status}</span>}</div>}
      {children&&<div className="btns">{children}</div>}</div>
  </div></section>;
}

const STRIP=[["All","/shop","all"],["Men","/shop/men","men"],["Women","/shop/women","women"],["Kids","/shop/kids","kids"],["Sports","/shop/sports","sports"],["Casual","/shop/casual","casual"],["New arrivals","/shop/new","new"],["Sale","/shop/sale","sale"]];
export const CategoryStrip=({current})=><nav className="pg-strip" aria-label="Collections"><div className="wrap">{STRIP.map(([t,href,k])=><a key={k} href={href} aria-current={k===current?"page":undefined}>{t}</a>)}</div></nav>;

/** Shown instead of filters and grids while the catalogue has no products at all */
export const ComingSoon=()=><><section className="wrap pg-soon"><Eyebrow>Koteshwor, Kathmandu</Eyebrow><h2>New stock is on its way.</h2><p>There are no pairs online yet. Visit the store to see what is in.</p></section><StoreVisit/></>;

export const FinderBand=()=><section className="wrap pg-band-wrap"><a className="pg-band" href="/finder"><Studio type="court" col="Ivory" tone="orange"/><span className="pg-band-text"><span className="pg-band-t">Not sure which pair?</span><span className="pg-band-s">Four quick questions. Find your pair <Icon n="arrow"/></span></span></a></section>;

export const NotFound=()=><StageHero crumbs={[["Not found"]]} eyebrow="404" title="Page not found" intro="This page does not exist or has moved." word="404" type="boot" col="Tan"><Button href="/shop" arrow>Show all footwear</Button><Button href="/" variant="outline">Back to home</Button></StageHero>;

import { rs, MAPS } from "./data.js";
import { Icon, Media, Art } from "./ui.jsx";
export const Story=()=> <section id="story" className="story">
  <Media slot="story" className="storyart" label="Reelo footwear"><div className="storyscene"><span className="big" aria-hidden="true">EVERY<br/>STEP</span><Art type="court" col="Ivory" label="Court 01"/></div></Media>
  <div className="storytext"><h2>More than just shoes.</h2>
    <p>Every step tells a story. At Reelo Juta Ghar, we believe footwear should bring together comfort, confidence and personal style. Discover footwear for your everyday journeys, special moments and everything in between.</p>
    <ul>{["Style for every lifestyle","Comfort in every step","Options for every occasion","Customer-focused service"].map(t=><li key={t}>{t}</li>)}</ul></div>
</section>;

const TRUST=[["Carefully selected footwear","Pairs picked for daily wear, sport and occasions.","M4 12l5 5L20 6"],["Multiple styles and choices","Sneakers, sports, casual and kids' footwear in one place.","M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],["Friendly customer assistance","Ask us about size, fit and what suits your day.","M4 5h16v11H10l-5 4v-4H4z"],["Convenient store location","Find us in Koteshwor, Kathmandu.","M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 8v4"]];
export const Trust=()=> <section className="wrap sec"><div className="head"><h2>Why shop at Reelo?</h2></div>
  <div className="trust">{TRUST.map(([t,d,i])=><div key={t}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={i}/></svg><h3>{t}</h3><p>{d}</p></div>)}</div></section>;

export const Social=()=> <section className="wrap social"><div><h2>Stay in step.</h2><p>Follow Reelo for new arrivals, footwear collections and offers.</p></div>
  <div className="btns"><span className="soc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8"/></svg>Instagram <small>[link to be added]</small></span>
  <span className="soc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M14 21v-8h3l.5-3H14V8c0-1 .5-2 2-2h1.5V3.200c-3-.5-6 .8-6 4.3V10H9v3h2.500v8"/></svg>Facebook <small>[link to be added]</small></span></div></section>;


// Brand sections of the home page: editorial story and the store. Only verified facts; missing ones stay [To be added].
import { MAPS } from "./data.js";
import { Media } from "./ui.jsx";
import { Button, Eyebrow, Studio } from "./ds.jsx";

const POINTS=["Style for every lifestyle","Comfort in every step","Options for every occasion","Customer-focused service"];
export const Editorial=()=> <section id="story" className="hm-edit" aria-labelledby="story-title"><div className="wrap hm-edit-grid">
  <Media slot="campaign" className="hm-edit-media" label="Reelo footwear campaign" sizes="(max-width:1000px) 100vw, 56vw">
    <Studio type="court" col="Ivory" tone="orange" word="STEP" label="Court 01"/>
  </Media>
  <div className="hm-edit-text">
    <Eyebrow className="on-dark">Our story</Eyebrow>
    <h2 id="story-title">Made for the way you move.</h2>
    <p>Every step tells a story. At Reelo Juta Ghar, we believe footwear should bring together comfort, confidence and personal style. Discover footwear for your everyday journeys, special moments and everything in between.</p>
    <ul className="hm-points">{POINTS.map(t=><li key={t}>{t}</li>)}</ul>
    <div className="btns"><Button magnetic href="/shop" variant="light" arrow>Explore collection</Button></div>
  </div>
</div></section>;

const POLICIES=[["Store pickup","Order online and collect in Koteshwor. Pickup timing: [to be added]"],["Delivery","Kathmandu Valley on request. Charge and timing: [to be added]"],["Exchange","Exchange window and conditions: [to be added]"]];
export const StoreVisit=()=> <section id="visit" className="hm-store" aria-labelledby="visit-title"><div className="wrap">
  <div className="hm-store-grid">
    <Media slot="store" className="hm-store-media" label="Reelo Juta Ghar storefront" sizes="(max-width:1000px) 100vw, 50vw">
      <div className="hm-store-ph"><svg viewBox="0 0 120 90" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 34h100M18 34v48h84V34M14 34l8-22h76l8 22M30 82V50h24v32M66 50h26v18H66z"/></svg><span>[Store photograph to be added]</span></div>
    </Media>
    <div className="hm-store-text">
      <Eyebrow>Visit the store</Eyebrow>
      <h2 id="visit-title">Come find your perfect fit.</h2>
      <dl className="hm-facts">
        <div><dt>Store</dt><dd>Reelo Juta Ghar</dd></div>
        <div><dt>Location</dt><dd>Sahyoginagar Marga, Koteshwor, Kathmandu, Nepal<small>Plus code M8HQ+28G</small></dd></div>
        <div><dt>Phone and WhatsApp</dt><dd className="ph">[To be added]</dd></div>
        <div><dt>Opening hours</dt><dd className="ph">[To be added]</dd></div>
        <div><dt>Email</dt><dd className="ph">[To be added]</dd></div>
      </dl>
      <Button href={MAPS} target="_blank" rel="noopener" arrow>Get directions</Button>
    </div>
  </div>
  <div className="hm-policies">{POLICIES.map(([t,d])=><div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
</div></section>;

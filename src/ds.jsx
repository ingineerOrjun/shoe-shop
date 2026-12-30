// REELO Design System V1: small shared building blocks. Styles in ds.css, tokens in tokens.css.
import { Icon, Art } from "./ui.jsx";
import { useMagnetic } from "./interact.jsx";

/** Button or link with one of four levels: primary (orange), secondary (midnight), outline, text */
export function Button({href,variant="primary",arrow,magnetic,children,className="",...rest}){
  const cls=`btn ds-btn ds-${variant} ${className}`.trim();
  const inner=<>{children}{arrow&&<Icon n="arrow"/>}</>;
  const el=href?<a className={cls} href={href} {...rest}>{inner}</a>:<button className={cls} {...rest}>{inner}</button>;
  return magnetic?<Magnet>{el}</Magnet>:el;
}
/** 06 Magnetic: for the few campaign calls to action only. The wrapper gives a slightly larger pull zone. */
function Magnet({children}){const ref=useMagnetic();return <span className="magnet" ref={ref}>{children}</span>}

/** Small uppercase label with the orange "step" line in front */
export const Eyebrow=({children,className=""})=><p className={("eyebrow "+className).trim()}>{children}</p>;

/** Section heading: optional eyebrow, the heading, optional intro and a "view all" style link */
export function SectionHead({eyebrow,title,intro,link,linkLabel,as:H="h2",id,children}){
  return <div className="ds-head">
    <div>{eyebrow&&<Eyebrow>{eyebrow}</Eyebrow>}<H id={id}>{title}</H>{intro&&<p className="ds-intro">{intro}</p>}</div>
    {children}{link&&<a className="ds-link" href={link}>{linkLabel}<Icon n="arrow"/></a>}
  </div>;
}

/** Badge on product images: "new", "sale" or "muted" */
export const Badge=({tone="new",children})=><i className={"tag ds-badge ds-badge-"+tone+(tone==="new"?" dark":tone==="muted"?" grey":"")}>{children}</i>;

/** Honest marker for demonstration content */
export const SampleNote=({children})=><p className="ds-sample"><span aria-hidden="true">●</span>{children}</p>;

/** Empty state used when a list has nothing to show */
export function EmptyState({title,text,action,href,onAction}){
  return <div className="emptybox ds-empty"><h3>{title}</h3>{text&&<p>{text}</p>}
    {action&&(href?<Button href={href} variant="secondary">{action}</Button>:<Button variant="secondary" onClick={onAction}>{action}</Button>)}</div>;
}

/** Placeholder shape shown while something loads (no spinner, no layout shift) */
export const Skeleton=({ratio="4/5",className=""})=><div className={("ds-skeleton "+className).trim()} style={{aspectRatio:ratio}} aria-hidden="true"/>;

/** Studio-style stage shown inside a photo slot until the owner uploads a real photograph.
    It is artwork, not a photo of a real product, so it says so (label) and the label disappears with the photo. */
export function Studio({type="runner",col="Ember",tone="dark",kind="side",word,label}){
  return <div className={"studio studio-"+tone}>
    {word&&<span className="studio-word" aria-hidden="true">{word}</span>}
    <span className="studio-floor" aria-hidden="true"/>
    <div className={"studio-shoe studio-"+kind}><Art kind={kind} type={type} col={col} label={label||type}/></div>
    {label&&<span className="studio-label">Sample visual · photography to be added</span>}
  </div>;
}


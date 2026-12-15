// Small fetch helpers for the site's own API
export async function request(path,{method="GET",body,form}={}){
  try{
    const res=await fetch(path,{method,credentials:"same-origin",headers:body?{"content-type":"application/json"}:undefined,body:form||(body?JSON.stringify(body):undefined)});
    const data=await res.json().catch(()=>({}));
    return {ok:res.ok,status:res.status,data};
  }catch(e){return {ok:false,status:0,data:{error:"Could not reach the server. Check your connection and try again."}}}
}
export const postOrder=order=>request("/api/orders",{method:"POST",body:order});

// Catalogue: embedded in the page by the server when possible, otherwise fetched
export async function loadCatalog(){
  const el=document.getElementById("catalog-data");
  if(el){try{return JSON.parse(el.textContent)}catch(e){}}
  const r=await request("/api/catalog");
  if(!r.ok)throw new Error(r.data.error||"Catalogue unavailable");
  return r.data;
}

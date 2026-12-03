/* Paleta oficial nas configurações do app: lista as variáveis de tema para consulta. */
(()=>{
  const PAL=[["Primary","--brand-primary"],["Secondary","--brand-secondary"],["Deep Blue","--brand-deep"],["Accent Green","--brand-green"],["Light Green","--brand-green-light"],["Soft Green","--brand-green-soft"],["White","--brand-white"],["Background","--brand-bg-light"],["Neutral Gray","--brand-gray"],["Success","--sem-success"],["Warning","--sem-warning"],["Danger","--sem-danger"],["Info","--sem-info"],["Neutral","--sem-neutral"]];
  const css=getComputedStyle(document.documentElement);
  new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{
    if(!(n instanceof HTMLElement)||!n.classList.contains("pop")||n.querySelector(".pal-sw"))return;
    const h=document.createElement("h5");h.textContent="Paleta do sistema";
    const g=document.createElement("div");g.className="pal-sw";g.setAttribute("aria-label","Cores institucionais (variáveis de tema)");
    PAL.forEach(([nome,v])=>{const hex=css.getPropertyValue(v).trim().toUpperCase(),d=document.createElement("div");d.title=v;
      const i=document.createElement("i");i.style.setProperty("--c","var("+v+")");const b=document.createElement("b");b.textContent=nome;const t=document.createElement("span");t.textContent=hex;d.append(i,b,t);g.append(d)});
    n.append(h,g);
  }))}).observe(document.body,{childList:true});
})();

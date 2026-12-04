/* Paleta oficial nas configurações do app: lista as variáveis de tema para consulta. */
(()=>{
  const PAL=[["Azul escuro 1","--brand-dark-blue-1"],["Azul escuro 2","--brand-dark-blue-2"],["Azul escuro 3","--brand-dark-blue-3"],["Azul médio 1","--brand-blue-1"],["Azul médio 2","--brand-blue-2"],["Azul médio 3","--brand-blue-3"],["Azul claro 1","--brand-pale-blue-1"],["Azul claro 2","--brand-pale-blue-2"],["Azul claro 3","--brand-pale-blue-3"],["Verde 1","--brand-dark-green-1"],["Verde 2","--brand-dark-green-2"],["Verde 3","--brand-dark-green-3"],["Verde claro 1","--brand-pale-green-1"],["Verde claro 2","--brand-pale-green-2"],["Verde claro 3","--brand-pale-green-3"],["Laranja 1","--brand-orange-1"],["Laranja 2","--brand-orange-2"],["Laranja 3","--brand-orange-3"],["Amarelo 1","--brand-yellow-1"],["Amarelo 2","--brand-yellow-2"],["Amarelo 3","--brand-yellow-3"],["Vermelho 1","--brand-red-1"],["Vermelho 2","--brand-red-2"],["Vermelho 3","--brand-red-3"],["Cinza 1","--brand-gray-1"],["Cinza 2","--brand-gray-2"],["Cinza 3","--brand-gray-3"],["Cinza 4","--brand-gray-4"]];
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

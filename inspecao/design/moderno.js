/* Indicador de vidro da barra inferior: desliza até o botão selecionado e dá um brilho a cada troca. */
(()=>{
  const nav=document.querySelector(".nav .nav-in");if(!nav)return;
  const g=document.createElement("span");g.className="nav-glass";g.setAttribute("aria-hidden","true");nav.prepend(g);
  let ant=null;
  const pos=(anim)=>{
    const b=nav.querySelector('button[aria-current="page"]');
    if(!b){g.style.width="0";return}
    const x=b.offsetLeft,w=b.offsetWidth;
    if(!anim){g.style.transition="none"}
    g.style.width=w+"px";g.style.setProperty("--tx","translateX("+x+"px)");
    if(!anim){void g.offsetWidth;g.style.transition=""}
    else if(ant!==b){g.classList.remove("brilho");void g.offsetWidth;g.classList.add("brilho")}
    ant=b;
  };
  pos(false);
  new MutationObserver(()=>pos(true)).observe(nav,{attributes:true,subtree:true,attributeFilter:["aria-current"]});
  addEventListener("resize",()=>pos(false));
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>pos(false));
  /* aperto líquido ao tocar */
  nav.addEventListener("pointerdown",e=>{if(e.target.closest("button")){g.classList.add("aperta")}});
  ["pointerup","pointercancel","pointerleave"].forEach(ev=>nav.addEventListener(ev,()=>g.classList.remove("aperta")));
  new MutationObserver(()=>{if(getComputedStyle(nav.parentElement).display!=="none")pos(false)}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
})();

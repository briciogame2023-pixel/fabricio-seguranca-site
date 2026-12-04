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

/* Painel interativo: esqueleto de carregamento quando o card entra na tela + brilho que segue o ponteiro. */
(()=>{
  const SEL=".pxe .gcard,.pxe .ex-sit,.pxe .ex-strip,.pxe .ex-f";
  const reduz=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const lote={n:0,t:0};
  const io="IntersectionObserver" in window?new IntersectionObserver(es=>{
    es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
      const agora=performance.now();if(agora-lote.t>400)lote.n=0;lote.t=agora;
      const atraso=380+Math.min(lote.n++,6)*110;
      setTimeout(()=>mostra(e.target),atraso)})
  },{threshold:.12}):null;
  function mostra(el){el.classList.remove("mo-sk");el.classList.add("mo-in");setTimeout(()=>el.classList.remove("mo-in"),1000)}
  function arma(){
    if(reduz||!io)return;
    document.querySelectorAll(SEL).forEach(el=>{if(el.dataset.mo)return;el.dataset.mo="1";el.classList.add("mo-sk");io.observe(el);
      setTimeout(()=>{if(el.classList.contains("mo-sk"))mostra(el)},9000)})  /* garantia: nunca fica preso */
  }
  let tk=0;const alvo=document.getElementById("app")||document.body;
  new MutationObserver(()=>{clearTimeout(tk);tk=setTimeout(arma,30)}).observe(alvo,{childList:true,subtree:true});
  arma();
  /* brilho que segue o ponteiro */
  if(matchMedia("(hover:hover) and (pointer:fine)").matches){
    document.addEventListener("pointermove",e=>{
      const c=e.target.closest&&e.target.closest("main .gcard,main .card,.pxe .ex-sit");if(!c)return;
      const r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)+"px");c.style.setProperty("--my",(e.clientY-r.top)+"px")
    },{passive:true});
  }
})();

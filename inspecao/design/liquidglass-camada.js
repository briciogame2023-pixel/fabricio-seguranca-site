/* Aplica o efeito Liquid Glass (WebGL) às superfícies do shell que a biblioteca aceita:
   elementos que são filhos diretos da raiz. Raiz = <body>. Alvos: menu lateral, topo e barra inferior.
   Os botões/filtros dentro do conteúdo continuam com o vidro em CSS (backdrop-filter): a biblioteca
   não aceita vidro aninhado. Se algo falhar (sem WebGL, erro), tudo volta ao vidro CSS. */
(async()=>{
  try{
    const cv=document.createElement("canvas");if(!(cv.getContext("webgl")||cv.getContext("experimental-webgl")))return;
    if(matchMedia("(prefers-reduced-motion:reduce)").matches||matchMedia("(prefers-reduced-transparency:reduce)").matches)return;
    await new Promise(r=>setTimeout(r,1800));
    const {LiquidGlass}=window.__LG;
    const desk=matchMedia("(min-width:900px)");
    const alvos=()=>[...document.querySelectorAll(desk.matches?"#drawer,.top":".top,.nav")];
    alvos().forEach(e=>{e.dataset.config=JSON.stringify(e.matches("#drawer")?{cornerRadius:20,zRadius:14,refraction:.35,blurAmount:.35,chromAberration:.02,edgeHighlight:.12,fresnel:.5,shadowOpacity:.18,saturation:.1}:{cornerRadius:e.matches(".nav")?28:16,zRadius:12,refraction:.3,blurAmount:.35,chromAberration:.02,edgeHighlight:.12,fresnel:.5,shadowOpacity:.15,saturation:.1})});
    document.documentElement.classList.add("lg-on");
    window.__lgInst=await LiquidGlass.init({root:document.body,glassElements:alvos()});
  }catch(e){document.documentElement.classList.remove("lg-on");console.warn("liquidglass desativado:",e)}
})();

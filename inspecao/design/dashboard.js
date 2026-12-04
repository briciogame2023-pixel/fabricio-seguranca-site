/* ==========================================================================
   INSPEÇÕES SSMA — Dashboard executivo (Painel geral > aba "Executivo")
   Usa SOMENTE os dados reais já carregados pelo app (INSP, ACOES) e os mesmos
   filtros/funções do painel original (dInsp, dAcoes, stAcao, vencida).
   Nada é inventado: sem dado, o bloco mostra estado vazio.
   A visão anterior continua intacta na aba "Detalhado".

   Direção visual: calmo, exato, atento a prazo.
   - Um gráfico principal (conformidade por mês). O resto é discreto, em neutros.
   - Cor forte só onde há significado. O ponto de status (assinatura) só marca
     ação vencida.
   ========================================================================== */
(()=>{
"use strict";
if(typeof vInicio!=="function"||typeof dInsp!=="function")return;
const _vInicio=window.vInicio,_bindInicio=bind.inicio;
let aba="exec",catVis="tipo",areaVis="insp",lastPm=[];
const E=s=>esc(String(s==null?"":s));
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const semNum=t=>String(t||"").replace(/^\s*\d+\.\s*/,"");
const curto=(t,n)=>t.length>n?t.slice(0,n-1)+"…":t;
const pt=(a,b)=>String(a).localeCompare(String(b),"pt-BR");
const fmt=n=>Number(n).toLocaleString("pt-BR");
const ST_ROT={"Concluídas":"Concluída","Em andamento":"Em andamento","Atrasadas":"Vencida"};

/* ===== palco executivo (vidro): estado, utilitários e gráficos animados ===== */
const PXE={played:false,sig:"",vals:{},t0:performance.now(),bus:null};
const NS="http://www.w3.org/2000/svg";
const SV=(tag,attrs,...kids)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))if(v!=null)el.setAttribute(k,v);kids.flat().forEach(k=>el.append(k));return el};
const reduz=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const after2=fn=>requestAnimationFrame(()=>requestAnimationFrame(fn));
const MESN=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const enc=s=>String(s).replace(/[&=%]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
/* anima um valor: fn(t) com t de 0 a 1, suavizado */
function anima(dur,atraso,fn){
  if(reduz()){fn(1);return}
  const t0=performance.now()+atraso;
  const passo=now=>{const k=Math.min(1,Math.max(0,(now-t0)/dur));fn(1-Math.pow(1-k,4));if(k<1)requestAnimationFrame(passo)};
  requestAnimationFrame(passo);
}
/* número que sobe até o valor (e parte do valor anterior quando o filtro muda) */
function sobe(el,para,fmtfn,atraso,modo){
  const k=el.dataset.k||"",de=modo==="intro"?0:(PXE.vals[k]!=null?PXE.vals[k]:0);
  PXE.vals[k]=para;
  if(modo==="static"||reduz()||de===para){el.textContent=fmtfn(para);return}
  el.textContent=fmtfn(de);
  anima(modo==="intro"?1500:700,atraso,t=>{el.textContent=fmtfn(de+(para-de)*t)});
}
/* escala de cor do mapa de calor: abaixo de 80 coral, 80-90 âmbar, 90 ou mais verde-água */
/* escala de cor do mapa de calor: lê as variáveis --heat-* do tema (padrão: cores do app) */
function heatCores(){const cs=getComputedStyle(document.documentElement),g=(n,d)=>{const m=(cs.getPropertyValue(n).trim()||d).replace("#","");return [0,2,4].map(i=>parseInt(m.substr(i,2),16))};
  return {bad:g("--heat-bad","#C2473A"),mid:g("--heat-mid","#E2AC48"),g:[g("--heat-g0","#A8CD6E"),g("--heat-g1","#7CB040"),g("--heat-g2","#4F8222")]}}
function txtOn(rgb){const c=rgb.match(/\d+/g).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)}),L=.2126*c[0]+.7152*c[1]+.0722*c[2];return (1.05)/(L+.05)>=(L+.05)/(.0073+.05)?"#fff":"#020B16"}
function corConf(v){
  const H=heatCores();
  if(v<80)return `rgb(${H.bad})`;if(v<90)return `rgb(${H.mid})`;
  const ST=[[90,H.g[0]],[96,H.g[1]],[100,H.g[2]]];
  for(let i=1;i<ST.length;i++){if(v<=ST[i][0]){const [a,ca]=ST[i-1],[b,cb]=ST[i],t=(v-a)/(b-a);return `rgb(${ca.map((c,j)=>Math.round(c+(cb[j]-c)*t)).join(",")})`}}
  return `rgb(${ST[ST.length-1][1]})`;
}
function arco(cx,cy,ro,ri,a0,a1){
  const P=(r,a)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)],g=a1-a0>Math.PI?1:0,[x0,y0]=P(ro,a0),[x1,y1]=P(ro,a1),[x2,y2]=P(ri,a1),[x3,y3]=P(ri,a0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${ro} ${ro} 0 ${g} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${ri} ${ri} 0 ${g} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}

/* paleta dos gráficos do app (Detalhado e demais indicadores): acento primeiro, o resto em tons contidos */
if(typeof PALETA!=="undefined")PALETA.splice(0,PALETA.length,"#4F8222","#59635C","#8A958E","#B3BBB5","#7B8F6B","#A58A4B","#B0584B","#6E7F8F","#9AA39D","#C9CFC9");
if(typeof COR_ST!=="undefined")Object.assign(COR_ST,{"Concluídas":"#4F8222","Em andamento":"#8A958E","Atrasadas":"#C2473A"});

/* ---------- dados filtrados (mesmos filtros do app + Categoria, Responsável e Status) ---------- */
function base(F,semPer){
  const mapa=new Map(ACOES.map(a=>[a._id,a]));
  let ins=dInsp(F,semPer).filter(inspVisivel);
  let ac=dAcoes(F,semPer).filter(acaoVisivel);
  if(F.tipo){ins=ins.filter(i=>i.tipo===F.tipo);const nm=CL[F.tipo]&&CL[F.tipo].nome;ac=ac.filter(a=>a.tipoNome===nm)}
  if(F.resp){ac=ac.filter(a=>a.responsavel===F.resp);
    ins=ins.filter(i=>i.inspetor===F.resp||i.responsavel_area===F.resp||(i.ncs||[]).some(n=>{const a=mapa.get(n.acaoId);return a&&a.responsavel===F.resp}))}
  if(F.status)ac=ac.filter(a=>stAcao(a)===F.status);
  /* não conformidades = itens "NC" das inspeções filtradas, ligados à ação criada para cada uma */
  let ncs=[];ins.forEach(i=>(i.ncs||[]).forEach(n=>{if(n.acaoExcluida)return;const a=mapa.get(n.acaoId);ncs.push({i,n,a,st:a?stAcao(a):"Sem ação"})}));
  if(F.resp)ncs=ncs.filter(x=>x.a&&x.a.responsavel===F.resp);
  if(F.status)ncs=ncs.filter(x=>x.st===F.status);
  return {ins,ac,ncs};
}
function indicadores(F){
  const {ins,ac,ncs}=base(F);
  const co=sum(ins,i=>i.totais.conformes),ap=sum(ins,i=>i.totais.aplicaveis);
  const conc=ac.filter(a=>stAcao(a)==="Concluídas"),noPrazo=conc.filter(a=>!a.prazo||(a.conclusao&&a.conclusao.data<=a.prazo));
  const and=ac.filter(a=>stAcao(a)==="Em andamento"),ven=ac.filter(a=>stAcao(a)==="Atrasadas");
  const trat=ncs.filter(x=>x.st==="Concluídas");
  return {ins,ac,ncs,conf:ap?co/ap*100:null,co,ap,conc:conc.length,noPrazo:conc.length?noPrazo.length/conc.length*100:null,and:and.length,ven:ven.length,
    abertas:and.length+ven.length,nc:ncs.length,trat:trat.length,pTrat:ncs.length?trat.length/ncs.length*100:null};
}

/* ---------- componentes ---------- */
const dot=()=>`<i class="sdot" aria-hidden="true"></i>`;
const card=(t,sub,corpo,extra,cls)=>`<section class="gcard ex-c ${cls||""}"><header><div><h4>${t}</h4>${sub?`<span>${sub}</span>`:""}</div>${extra||""}</header>${corpo}</section>`;
const seg=(id,ops,cur)=>`<div class="seg mini" id="${id}">${ops.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${cur===v}">${l}</button>`).join("")}</div>`;

/* lista ordenada com barra fina: [rótulo, valor, chave?]; o primeiro item leva o destaque */
function rank(itens,o){
  o=o||{};if(!itens.length)return `<div class="gvazio">${o.vazio||"Sem dados no período."}</div>`;
  const mx=o.max||Math.max(1,...itens.map(x=>x[1])),tag=o.attr?"button":"div";
  return `<ul class="ex-rank">${itens.slice(0,o.n||8).map((x,i)=>`<li><${tag} ${o.attr?`type="button" ${o.attr}="${E(x[2]!=null?x[2]:x[0])}" title="Filtrar por ${E(x[0])}"`:""} class="ex-rk ${i===0&&!o.semDestaque&&!o.sel?(o.lead||"lead"):""} ${o.sel?(x[0]===o.sel?"lead sel":"dim"):""}"><span class="n">${E(curto(x[0],o.cut||30))}</span><span class="v">${o.fmt?o.fmt(x[1]):fmt(x[1])}</span><span class="t" aria-hidden="true"><i style="width:${Math.max(2,x[1]/mx*100)}%"></i></span></${tag}></li>`).join("")}</ul>`;
}
/* colunas por mês (HTML, tema por variáveis). series: [{cls,vals}] empilhadas de baixo para cima */
function cols(pm,series,o){
  o=o||{};const tot=pm.map((x,i)=>sum(series,s=>s.vals[i]||0)),mx=Math.max(1,...tot);
  if(!tot.some(Boolean))return `<div class="gvazio">Sem dados no período.</div>`;
  const ult=tot.reduce((a,v,i)=>v?i:a,-1);
  return `<div class="ex-cols" role="group" aria-label="${E(o.aria||"")}">${pm.map((x,i)=>{
    const desc=`${x.rot}: ${series.map(s=>`${s.vals[i]||0} ${s.nome}`).join(", ")}`;
    return `<button type="button" class="ex-col ${i===ult&&o.destacaUltimo?"now":""}" data-xmes="${i}" style="--k:${i}" title="${E(desc)} · toque para filtrar o mês" aria-label="${E(desc)}"><span class="cb"><span class="cv">${tot[i]?fmt(tot[i]):""}</span><span class="stk" style="--r:${(tot[i]/mx).toFixed(3)}">${series.map(s=>(s.vals[i]||0)?`<i class="${s.cls}" style="flex:${s.vals[i]}"></i>`:"").join("")}</span></span><span class="cl">${E(x.rot)}</span></button>`}).join("")}</div>`;
}
/* curva suave (Catmull-Rom -> Bézier) para um trecho contínuo de pontos [x,y] */
function suave(p){
  /* interpolação monotônica (Fritsch-Carlson): a curva nunca passa acima ou abaixo dos valores reais */
  const n=p.length;if(n<2)return "";
  const dx=[],s=[];for(let i=0;i<n-1;i++){dx.push(p[i+1][0]-p[i][0]);s.push((p[i+1][1]-p[i][1])/dx[i])}
  const t=new Array(n);t[0]=s[0];t[n-1]=s[n-2];for(let i=1;i<n-1;i++)t[i]=s[i-1]*s[i]<=0?0:(s[i-1]+s[i])/2;
  for(let i=0;i<n-1;i++){if(s[i]===0){t[i]=0;t[i+1]=0;continue}const a=t[i]/s[i],b=t[i+1]/s[i],h=a*a+b*b;if(h>9){const k=3/Math.sqrt(h);t[i]=k*a*s[i];t[i+1]=k*b*s[i]}}
  let d=`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for(let i=0;i<n-1;i++){const h=dx[i]/3;d+=` C${(p[i][0]+h).toFixed(1)} ${(p[i][1]+t[i]*h).toFixed(1)} ${(p[i+1][0]-h).toFixed(1)} ${(p[i+1][1]-t[i+1]*h).toFixed(1)} ${p[i+1][0].toFixed(1)} ${p[i+1][1].toFixed(1)}`}
  return d}
/* ---------- blocos ---------- */
function situacao(m){
  const porArea=(()=>{const c={};m.ins.forEach(i=>{c[i.area]=c[i.area]||{c:0,a:0};c[i.area].c+=i.totais.conformes;c[i.area].a+=i.totais.aplicaveis});return Object.entries(c).filter(([,v])=>v.a).map(([k,v])=>[k,v.c/v.a*100]).sort((a,b)=>a[1]-b[1])})();
  const resp=(()=>{const c={};m.ac.filter(a=>a.status!=="Concluída").forEach(a=>{const k=a.responsavel||"Sem responsável";c[k]=(c[k]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1])})();
  if(!m.ins.length&&!m.ac.length)return `<section class="ex-sit s-vazio" aria-label="Situação geral"><span class="ex-eyebrow">Situação geral</span><h3>Sem dados no período</h3><p>Nenhuma inspeção ou ação registrada com os filtros atuais. Amplie o período ou limpe os filtros.</p></section>`;
  const pVen=m.abertas?m.ven/m.abertas*100:0;
  const nivel=(m.conf!==null&&m.conf<80)||pVen>20?"crit":(m.conf!==null&&m.conf<90)||m.ven>0?"aten":"ok";
  const titulo={ok:"Operação sob controle",aten:"Atenção necessária",crit:"Situação crítica"}[nivel];
  const pts=[];
  if(m.conf!==null)pts.push(`Conformidade em <b>${pct(m.conf)}</b>, meta de 90%`);
  if(m.abertas)pts.push(m.ven?`<b>${m.ven}</b> de ${m.abertas} ações abertas estão vencidas`:`Nenhuma das ${m.abertas} ações abertas está vencida`);
  if(porArea.length&&porArea[0][1]<90)pts.push(`Menor conformidade em <b>${E(porArea[0][0])}</b>, ${pct(porArea[0][1])}`);
  if(resp.length&&resp[0][1]>1)pts.push(`Mais pendências com <b>${E(resp[0][0])}</b>, ${resp[0][1]} ações`);
  if(m.nc&&m.pTrat!==null)pts.push(`${m.trat} de ${m.nc} não conformidades tratadas, ${pct(m.pTrat)}`);
  return `<section class="ex-sit s-${nivel}" aria-label="Situação geral"><span class="ex-eyebrow">Situação geral</span><h3>${titulo}</h3><ul>${pts.map(p=>`<li>${p}</li>`).join("")}</ul>
    <details class="ex-como"><summary>Como é calculado</summary><p>Crítica: conformidade abaixo de 80% ou mais de 20% das ações abertas vencidas. Atenção: conformidade abaixo de 90% ou qualquer ação vencida. Sob controle: conformidade a partir de 90% e nenhuma ação vencida. As faixas são as mesmas já usadas na conformidade por área.</p></details></section>`;
}
function deltaMes(pm){const ok=pm.filter(x=>x.conf!=null);return ok.length>1?Math.round((ok[ok.length-1].conf-ok[ok.length-2].conf)*10)/10:null}
function destaque(m,pm){
  const dentro=m.conf!=null&&m.conf>=90,d=deltaMes(pm);
  const chip=d==null?"":`<span class="pxe-delta ${d>0?"good":d<0?"bad":"flat"}">${d>0?"▲ +":d<0?"▼ −":"● "}${Math.abs(d).toFixed(1).replace(".",",")} p.p. vs mês anterior</span>`;
  return `<section class="gcard ex-hero pxe-rise" style="--i:3" aria-label="Índice de conformidade"><div class="ex-hero-l">
    <div class="exk pxe-ringbox"><span class="exk-l">Conformidade no período</span>
      <div class="pxe-ring" id="pxe-ring" data-v="${m.conf==null?"":m.conf}"><b class="exk-v ex-big" data-k="conf" data-count="${m.conf==null?"":m.conf}" data-fmt="pct">${m.conf==null?"—":pct(m.conf)}</b></div></div>
    ${chip}
    <p class="ex-hero-s">${m.conf==null?"Sem itens avaliados no período.":`${fmt(m.co)} de ${fmt(m.ap)} itens aplicáveis estavam conformes.`}</p>
    ${m.conf==null?"":`<p class="ex-hero-m">${dentro?"Dentro da meta de 90%.":`${(90-m.conf).toFixed(1).replace(".",",")} p.p. abaixo da meta de 90%.`}</p>`}</div>
    <div class="ex-hero-r"><h4>Conformidade por mês</h4><p class="pxe-sub">Itens conformes ÷ itens aplicáveis. Passe o mouse para ver cada mês.</p><div class="pxe-line" id="pxe-line"></div></div></section>`;
}
function faixa(m,pm){
  const sp=k=>pm.length>1?`<svg class="pxe-spark" viewBox="0 0 160 30" preserveAspectRatio="none" role="img" aria-label="Evolução mensal" data-spark="${pm.map(x=>x[k]).join(",")}"></svg>`:"";
  const c=(i,rot,v,k,key,sub,cls)=>`<div class="exk pxe-kpi pxe-rise ${cls||""}" style="--i:${i}" role="listitem"><span class="exk-l">${rot}</span><b class="exk-v" data-k="${key}" data-count="${v}" data-fmt="int">${fmt(v)}</b>${sub?`<small>${sub}</small>`:""}${sp(k)}</div>`;
  return `<div class="ex-strip pxe-kpis" role="list" aria-label="Indicadores principais">
   ${c(4,"Inspeções realizadas",m.ins.length,"ins","ins",m.ins.length?"todas concluídas":"nenhuma no período")}
   ${c(5,"Não conformidades",m.nc,"nc","nc","identificadas nas inspeções")}
   ${c(6,"NC tratadas",m.trat,"conc","trat",m.pTrat==null?"sem NC no período":`${pct(m.pTrat)} das NC, com ação concluída`,"ok")}
   ${c(7,"Ações em andamento",m.and,"and","and",`${fmt(m.abertas)} abertas no total`)}
   ${c(8,"Ações vencidas",m.ven,"atr","ven",m.ven?"o prazo já passou":"nenhuma vencida",m.ven?"is-late":"")}
   ${c(9,"Ações concluídas",m.conc,"conc","conc",m.noPrazo==null?"sem ações concluídas":`${pct(m.noPrazo)} dentro do prazo`,"ok")}
  </div>
  <p class="ex-nota">Inspeções pendentes ou em andamento não são contadas: o app só grava a inspeção quando ela é concluída. O rascunho em andamento aparece em Atividade recente.</p>`;
}
function situacaoAcoes(m){
  const l=[["Concluídas",m.conc,"c"],["Em andamento",m.and,"a"],["Vencidas",m.ven,"v"]],t=m.conc+m.and+m.ven;
  if(!t)return `<div class="gvazio">Sem ações no período.</div>`;
  return `<div class="pxe-donut"><div class="pxe-dw" id="pxe-donut" data-v="${m.conc},${m.and},${m.ven}"><div class="pxe-dc"><b class="pxe-dn" data-k="tot" data-count="${t}" data-fmt="int">${fmt(t)}</b><span>ações</span></div></div></div>
   <ul class="ex-sl">${l.map(x=>`<li><span class="sw ${x[2]}" aria-hidden="true"></span><span class="n">${x[0]}</span><b>${fmt(x[1])}</b><em>${pct(x[1]/t*100)}</em></li>`).join("")}</ul>`;
}
/* mapa de calor: conformidade por área e mês (compara todas as áreas, mesmo com uma área filtrada) */
function mapaDados(F,pm){
  const Fa={...F,area:"",setor:""},b=base({...Fa,per:"tudo"},true),meses=pm.map(x=>x.k),cel={},ar={};
  b.ins.forEach(i=>{const k=(i.data||"").slice(0,7);if(!meses.includes(k))return;const a=i.area||"Sem área",key=a+"|"+k;
    cel[key]=cel[key]||{c:0,a:0,n:0};cel[key].c+=i.totais.conformes;cel[key].a+=i.totais.aplicaveis;cel[key].n++;ar[a]=ar[a]||{c:0,a:0};ar[a].c+=i.totais.conformes;ar[a].a+=i.totais.aplicaveis});
  const areas=Object.entries(ar).filter(([,v])=>v.a).map(([k,v])=>[k,v.c/v.a]).sort((x,y)=>x[1]-y[1]).map(x=>x[0]);
  const get=(a,k)=>{const c=cel[a+"|"+k];return c&&c.a?{conf:Math.round(c.c/c.a*1000)/10,n:c.n}:null};
  return {meses,areas,get};
}
function mapaCalor(D){
  if(!D.areas.length)return `<div class="gvazio">Sem inspeções no período.</div>`;
  const curtoM=D.meses.length>6;let k=0;
  let h=`<div class="pxe-heat" id="pxe-heat"><div class="pxe-heat-g" style="grid-template-columns:minmax(78px,auto) repeat(${D.meses.length},minmax(0,1fr))"><span></span>${D.meses.map(m=>`<span class="pxe-hm" data-m="${m}">${MESN[+m.slice(5,7)-1]}</span>`).join("")}`;
  D.areas.forEach((a,ri)=>{h+=`<span class="pxe-hl" data-a="${E(a)}">${E(a)}</span>`;D.meses.forEach((m,ci)=>{const v=D.get(a,m),rot=MESN[+m.slice(5,7)-1]+"/"+m.slice(2,4);
    h+=v?`<div class="pxe-hc" role="button" tabindex="0" data-a="${E(a)}" data-m="${m}" style="--k:${ri+ci};background:${corConf(v.conf)};color:${txtOn(corConf(v.conf))}" aria-label="${E(a)}, ${rot}: ${pct(v.conf)}">${curtoM?Math.round(v.conf):String(v.conf).replace(".",",")}</div>`:`<div class="pxe-hc vz" role="img" data-a="${E(a)}" data-m="${m}" aria-label="${E(a)}, ${rot}: sem inspeções"></div>`;k++})});
  return h+`</div></div><div class="pxe-scale" aria-hidden="true"><span style="--c:rgb(${heatCores().bad})">abaixo de 80%</span><span style="--c:rgb(${heatCores().mid})">80% a 90%</span><span style="--c:rgb(${heatCores().g[1]})">90% ou mais</span></div>`;
}
function pendencias(m){
  const c={};m.ac.filter(a=>a.status!=="Concluída").forEach(a=>{const k=a.responsavel||"Sem responsável";c[k]=c[k]||{p:0,v:0};vencida(a)?c[k].v++:c[k].p++});
  const l=Object.entries(c).sort((a,b)=>(b[1].p+b[1].v)-(a[1].p+a[1].v)||b[1].v-a[1].v).slice(0,8);
  if(!l.length)return `<div class="gvazio">Nenhuma ação em aberto.</div>`;
  const mx=Math.max(...l.map(([,v])=>v.p+v.v));
  return `<ul class="ex-rank ex-pr">${l.map(([n,v])=>`<li><button type="button" class="ex-rk" data-xresp="${E(n)}" title="Filtrar por ${E(n)}"><span class="n">${E(curto(n,30))}</span><span class="v">${v.p+v.v}${v.v?` <em>${dot()}${v.v} vencida${v.v>1?"s":""}</em>`:""}</span><span class="t two" aria-hidden="true"><i class="p" style="width:${v.p/mx*100}%"></i><i class="late" style="width:${v.v/mx*100}%"></i></span></button></li>`).join("")}</ul>
   <div class="ex-leg"><span><i class="p"></i>No prazo</span><span><i class="late"></i>Vencidas</span></div>`;
}
const stTxt=(st)=>st==="Atrasadas"?`<span class="ex-stt late">${dot()}Vencida</span>`:st==="Sem ação"?`<span class="ex-stt">Sem ação</span>`:`<span class="ex-stt">${ST_ROT[st]}</span>`;
function recentes(m){
  const dt=x=>{const d=x&&String(x).slice(0,10);return d?br(d):""};
  const dh=x=>{if(!x)return "";const d=new Date(x);return isNaN(d)?"":d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})};
  const vazio=t=>`<p class="ex-vz">${t}</p>`;
  const lastIns=[...m.ins].sort((a,b)=>String(b.criadoEm||b.data).localeCompare(String(a.criadoEm||a.data))).slice(0,5);
  const lastNC=[...m.ncs].sort((a,b)=>String(b.i.criadoEm||b.i.data).localeCompare(String(a.i.criadoEm||a.i.data))).slice(0,5);
  const lastAc=[...m.ac].filter(a=>a.atualizadoEm).sort((a,b)=>String(b.atualizadoEm).localeCompare(String(a.atualizadoEm))).slice(0,5);
  let rasc=null;try{rasc=loadDraft()}catch(e){}
  const insL=lastIns.map(i=>{const p=i.totais.aplicaveis?i.totais.conformes/i.totais.aplicaveis*100:null;return `<li><button type="button" class="ex-it" data-xdet="${E(i.id)}"><span class="ex-it-t">${E(i.tipoNome||"Inspeção")}</span><span class="ex-it-s">${E([i.area,i.setor].filter(Boolean).join(" · "))}</span><span class="ex-it-m">${dt(i.data)}${i.inspetor?" · "+E(i.inspetor):""}</span>${p!=null?`<span class="ex-it-c">${pct(p)}</span>`:""}</button></li>`}).join("");
  const ncL=lastNC.map(x=>`<li><button type="button" class="ex-it" ${x.a?`data-xac="${E(x.a._id)}"`:`data-xdet="${E(x.i.id)}"`}><span class="ex-it-t">${E(curto(x.n.descricao||x.n.pergunta||"Não conformidade",70))}</span><span class="ex-it-s">${E([x.i.area,x.n.risco].filter(Boolean).join(" · "))}</span><span class="ex-it-m">${dt(x.i.data)}</span><span class="ex-it-c">${stTxt(x.st)}</span></button></li>`).join("");
  const acL=lastAc.map(a=>{const h=(a.historico||[]).slice(-1)[0]||{};return `<li><button type="button" class="ex-it" data-xac="${E(a._id)}"><span class="ex-it-t">${E(curto(a.acao||a.descricao||"Ação",70))}</span><span class="ex-it-s">${E(h.evento||"Atualizada")} · ${E(a.responsavel||"sem responsável")}</span><span class="ex-it-m">${dh(a.atualizadoEm)}</span><span class="ex-it-c">${stTxt(stAcao(a))}</span></button></li>`}).join("");
  let rascL="";
  if(rasc&&rasc.tipo&&CL[rasc.tipo]){const tot=itens(rasc.tipo).length,fe=(rasc.respostas||[]).filter(Boolean).length;
    rascL=`<li><button type="button" class="ex-it" data-xretomar><span class="ex-it-t">${E(CL[rasc.tipo].nome)} em andamento</span><span class="ex-it-s">${fe} de ${tot} itens respondidos</span><span class="ex-it-m">Rascunho neste aparelho</span><span class="ex-it-c ex-go">Continuar</span></button></li>`}
  return `<div class="ex-rec">
   ${card("Últimas inspeções","As 5 mais recentes",insL?`<ul class="ex-ul">${insL}</ul>`:vazio("Nenhuma inspeção no período."))}
   ${card("Últimas irregularidades","Não conformidades mais recentes",ncL?`<ul class="ex-ul">${ncL}</ul>`:vazio("Nenhuma não conformidade no período."))}
   ${card("Ações atualizadas","Movimentações mais recentes",acL?`<ul class="ex-ul">${acL}</ul>`:vazio("Nenhuma ação movimentada no período."))}
   ${card("Aguardando conclusão","Inspeção iniciada e ainda não concluída",rascL?`<ul class="ex-ul">${rascL}</ul>`:vazio("Você não tem inspeção em andamento neste aparelho. O app só salva a inspeção quando ela é concluída."))}
  </div>`;
}
function filtros(F){
  const nomes=new Set();INSP.filter(inspVisivel).forEach(i=>{if(i.inspetor)nomes.add(i.inspetor);if(i.responsavel_area)nomes.add(i.responsavel_area)});ACOES.filter(acaoVisivel).forEach(a=>{if(a.responsavel)nomes.add(a.responsavel)});
  const sel=(id,k,rot,ops,ph)=>`<div class="fl"><label for="${id}"><span>${rot}</span></label><select class="t" id="${id}" data-xk="${k}"><option value="">${ph}</option>${ops.map(([v,l])=>`<option value="${E(v)}" ${F[k]===v?"selected":""}>${E(l)}</option>`).join("")}</select></div>`;
  const ativos=[["tipo",F.tipo&&CL[F.tipo]?CL[F.tipo].nome:""],["area",F.area],["resp",F.resp?"Responsável: "+F.resp:""],["status",F.status?"Status: "+ST_ROT[F.status]:""],["grupo",F.grupo!=="Todos"?F.grupo:""],["setor",F.setor],["maq",F.maq==="SIM"?"Máquinas do SIM":F.maq==="FORA"?"Fora do SIM":F.maq],["turno",F.turno],["gerente",F.gerente?"Gerente: "+F.gerente:""],["coord",F.coord?"Coord.: "+F.coord:""]].filter(x=>x[1]);
  const per=[["semana","Semana"],["mes","Mês atual"],["ano","Ano"],["tudo","Tudo"],["data","Escolher datas"]];
  return `<div class="fbox ex-f" id="xf" role="group" aria-label="Filtros do painel">
   <div class="seg" data-xper>${per.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${F.per===v}">${l}</button>`).join("")}</div>
   ${F.per==="data"?`<div class="drange"><div class="fl"><label for="xf-de"><span>De</span></label><input class="t" type="date" id="xf-de" data-xdt="de" value="${E(F.de)}" ${F.ate?`max="${F.ate}"`:""}></div><div class="fl"><label for="xf-ate"><span>Até</span></label><input class="t" type="date" id="xf-ate" data-xdt="ate" value="${E(F.ate)}" ${F.de?`min="${F.de}"`:""}></div></div>`:""}
   <div class="ex-fsel">${sel("xf-tipo","tipo","Categoria",ORDEM.filter(t=>CL[t]).map(t=>[t,CL[t].nome]),"Todas")}
    ${sel("xf-area","area","Área",LISTAS.areas.map(a=>[a.nome,a.nome]),"Todas as áreas")}
    ${sel("xf-resp","resp","Responsável",[...nomes].sort(pt).map(n=>[n,n]),nomes.size?"Todos":"Sem responsáveis ainda")}
    ${sel("xf-status","status","Status das ações",[["Concluídas","Concluída"],["Em andamento","Em andamento"],["Atrasadas","Vencida"]],"Todos")}</div>
   ${ativos.length?`<div class="ex-fa"><div class="fchips">${ativos.map(([k,v])=>`<button type="button" class="fchip" data-xrm="${k}" aria-label="Remover filtro ${E(v)}">${E(v)} ✕</button>`).join("")}</div><button type="button" class="lnk2" data-xlimpa>Limpar tudo</button></div>`:""}
  </div>`;
}
function avisoFiltro(F){return (F.status||F.resp)?`<p class="ex-aviso">${F.status?"O status filtra as ações e as não conformidades. ":""}${F.resp?"O responsável filtra as ações e as inspeções em que ele atua. ":""}Inspeções e conformidade seguem o período, a categoria e a área.</p>`:""}
function ligaFiltros2(F){
  const box=document.getElementById("xf");if(!box)return;
  box.querySelectorAll("[data-xper] button").forEach(b=>b.onclick=()=>{F.per=b.dataset.v;if(F.per==="data"&&!F.de){const h=hoje();F.de=h.slice(0,8)+"01";F.ate=h}render()});
  box.querySelectorAll("[data-xdt]").forEach(i=>i.onchange=()=>{F[i.dataset.xdt]=i.value;render()});
  box.querySelectorAll("[data-xk]").forEach(s=>s.onchange=()=>{const k=s.dataset.xk;F[k]=s.value;if(k==="area"){F.setor="";if(F.maq&&F.maq!=="SIM"&&F.maq!=="FORA")F.maq=""}render()});
  box.querySelectorAll("[data-xrm]").forEach(b=>b.onclick=()=>{const k=b.dataset.xrm;F[k]=k==="grupo"?"Todos":"";if(k==="area"){F.setor="";F.maq=""}render()});
  const l=box.querySelector("[data-xlimpa]");if(l)l.onclick=()=>{const p=F.per;Object.assign(F,F0(p),{tipo:"",resp:"",status:""});render()};
}

/* ---------- séries por mês ---------- */
function porMesX(F){
  const ms=mesesDe(F),Fs={...F,per:"tudo"},b=base(Fs,true);
  return ms.map(m=>{const i=b.ins.filter(x=>(x.data||"").startsWith(m.k)),a=b.ac.filter(x=>(x.data||"").startsWith(m.k));
    const co=sum(i,x=>x.totais.conformes),ap=sum(i,x=>x.totais.aplicaveis);
    return {...m,ins:i.length,nc:b.ncs.filter(x=>(x.i.data||"").startsWith(m.k)).length,conf:ap?Math.round(co/ap*1000)/10:null,
      conc:a.filter(x=>stAcao(x)==="Concluídas").length,and:a.filter(x=>stAcao(x)==="Em andamento").length,atr:a.filter(x=>stAcao(x)==="Atrasadas").length}});
}

/* ---------- tela ---------- */
const BOOT=`<div class="pxe-boot" aria-hidden="true"><div class="pxe-boot-in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg><b>Painel Executivo SSMA</b><div class="pxe-boot-bar"><i></i></div><span>Carregando indicadores</span></div></div>`;
function corpoExec(F){
  const m=indicadores(F),pm=porMesX(F);lastPm=pm;
  const mA=F.area?indicadores({...F,area:"",setor:""}):m;   /* compara as áreas mesmo com uma área filtrada */
  const D=mapaDados(F,pm);PXE.model={m,pm,D,F};
  const intro=!PXE.played&&(INSP.length||ACOES.length)>0;
  let h=`<div class="pxe${intro?" pxe-intro":""}" id="pxe" style="--aur:-${Math.round((performance.now()-PXE.t0)/1000)}s"><div class="pxe-aurora" aria-hidden="true"><i></i><i></i><i></i></div>${intro?BOOT:""}<div class="pxe-in">`;
  h+=filtros(F)+avisoFiltro(F)+`<div class="ex-top">`+destaque(m,pm)+situacao(m)+`</div>`+faixa(m,pm)+`<div class="ex-grid">`;
  /* área (compara todas) */
  const ia={};mA.ins.forEach(i=>{const k=i.area||"Sem área";ia[k]=ia[k]||{n:0,c:0,a:0,nc:0};ia[k].n++;ia[k].c+=i.totais.conformes;ia[k].a+=i.totais.aplicaveis});
  mA.ncs.forEach(x=>{const k=x.i.area||"Sem área";ia[k]=ia[k]||{n:0,c:0,a:0,nc:0};ia[k].nc++});
  const aItens=areaVis==="insp"?Object.entries(ia).map(([k,v])=>[k,v.n]).sort((a,c)=>c[1]-a[1]):areaVis==="nc"?Object.entries(ia).map(([k,v])=>[k,v.nc]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]):Object.entries(ia).filter(([,v])=>v.a).map(([k,v])=>[k,Math.round(v.c/v.a*1000)/10]).sort((a,c)=>a[1]-c[1]);
  h+=card("Distribuição por área",areaVis==="insp"?"Inspeções por área · toque para filtrar":areaVis==="nc"?"Não conformidades por área · toque para filtrar":"Menor conformidade no topo · toque para filtrar",
    rank(aItens,{attr:"data-xarea",n:8,cut:24,max:areaVis==="conf"?100:undefined,fmt:areaVis==="conf"?pct:undefined,lead:areaVis==="conf"?"lead late":"lead",sel:F.area||""}),seg("xAreaSeg",[["insp","Inspeções"],["nc","NC"],["conf","Conformidade"]],areaVis),"s4 pxe-rise");
  h+=card("Mapa de calor","Conformidade por área e mês. Passe o mouse e o gráfico de linha acompanha.",mapaCalor(D),"","s5 heat pxe-rise");
  h+=card("Situação das ações","Cada não conformidade gera uma ação.",situacaoAcoes(m),"","s3 pxe-rise");
  h+=card("Evolução das inspeções","Inspeções concluídas por mês · toque em um mês para filtrar",cols(pm,[{cls:"b1",vals:pm.map(x=>x.ins),nome:"inspeções"}],{destacaUltimo:1,aria:"Inspeções por mês"}),"","s6 pxe-rise");
  h+=card("Evolução dos planos de ação","Ações criadas por mês, pela situação de hoje · toque em um mês para filtrar",cols(pm,[{cls:"b3",vals:pm.map(x=>x.conc),nome:"concluídas"},{cls:"b2",vals:pm.map(x=>x.and),nome:"em andamento"},{cls:"late",vals:pm.map(x=>x.atr),nome:"vencidas"}],{aria:"Ações por mês e situação"}),`<div class="ex-leg tight"><span><i class="b3"></i>Concluídas</span><span><i class="b2"></i>Em andamento</span><span><i class="late"></i>Vencidas</span></div>`,"s6 pxe-rise");
  h+=card("Pendências por responsável","Ações abertas · toque para filtrar",pendencias(m),"","s4 pxe-rise");
  const tip=ORDEM.filter(t=>CL[t]).map(t=>[CL[t].nome.replace("Inspeção de ",""),m.ins.filter(x=>x.tipo===t).length,t]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]);
  const ncCat={};m.ncs.forEach(x=>{const k=semNum(x.n.cat)||"Sem categoria";ncCat[k]=(ncCat[k]||0)+1});
  const catL=Object.entries(ncCat).sort((a,c)=>c[1]-a[1]);
  h+=card("Distribuição por categoria",catVis==="tipo"?"Inspeções por ferramenta":"Não conformidades por categoria do roteiro",
    catVis==="tipo"?rank(tip,{attr:"data-xtipo",cut:22}):rank(catL,{cut:22}),seg("xCatSeg",[["tipo","Inspeções"],["nc","NC"]],catVis),"s4 pxe-rise");
  const rk={};m.ncs.forEach(x=>{const k=x.n.risco||"Não determinado";rk[k]=(rk[k]||0)+1});
  h+=card("Não conformidades por classificação","Tipo de risco informado em cada NC",rank(Object.entries(rk).sort((a,c)=>c[1]-a[1]),{cut:20}),"","s4 pxe-rise");
  h+=`</div><h3 class="ex-h3">Atividade recente</h3>`+recentes(m)+`</div></div>`;
  return h;
}

/* ---------- animação e interação do palco ---------- */
function pxeLinha(el,pm,D,modo,atraso,bus,emit){
  const vs=pm.map(x=>x.conf).filter(v=>v!=null);
  if(!vs.length){el.innerHTML='<div class="gvazio">Sem inspeções no período.</div>';return}
  const W=Math.max(300,el.clientWidth||640),H=W<520?240:300,M={t:30,r:66,b:34,l:46},n=pm.length;
  const lo=Math.max(0,Math.floor((Math.min(...vs,90)-4)/5)*5),hi=100;
  const X=i=>M.l+(n<=1?(W-M.l-M.r)/2:(W-M.l-M.r)*i/(n-1)),Y=v=>M.t+(H-M.t-M.b)*(hi-v)/(hi-lo);
  const svg=SV("svg",{viewBox:`0 0 ${W} ${H}`,class:"ex-line px-svg",role:"img","aria-label":`Conformidade mensal de ${pct(vs[0])} a ${pct(vs[vs.length-1])}, meta de 90%`,width:"100%",height:H});
  svg.append(SV("defs",{},SV("linearGradient",{id:"pxeAreaG",x1:0,y1:0,x2:0,y2:1},SV("stop",{offset:0,style:"stop-color:var(--accent)","stop-opacity":.35}),SV("stop",{offset:1,style:"stop-color:var(--accent)","stop-opacity":0}))));
  const passo=(hi-lo)>20?10:5,txt=(x,y,t,at,cls)=>{const e=SV("text",{x,y,"text-anchor":at||"middle",class:cls||null});e.textContent=t;return e};
  for(let v=Math.ceil(lo/passo)*passo;v<=hi;v+=passo){svg.append(SV("line",{class:"gl",x1:M.l,x2:W-M.r,y1:Y(v),y2:Y(v)}),txt(M.l-10,Y(v)+4,v+"%","end"))}
  svg.append(SV("line",{class:"meta",x1:M.l,x2:W-M.r,y1:Y(90),y2:Y(90)}),txt(W-M.r+8,Y(90)+4,"Meta 90%","start","metaT"));
  const cada=n>8&&W<560?2:1;pm.forEach((r,i)=>{const n1=n-1;if(i===n1||(i%cada===0&&n1-i>=cada))svg.append(txt(X(i),H-10,r.rot))});
  const pts=pm.map((r,i)=>r.conf==null?null:[X(i),Y(r.conf)]),trechos=[];let seg=[];
  pts.forEach(p=>{if(!p){if(seg.length)trechos.push(seg);seg=[]}else seg.push(p)});if(seg.length)trechos.push(seg);
  const area=SV("g",{class:"pxe-fade"}),linha=SV("g",{}),yb=H-M.b;
  trechos.forEach(t=>{if(t.length>1){area.append(SV("path",{d:suave(t)+` L${t[t.length-1][0].toFixed(1)} ${yb} L${t[0][0].toFixed(1)} ${yb} Z`,fill:"url(#pxeAreaG)"}));linha.append(SV("path",{class:"ln",d:suave(t)}))}});
  const ghost=SV("path",{class:"ghost",d:"",opacity:0}),guide=SV("line",{class:"guide",y1:M.t-6,y2:yb,opacity:0}),dot=SV("circle",{class:"pt",r:6,opacity:0});
  svg.append(area,ghost,linha,guide);
  const ok=pts.filter(Boolean),last=ok[ok.length-1];
  if(last){svg.append(SV("circle",{class:"pulse",cx:last[0],cy:last[1],r:6}),SV("circle",{class:"pt now",cx:last[0],cy:last[1],r:5}));
    const lt=txt(last[0],last[1]-14,pct(pm.filter(x=>x.conf!=null).slice(-1)[0].conf),last[0]>W-40?"end":"middle","lb pxe-fade");svg.append(lt)}
  svg.append(dot);
  const hit=SV("rect",{x:M.l-10,y:0,width:W-M.l-M.r+20,height:H,fill:"transparent",style:"cursor:crosshair"});svg.append(hit);
  const tip=document.createElement("div");tip.className="px-tip";el.replaceChildren(svg,tip);
  /* entrada: a linha se desenha */
  const caminhos=[...linha.querySelectorAll("path")];
  caminhos.forEach(c=>{const L=c.getTotalLength?c.getTotalLength():1200;c.style.strokeDasharray=L;c.style.strokeDashoffset=modo==="static"||reduz()?0:L;c._L=L});
  svg.querySelectorAll(".pxe-fade").forEach(f=>{f.style.opacity=modo==="static"||reduz()?1:0});
  if(modo!=="static"&&!reduz())setTimeout(()=>{caminhos.forEach(c=>{c.style.transition=`stroke-dashoffset ${modo==="intro"?1600:900}ms cubic-bezier(.45,0,.2,1)`;c.style.strokeDashoffset=0});
    svg.querySelectorAll(".pxe-fade").forEach(f=>{f.style.transition="opacity 900ms ease 500ms";f.style.opacity=1})},atraso);
  /* interação: guia + dica no mês e linha tracejada da área em foco */
  const st={mes:null,area:null};
  const paint=()=>{
    const i=st.mes==null?-1:pm.findIndex(r=>r.k===st.mes);
    if(i>=0&&pts[i]){guide.setAttribute("x1",X(i));guide.setAttribute("x2",X(i));guide.setAttribute("opacity",1);dot.setAttribute("cx",pts[i][0]);dot.setAttribute("cy",pts[i][1]);dot.setAttribute("opacity",1);
      const r=pm[i];tip.replaceChildren();const b=document.createElement("b");b.textContent=r.rot;const l2=document.createElement("div");l2.textContent=`Conformidade ${pct(r.conf)}`;const l3=document.createElement("div");l3.textContent=`${fmt(r.ins)} inspeções · ${fmt(r.nc||0)} NC`;tip.append(b,l2,l3);
      const cw=el.clientWidth||W;tip.style.left=Math.min(Math.max(8,pts[i][0]/W*cw-70),cw-170)+"px";tip.style.top=Math.max(0,pts[i][1]/H*(el.clientHeight||H)-76)+"px";tip.classList.add("on")}
    else{guide.setAttribute("opacity",0);dot.setAttribute("opacity",0);tip.classList.remove("on")}
    const gp=st.area?pm.map((r,j)=>{const c=D.get(st.area,r.k);return c?[X(j),Y(c.conf)]:null}).filter(Boolean):[];
    if(gp.length>1){ghost.setAttribute("d",suave(gp));ghost.setAttribute("opacity",1)}else ghost.setAttribute("opacity",0);
  };
  bus.addEventListener("mes",e=>{st.mes=e.detail;paint()});bus.addEventListener("area",e=>{st.area=e.detail;paint()});
  hit.addEventListener("pointermove",ev=>{const r=svg.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*W;let b=0,bd=1e9;pm.forEach((_,i)=>{const d=Math.abs(X(i)-x);if(d<bd){bd=d;b=i}});if(st.mes!==pm[b].k)emit("mes",pm[b].k)});
  hit.addEventListener("pointerleave",()=>emit("mes",null));
}
function pxeEnhance(){
  const root=document.getElementById("pxe");if(!root||!PXE.model)return;
  const {m,pm,D,F}=PXE.model;
  const sig=JSON.stringify([F.per,F.de,F.ate,F.tipo,F.area,F.resp,F.status,m.conf,m.ins.length,m.nc,m.trat,m.and,m.ven,m.conc,pm.map(x=>[x.k,x.ins,x.conf,x.conc,x.and,x.atr])]);
  const intro=root.classList.contains("pxe-intro"),igual=PXE.played&&PXE.sig===sig&&!intro,modo=intro?"intro":igual?"static":"quick";
  PXE.sig=sig;if(INSP.length||ACOES.length)PXE.played=true;
  root.classList.add("pxe-"+modo);if(reduz())root.classList.add("pxe-static");
  const atraso=modo==="intro"?1150:0,bus=PXE.bus=new EventTarget(),emit=(t,d)=>bus.dispatchEvent(new CustomEvent(t,{detail:d}));
  /* números que sobem */
  root.querySelectorAll("[data-count]").forEach(el=>{if(el.dataset.count==="")return;const v=+el.dataset.count;sobe(el,v,el.dataset.fmt==="pct"?pct:x=>fmt(Math.round(x)),atraso,modo)});
  /* anel de conformidade */
  const ring=root.querySelector("#pxe-ring");
  if(ring&&ring.dataset.v!==""){
    const v=+ring.dataset.v,R=96,C=2*Math.PI*R,ant=modo==="intro"?0:(PXE.ringV==null?0:PXE.ringV);PXE.ringV=v;
    const fim=`${C*Math.min(v,100)/100} ${C}`,arc=SV("circle",{class:"arc",cx:120,cy:120,r:R,fill:"none",style:"stroke:var(--btn)","stroke-width":16,"stroke-linecap":"round","stroke-dasharray":modo==="static"||reduz()?fim:`${C*Math.min(ant,100)/100} ${C}`,transform:"rotate(-90 120 120)"});
    const a=(90/100)*2*Math.PI-Math.PI/2,tick=SV("line",{x1:120+(R-14)*Math.cos(a),y1:120+(R-14)*Math.sin(a),x2:120+(R+14)*Math.cos(a),y2:120+(R+14)*Math.sin(a),style:"stroke:var(--ink)","stroke-width":3,"stroke-linecap":"round"});
    const svg=SV("svg",{viewBox:"0 0 240 240","aria-hidden":"true"},SV("circle",{cx:120,cy:120,r:R,fill:"none",style:"stroke:var(--surface-3)","stroke-width":16}),arc,tick);
    ring.prepend(svg);
    if(modo!=="static"&&!reduz())setTimeout(()=>{arc.style.transition=`stroke-dasharray ${modo==="intro"?1700:900}ms cubic-bezier(.45,0,.2,1)`;arc.setAttribute("stroke-dasharray",fim)},atraso);
  }
  /* linha principal */
  const li=root.querySelector("#pxe-line");if(li)pxeLinha(li,pm,D,modo,atraso,bus,emit);
  /* minigráficos dos indicadores */
  root.querySelectorAll(".pxe-spark").forEach(sp=>{
    const vs=sp.dataset.spark.split(",").map(Number);if(vs.length<2)return;const w=160,h=30,mx=Math.max(1,...vs),mn=Math.min(...vs),X=i=>3+(w-6)*i/(vs.length-1),Y=v=>h-4-(h-8)*(mx===mn?.5:(v-mn)/(mx-mn));
    const card=sp.closest(".pxe-kpi"),cor=card.classList.contains("is-late")?"var(--late)":card.classList.contains("ok")?"var(--btn)":"var(--mute)";
    const p=SV("path",{d:suave(vs.map((v,i)=>[X(i),Y(v)])),fill:"none",style:"stroke:"+cor,"stroke-width":2,"stroke-linecap":"round","vector-effect":"non-scaling-stroke"});sp.append(p);
    const L=p.getTotalLength?p.getTotalLength():200;p.style.strokeDasharray=L;p.style.strokeDashoffset=modo==="static"||reduz()?0:L;
    if(modo!=="static"&&!reduz())setTimeout(()=>{p.style.transition="stroke-dashoffset 1100ms cubic-bezier(.45,0,.2,1)";p.style.strokeDashoffset=0},atraso+250);
  });
  /* rosca das ações */
  const dn=root.querySelector("#pxe-donut");
  if(dn){
    const [c,a,v]=dn.dataset.v.split(",").map(Number),tot=c+a+v,cores=["var(--btn)","var(--bar2)","var(--late)"],vals=[c,a,v];
    const svg=SV("svg",{viewBox:"0 0 200 200","aria-hidden":"true"}),g=SV("g",{transform:"translate(100,100)"});svg.append(g);
    let ang=-Math.PI/2;const fat=vals.map((x,i)=>{const a0=ang,a1=ang+(x/tot)*2*Math.PI;ang=a1;return {a0:a0+.012,a1:Math.max(a0+.012,a1-.012),i,x}}).filter(f=>f.x>0);
    const ps=fat.map(f=>{const p=SV("path",{style:"fill:"+cores[f.i],d:arco(0,0,94,66,f.a0,modo==="static"||reduz()?f.a1:f.a0)});g.append(p);return {p,f}});
    dn.prepend(svg);
    if(modo!=="static"&&!reduz())ps.forEach(({p,f},k)=>anima(modo==="intro"?1500:800,atraso+k*160,t=>p.setAttribute("d",arco(0,0,94,66,f.a0,f.a0+(f.a1-f.a0)*t))));
  }
  /* revela barras, colunas e células (CSS) */
  if(modo==="static")root.classList.add("pxe-on");else after2(()=>root.classList.add("pxe-on"));
  /* gráficos que se falam: área em foco e mês em foco */
  const rows=[...root.querySelectorAll(".ex-rk[data-xarea]")],hc=[...root.querySelectorAll(".pxe-hc[data-a]")],hl=[...root.querySelectorAll(".pxe-hl")],hm=[...root.querySelectorAll(".pxe-hm")];
  const pinta=st=>{rows.forEach(r=>r.classList.toggle("hot",!!st.area&&r.dataset.xarea===st.area));
    hc.forEach(c=>{const ha=st.area&&c.dataset.a===st.area,hmz=st.mes&&c.dataset.m===st.mes;c.classList.toggle("hot",!!(st.area&&st.mes&&ha&&hmz));c.classList.toggle("fade",!!(st.area||st.mes)&&!ha&&!hmz)});
    hl.forEach(l=>l.classList.toggle("hot",!!st.area&&l.dataset.a===st.area));hm.forEach(l=>l.classList.toggle("hot",!!st.mes&&l.dataset.m===st.mes))};
  const est={mes:null,area:null};
  bus.addEventListener("mes",e=>{est.mes=e.detail;pinta(est)});bus.addEventListener("area",e=>{est.area=e.detail;pinta(est)});
  rows.forEach(r=>{const a=r.dataset.xarea;r.addEventListener("pointerenter",()=>emit("area",a));r.addEventListener("pointerleave",()=>emit("area",null));r.addEventListener("focus",()=>emit("area",a));r.addEventListener("blur",()=>emit("area",null))});
  hc.forEach(c=>{const a=c.dataset.a,mm=c.dataset.m;if(c.classList.contains("vz"))return;
    c.addEventListener("pointerenter",()=>{emit("mes",mm);emit("area",a)});c.addEventListener("pointerleave",()=>{emit("mes",null);emit("area",null)});
    c.addEventListener("focus",()=>{emit("mes",mm);emit("area",a)});c.addEventListener("blur",()=>{emit("mes",null);emit("area",null)});
    c.addEventListener("click",()=>{F.area=F.area===a?"":a;F.setor="";render()});c.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();F.area=F.area===a?"":a;F.setor="";render()}})});
}
function ultimoRegistro(){
  const ds=[...INSP.filter(inspVisivel).map(i=>i.criadoEm),...ACOES.filter(acaoVisivel).map(a=>a.atualizadoEm||a.criadoEm)].filter(Boolean).sort();
  if(!ds.length)return "";const d=new Date(ds[ds.length-1]);return isNaN(d)?"":`Último registro em ${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}`;
}
window.vInicio=function(){
  if(!filtroD)filtroD=F0("ano");const F=filtroD;
  if(F.tipo===undefined){F.tipo="";F.resp="";F.status=""}
  let h=`<div class="dhead"><div><span class="m">${new Date().toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"})}</span><h2>Painel de Segurança</h2>${aba==="exec"?`<span class="m">${ultimoRegistro()}</span>`:""}</div>
   <div class="dbtns">${ORDEM.some(podeTipo)?`<button class="btn ok sm" data-go="nova">+ Inspeção</button>`:""}<button class="btn ok sm" data-go="ocs">+ OCS</button>${pode("radar")?`<button class="btn sm" data-go="relatorio">📄 Emitir relatório</button>`:""}</div></div>
   <div class="ex-tabs" role="group" aria-label="Tipo de painel"><button type="button" data-xaba="exec" aria-pressed="${aba==="exec"}">Executivo</button><button type="button" data-xaba="det" aria-pressed="${aba==="det"}">Detalhado <small>acidentes · OCS · DDS</small></button></div>`;
  if(aba==="exec")return h+corpoExec(F);
  /* aba detalhada: painel original, sem o cabeçalho duplicado */
  const t=document.createElement("div");t.innerHTML=_vInicio();const dh=t.querySelector(".dhead");if(dh)dh.remove();
  return h+t.innerHTML;
};
bind.inicio=()=>{
  document.querySelectorAll("[data-xaba]").forEach(b=>b.onclick=()=>{aba=b.dataset.xaba;render()});
  ligaGo();
  if(aba==="det"){_bindInicio();return}
  const F=filtroD;ligaFiltros2(F);
  const sg=(id,fn)=>document.querySelectorAll("#"+id+" button").forEach(b=>b.onclick=()=>{fn(b.dataset.v);render()});
  sg("xCatSeg",v=>catVis=v);sg("xAreaSeg",v=>areaVis=v);
  document.querySelectorAll("[data-xresp]").forEach(b=>b.onclick=()=>{F.resp=b.dataset.xresp;render()});
  document.querySelectorAll("[data-xarea]").forEach(b=>b.onclick=()=>{F.area=b.dataset.xarea;F.setor="";render()});
  document.querySelectorAll("[data-xtipo]").forEach(b=>b.onclick=()=>{F.tipo=b.dataset.xtipo;render()});
  document.querySelectorAll("[data-xmes]").forEach(b=>b.onclick=()=>{const p=lastPm[+b.dataset.xmes];if(!p)return;const [y,mm]=p.k.split("-");F.per="data";F.de=p.k+"-01";F.ate=`${p.k}-${String(new Date(+y,+mm,0).getDate()).padStart(2,"0")}`;render();toast("Filtrado: "+p.rot)});
  document.querySelectorAll("[data-xdet]").forEach(b=>b.onclick=()=>go("detalhe",{sel:b.dataset.xdet}));
  document.querySelectorAll("[data-xac]").forEach(b=>b.onclick=()=>{acForm=null;go("acao",{sel:b.dataset.xac})});
  const rt=document.querySelector("[data-xretomar]");if(rt)rt.onclick=()=>{draft=loadDraft();go("quest")};
  pxeEnhance();
};
})();

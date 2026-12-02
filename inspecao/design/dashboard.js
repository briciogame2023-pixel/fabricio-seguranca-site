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

/* paleta dos gráficos do app (Detalhado e demais indicadores): acento primeiro, o resto em tons contidos */
if(typeof PALETA!=="undefined")PALETA.splice(0,PALETA.length,"#1B6B43","#4A6572","#B08A3E","#A4574A","#74689A","#5A8A87","#5E6A64","#9C7A66","#7A8C5A","#98A19C");
if(typeof COR_ST!=="undefined")Object.assign(COR_ST,{"Concluídas":"#2F6F4E","Em andamento":"#5C7A8A","Atrasadas":"#C2473A"});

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
  return `<ul class="ex-rank">${itens.slice(0,o.n||8).map((x,i)=>`<li><${tag} ${o.attr?`type="button" ${o.attr}="${E(x[2]!=null?x[2]:x[0])}" title="Filtrar por ${E(x[0])}"`:""} class="ex-rk ${i===0&&!o.semDestaque?(o.lead||"lead"):""}"><span class="n">${E(curto(x[0],o.cut||30))}</span><span class="v">${o.fmt?o.fmt(x[1]):fmt(x[1])}</span><span class="t" aria-hidden="true"><i style="width:${Math.max(2,x[1]/mx*100)}%"></i></span></${tag}></li>`).join("")}</ul>`;
}
/* colunas por mês (HTML, tema por variáveis). series: [{cls,vals}] empilhadas de baixo para cima */
function cols(pm,series,o){
  o=o||{};const tot=pm.map((x,i)=>sum(series,s=>s.vals[i]||0)),mx=Math.max(1,...tot);
  if(!tot.some(Boolean))return `<div class="gvazio">Sem dados no período.</div>`;
  const ult=tot.reduce((a,v,i)=>v?i:a,-1);
  return `<div class="ex-cols" role="group" aria-label="${E(o.aria||"")}">${pm.map((x,i)=>{
    const desc=`${x.rot}: ${series.map(s=>`${s.vals[i]||0} ${s.nome}`).join(", ")}`;
    return `<button type="button" class="ex-col ${i===ult&&o.destacaUltimo?"now":""}" data-xmes="${i}" title="${E(desc)} · toque para filtrar o mês" aria-label="${E(desc)}"><span class="cb"><span class="cv">${tot[i]?fmt(tot[i]):""}</span><span class="stk" style="--r:${(tot[i]/mx).toFixed(3)}">${series.map(s=>(s.vals[i]||0)?`<i class="${s.cls}" style="flex:${s.vals[i]}"></i>`:"").join("")}</span></span><span class="cl">${E(x.rot)}</span></button>`}).join("")}</div>`;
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
/* gráfico principal: conformidade por mês, em escala, com a meta de 90% */
function linhaConf(pm){
  const vals=pm.map(x=>x.conf),ok=vals.filter(v=>v!=null);
  if(!ok.length)return `<div class="gvazio">Sem inspeções no período.</div>`;
  const W=innerWidth>=1100?720:innerWidth>=700?560:340,H=innerWidth>=700?250:210,L=40,R=34,T=20,B=32,n=vals.length;
  const mn=Math.max(0,Math.floor((Math.min(...ok,90)-8)/10)*10),passo=(100-mn)>40?20:10;
  const X=i=>L+(n<=1?(W-L-R)/2:(W-L-R)*i/(n-1)),Y=v=>T+(H-T-B)*(100-v)/(100-mn);
  let s=`<svg viewBox="0 0 ${W} ${H}" class="ex-line" role="img" aria-label="Conformidade por mês, de ${pct(ok[0])} a ${pct(ok[ok.length-1])}; meta 90%">`;
  for(let v=mn;v<=100;v+=passo)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end" class="ax">${v}%</text>`;
  s+=`<line x1="${L}" x2="${W-R}" y1="${Y(90)}" y2="${Y(90)}" class="meta"/><text x="${W-R}" y="${Y(90)-6}" text-anchor="end" class="ax">Meta 90%</text>`;
  const pular=n>8&&W<500?2:1;vals.forEach((v,i)=>{if(i%pular===0||i===n-1)s+=`<text x="${X(i)}" y="${H-10}" text-anchor="middle" class="ax">${E(pm[i].rot)}</text>`});
  let seg=[];const trechos=[];vals.forEach((v,i)=>{if(v==null){if(seg.length)trechos.push(seg);seg=[]}else seg.push([X(i),Y(v)])});if(seg.length)trechos.push(seg);
  trechos.forEach(t=>{if(t.length>1)s+=`<path d="${suave(t)}" class="ln"/>`});
  let ult=-1;vals.forEach((v,i)=>{if(v!=null)ult=i});
  vals.forEach((v,i)=>{if(v==null)return;s+=`<circle cx="${X(i)}" cy="${Y(v)}" r="${i===ult?5:3}" class="${i===ult?"pt now":"pt"}"><title>${E(pm[i].rot)}: ${pct(v)} (${pm[i].ins} inspeç${pm[i].ins===1?"ão":"ões"})</title></circle>`});
  if(ult>=0)s+=`<text x="${X(ult)}" y="${Y(vals[ult])-12}" text-anchor="${ult===n-1?"end":"middle"}" class="lb">${pct(vals[ult])}</text>`;
  return s+`</svg>`;
}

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
function destaque(m,pm){
  const dentro=m.conf!=null&&m.conf>=90;
  return `<section class="gcard ex-hero" aria-label="Índice de conformidade"><div class="ex-hero-l">
    <div class="exk"><span class="exk-l">Conformidade no período</span><b class="exk-v ex-big">${m.conf==null?"—":pct(m.conf)}</b></div>
    <p class="ex-hero-s">${m.conf==null?"Sem itens avaliados no período.":`${fmt(m.co)} de ${fmt(m.ap)} itens aplicáveis estavam conformes.`}</p>
    ${m.conf==null?"":`<p class="ex-hero-m">${dentro?"Dentro da meta de 90%.":`${(90-m.conf).toFixed(1).replace(".",",")} p.p. abaixo da meta de 90%.`}</p>`}</div>
    <div class="ex-hero-r"><h4 class="ex-sr">Conformidade por mês</h4>${linhaConf(pm)}</div></section>`;
}
function faixa(m){
  const c=(rot,v,sub,cls)=>`<div class="exk ${cls||""}" role="listitem"><span class="exk-l">${rot}</span><b class="exk-v">${v}</b>${sub?`<small>${sub}</small>`:""}</div>`;
  return `<div class="ex-strip" role="list" aria-label="Indicadores principais">
   ${c("Inspeções realizadas",fmt(m.ins.length),m.ins.length?"todas concluídas":"nenhuma no período")}
   ${c("Não conformidades",fmt(m.nc),"identificadas nas inspeções")}
   ${c("NC tratadas",fmt(m.trat),m.pTrat==null?"sem NC no período":`${pct(m.pTrat)} das NC, com ação concluída`)}
   ${c("Ações em andamento",fmt(m.and),`${fmt(m.abertas)} abertas no total`)}
   ${c("Ações vencidas",fmt(m.ven),m.ven?"o prazo já passou":"nenhuma vencida",m.ven?"is-late":"")}
   ${c("Ações concluídas",fmt(m.conc),m.noPrazo==null?"sem ações concluídas":`${pct(m.noPrazo)} dentro do prazo`)}
  </div>
  <p class="ex-nota">Inspeções pendentes ou em andamento não são contadas: o app só grava a inspeção quando ela é concluída. O rascunho em andamento aparece em Atividade recente.</p>`;
}
function situacaoAcoes(m){
  const l=[["Concluídas",m.conc,"c"],["Em andamento",m.and,"a"],["Vencidas",m.ven,"v"]],t=m.conc+m.and+m.ven;
  if(!t)return `<div class="gvazio">Sem ações no período.</div>`;
  return `<div class="ex-sb" role="img" aria-label="${l.map(x=>`${x[0]}: ${x[1]}`).join(", ")}">${l.filter(x=>x[1]).map(x=>`<i class="${x[2]}" style="flex:${x[1]}"></i>`).join("")}</div>
   <ul class="ex-sl">${l.map(x=>`<li><span class="sw ${x[2]}" aria-hidden="true"></span><span class="n">${x[0]}</span><b>${fmt(x[1])}</b><em>${pct(x[1]/t*100)}</em></li>`).join("")}</ul>`;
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
    return {...m,ins:i.length,conf:ap?Math.round(co/ap*1000)/10:null,
      conc:a.filter(x=>stAcao(x)==="Concluídas").length,and:a.filter(x=>stAcao(x)==="Em andamento").length,atr:a.filter(x=>stAcao(x)==="Atrasadas").length}});
}

/* ---------- tela ---------- */
function corpoExec(F){
  const m=indicadores(F),pm=porMesX(F);lastPm=pm;
  let h=situacao(m)+destaque(m,pm)+faixa(m)+`<div class="ex-grid">`;
  h+=card("Evolução das inspeções","Inspeções concluídas por mês · toque em um mês para filtrar",cols(pm,[{cls:"b1",vals:pm.map(x=>x.ins),nome:"inspeções"}],{destacaUltimo:1,aria:"Inspeções por mês"}),"","s7");
  h+=card("Situação das ações","Ações do período filtrado",situacaoAcoes(m),"","s5");
  h+=card("Evolução dos planos de ação","Ações criadas por mês, pela situação de hoje · toque em um mês para filtrar",cols(pm,[{cls:"b3",vals:pm.map(x=>x.conc),nome:"concluídas"},{cls:"b2",vals:pm.map(x=>x.and),nome:"em andamento"},{cls:"late",vals:pm.map(x=>x.atr),nome:"vencidas"}],{aria:"Ações por mês e situação"}),`<div class="ex-leg tight"><span><i class="b3"></i>Concluídas</span><span><i class="b2"></i>Em andamento</span><span><i class="late"></i>Vencidas</span></div>`,"s7");
  h+=card("Pendências por responsável","Ações abertas · toque para filtrar",pendencias(m),"","s5");
  /* área */
  const ia={};m.ins.forEach(i=>{const k=i.area||"Sem área";ia[k]=ia[k]||{n:0,c:0,a:0,nc:0};ia[k].n++;ia[k].c+=i.totais.conformes;ia[k].a+=i.totais.aplicaveis});
  m.ncs.forEach(x=>{const k=x.i.area||"Sem área";ia[k]=ia[k]||{n:0,c:0,a:0,nc:0};ia[k].nc++});
  const aItens=areaVis==="insp"?Object.entries(ia).map(([k,v])=>[k,v.n]).sort((a,c)=>c[1]-a[1]):areaVis==="nc"?Object.entries(ia).map(([k,v])=>[k,v.nc]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]):Object.entries(ia).filter(([,v])=>v.a).map(([k,v])=>[k,Math.round(v.c/v.a*1000)/10]).sort((a,c)=>a[1]-c[1]);
  h+=card("Distribuição por área",areaVis==="insp"?"Inspeções por área":areaVis==="nc"?"Não conformidades por área":"Menor conformidade no topo",
    rank(aItens,{attr:"data-xarea",n:8,cut:24,max:areaVis==="conf"?100:undefined,fmt:areaVis==="conf"?pct:undefined,lead:areaVis==="conf"?"lead late":"lead"}),seg("xAreaSeg",[["insp","Inspeções"],["nc","NC"],["conf","Conformidade"]],areaVis),"s5");
  /* categoria */
  const tip=ORDEM.filter(t=>CL[t]).map(t=>[CL[t].nome.replace("Inspeção de ",""),m.ins.filter(x=>x.tipo===t).length,t]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]);
  const ncCat={};m.ncs.forEach(x=>{const k=semNum(x.n.cat)||"Sem categoria";ncCat[k]=(ncCat[k]||0)+1});
  const catL=Object.entries(ncCat).sort((a,c)=>c[1]-a[1]);
  h+=card("Distribuição por categoria",catVis==="tipo"?"Inspeções por ferramenta":"Não conformidades por categoria do roteiro",
    catVis==="tipo"?rank(tip,{attr:"data-xtipo",cut:22}):rank(catL,{cut:22}),seg("xCatSeg",[["tipo","Inspeções"],["nc","NC"]],catVis),"s4");
  /* classificação */
  const rk={};m.ncs.forEach(x=>{const k=x.n.risco||"Não determinado";rk[k]=(rk[k]||0)+1});
  h+=card("Não conformidades por classificação","Tipo de risco informado em cada NC",rank(Object.entries(rk).sort((a,c)=>c[1]-a[1]),{cut:20}),"","s3");
  h+=`</div><h3 class="ex-h3">Atividade recente</h3>`+recentes(m);
  return h;
}
function ultimoRegistro(){
  const ds=[...INSP.filter(inspVisivel).map(i=>i.criadoEm),...ACOES.filter(acaoVisivel).map(a=>a.atualizadoEm||a.criadoEm)].filter(Boolean).sort();
  if(!ds.length)return "";const d=new Date(ds[ds.length-1]);return isNaN(d)?"":`Último registro em ${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}`;
}
window.vInicio=function(){
  if(!filtroD)filtroD=F0("ano");const F=filtroD;
  if(F.tipo===undefined){F.tipo="";F.resp="";F.status=""}
  let h=`<div class="dhead"><div><span class="m">Olá${ME.name?", "+E(ME.name.split(" ")[0]):""} · ${new Date().toLocaleDateString("pt-BR",{day:"2-digit",month:"long",year:"numeric"})}</span><h2>Painel de Segurança</h2>${aba==="exec"?`<span class="m">${ultimoRegistro()}</span>`:""}</div>
   <div class="dbtns">${ORDEM.some(podeTipo)?`<button class="btn ok sm" data-go="nova">+ Inspeção</button>`:""}<button class="btn ok sm" data-go="ocs">+ OCS</button>${pode("radar")?`<button class="btn sm" data-go="relatorio">📄 Emitir relatório</button>`:""}</div></div>
   <div class="ex-tabs" role="group" aria-label="Tipo de painel"><button type="button" data-xaba="exec" aria-pressed="${aba==="exec"}">Executivo</button><button type="button" data-xaba="det" aria-pressed="${aba==="det"}">Detalhado <small>acidentes · OCS · DDS</small></button></div>`;
  if(aba==="exec")return h+filtros(F)+avisoFiltro(F)+corpoExec(F);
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
};
})();

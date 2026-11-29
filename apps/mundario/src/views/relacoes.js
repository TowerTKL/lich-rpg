import { TYPES } from '../config.js';
import { S, entById } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { esc } from '../util.js';
import { bindCards, cardHTML } from './fichas.js';


/* ---- relations graph ---- */
/* layout de forças: nós se repelem, ligações puxam. Determinístico (mesma entrada → mesmo desenho). */
export function forceLayout(ids,edges,W,H,iters=400){
  const n=ids.length,idx=new Map(ids.map((id,i)=>[id,i]));
  const P=ids.map((id,i)=>{const a=i*2.399963;const r=10*Math.sqrt(i+.5);return{x:r*Math.cos(a),y:r*Math.sin(a),vx:0,vy:0};});
  const E=edges.map(([a,b])=>[idx.get(a),idx.get(b)]).filter(([a,b])=>a!=null&&b!=null&&a!==b);
  const k=95;
  for(let t=0;t<iters;t++){const temp=k*(1-t/iters)+1;
    for(const p of P){p.vx=0;p.vy=0;}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let dx=P[i].x-P[j].x,dy=P[i].y-P[j].y;let d=Math.hypot(dx,dy)||.01;const f=k*k/d;dx/=d;dy/=d;P[i].vx+=dx*f;P[i].vy+=dy*f;P[j].vx-=dx*f;P[j].vy-=dy*f;}
    for(const [a,b] of E){let dx=P[a].x-P[b].x,dy=P[a].y-P[b].y;const d=Math.hypot(dx,dy)||.01;const f=d*d/k;dx/=d;dy/=d;P[a].vx-=dx*f;P[a].vy-=dy*f;P[b].vx+=dx*f;P[b].vy+=dy*f;}
    for(const p of P){const d=Math.hypot(p.x,p.y)||.01;p.vx-=p.x/d*d*d/(k*6);p.vy-=p.y/d*d*d/(k*6);
      const v=Math.hypot(p.vx,p.vy)||1;const s=Math.min(v,temp)/v;p.x+=p.vx*s;p.y+=p.vy*s;}
  }
  // encaixa o desenho na área (usa a largura toda)
  const xs=P.map(p=>p.x),ys=P.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const bw=W-140,bh=H-74,sx=Math.min(bw/Math.max(1,x1-x0),8),sy=Math.min(bh/Math.max(1,y1-y0),8);
  const ox=70+(bw-(x1-x0)*sx)/2,oy=30+(bh-(y1-y0)*sy)/2;
  return Object.fromEntries(ids.map((id,i)=>[id,{x:Math.round(ox+(P[i].x-x0)*sx),y:Math.round(oy+(P[i].y-y0)*sy)}]));
}
export function renderRelations(m){
  const all=S.entities.filter(e=>S.links.some(l=>l.fromId===e.id||l.toId===e.id));
  if(!all.length){m.innerHTML=`<div class="viewhead"><h1>🕸️ Relações</h1></div><div class="empty"><div class="big">🕸️</div>Crie conexões entre entidades (no editor de cada uma) para ver o grafo.</div>`;return;}
  const F=S.relFilter||(S.relFilter={types:[],group:'',focus:''});
  let nodes=all.filter(e=>!F.types.length||F.types.includes(e.type));
  if(F.group){const g=S.groups.find(x=>x.id===F.group);if(g)nodes=nodes.filter(e=>e.type!=='character'||g.memberIds.includes(e.id));}
  if(F.focus&&entById(F.focus)){const near=new Set([F.focus]);S.links.forEach(l=>{if(l.fromId===F.focus)near.add(l.toId);if(l.toId===F.focus)near.add(l.fromId);});nodes=nodes.filter(e=>near.has(e.id));}
  const ids=new Set(nodes.map(n=>n.id));
  const edges=S.links.filter(l=>ids.has(l.fromId)&&ids.has(l.toId));
  const W=Math.max(600,Math.min(1200,m.clientWidth-64)),H=Math.max(460,Math.min(900,260+nodes.length*14));
  const pos=forceLayout(nodes.map(n=>n.id),edges.map(l=>[l.fromId,l.toId]),W,H);
  const types=[...new Set(all.map(e=>e.type))];
  m.innerHTML=`<div class="viewhead"><h1>🕸️ Relações</h1><span class="muted">${nodes.length} de ${all.length} entidades · ${edges.length} conexões</span></div>
   <div class="relbar">${types.map(t=>`<span class="lchip ${F.types.includes(t)?'on':''}" data-rt="${t}" style="--lc:${TYPES[t].color}">${TYPES[t].icon} ${TYPES[t].label}</span>`).join('')}
     ${S.groups.length?`<select id="rgrp" style="width:auto"><option value="">👥 todos os grupos</option>${S.groups.map(g=>`<option value="${g.id}" ${F.group===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`:''}
     ${F.focus&&entById(F.focus)?`<span class="lchip on" data-rfocus="" style="--lc:var(--accent)">🎯 só ao redor de ${esc(entById(F.focus).title)} ✕</span>`:'<span class="muted" style="font-size:12px;align-self:center">Clique num nó para ver só os vizinhos dele; duplo clique abre a ficha.</span>'}
     ${F.types.length||F.group?'<span class="lchip clear" data-rclear>✕ limpar filtros</span>':''}</div>
   <div class="relwrap">
   <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafo de relações">
     ${edges.map(l=>{const a=pos[l.fromId],b=pos[l.toId];return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="redge"/>
       ${l.label?`<text x="${(a.x+b.x)/2}" y="${(a.y+b.y)/2-3}" class="rlabel" text-anchor="middle">${esc(l.label)}</text>`:''}`;}).join('')}
     ${nodes.map(n=>{const p=pos[n.id];const c=TYPES[n.type].color;return `<g class="node ${F.focus===n.id?'focus':''}" data-id="${n.id}" tabindex="0">
       ${n.img?`<clipPath id="cp-${n.id}"><circle cx="${p.x}" cy="${p.y}" r="21"/></clipPath><image href="${esc(n.img)}" x="${p.x-21}" y="${p.y-21}" width="42" height="42" clip-path="url(#cp-${n.id})" preserveAspectRatio="xMidYMid slice"/>`:`<circle cx="${p.x}" cy="${p.y}" r="22" fill="${c}22"/><text x="${p.x}" y="${p.y+5}" text-anchor="middle" font-size="14">${TYPES[n.type].icon}</text>`}
       <circle cx="${p.x}" cy="${p.y}" r="22" fill="none" stroke="${c}" stroke-width="2"/>
       <text x="${p.x}" y="${p.y+38}" text-anchor="middle" class="rname">${esc(n.title.slice(0,22))}</text></g>`;}).join('')}
   </svg></div>`;
  const rr=()=>renderRelations(m);
  m.querySelectorAll('[data-rt]').forEach(c=>c.addEventListener('click',()=>{const t=c.dataset.rt;F.types=F.types.includes(t)?F.types.filter(x=>x!==t):[...F.types,t];rr();}));
  if(m.querySelector('#rgrp'))m.querySelector('#rgrp').addEventListener('change',e=>{F.group=e.target.value;rr();});
  const fc=m.querySelector('[data-rfocus]');if(fc)fc.addEventListener('click',()=>{F.focus='';rr();});
  const cl=m.querySelector('[data-rclear]');if(cl)cl.addEventListener('click',()=>{F.types=[];F.group='';rr();});
  const open=id=>{const e=entById(id);S.view='type:'+e.type;S.sel=e.id;renderNav();renderMain();};
  m.querySelectorAll('.node').forEach(g=>{g.addEventListener('click',()=>{F.focus=F.focus===g.dataset.id?'':g.dataset.id;rr();});g.addEventListener('dblclick',()=>open(g.dataset.id));g.addEventListener('keydown',e=>{if(e.key==='Enter')open(g.dataset.id);});});
}

/* ---- search ---- */
export function renderSearch(m){
  const q=S.search.toLowerCase();
  const res=S.entities.filter(e=>(e.title+' '+(e.summary||'')+' '+(e.body||'')+' '+(e.tags||[]).join(' ')).toLowerCase().includes(q));
  m.innerHTML=`<div class="viewhead"><h1>🔎 “${esc(S.search)}”</h1><span class="muted">${res.length} resultado(s)</span></div>
   <div class="cards">${res.map(cardHTML).join('')||'<div class="empty">Nada encontrado.</div>'}</div>`;
  bindCards(m);
}

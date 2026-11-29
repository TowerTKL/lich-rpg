import { TYPES } from '../config.js';
import { del, put } from '../db.js';
import { S, entById } from '../state.js';
import { renderMain } from '../ui/shell.js';
import { $, debounce, esc, now, toast, uid } from '../util.js';
import { curProject } from '../state.js';
import { calendarModal, dateKey, daysIn, fmtCal, passTime } from './calendario.js';


/* ---- timeline ---- */
export const evById=id=>S.events.find(e=>e.id===id);
export function renderTimeline(m){
  const flow=S.tlMode==='flow';
  const leadLine=ev=>{const l=(ev.leadsTo||[]).map(evById).filter(Boolean);return l.length?`<div class="muted" style="font-size:12px;margin-top:4px">➜ leva a: ${l.map(x=>esc(x.title)).join(', ')}</div>`:'';};
  m.innerHTML=`<div class="viewhead"><h1>🕰️ Linha do tempo</h1><span class="grow"></span>
     <div class="seg"><button class="${!flow?'on':''}" data-tm="list">☰ Lista</button><button class="${flow?'on':''}" data-tm="flow">🔀 Causa → efeito</button></div>
     <button class="btn" id="calbtn">📅 ${curProject()?.calendar?esc(curProject().calendar.name):'Calendário'}</button><button class="btn primary" id="newev">+ Evento</button></div>
   ${(()=>{const c=curProject()?.calendar;return c?`<div class="todaybar"><span>Hoje na campanha: <b>${esc(fmtCal(c,c.today))}</b></span><span class="grow"></span>${[[-7,'−7d'],[-1,'−1d'],[1,'+1d'],[7,'+7d'],[30,'+30d']].map(([n,l])=>`<button class="btn sm ghost" data-pass="${n}">${l}</button>`).join('')}</div>`:'';})()}
   ${flow?`<div id="flowwrap" class="flowwrap"></div>
     <div class="editor" id="editor" style="margin-top:14px"><div class="empty">Clique num evento para editar. Ligue causas e consequências no campo “Leva a…”.</div></div>`
   :`<div class="split">
     <div id="tlwrap">${S.events.length?`<div class="tl">${S.events.map(ev=>`
        <div class="tlitem" data-id="${ev.id}"><div class="tlcard">
          <div class="when">${ev.pub?'<span class="eye" title="os jogadores veem">👁</span> ':''}${esc(ev.when||'—')}</div>
          <div class="t" style="font-weight:600">${esc(ev.title)}</div>
          <div class="sm muted">${esc(ev.description||'')}</div>
          <div class="row" style="margin-top:6px">${(ev.entityIds||[]).map(id=>entById(id)).filter(Boolean).map(e=>`<span class="tag">${TYPES[e.type].icon} ${esc(e.title)}</span>`).join('')}</div>
          ${leadLine(ev)}
        </div></div>`).join('')}</div>`:'<div class="empty"><div class="big">🕰️</div>Nenhum evento ainda.</div>'}</div>
     <div class="editor" id="editor"><div class="empty">Selecione um evento ou crie um novo.</div></div>
   </div>`}`;
  $('#newev').addEventListener('click',createEvent);
  $('#calbtn').addEventListener('click',()=>calendarModal(()=>renderMain()));
  m.querySelectorAll('[data-pass]').forEach(b=>b.addEventListener('click',()=>passTime(+b.dataset.pass,()=>renderMain())));
  m.querySelectorAll('[data-tm]').forEach(b=>b.addEventListener('click',()=>{S.tlMode=b.dataset.tm;renderTimeline(m);}));
  m.querySelectorAll('.tlitem').forEach(x=>x.addEventListener('click',()=>{S.selEvent=x.dataset.id;openEventEditor();}));
  if(flow)renderFlow();
  if(S.selEvent&&evById(S.selEvent))openEventEditor();
}
/* evento A "leva a" B: adicionar A→B cria ciclo se B já chega em A */
export function reaches(from,to){const seen=new Set(),st=[from];while(st.length){const x=st.pop();if(x===to)return true;if(seen.has(x))continue;seen.add(x);const e=evById(x);if(e)st.push(...(e.leadsTo||[]));}return false;}
/* camadas: cada evento fica uma coluna depois da sua causa mais distante (caminho mais longo) */
export function flowLayout(evs){
  const ids=new Set(evs.map(e=>e.id)),bySort=(a,b)=>(a.sort-b.sort)||String(a.title).localeCompare(String(b.title));
  const out=new Map(evs.map(e=>[e.id,[...new Set((e.leadsTo||[]).filter(t=>ids.has(t)&&t!==e.id))]]));
  const indeg=new Map(evs.map(e=>[e.id,0]));out.forEach(l=>l.forEach(t=>indeg.set(t,indeg.get(t)+1)));
  const depth=new Map(),q=evs.filter(e=>!indeg.get(e.id)).sort(bySort).map(e=>e.id);q.forEach(id=>depth.set(id,0));
  let seen=0;
  while(q.length){const id=q.shift();seen++;for(const t of out.get(id)){depth.set(t,Math.max(depth.has(t)?depth.get(t):0,depth.get(id)+1));indeg.set(t,indeg.get(t)-1);if(!indeg.get(t))q.push(t);}}
  evs.forEach(e=>{if(!depth.has(e.id))depth.set(e.id,0);});
  const cols=new Map();[...evs].sort(bySort).forEach(e=>{const d=depth.get(e.id);if(!cols.has(d))cols.set(d,[]);cols.get(d).push(e.id);});
  const pos={};cols.forEach(l=>l.forEach((id,i)=>pos[id]={col:depth.get(id),row:i}));
  return{pos,edges:[...out].flatMap(([f,l])=>l.map(t=>({from:f,to:t}))),cyclic:seen<evs.length};
}
export const trunc=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1)+'…':s;};
export function renderFlow(){
  const wrap=$('#flowwrap');if(!wrap)return;
  const linked=new Set();S.events.forEach(e=>(e.leadsTo||[]).forEach(t=>{if(evById(t)){linked.add(e.id);linked.add(t);}}));
  const evs=S.events.filter(e=>linked.has(e.id)),loose=S.events.filter(e=>!linked.has(e.id));
  const looseHTML=loose.length?`<div class="muted" style="font-size:12px;margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">Sem ligação: ${loose.map(e=>`<span class="chip mlink" data-fev="${e.id}">${esc(e.title)}</span>`).join('')}</div>`:'';
  if(!evs.length){wrap.innerHTML=`<div class="empty"><div class="big">🔀</div>Nenhuma ligação de causa e efeito ainda.<br>Abra um evento e use “Leva a…” para dizer o que ele provoca.</div>${looseHTML}`;}
  else{
    const L=flowLayout(evs),CW=236,RH=84,NW=194,NH=58,PAD=24,P=Object.values(L.pos);
    const W=PAD*2+(Math.max(...P.map(p=>p.col))+1)*CW-(CW-NW),H=PAD*2+(Math.max(...P.map(p=>p.row))+1)*RH-(RH-NH);
    const xy=id=>({x:PAD+L.pos[id].col*CW,y:PAD+L.pos[id].row*RH});
    const edges=L.edges.map(({from,to})=>{const a=xy(from),b=xy(to),x1=a.x+NW,y1=a.y+NH/2,x2=b.x-2,y2=b.y+NH/2,dx=Math.max(30,(x2-x1)/2);
      return`<path d="M${x1},${y1} C${x1+dx},${y1} ${x2-dx},${y2} ${x2},${y2}" class="fedge" marker-end="url(#farr)"/>`;}).join('');
    const nodes=evs.map(e=>{const p=xy(e.id);return`<g class="fnode ${S.selEvent===e.id?'sel':''}" data-fev="${e.id}"><rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="10"/><text x="${p.x+12}" y="${p.y+22}" class="fw">${esc(trunc(e.when||'—',28))}</text><text x="${p.x+12}" y="${p.y+42}" class="ft">${esc(trunc(e.title,25))}</text></g>`;}).join('');
    wrap.innerHTML=`<div class="flowscroll"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><marker id="farr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="farrow"/></marker></defs>${edges}${nodes}</svg></div>${looseHTML}`;
  }
  wrap.onclick=e=>{const n=e.target.closest('[data-fev]');if(!n)return;S.selEvent=n.dataset.fev;renderFlow();openEventEditor();};
}
export async function createEvent(){const ev={id:uid(),projectId:S.projectId,title:'Novo evento',when:'',sort:(S.events.at(-1)?.sort||0)+10,description:'',entityIds:[]};
  S.events.push(ev);await put('events',ev);S.selEvent=ev.id;renderMain();}
export function openEventEditor(){
  const ev=S.events.find(e=>e.id===S.selEvent);if(!ev)return;
  const ents=[...S.entities].sort((a,b)=>a.title.localeCompare(b.title));
  $('#editor').innerHTML=`
   <div class="field"><label>Evento</label><input id="e_title" value="${esc(ev.title)}"></div>
   <label class="pubchk ${ev.pub?'on':''}" style="margin-bottom:10px"><input type="checkbox" id="e_pub" ${ev.pub?'checked':''}> 👁 Jogadores veem este evento</label>
   ${(()=>{const c=curProject()?.calendar;if(!c)return'';const d=ev.date||c.today;return`<div class="field"><label>Data (${esc(c.name)})</label><div class="inline"><input id="e_dd" type="number" min="1" value="${ev.date?d.d:''}" placeholder="dia" style="width:70px"><select id="e_dm"><option value="">mês</option>${c.months.map((m,i)=>`<option value="${i+1}" ${ev.date&&d.m===i+1?'selected':''}>${esc(m[0])}</option>`).join('')}</select><input id="e_dy" type="number" value="${ev.date?d.y:''}" placeholder="ano" style="width:96px"><button class="btn sm ghost" id="e_today" title="usar a data de hoje na campanha">hoje</button></div></div>`;})()}
   <div class="two">
     <div class="field"><label>Quando (texto)</label><input id="e_when" value="${esc(ev.when||'')}" placeholder="ex.: Ano 342, Era das Brumas"></div>
     <div class="field"><label>Ordem</label><input id="e_sort" type="number" value="${ev.sort}"></div>
   </div>
   <div class="field"><label>Descrição</label><textarea id="e_desc">${esc(ev.description||'')}</textarea></div>
   <div class="field"><label>Entidades envolvidas</label>
     <div class="inline"><select id="e_add"><option value="">— adicionar —</option>${ents.map(e=>`<option value="${e.id}">${TYPES[e.type].icon} ${esc(e.title)}</option>`).join('')}</select></div>
     <div class="chips" id="e_chips" style="margin-top:8px">${(ev.entityIds||[]).map(id=>entById(id)).filter(Boolean).map(e=>`<span class="chip">${TYPES[e.type].icon} ${esc(e.title)} <button data-rm="${e.id}">✕</button></span>`).join('')}</div>
   </div>
   <div class="field"><label>Leva a — consequências deste evento</label>
     <div class="chips" id="e_flow">${(ev.leadsTo||[]).map(evById).filter(Boolean).map(x=>`<span class="chip">➜ ${esc(x.title)} <button data-unlead="${x.id}" title="desligar">✕</button></span>`).join('')||'<span class="muted" style="font-size:12px">Nenhuma ainda.</span>'}</div>
     <select id="e_lead" style="width:auto;margin-top:6px"><option value="">+ este evento leva a…</option>${S.events.filter(x=>x.id!==ev.id&&!(ev.leadsTo||[]).includes(x.id)).map(x=>`<option value="${x.id}">${esc(x.when?x.when+' · ':'')}${esc(x.title)}</option>`).join('')}</select>
     ${(()=>{const c=S.events.filter(x=>(x.leadsTo||[]).includes(ev.id));return c.length?`<div class="muted" style="font-size:12px;margin-top:8px">⬅ causado por: ${c.map(x=>esc(x.title)).join(', ')}</div>`:'';})()}
   </div>
   <div class="rowend"><button class="btn danger" id="e_del">🗑️ Excluir</button></div>`;
  const saveEv=debounce(async()=>{await put('events',ev);},300);
  const reorder=async()=>{S.events.sort((a,b)=>(a.sort-b.sort)||a.title.localeCompare(b.title));};
  $('#e_title').addEventListener('input',()=>{ev.title=$('#e_title').value;saveEv();});
  $('#e_when').addEventListener('input',()=>{ev.when=$('#e_when').value;saveEv();});
  $('#e_desc').addEventListener('input',()=>{ev.description=$('#e_desc').value;saveEv();});
  $('#e_pub').addEventListener('change',async()=>{ev.pub=$('#e_pub').checked;if(ev.pub)ev.pubAt=now();await put('events',ev);renderMain();});
  const cal=curProject()?.calendar;
  if(cal&&$('#e_dd')){const setDate=async(dt)=>{if(dt){dt.d=Math.min(Math.max(1,dt.d),daysIn(cal,dt.m));ev.date=dt;ev.when=fmtCal(cal,dt);ev.sort=dateKey(dt);}else{delete ev.date;}
      await put('events',ev);S.events.sort((a,b)=>(a.sort-b.sort)||a.title.localeCompare(b.title));renderMain();};
    const read=()=>{const d=+$('#e_dd').value,m=+$('#e_dm').value,y=$('#e_dy').value;return d&&m&&y!==''?{d,m,y:+y}:null;};
    ['#e_dd','#e_dm','#e_dy'].forEach(s=>$(s).addEventListener('change',()=>{const dt=read();if(dt)setDate(dt);}));
    $('#e_today').addEventListener('click',()=>setDate({...cal.today}));}
  $('#e_sort').addEventListener('change',async()=>{ev.sort=Number($('#e_sort').value)||0;await put('events',ev);await reorder();renderMain();});
  $('#e_add').addEventListener('change',async()=>{const id=$('#e_add').value;if(id&&!ev.entityIds.includes(id)){ev.entityIds.push(id);await put('events',ev);openEventEditor();}});
  $('#e_chips').addEventListener('click',async e=>{const id=e.target.dataset?.rm;if(id){ev.entityIds=ev.entityIds.filter(x=>x!==id);await put('events',ev);openEventEditor();}});
  $('#e_lead').addEventListener('change',async()=>{const id=$('#e_lead').value;if(!id)return;
    if(reaches(id,ev.id)){toast('Isso criaria um ciclo: esse evento já leva, direta ou indiretamente, a este.');openEventEditor();return;}
    ev.leadsTo=[...(ev.leadsTo||[]),id];await put('events',ev);renderMain();});
  $('#e_flow').addEventListener('click',async e=>{const id=e.target.dataset?.unlead;if(!id)return;ev.leadsTo=(ev.leadsTo||[]).filter(x=>x!==id);await put('events',ev);renderMain();});
  $('#e_del').addEventListener('click',async()=>{
    for(const x of S.events)if((x.leadsTo||[]).includes(ev.id)){x.leadsTo=x.leadsTo.filter(i=>i!==ev.id);await put('events',x);}
    S.events=S.events.filter(e=>e.id!==ev.id);await del('events',ev.id);S.selEvent=null;renderMain();toast('Evento excluído.');});
}

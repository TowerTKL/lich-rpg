import { del, put } from '../db.js';
import { chaptersOf } from '../manuscritos/manuscritos.js';
import { S } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';
import { scenePath } from './fichas.js';


/* ============ quadro de tramas: linhas de trama × colunas (atos próprios ou capítulos) ============ */
export const PCOLORS=['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444','#ec4899'];
export const CARDCOLORS=['','#8b5cf6','#3b82f6','#10b981','#f59e0b','#ef4444','#ec4899'];
export const plotById=id=>S.plots.find(p=>p.id===id);
export let dragCard=null;
export function plotCols(p){if(p.source&&p.source!=='custom'){const ms=S.manuscripts.find(x=>x.id===p.source);if(ms)return chaptersOf(ms.id).map(c=>({id:c.id,name:c.title}));return[];}return p.cols;}
export function renderPlots(m){const p=plotById(S.plotId);if(!p)return renderPlotList(m);renderPlotBoard(m,p);}
export function renderPlotList(m){
  m.innerHTML=`<div class="viewhead"><h1>🧵 Quadro de tramas</h1><span class="grow"></span><button class="btn primary" id="newplot">+ Novo quadro</button></div>
   <div class="cards">${S.plots.length?S.plots.map(p=>`<div class="card" data-plot="${p.id}"><h3>🧵 ${esc(p.name)}</h3><div class="sm">${p.lanes.length} linha(s) de trama · ${p.cards.length} cartão(ões)</div></div>`).join('')
     :'<div class="empty"><div class="big">🧵</div>Veja suas tramas e subtramas lado a lado, ato por ato ou capítulo por capítulo.</div>'}</div>`;
  $('#newplot').addEventListener('click',()=>{
    modal(`<h3>Novo quadro de tramas</h3><div class="field"><label>Nome</label><input id="npn" placeholder="ex.: Livro I — tramas"></div>
     <div class="field"><label>Colunas</label><select id="nps"><option value="custom">Atos próprios (Começo, Confronto, Desfecho — editáveis)</option>${S.manuscripts.map(x=>`<option value="${x.id}">Capítulos de “${esc(x.title)}”</option>`).join('')}</select></div>
     <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar</button></div>`);
    $('#npn').focus();$('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{
      const p={id:uid(),projectId:S.projectId,name:$('#npn').value.trim()||'Quadro de tramas',source:$('#nps').value,
        cols:[{id:uid(),name:'Ato I — Começo'},{id:uid(),name:'Ato II — Confronto'},{id:uid(),name:'Ato III — Desfecho'}],
        lanes:[{id:uid(),name:'Trama principal',color:PCOLORS[0]},{id:uid(),name:'Subtrama',color:PCOLORS[1]}],cards:[],createdAt:now(),updatedAt:now()};
      S.plots.push(p);await put('plots',p);S.plotId=p.id;closeModal();renderNav();renderPlots(m);});
  });
  m.querySelectorAll('[data-plot]').forEach(c=>c.addEventListener('click',()=>{S.plotId=c.dataset.plot;renderPlots(m);}));
}
export function renderPlotBoard(m,p){
  const cols=plotCols(p),custom=!p.source||p.source==='custom',colIds=new Set(cols.map(c=>c.id));
  const orphans=p.cards.filter(k=>!colIds.has(k.colId)||!p.lanes.find(l=>l.id===k.laneId));
  const sceneOf=id=>S.docnodes.find(n=>n.id===id&&n.kind==='scene');
  const card=k=>{const sc=k.sceneId?sceneOf(k.sceneId):null;return`<div class="pcard" draggable="true" data-pcard="${k.id}" style="--cc:${k.color||'var(--line)'}">${esc(k.text)||'<span class="muted">(vazio)</span>'}${sc?`<div class="pscene">✍️ ${esc(sc.title)}</div>`:''}</div>`;};
  m.innerHTML=`<div class="viewhead"><button class="btn ghost sm" id="pback">← Quadros</button><h1 id="pname" style="cursor:pointer" title="clique para renomear">🧵 ${esc(p.name)}</h1><span class="grow"></span>
     <select id="psrc" style="width:auto"><option value="custom" ${custom?'selected':''}>Colunas: atos próprios</option>${S.manuscripts.map(x=>`<option value="${x.id}" ${p.source===x.id?'selected':''}>Colunas: capítulos de “${esc(x.title)}”</option>`).join('')}</select>
     ${custom?'<button class="btn" id="pcol">+ Coluna</button>':''}<button class="btn" id="plane">+ Linha de trama</button><button class="btn ghost" id="pdel" title="apagar quadro">🗑️</button></div>
   ${!cols.length?`<div class="empty"><div class="big">📂</div>${custom?'Sem colunas. Use + Coluna.':'Esse manuscrito ainda não tem capítulos — crie capítulos no binder.'}</div>`:
   `<div class="pscroll"><table class="pgrid"><thead><tr><th class="plh"></th>${cols.map(c=>`<th>${custom?`<span class="pcolname" data-pcol="${c.id}" title="clique para editar">${esc(c.name)}</span>`:esc(c.name)}</th>`).join('')}</tr></thead>
   <tbody>${p.lanes.map(l=>`<tr><th class="plh" style="--lc:${l.color}"><span class="plname" data-plane="${l.id}" title="clique para editar">${esc(l.name)}</span></th>${cols.map(c=>`<td class="pcell" data-lane="${l.id}" data-col="${c.id}">${p.cards.filter(k=>k.laneId===l.id&&k.colId===c.id).sort((a,b)=>a.order-b.order).map(card).join('')}<button class="padd" data-padd="${l.id}|${c.id}" title="novo cartão">＋</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
   ${orphans.length?`<p class="muted" style="font-size:12px;margin-top:10px">${orphans.length} cartão(ões) guardado(s) em colunas/linhas que não aparecem agora. <button class="btn sm" id="porph">Trazer pra primeira coluna</button></p>`:''}
   <p class="muted" style="font-size:12px;margin-top:10px">Clique num cartão para editar · arraste entre as células para mover · clique no nome da linha ou coluna para renomear, recolorir ou reordenar.</p>`;
  const rerender=()=>renderPlotBoard(m,p),save=async()=>{p.updatedAt=now();await put('plots',p);};
  $('#pback').addEventListener('click',()=>{S.plotId=null;renderPlots(m);});
  $('#pname').addEventListener('click',()=>{modal(`<h3>Renomear quadro</h3><div class="field"><input id="rpn" value="${esc(p.name)}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
    $('#rpn').focus();$('#rpn').select();$('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',async()=>{p.name=$('#rpn').value.trim()||p.name;await save();closeModal();rerender();});});
  $('#psrc').addEventListener('change',async()=>{p.source=$('#psrc').value;await save();rerender();toast('Colunas trocadas. Cartões de outras colunas ficam guardados.');});
  if($('#pcol'))$('#pcol').addEventListener('click',async()=>{p.cols.push({id:uid(),name:'Nova coluna'});await save();rerender();});
  $('#plane').addEventListener('click',async()=>{p.lanes.push({id:uid(),name:'Nova trama',color:PCOLORS[p.lanes.length%PCOLORS.length]});await save();rerender();});
  $('#pdel').addEventListener('click',()=>{modal(`<h3>Apagar “${esc(p.name)}”?</h3><p class="muted">Some o quadro e seus cartões. Manuscritos e cenas não são tocados.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Apagar</button></div>`);
    $('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',async()=>{S.plots=S.plots.filter(x=>x.id!==p.id);await del('plots',p.id);S.plotId=null;closeModal();renderNav();renderPlots(m);});});
  if($('#porph'))$('#porph').addEventListener('click',async()=>{const c0=cols[0],l0=p.lanes[0];if(!c0||!l0)return toast('Crie uma coluna e uma linha primeiro.');orphans.forEach(k=>{k.colId=c0.id;k.laneId=l0.id;});await save();rerender();});
  const grid=m.querySelector('.pgrid');if(!grid)return;
  grid.addEventListener('click',e=>{
    const add=e.target.closest('[data-padd]'),pc=e.target.closest('[data-pcard]'),ln=e.target.closest('[data-plane]'),cl=e.target.closest('[data-pcol]');
    if(add){const[laneId,colId]=add.dataset.padd.split('|');const max=Math.max(-1,...p.cards.filter(k=>k.laneId===laneId&&k.colId===colId).map(k=>k.order));
      const k={id:uid(),laneId,colId,text:'',color:'',sceneId:'',order:max+1};p.cards.push(k);editPlotCard(p,k,rerender,true);}
    else if(pc)editPlotCard(p,p.cards.find(k=>k.id===pc.dataset.pcard),rerender,false);
    else if(ln)editLane(p,ln.dataset.plane,rerender);
    else if(cl)editCol(p,cl.dataset.pcol,rerender);
  });
  grid.addEventListener('dragstart',e=>{const c=e.target.closest('[data-pcard]');if(!c)return;dragCard=c.dataset.pcard;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragCard);c.classList.add('dragging');});
  grid.addEventListener('dragend',()=>{dragCard=null;grid.querySelectorAll('.dragging,.pover').forEach(x=>x.classList.remove('dragging','pover'));});
  grid.addEventListener('dragover',e=>{if(!dragCard)return;const cell=e.target.closest('.pcell');if(!cell)return;e.preventDefault();grid.querySelectorAll('.pover').forEach(x=>x.classList.remove('pover'));cell.classList.add('pover');});
  grid.addEventListener('drop',async e=>{if(!dragCard)return;const cell=e.target.closest('.pcell');if(!cell)return;e.preventDefault();
    const k=p.cards.find(x=>x.id===dragCard);dragCard=null;if(!k)return;
    const before=e.target.closest('[data-pcard]');k.laneId=cell.dataset.lane;k.colId=cell.dataset.col;
    const sib=p.cards.filter(x=>x.id!==k.id&&x.laneId===k.laneId&&x.colId===k.colId).sort((a,b)=>a.order-b.order);
    const at=before?sib.findIndex(x=>x.id===before.dataset.pcard):-1;sib.splice(at<0?sib.length:at,0,k);sib.forEach((x,i)=>x.order=i);
    await save();rerender();});
}
export function editPlotCard(p,k,rerender,isNew){
  const ms=p.source&&p.source!=='custom'?S.manuscripts.find(x=>x.id===p.source):null;
  const scenes=S.docnodes.filter(n=>n.kind==='scene'&&(!ms||n.manuscriptId===ms.id));
  let color=k.color||'';
  modal(`<h3>${isNew?'Novo cartão':'Cartão'}</h3>
   <div class="field"><textarea id="pk_t" style="min-height:90px" placeholder="O que acontece nesta trama, neste momento…">${esc(k.text)}</textarea></div>
   <div class="field"><label>Cor</label><div class="swatches">${CARDCOLORS.map(c=>`<span class="swatch ${c===color?'on':''}" data-sw="${c}" style="background:${c||'var(--panel2)'}">${c?'':'∅'}</span>`).join('')}</div></div>
   <div class="field"><label>Cena ligada</label><select id="pk_s"><option value="">— nenhuma —</option>${scenes.map(s=>`<option value="${s.id}" ${k.sceneId===s.id?'selected':''}>${esc(scenePath(s))}</option>`).join('')}</select></div>
   <div class="rowend">${isNew?'':'<button class="btn danger" id="pk_del">Apagar</button><span class="grow"></span>'}${k.sceneId?'<button class="btn" id="pk_go">Abrir cena →</button>':''}<button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#pk_t').focus();
  $('#modal').querySelectorAll('[data-sw]').forEach(s=>s.addEventListener('click',()=>{color=s.dataset.sw;$('#modal').querySelectorAll('[data-sw]').forEach(x=>x.classList.toggle('on',x===s));}));
  const cancel=()=>{if(isNew)p.cards=p.cards.filter(x=>x.id!==k.id);closeModal();};
  $('#mc').addEventListener('click',cancel);
  $('#mo').addEventListener('click',async()=>{k.text=$('#pk_t').value.trim();k.color=color;k.sceneId=$('#pk_s').value;
    if(isNew&&!k.text&&!k.sceneId){cancel();return;}p.updatedAt=now();await put('plots',p);closeModal();rerender();});
  if($('#pk_del'))$('#pk_del').addEventListener('click',async()=>{p.cards=p.cards.filter(x=>x.id!==k.id);await put('plots',p);closeModal();rerender();});
  if($('#pk_go'))$('#pk_go').addEventListener('click',()=>{const s=S.docnodes.find(n=>n.id===k.sceneId);if(!s)return;closeModal();S.view='manuscripts';S.manuscriptId=s.manuscriptId;S.selNode=s.id;S.msQuery='';S.msLabel='';renderNav();renderMain();});
}
export function editLane(p,id,rerender){
  const l=p.lanes.find(x=>x.id===id),i=p.lanes.indexOf(l),n=p.cards.filter(k=>k.laneId===id).length;
  modal(`<h3>Linha de trama</h3><div class="kv" style="grid-template-columns:46px 1fr"><input type="color" id="pl_c" value="${l.color}" style="padding:2px;height:38px"><input id="pl_n" value="${esc(l.name)}"></div>
   <div class="rowend"><button class="btn danger" id="pl_del">Apagar${n?` (+${n} cartões)`:''}</button><span class="grow"></span><button class="btn" id="pl_up" ${i===0?'disabled':''}>↑</button><button class="btn" id="pl_dn" ${i===p.lanes.length-1?'disabled':''}>↓</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#pl_n').focus();
  const fin=async()=>{p.updatedAt=now();await put('plots',p);closeModal();rerender();};
  $('#mo').addEventListener('click',()=>{l.name=$('#pl_n').value.trim()||l.name;l.color=$('#pl_c').value;fin();});
  $('#pl_up').addEventListener('click',()=>{p.lanes.splice(i,1);p.lanes.splice(i-1,0,l);fin();});
  $('#pl_dn').addEventListener('click',()=>{p.lanes.splice(i,1);p.lanes.splice(i+1,0,l);fin();});
  $('#pl_del').addEventListener('click',()=>{p.lanes=p.lanes.filter(x=>x.id!==id);p.cards=p.cards.filter(k=>k.laneId!==id);fin();});
}
export function editCol(p,id,rerender){
  const c=p.cols.find(x=>x.id===id),i=p.cols.indexOf(c),n=p.cards.filter(k=>k.colId===id).length;
  modal(`<h3>Coluna</h3><div class="field"><input id="pc_n" value="${esc(c.name)}"></div>
   <div class="rowend"><button class="btn danger" id="pc_del">Apagar${n?` (+${n} cartões)`:''}</button><span class="grow"></span><button class="btn" id="pc_l" ${i===0?'disabled':''}>←</button><button class="btn" id="pc_r" ${i===p.cols.length-1?'disabled':''}>→</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#pc_n').focus();
  const fin=async()=>{p.updatedAt=now();await put('plots',p);closeModal();rerender();};
  $('#mo').addEventListener('click',()=>{c.name=$('#pc_n').value.trim()||c.name;fin();});
  $('#pc_l').addEventListener('click',()=>{p.cols.splice(i,1);p.cols.splice(i-1,0,c);fin();});
  $('#pc_r').addEventListener('click',()=>{p.cols.splice(i,1);p.cols.splice(i+1,0,c);fin();});
  $('#pc_del').addEventListener('click',()=>{p.cols=p.cols.filter(x=>x.id!==id);p.cards=p.cards.filter(k=>k.colId!==id);fin();});
}

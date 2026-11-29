import { del, put } from '../db.js';
import { S, entById } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, modal, now, toast, uid } from '../util.js';
import { trunc } from './linha-do-tempo.js';


/* ============ árvores genealógicas ============ */
export const TW=156,TH=54,byTitle=(a,b)=>a.title.localeCompare(b.title);
export const treeById=id=>S.trees.find(t=>t.id===id);
export function memberName(mb){if(!mb)return'?';const e=mb.entityId?entById(mb.entityId):null;return e?e.title:(mb.name||'(sem nome)');}
export const saveTreeDeb=debounce(t=>put('trees',t),350);
/* x é descendente de anc? (desce pelos laços de filiação) */
export function isDesc(t,anc,x){const seen=new Set(),st=[anc];while(st.length){const c=st.pop();if(c===x)return true;if(seen.has(c))continue;seen.add(c);t.edges.forEach(e=>{if(e.kind==='parent'&&e.a===c)st.push(e.b);});}return false;}
/* organiza por gerações: filho abaixo dos pais, parceiros na mesma linha e lado a lado */
export function treeLayout(members,edges){
  const ids=members.map(m=>m.id),has=new Set(ids),orig=new Map(ids.map((id,i)=>[id,i]));
  const parentsOf=new Map(ids.map(i=>[i,[]])),partnersOf=new Map(ids.map(i=>[i,[]]));
  edges.forEach(e=>{if(!has.has(e.a)||!has.has(e.b)||e.a===e.b)return;if(e.kind==='parent')parentsOf.get(e.b).push(e.a);else{partnersOf.get(e.a).push(e.b);partnersOf.get(e.b).push(e.a);}});
  const lvl=new Map(),visiting=new Set();
  const L=id=>{if(lvl.has(id))return lvl.get(id);if(visiting.has(id))return 0;visiting.add(id);const ps=parentsOf.get(id);const v=ps.length?Math.max(...ps.map(p=>L(p)+1)):0;visiting.delete(id);lvl.set(id,v);return v;};
  ids.forEach(L);
  for(let k=0;k<ids.length+2;k++){let ch=false;
    edges.forEach(e=>{if(e.kind!=='partner'||!has.has(e.a)||!has.has(e.b))return;const m=Math.max(lvl.get(e.a),lvl.get(e.b));if(lvl.get(e.a)!==m){lvl.set(e.a,m);ch=true;}if(lvl.get(e.b)!==m){lvl.set(e.b,m);ch=true;}});
    ids.forEach(id=>{const ps=parentsOf.get(id);if(ps.length){const need=Math.max(...ps.map(p=>lvl.get(p)+1));if(lvl.get(id)<need){lvl.set(id,need);ch=true;}}});
    if(!ch)break;}
  const byLvl=new Map();ids.forEach(id=>{const l=lvl.get(id);if(!byLvl.has(l))byLvl.set(l,[]);byLvl.get(l).push(id);});
  const levels=[...byLvl.keys()].sort((a,b)=>a-b),rel=new Map();
  levels.forEach(l=>{
    const bc=id=>{const ps=parentsOf.get(id).filter(p=>rel.has(p));return ps.length?ps.reduce((s,p)=>s+rel.get(p),0)/ps.length:Infinity;};
    const row=byLvl.get(l).sort((a,b)=>{const A=bc(a),B=bc(b);if(A===B)return orig.get(a)-orig.get(b);if(A===Infinity)return 1;if(B===Infinity)return -1;return A-B;});
    const placed=new Set(),out=[];
    row.forEach(id=>{if(placed.has(id))return;out.push(id);placed.add(id);partnersOf.get(id).forEach(p=>{if(lvl.get(p)===l&&!placed.has(p)){out.push(p);placed.add(p);}});});
    out.forEach((id,i)=>rel.set(id,(i+0.5)/out.length));byLvl.set(l,out);
  });
  const maxW=Math.max(1,...levels.map(l=>byLvl.get(l).length)),pos={};
  levels.forEach((l,li)=>{const row=byLvl.get(l),off=(maxW-row.length)/2;row.forEach((id,i)=>{pos[id]={x:Math.round(40+(off+i)*(TW+34)),y:40+li*130};});});
  return pos;
}
export function renderTrees(m){const t=treeById(S.treeId);if(!t)return renderTreeList(m);renderTreeEditor(m,t);}
export function renderTreeList(m){
  m.innerHTML=`<div class="viewhead"><h1>🌳 Árvores genealógicas</h1><span class="grow"></span><button class="btn primary" id="newtree">+ Nova árvore</button></div>
   <div class="cards">${S.trees.length?S.trees.map(t=>`<div class="card" data-tree="${t.id}"><h3>🌳 ${esc(t.name)}</h3><div class="sm">${t.members.length} pessoa(s) · ${t.edges.filter(e=>e.kind==='parent').length} laço(s) de filiação</div></div>`).join('')
     :'<div class="empty"><div class="big">🌳</div>Monte a família de uma casa nobre, uma dinastia, um clã — ligada às fichas de personagem.</div>'}</div>`;
  $('#newtree').addEventListener('click',()=>{
    modal(`<h3>Nova árvore</h3><div class="field"><label>Nome</label><input id="ntn" placeholder="ex.: Casa Voss, Dinastia do Sol"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar</button></div>`);
    $('#ntn').focus();$('#mc').addEventListener('click',closeModal);
    const go=async()=>{const t={id:uid(),projectId:S.projectId,name:$('#ntn').value.trim()||'Nova árvore',members:[],edges:[],createdAt:now(),updatedAt:now()};S.trees.push(t);await put('trees',t);S.treeId=t.id;S.treeSel=null;closeModal();renderNav();renderTrees(m);};
    $('#mo').addEventListener('click',go);$('#ntn').addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  });
  m.querySelectorAll('[data-tree]').forEach(c=>c.addEventListener('click',()=>{S.treeId=c.dataset.tree;S.treeSel=null;renderTrees(m);}));
}
export function renderTreeEditor(m,t){
  m.innerHTML=`<div class="viewhead"><button class="btn ghost sm" id="tback">← Árvores</button><h1 id="tname" style="cursor:pointer" title="clique para renomear">🌳 ${esc(t.name)}</h1><span class="grow"></span>
     <button class="btn" id="tadd">+ Pessoa</button><button class="btn" id="tauto" title="organiza por gerações">✨ Organizar</button><button class="btn ghost" id="tdel" title="apagar árvore">🗑️</button></div>
   <div class="treebox"><div class="treecanvas" id="tcanvas"></div><div class="editor treeside" id="tside"></div></div>`;
  $('#tback').addEventListener('click',()=>{S.treeId=null;S.treeSel=null;renderTrees(m);});
  $('#tname').addEventListener('click',()=>{modal(`<h3>Renomear árvore</h3><div class="field"><input id="rtn" value="${esc(t.name)}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
    $('#rtn').focus();$('#rtn').select();$('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{t.name=$('#rtn').value.trim()||t.name;await put('trees',t);closeModal();renderTrees(m);});});
  $('#tadd').addEventListener('click',()=>addPersonModal(t,null,null));
  $('#tauto').addEventListener('click',async()=>{if(!t.members.length)return;const pos=treeLayout(t.members,t.edges);t.members.forEach(mb=>{if(pos[mb.id]){mb.x=pos[mb.id].x;mb.y=pos[mb.id].y;}});t.updatedAt=now();await put('trees',t);drawTree(t);toast('Organizado por gerações.');});
  $('#tdel').addEventListener('click',()=>{modal(`<h3>Apagar “${esc(t.name)}”?</h3><p class="muted">Some a árvore e seus laços. As fichas de personagem continuam intactas.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Apagar árvore</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{S.trees=S.trees.filter(x=>x.id!==t.id);await del('trees',t.id);S.treeId=null;S.treeSel=null;closeModal();renderNav();renderTrees(m);toast('Árvore apagada.');});});
  drawTree(t);drawTreeSide(t);
}
export function treeEdgesSVG(t){
  const mb=id=>t.members.find(x=>x.id===id);
  return t.edges.map(e=>{const a=mb(e.a),b=mb(e.b);if(!a||!b)return'';
    if(e.kind==='partner'){const P=a.x<=b.x?a:b,Q=a.x<=b.x?b:a,x1=P.x+TW,y1=P.y+TH/2,x2=Q.x,y2=Q.y+TH/2;
      return`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="tpartner"/><text x="${(x1+x2)/2}" y="${(y1+y2)/2-5}" class="theart" text-anchor="middle">♥</text>`;}
    const x1=a.x+TW/2,y1=a.y+TH,x2=b.x+TW/2,y2=b.y,ym=Math.round(y1+(y2-y1)/2);
    return`<path d="M${x1},${y1} V${ym} H${x2} V${y2}" class="tparent"/>`;}).join('');
}
export function treeNodeSVG(mb){const e=mb.entityId?entById(mb.entityId):null;
  return`<g class="tnode ${S.treeSel===mb.id?'sel':''}" data-mb="${mb.id}" transform="translate(${mb.x},${mb.y})"><rect width="${TW}" height="${TH}" rx="10"/>
    <text x="12" y="22" class="tn">${esc(trunc(memberName(mb),19))}</text><text x="12" y="40" class="ts">${mb.note?esc(trunc(mb.note,23)):(e?'🧑 ficha ligada':'—')}</text></g>`;}
export function drawTree(t){
  const c=$('#tcanvas');if(!c)return;
  if(!t.members.length){c.innerHTML='<div class="empty"><div class="big">🌳</div>Comece com + Pessoa. Depois clique nela para adicionar pais, parceiros e filhos.</div>';return;}
  const W=Math.max(640,Math.max(...t.members.map(m=>m.x))+TW+60),H=Math.max(380,Math.max(...t.members.map(m=>m.y))+TH+60);
  c.innerHTML=`<svg id="tsvg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g id="tedges">${treeEdgesSVG(t)}</g><g>${t.members.map(treeNodeSVG).join('')}</g></svg>`;
  const svg=$('#tsvg');let drag=null;
  svg.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-mb]');if(!g)return;const mb=t.members.find(x=>x.id===g.dataset.mb);drag={mb,g,sx:e.clientX,sy:e.clientY,ox:mb.x,oy:mb.y,moved:false};g.setPointerCapture(e.pointerId);});
  svg.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<4)return;
    drag.moved=true;drag.mb.x=Math.max(0,Math.round(drag.ox+dx));drag.mb.y=Math.max(0,Math.round(drag.oy+dy));drag.g.setAttribute('transform',`translate(${drag.mb.x},${drag.mb.y})`);$('#tedges').innerHTML=treeEdgesSVG(t);});
  svg.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;if(d.moved){t.updatedAt=now();saveTreeDeb(t);drawTree(t);}else{S.treeSel=d.mb.id;drawTree(t);drawTreeSide(t);}});
}
export function drawTreeSide(t){
  const side=$('#tside');if(!side)return;const mb=t.members.find(x=>x.id===S.treeSel);
  if(!mb){side.innerHTML=`<div class="muted" style="font-size:13px;line-height:1.6">Clique numa pessoa para ver e editar os laços.<br>Arraste para posicionar.<br>✨ <b>Organizar</b> arruma por gerações.</div><div class="muted" style="font-size:12px;margin-top:12px">${t.members.length} pessoa(s)</div>`;return;}
  const ent=mb.entityId?entById(mb.entityId):null,other=id=>t.members.find(x=>x.id===id);
  const chip=(oid,eid)=>`<span class="chip"><span class="mlink" data-tsel="${oid}">${esc(memberName(other(oid)))}</span> <button data-tedel="${eid}" title="desfazer laço">✕</button></span>`;
  const none='<span class="muted" style="font-size:12px">—</span>';
  const parents=t.edges.filter(e=>e.kind==='parent'&&e.b===mb.id).map(e=>chip(e.a,e.id)).join('')||none;
  const children=t.edges.filter(e=>e.kind==='parent'&&e.a===mb.id).map(e=>chip(e.b,e.id)).join('')||none;
  const partners=t.edges.filter(e=>e.kind==='partner'&&(e.a===mb.id||e.b===mb.id)).map(e=>chip(e.a===mb.id?e.b:e.a,e.id)).join('')||none;
  side.innerHTML=`
   <div class="field"><label>Nome</label><input id="tm_name" value="${esc(memberName(mb))}" ${ent?'disabled title="vem da ficha ligada"':''}></div>
   <div class="field"><label>Ficha de personagem</label><select id="tm_ent"><option value="">— nenhuma —</option>${S.entities.filter(e=>e.type==='character').sort(byTitle).map(e=>`<option value="${e.id}" ${mb.entityId===e.id?'selected':''}>${esc(e.title)}</option>`).join('')}</select>
     ${ent?'<button class="btn sm" id="tm_open" style="margin-top:6px">Abrir ficha →</button>':''}</div>
   <div class="field"><label>Nota curta</label><input id="tm_note" value="${esc(mb.note||'')}" placeholder="ex.: n. 312 – m. 360 · a Herdeira"></div>
   <div class="field"><label>Pais</label><div class="chips" data-rel>${parents}</div></div>
   <div class="field"><label>Parceiros</label><div class="chips" data-rel>${partners}</div></div>
   <div class="field"><label>Filhos</label><div class="chips" data-rel>${children}</div></div>
   <div class="field"><label>Adicionar laço</label><div class="toolbar"><button class="btn sm" data-tnew="parent">＋ pai/mãe</button><button class="btn sm" data-tnew="partner">＋ parceiro(a)</button><button class="btn sm" data-tnew="child">＋ filho(a)</button></div></div>
   <div class="rowend"><button class="btn danger sm" id="tm_del">Remover da árvore</button></div>`;
  const tn=$('#tm_name');
  if(!ent){tn.addEventListener('input',()=>{mb.name=tn.value;saveTreeDeb(t);});tn.addEventListener('change',()=>drawTree(t));}
  $('#tm_ent').addEventListener('change',async()=>{const v=$('#tm_ent').value||null;if(v&&t.members.some(x=>x.entityId===v&&x.id!==mb.id)){toast('Essa ficha já está nesta árvore.');drawTreeSide(t);return;}
    if(!v&&mb.entityId)mb.name=memberName(mb);mb.entityId=v;await put('trees',t);drawTree(t);drawTreeSide(t);});
  if($('#tm_open'))$('#tm_open').addEventListener('click',()=>{S.view='type:character';S.sel=mb.entityId;renderNav();renderMain();});
  $('#tm_note').addEventListener('change',async()=>{mb.note=$('#tm_note').value.trim();await put('trees',t);drawTree(t);});
  side.querySelectorAll('[data-rel]').forEach(box=>box.addEventListener('click',async e=>{
    const s=e.target.closest('[data-tsel]'),d=e.target.dataset?.tedel;
    if(s){S.treeSel=s.dataset.tsel;drawTree(t);drawTreeSide(t);}
    else if(d){t.edges=t.edges.filter(x=>x.id!==d);await put('trees',t);drawTree(t);drawTreeSide(t);}}));
  side.querySelectorAll('[data-tnew]').forEach(b=>b.addEventListener('click',()=>addPersonModal(t,mb,b.dataset.tnew)));
  $('#tm_del').addEventListener('click',async()=>{t.members=t.members.filter(x=>x.id!==mb.id);t.edges=t.edges.filter(e=>e.a!==mb.id&&e.b!==mb.id);S.treeSel=null;await put('trees',t);drawTree(t);drawTreeSide(t);});
}
export function addPersonModal(t,relTo,kind){
  const label={parent:'pai/mãe de',partner:'parceiro(a) de',child:'filho(a) de'}[kind]||'';
  const inTree=t.members.filter(x=>!relTo||x.id!==relTo.id);
  const chars=S.entities.filter(e=>e.type==='character'&&!t.members.some(mb=>mb.entityId===e.id)).sort(byTitle);
  modal(`<h3>${relTo?`Adicionar ${label} ${esc(memberName(relTo))}`:'Adicionar pessoa'}</h3>
   <div class="field"><label>Quem</label><select id="ap_who"><option value="new">✨ pessoa nova (digitar nome)</option>
     ${chars.length?`<optgroup label="Fichas de personagem">${chars.map(e=>`<option value="ent:${e.id}">🧑 ${esc(e.title)}</option>`).join('')}</optgroup>`:''}
     ${relTo&&inTree.length?`<optgroup label="Já está na árvore">${inTree.map(x=>`<option value="mb:${x.id}">🌳 ${esc(memberName(x))}</option>`).join('')}</optgroup>`:''}</select></div>
   <div class="field" id="ap_nf"><label>Nome</label><input id="ap_name" placeholder="ex.: Aldric Voss"></div>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Adicionar</button></div>`);
  const sync=()=>{$('#ap_nf').style.display=$('#ap_who').value==='new'?'':'none';};sync();$('#ap_who').addEventListener('change',sync);
  $('#ap_name').focus();$('#mc').addEventListener('click',closeModal);
  const go=async()=>{
    const v=$('#ap_who').value;let target=null,isNew=false;
    if(v.startsWith('mb:'))target=t.members.find(x=>x.id===v.slice(3));
    else{const ent=v.startsWith('ent:')?entById(v.slice(4)):null,name=ent?ent.title:$('#ap_name').value.trim();if(!name)return toast('Digite um nome.');
      target={id:uid(),entityId:ent?ent.id:null,name,x:40+t.members.length*24,y:40,note:''};isNew=true;}
    if(relTo){
      if(target.id===relTo.id)return toast('Escolha outra pessoa.');
      const pa=kind==='child'?relTo.id:target.id,ch=kind==='child'?target.id:relTo.id;
      if(kind!=='partner'&&!isNew&&isDesc(t,ch,pa))return toast('Laço impossível: isso faria alguém ser ancestral de si mesmo.');
      const dup=kind==='partner'?t.edges.some(e=>e.kind==='partner'&&((e.a===target.id&&e.b===relTo.id)||(e.a===relTo.id&&e.b===target.id)))
        :t.edges.some(e=>e.kind==='parent'&&e.a===pa&&e.b===ch);
      if(dup)return toast('Esse laço já existe.');
      if(isNew){
        if(kind==='partner'){target.x=relTo.x+TW+50;target.y=relTo.y;}
        else if(kind==='child'){const n=t.edges.filter(e=>e.kind==='parent'&&e.a===relTo.id).length;target.x=relTo.x+n*(TW+30);target.y=relTo.y+130;}
        else{const n=t.edges.filter(e=>e.kind==='parent'&&e.b===relTo.id).length;target.x=relTo.x+n*(TW+30);target.y=relTo.y-130;
          if(target.y<20){t.members.forEach(mm=>mm.y+=130);target.y+=130;}}
      }
      t.edges.push(kind==='partner'?{id:uid(),kind:'partner',a:relTo.id,b:target.id}:{id:uid(),kind:'parent',a:pa,b:ch});
    }
    if(isNew)t.members.push(target);
    t.updatedAt=now();await put('trees',t);S.treeSel=target.id;closeModal();drawTree(t);drawTreeSide(t);renderNav();
  };
  $('#mo').addEventListener('click',go);$('#ap_name').addEventListener('keydown',e=>{if(e.key==='Enter')go();});
}

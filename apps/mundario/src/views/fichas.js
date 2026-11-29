import { TYPES, TYPE_KEYS, ic } from '../config.js';
import { del, put } from '../db.js';
import { md } from '../markdown.js';
import { S, V, curProject, entById } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, fmtDate, modal, now, shrinkImage, toast, uid } from '../util.js';
import { maybeEntSnap, openEntHistory } from './fichas-historico.js';
import { exportToLich, importLichFiles } from '../app/lich-ui.js';
import { bindSheet, entityDatalist, sheetHTML } from './ficha.js';


/* ---- type list + editor ---- */
export function cardHTML(e){
  return `<div class="card" data-id="${e.id}" style="--tc:${TYPES[e.type].color}">
    ${e.img?`<img class="cthumb" src="${esc(e.img)}" alt="">`:''}<h3 class="ctitle">${ic(TYPES[e.type].svg,16)}<span>${esc(e.title||'(sem título)')}</span>${e.pub?' <span class="eye" title="os jogadores veem">👁</span>':''}</h3>
    <div class="sm">${esc(e.summary||'—')}</div>
    <div class="row">${(e.tags||[]).slice(0,4).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>
  </div>`;
}
export function bindCards(m){m.querySelectorAll('.card[data-id]').forEach(c=>c.addEventListener('click',()=>{const e=entById(c.dataset.id);S.view='type:'+e.type;S.sel=e.id;renderNav();renderMain();}));}
export function renderType(m,type){
  const t=TYPES[type];
  let list=S.entities.filter(e=>e.type===type);
  if(S.tagFilter)list=list.filter(e=>(e.tags||[]).includes(S.tagFilter));
  list.sort((a,b)=>a.title.localeCompare(b.title));
  let bar='',listHTML='';
  if(type==='character'){
    if(S.groupFilter&&!S.groups.find(g=>g.id===S.groupFilter))S.groupFilter=null;
    if(S.groupFilter){const g=S.groups.find(x=>x.id===S.groupFilter);list=list.filter(e=>g.memberIds.includes(e.id));}
    bar=`<div class="lblbar" id="fbar">${S.groups.map(g=>`<span class="lchip ${S.groupFilter===g.id?'on':''}" data-gf="${g.id}" style="--lc:${g.color}">${esc(g.name)} · ${g.memberIds.filter(id=>entById(id)).length}</span>`).join('')}
      ${S.groupFilter?'<span class="lchip clear" data-gf="">✕ todos</span>':''}<button class="btn sm ghost" id="mgroups">👥 ${S.groups.length?'Gerenciar grupos':'Criar grupos'}</button></div>`;
  }
  if(type==='lore'){
    const cats=wikiCats();
    if(S.loreCat&&S.loreCat!=='__none'&&!cats.find(c=>c.id===S.loreCat))S.loreCat=null;
    const inCat=(e,id)=>id==='__none'?!cats.find(c=>c.id===e.category):e.category===id;
    const all=list;
    if(S.loreCat)list=list.filter(e=>inCat(e,S.loreCat));
    const noneN=all.filter(e=>inCat(e,'__none')).length;
    bar=`<div class="lblbar" id="fbar">${cats.map(c=>{const n=all.filter(e=>e.category===c.id).length;return`<span class="lchip ${S.loreCat===c.id?'on':''}" data-cf="${c.id}" style="--lc:var(--info)">${c.icon} ${esc(c.name)}${n?' · '+n:''}</span>`;}).join('')}
      ${noneN?`<span class="lchip ${S.loreCat==='__none'?'on':''}" data-cf="__none" style="--lc:var(--mut)">sem categoria · ${noneN}</span>`:''}
      ${S.loreCat?'<span class="lchip clear" data-cf="">✕ todas</span>':''}<button class="btn sm ghost" id="mcats">🗂️ Categorias</button></div>`;
    if(!S.loreCat&&list.length){ // agrupa por categoria
      const groupsHTML=[...cats.map(c=>({c,items:list.filter(e=>e.category===c.id)})),{c:{icon:'📄',name:'Sem categoria'},items:list.filter(e=>inCat(e,'__none'))}]
        .filter(g=>g.items.length).map(g=>`<div class="lhead">${g.c.icon} ${esc(g.c.name)}</div>${g.items.map(litem).join('')}`).join('');
      listHTML=groupsHTML;
    }
  }
  if(!listHTML)listHTML=list.length?list.map(e=>litem(e)).join(''):'<div class="empty" style="padding:24px">Nada aqui ainda.</div>';
  const gal=!!(S.gallery&&S.gallery[type]);
  m.innerHTML=`
   <div class="viewhead"><h1>${t.icon} ${t.label}</h1>
     <div class="seg" role="group" aria-label="Modo de ver"><button class="${gal?'':'on'}" data-vm="list" aria-pressed="${!gal}">☰ Lista</button><button class="${gal?'on':''}" data-vm="grid" aria-pressed="${gal}">▦ Galeria</button></div>
     <span class="grow"></span>
     ${S.tagFilter?`<span class="pill">tag: ${esc(S.tagFilter)} <button class="btn sm ghost" id="cleartag">✕</button></span>`:''}
     ${type==='character'?'<button class="btn" id="lichimp" title="Importar fichas exportadas do LICH (Baixar Backup)">⬆ Ficha do LICH</button><input type="file" id="lichfile" accept=".json,application/json" multiple hidden>':''}
     <button class="btn primary" id="newbtn">+ Novo ${t.one}</button></div>
   ${bar}
   ${gal?`<div class="gallery">${list.length?list.map(e=>`<button type="button" class="gcard" data-gid="${e.id}" style="--tc:${TYPES[e.type].color}">${e.img?`<img src="${esc(e.img)}" alt="">`:`<span class="gph">${TYPES[e.type].icon}</span>`}<span class="gt">${e.pub?'👁 ':''}${esc(e.title||'(sem título)')}</span>${e.summary?`<span class="gs">${esc(e.summary)}</span>`:''}${(e.tags||[]).length?`<span class="gtags">${e.tags.slice(0,3).map(x=>`<i>${esc(x)}</i>`).join('')}</span>`:''}</button>`).join(''):'<div class="empty">Nada aqui ainda.</div>'}</div>`:`<div class="split">
     <div class="list" id="list">${listHTML}</div>
     <div class="editor" id="editor"></div>
   </div>`}`;
  m.querySelectorAll('[data-vm]').forEach(b=>b.addEventListener('click',()=>{S.gallery=S.gallery||{};S.gallery[type]=b.dataset.vm==='grid';renderMain();}));
  m.querySelectorAll('[data-gid]').forEach(b=>b.addEventListener('click',()=>{S.gallery[type]=false;S.sel=b.dataset.gid;renderMain();}));
  $('#newbtn').addEventListener('click',async()=>{if(S.gallery)S.gallery[type]=false;await createEntity(type);
    const e=entById(S.sel);if(!e)return;
    if(type==='lore'&&S.loreCat&&S.loreCat!=='__none'){e.category=S.loreCat;await put('entities',e);renderMain();}
    if(type==='character'&&S.groupFilter){const g=S.groups.find(x=>x.id===S.groupFilter);if(g&&!g.memberIds.includes(e.id)){g.memberIds.push(e.id);await put('groups',g);renderMain();}}});
  if($('#lichimp')){$('#lichimp').addEventListener('click',()=>$('#lichfile').click());$('#lichfile').addEventListener('change',ev=>importLichFiles(ev.target.files,()=>{renderNav();renderMain();}));}
  if($('#cleartag'))$('#cleartag').addEventListener('click',()=>{S.tagFilter=null;renderMain();});
  const fb=$('#fbar');
  if(fb)fb.addEventListener('click',e=>{
    const g=e.target.closest('[data-gf]'),c=e.target.closest('[data-cf]');
    if(g){S.groupFilter=g.dataset.gf&&S.groupFilter!==g.dataset.gf?g.dataset.gf:null;renderMain();}
    else if(c){S.loreCat=c.dataset.cf&&S.loreCat!==c.dataset.cf?c.dataset.cf:null;renderMain();}
    else if(e.target.closest('#mgroups'))manageGroups();
    else if(e.target.closest('#mcats'))manageCats();
  });
  if(gal)return;
  m.querySelectorAll('.litem').forEach(li=>li.addEventListener('click',()=>{S.sel=li.dataset.id;highlightList();openEditor(entById(S.sel));}));
  if(S.sel&&entById(S.sel)&&entById(S.sel).type===type){highlightList();openEditor(entById(S.sel));}
  else{$('#editor').innerHTML='<div class="empty"><div class="big">'+t.icon+'</div>Selecione à esquerda ou crie um novo.</div>';}
}
export function litem(e){const sub=listSub(e);return `<div class="litem t-${e.type} ${e.id===S.sel?'active':''}" data-id="${e.id}" style="--tc:${TYPES[e.type].color}">${e.img?`<img class="lav" src="${esc(e.img)}" alt="">`:`<span class="lav" aria-hidden="true">${esc((e.title||'?').trim()[0]||'?')}</span>`}<div class="t">${e.pub?'<span class="eye" title="os jogadores veem">👁</span> ':''}${esc(e.title||'(sem título)')}</div><div class="s">${esc(sub)}</div></div>`;}
const fv=(e,...ks)=>{for(const k of ks){const f=(e.fields||[]).find(x=>(x.k||'').toLowerCase()===k);if(f&&String(f.v).trim()&&!f.s)return f.v;}return'';};
export function listSub(e){
  if(e.type==='character')return [fv(e,'papel'),fv(e,'jogador')?'jogador: '+fv(e,'jogador'):''].filter(Boolean).join(' · ')||e.summary||'';
  if(e.type==='location')return [fv(e,'tipo de lugar'),fv(e,'fica em')].filter(Boolean).join(' · ')||e.summary||'';
  if(e.type==='faction')return [fv(e,'tipo de grupo'),fv(e,'líder')].filter(Boolean).join(' · ')||e.summary||'';
  if(e.type==='item')return [fv(e,'tipo de item'),fv(e,'grau')].filter(Boolean).join(' · ')||e.summary||'';
  return e.summary||'';}
export function highlightList(){document.querySelectorAll('#list .litem').forEach(li=>li.classList.toggle('active',li.dataset.id===S.sel));}
export function openEditor(e){
  if(e&&S.formFor!==e.id){
    if(V.openEntId&&V.openEntId!==e.id){const prev=entById(V.openEntId);if(prev)maybeEntSnap(prev,false);}V.openEntId=e.id;
    const ed=$('#editor');ed.classList.add('sheetmode');ed.innerHTML=sheetHTML(e)+entityDatalist();
    bindSheet(ed,e,{rerender:()=>{const li=document.querySelector(`#list .litem[data-id="${e.id}"]`);if(li){li.querySelector('.t').lastChild.textContent=e.title||'(sem título)';}openEditor(e);},
      openForm:()=>{S.formFor=e.id;openEditor(e);},openHist:()=>openEntHistory(e),toLich:()=>exportToLich(e)});
    return;}
  return openForm(e);
}
export function openForm(e){
  if(!e){$('#editor').innerHTML='';return;}
  if(V.openEntId&&V.openEntId!==e.id){const prev=entById(V.openEntId);if(prev)maybeEntSnap(prev,false);}
  V.openEntId=e.id;$('#editor').classList.remove('sheetmode');
  const others=S.entities.filter(x=>x.id!==e.id).sort((a,b)=>a.title.localeCompare(b.title));
  const outLinks=S.links.filter(l=>l.fromId===e.id);
  const inLinks=S.links.filter(l=>l.toId===e.id);
  $('#editor').innerHTML=`<div class="formbar"><button class="btn sm" id="backsheet">← Voltar para a ficha</button><span class="muted">Formulário completo: tipo, tags, grupos, campos, modelos e conexões.</span></div>
   <div class="enthead">
     <button class="portrait ${e.img?'has':''}" id="f_img" title="Retrato: clique para escolher, ou cole/arraste uma imagem">${e.img?`<img src="${esc(e.img)}" alt="">`:'<span>🖼️<br>retrato</span>'}</button>
     <input type="file" id="f_imgfile" accept="image/*" hidden>
     <div class="grow"><div class="field"><label>Nome</label><input id="f_title" value="${esc(e.title)}"></div>
       <div class="inline" style="gap:8px;flex-wrap:wrap"><label class="pubchk ${e.pub?'on':''}" title="Os jogadores veem esta ficha no link do mundo"><input type="checkbox" id="f_pub" ${e.pub?'checked':''}> 👁 Jogadores veem</label>
       ${e.img?'<button class="btn sm ghost" id="f_imgdel">Tirar retrato</button>':''}</div></div>
   </div>
   <div class="two">
     <div class="field"><label>Tipo</label><select id="f_type">${TYPE_KEYS.map(k=>`<option value="${k}" ${k===e.type?'selected':''}>${TYPES[k].icon} ${TYPES[k].one}</option>`).join('')}</select></div>
     <div class="field"><label>Tags (vírgula)</label><input id="f_tags" value="${esc((e.tags||[]).join(', '))}"></div>
   </div>
   ${e.type==='lore'?`<div class="field"><label>Categoria da wiki</label><select id="f_cat"><option value="">— sem categoria —</option>${wikiCats().map(c=>`<option value="${c.id}" ${e.category===c.id?'selected':''}>${c.icon} ${esc(c.name)}</option>`).join('')}</select></div>`:''}
   ${e.type==='character'?`<div class="field"><label>Grupos</label>
     <div class="chips" id="f_groups">${S.groups.filter(g=>g.memberIds.includes(e.id)).map(g=>`<span class="chip" style="border-color:${g.color}"><i class="ldot" style="background:${g.color}"></i>${esc(g.name)} <button data-gout="${g.id}" title="tirar do grupo">✕</button></span>`).join('')||'<span class="muted" style="font-size:12px">Em nenhum grupo.</span>'}</div>
     <select id="f_gadd" style="width:auto;margin-top:6px"><option value="">+ pôr num grupo…</option>${S.groups.filter(g=>!g.memberIds.includes(e.id)).map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}<option value="__new">✨ novo grupo…</option></select></div>`:''}
   <div class="field"><label>Resumo</label><input id="f_summary" value="${esc(e.summary||'')}" placeholder="Uma linha…"></div>
   <div class="field"><label>Descrição — aceita **negrito**, *itálico*, listas, [[links]] e %%segredo do Mestre%%</label>
     <div class="toolbar"><button class="btn sm ghost" id="togglePrev">👁️ Pré-visualizar</button></div>
     <textarea id="f_body" style="min-height:180px">${esc(e.body||'')}</textarea>
     <div class="preview" id="prev" style="display:none;margin-top:8px"></div>
   </div>
   <div class="field"><label>Campos personalizados</label><div id="kvwrap"></div>
     <div class="inline" style="flex-wrap:wrap"><button class="btn sm" id="addkv">+ campo</button>
       <select id="tplsel" style="width:auto"><option value="">📋 Aplicar modelo…</option>${tplsFor(e.type).map(t=>`<option value="${t.id}">${t.builtin?'':'★ '}${esc(t.name)} (${t.fields.length} campos)</option>`).join('')}</select>
       <button class="btn sm ghost" id="tplsave">💾 Salvar como modelo</button></div></div>
   <div class="field"><label>Conexões</label>
     <div class="chips" id="chips">${
       outLinks.map(l=>`<span class="chip" data-lid="${l.id}"><b>${esc(l.label||'→')}</b> ${esc(entById(l.toId)?.title||'?')} <button data-del-link="${l.id}">✕</button></span>`).join('')+
       inLinks.map(l=>`<span class="chip muted" title="recebida"><b>${esc(entById(l.fromId)?.title||'?')}</b> ${esc(l.label||'→')} ↩</span>`).join('')
     }</div>
     <div class="inline" style="margin-top:8px">
       <input id="l_label" placeholder="relação (ex.: aliado de)" style="max-width:180px">
       <select id="l_target"><option value="">— entidade —</option>${others.map(o=>`<option value="${o.id}">${TYPES[o.type].icon} ${esc(o.title)}</option>`).join('')}</select>
       <button class="btn sm" id="addlink">Ligar</button>
     </div>
   </div>
   <div class="field"><label>Menções — onde “${esc(e.title)}” aparece</label><div id="mentions"></div></div>
   <div class="rowend"><span class="muted grow" style="font-size:12px">Atualizado ${fmtDate(e.updatedAt)}</span>
     ${e.type==='character'?'<button class="btn" id="tolich" title="Baixa um .json para Personagens → Importar Ficha no LICH">⬇ Para o LICH</button>':''}<button class="btn" id="enthist">🕓 Histórico</button><button class="btn danger" id="delbtn">🗑️ Excluir</button></div>`;
  // custom fields
  const kvwrap=$('#kvwrap');
  function kvRow(k='',v='',sec=false){const d=document.createElement('div');d.className='kv kv3';if(sec)d.classList.add('sec');
    d.innerHTML=`<input placeholder="campo" value="${esc(k)}"><input placeholder="valor" value="${esc(v)}"><button class="btn sm ghost lockb" aria-pressed="${sec}" title="${sec?'Só o Mestre vê este campo':'Os jogadores veem este campo (se a ficha estiver liberada)'}">${sec?'🔒':'🔓'}</button><button class="btn sm ghost delb">✕</button>`;
    d.querySelector('.delb').addEventListener('click',()=>{d.remove();saveFields();});
    d.querySelector('.lockb').addEventListener('click',ev=>{const b=ev.currentTarget;const on=!d.classList.contains('sec');d.classList.toggle('sec',on);b.setAttribute('aria-pressed',on);b.textContent=on?'🔒':'🔓';b.title=on?'Só o Mestre vê este campo':'Os jogadores veem este campo (se a ficha estiver liberada)';saveFields();});
    d.querySelectorAll('input').forEach(i=>i.addEventListener('input',debounce(saveFields,400)));
    kvwrap.appendChild(d);}
  (e.fields||[]).forEach(f=>kvRow(f.k,f.v,f.s));
  $('#addkv').addEventListener('click',()=>kvRow());
  $('#tplsel').addEventListener('change',()=>{
    const t=tplsFor(e.type).find(x=>x.id===$('#tplsel').value);if(!t)return;
    const have=new Set((e.fields||[]).map(f=>(f.k||'').trim().toLowerCase()));
    const add=t.fields.filter(k=>!have.has(k.toLowerCase())).map(k=>({k,v:''}));
    e.fields=[...(e.fields||[]),...add];saveSel();openEditor(e);
    toast(add.length?`${add.length} campo(s) do modelo “${t.name}”.`:'Os campos desse modelo já estão na ficha.');
  });
  $('#tplsave').addEventListener('click',()=>saveTemplateModal(e));
  renderMentions(e);
  $('#backsheet').addEventListener('click',()=>{S.formFor=null;openEditor(e);});
  const setImg=async file=>{if(!file||!/^image\//.test(file.type))return;try{e.img=await shrinkImage(file);await saveSel();openEditor(e);const li=document.querySelector(`#list .litem[data-id="${e.id}"]`);if(li)renderMain();}catch{toast('Não consegui ler essa imagem.');}};
  $('#f_img').addEventListener('click',()=>$('#f_imgfile').click());
  $('#f_imgfile').addEventListener('change',ev=>setImg(ev.target.files[0]));
  $('#f_img').addEventListener('dragover',ev=>{ev.preventDefault();});
  $('#f_img').addEventListener('drop',ev=>{ev.preventDefault();setImg(ev.dataTransfer.files[0]);});
  $('#editor').onpaste=ev=>{if(ev.target.closest&&ev.target.closest('input,textarea'))return;const f=[...(ev.clipboardData?.items||[])].find(i=>i.kind==='file');if(f){ev.preventDefault();setImg(f.getAsFile());}};
  if($('#f_imgdel'))$('#f_imgdel').addEventListener('click',async()=>{delete e.img;await saveSel();renderMain();});
  $('#f_pub').addEventListener('change',async()=>{e.pub=$('#f_pub').checked;if(e.pub)e.pubAt=now();await saveSel();renderMain();toast(e.pub?'Os jogadores passam a ver “'+(e.title||'esta ficha')+'”.':'Ficha escondida dos jogadores.');});
  if($('#f_cat'))$('#f_cat').addEventListener('change',async()=>{e.category=$('#f_cat').value;await saveSel();renderMain();});
  if($('#f_gadd'))$('#f_gadd').addEventListener('change',async()=>{
    const v=$('#f_gadd').value;if(!v)return;
    if(v==='__new'){newGroupModal(e.id);return;}
    const g=S.groups.find(x=>x.id===v);if(g&&!g.memberIds.includes(e.id)){g.memberIds.push(e.id);await put('groups',g);}renderMain();});
  if($('#f_groups'))$('#f_groups').addEventListener('click',async ev=>{const id=ev.target.dataset?.gout;if(!id)return;
    const g=S.groups.find(x=>x.id===id);if(g){g.memberIds=g.memberIds.filter(x=>x!==e.id);await put('groups',g);}renderMain();});
  function saveFields(){e.fields=[...kvwrap.querySelectorAll('.kv')].map(r=>{const[a,b]=r.querySelectorAll('input');const f={k:a.value,v:b.value};if(r.classList.contains('sec'))f.s=true;return f;}).filter(f=>f.k||f.v);saveSel();}
  // core fields
  const save=debounce(saveSel,350);
  $('#f_title').addEventListener('input',()=>{e.title=$('#f_title').value;const li=document.querySelector(`#list .litem[data-id="${e.id}"] .t`);if(li)li.textContent=e.title||'(sem título)';save();});
  $('#f_summary').addEventListener('input',()=>{e.summary=$('#f_summary').value;const li=document.querySelector(`#list .litem[data-id="${e.id}"] .s`);if(li)li.textContent=e.summary||'';save();});
  $('#f_tags').addEventListener('input',()=>{e.tags=$('#f_tags').value.split(',').map(s=>s.trim()).filter(Boolean);save();});
  $('#f_body').addEventListener('input',()=>{e.body=$('#f_body').value;if($('#prev').style.display!=='none')$('#prev').innerHTML=md(e.body);save();});
  $('#f_type').addEventListener('change',async()=>{e.type=$('#f_type').value;await saveSel();S.view='type:'+e.type;renderNav();renderMain();});
  $('#togglePrev').addEventListener('click',()=>{const p=$('#prev');const show=p.style.display==='none';p.style.display=show?'block':'none';if(show)p.innerHTML=md($('#f_body').value);});
  $('#delbtn').addEventListener('click',()=>confirmDeleteEntity(e));
  $('#enthist').addEventListener('click',()=>openEntHistory(e));
  if($('#tolich'))$('#tolich').addEventListener('click',()=>exportToLich(e));
  $('#addlink').addEventListener('click',async()=>{const t=$('#l_target').value;if(!t)return toast('Escolha a entidade.');
    const l={id:uid(),projectId:S.projectId,fromId:e.id,toId:t,label:$('#l_label').value.trim()};S.links.push(l);await put('links',l);openEditor(e);});
  $('#chips').addEventListener('click',async ev=>{const id=ev.target.dataset?.delLink;if(id){S.links=S.links.filter(l=>l.id!==id);await del('links',id);openEditor(e);}});
}
export async function saveSel(){const e=entById(S.sel);if(!e)return;e.updatedAt=now();await put('entities',e);}

/* ---- categorias da wiki (ficam no projeto) ---- */
export const DEFAULT_CATS=[{id:'historia',name:'História',icon:'📜'},{id:'religiao',name:'Religião',icon:'🕯️'},{id:'magia',name:'Magia',icon:'✨'},{id:'geografia',name:'Geografia',icon:'⛰️'},
  {id:'cultura',name:'Cultura',icon:'🎭'},{id:'politica',name:'Política',icon:'👑'},{id:'criaturas',name:'Criaturas',icon:'🐉'},{id:'tecnologia',name:'Tecnologia',icon:'⚙️'}];
export function wikiCats(){const p=curProject();return p&&p.wikiCats?p.wikiCats:DEFAULT_CATS;}
export function manageCats(){
  const p=curProject();if(!p.wikiCats)p.wikiCats=DEFAULT_CATS.map(c=>({...c}));
  const draw=()=>{
    modal(`<h3>🗂️ Categorias da wiki</h3><p class="muted" style="font-size:12px">Organizam as notas de Lore & Wiki. Apagar uma categoria não apaga as notas — elas ficam “sem categoria”.</p>
     <div style="max-height:46vh;overflow:auto">${p.wikiCats.map(c=>`<div class="kv" style="grid-template-columns:58px 1fr auto" data-cid="${c.id}"><input value="${esc(c.icon)}" data-ci maxlength="4" style="text-align:center"><input value="${esc(c.name)}" data-cn><button class="btn sm ghost" data-cdel title="apagar">✕</button></div>`).join('')}</div>
     <div class="kv" style="grid-template-columns:58px 1fr auto;margin-top:8px"><input id="ncicon" value="📁" maxlength="4" style="text-align:center"><input id="ncname" placeholder="Nova categoria…"><button class="btn sm" id="ncadd">Adicionar</button></div>
     <div class="rowend"><button class="btn primary" id="mc">Pronto</button></div>`);
    const commit=async()=>{p.updatedAt=now();await put('projects',p);renderMain();};
    $('#modal').querySelectorAll('[data-cid]').forEach(row=>{const c=p.wikiCats.find(x=>x.id===row.dataset.cid);
      row.querySelector('[data-ci]').addEventListener('change',ev=>{c.icon=ev.target.value.trim()||'📁';commit();});
      row.querySelector('[data-cn]').addEventListener('change',ev=>{c.name=ev.target.value.trim()||c.name;commit();});
      row.querySelector('[data-cdel]').addEventListener('click',async()=>{p.wikiCats=p.wikiCats.filter(x=>x.id!==c.id);await commit();draw();});});
    const add=async()=>{const n=$('#ncname').value.trim();if(!n)return;p.wikiCats.push({id:uid(),name:n,icon:$('#ncicon').value.trim()||'📁'});await commit();draw();$('#ncname').focus();};
    $('#ncadd').addEventListener('click',add);$('#ncname').addEventListener('keydown',ev=>{if(ev.key==='Enter')add();});
    $('#mc').addEventListener('click',()=>{closeModal();renderMain();});
  };draw();
}
/* ---- grupos de personagens ---- */
export const GCOLORS=['#8b5cf6','#ef4444','#10b981','#f59e0b','#3b82f6','#ec4899','#14b8a6','#a3a3a3'];
export function manageGroups(){
  const draw=()=>{
    modal(`<h3>👥 Grupos de personagens</h3><p class="muted" style="font-size:12px">Ex.: “A Companhia”, “Casa Voss”, “Conselho dos Sete”. Um personagem pode estar em vários grupos.</p>
     <div style="max-height:46vh;overflow:auto">${S.groups.map(g=>`<div class="kv" style="grid-template-columns:46px 1fr auto auto" data-gid="${g.id}"><input type="color" value="${g.color}" data-gc style="padding:2px;height:36px"><input value="${esc(g.name)}" data-gn><span class="muted" style="font-size:12px;align-self:center">${g.memberIds.filter(id=>entById(id)).length} membro(s)</span><button class="btn sm ghost" data-gdel title="apagar grupo">✕</button></div>`).join('')||'<p class="muted">Nenhum grupo ainda.</p>'}</div>
     <div class="kv" style="grid-template-columns:1fr auto;margin-top:8px"><input id="ngname" placeholder="Nome do novo grupo…"><button class="btn sm" id="ngadd">Criar</button></div>
     <div class="rowend"><button class="btn primary" id="mc">Pronto</button></div>`);
    $('#modal').querySelectorAll('[data-gid]').forEach(row=>{const g=S.groups.find(x=>x.id===row.dataset.gid);
      row.querySelector('[data-gc]').addEventListener('change',async ev=>{g.color=ev.target.value;await put('groups',g);renderMain();});
      row.querySelector('[data-gn]').addEventListener('change',async ev=>{g.name=ev.target.value.trim()||g.name;await put('groups',g);renderMain();});
      row.querySelector('[data-gdel]').addEventListener('click',async()=>{S.groups=S.groups.filter(x=>x.id!==g.id);await del('groups',g.id);renderMain();draw();});});
    const add=async()=>{const n=$('#ngname').value.trim();if(!n)return;const g={id:uid(),projectId:S.projectId,name:n,color:GCOLORS[S.groups.length%GCOLORS.length],memberIds:[],createdAt:now()};S.groups.push(g);await put('groups',g);renderMain();draw();$('#ngname').focus();};
    $('#ngadd').addEventListener('click',add);$('#ngname').addEventListener('keydown',ev=>{if(ev.key==='Enter')add();});
    $('#mc').addEventListener('click',()=>{closeModal();renderMain();});
  };draw();
}
export function newGroupModal(entityId){
  modal(`<h3>✨ Novo grupo</h3><div class="field"><input id="ngn" placeholder="ex.: A Companhia"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar e incluir</button></div>`);
  $('#ngn').focus();$('#mc').addEventListener('click',()=>{closeModal();renderMain();});
  const go=async()=>{const n=$('#ngn').value.trim();if(!n)return;const g={id:uid(),projectId:S.projectId,name:n,color:GCOLORS[S.groups.length%GCOLORS.length],memberIds:entityId?[entityId]:[],createdAt:now()};S.groups.push(g);await put('groups',g);closeModal();renderMain();};
  $('#mo').addEventListener('click',go);$('#ngn').addEventListener('keydown',ev=>{if(ev.key==='Enter')go();});
}

/* ---- modelos de ficha: prontos (fixos) + os do usuário (tabela templates) ---- */
export const BUILTIN_TPL={
  character:[{id:'b-char',name:'Ficha completa',fields:['Nome completo','Idade','Aparência','Personalidade','Desejo','Medo','Segredo','Ferida do passado','Arco']},
             {id:'b-char-rpg',name:'Ficha de RPG',fields:['Raça','Classe','Nível','Atributos','Perícias','Equipamento','Alinhamento']}],
  location:[{id:'b-loc',name:'Lugar',fields:['Região','Clima','População','Governo','Economia','Pontos de interesse','Perigos','Atmosfera']}],
  faction:[{id:'b-fac',name:'Facção',fields:['Líder','Objetivo','Métodos','Recursos','Aliados','Inimigos','Símbolo','Lema']}],
  item:[{id:'b-item',name:'Artefato',fields:['Origem','Aparência','Poder','Custo de uso','Dono atual','Paradeiro']}],
  lore:[{id:'b-lore',name:'Verbete',fields:['Período','Fontes','O que se conta','O que é verdade']},
        {id:'b-mag',name:'Sistema de magia',fields:['Fonte do poder','Quem pode usar','Custo','Limites','Consequências']}],
};
export function tplsFor(type){return[...(BUILTIN_TPL[type]||[]).map(t=>({...t,builtin:true})),...S.templates.filter(t=>t.type===type)];}
export function saveTemplateModal(e){
  const keys=[...new Set((e.fields||[]).map(f=>(f.k||'').trim()).filter(Boolean))];
  const mine=S.templates.filter(t=>t.type===e.type),one=TYPES[e.type].one.toLowerCase();
  modal(`<h3>💾 Salvar como modelo</h3>
    ${keys.length?`<p class="muted">Guarda os <b>nomes</b> dos ${keys.length} campo(s) desta ficha — sem os valores — como modelo de ${one}: ${keys.map(esc).join(', ')}.</p>
    <div class="field"><label>Nome do modelo</label><input id="tpname" placeholder="ex.: Vilão, Cidade portuária…"></div>`
    :'<p class="muted">Esta ficha ainda não tem campos personalizados. Adicione alguns e volte aqui.</p>'}
    ${mine.length?`<div class="field"><label>Seus modelos de ${one}</label>${mine.map(t=>`<div class="vrow" style="margin-bottom:6px"><span>★ ${esc(t.name)} <span class="muted" style="font-size:12px">(${t.fields.length} campos)</span></span><span class="grow"></span><button class="btn sm ghost" data-tdel="${t.id}">✕ apagar</button></div>`).join('')}</div>`:''}
    <div class="rowend"><button class="btn ghost" id="mc">Fechar</button>${keys.length?'<button class="btn primary" id="mo">Salvar modelo</button>':''}</div>`);
  $('#mc').addEventListener('click',closeModal);
  if(keys.length){$('#tpname').focus();$('#mo').addEventListener('click',async()=>{
    const name=$('#tpname').value.trim();if(!name)return toast('Dê um nome ao modelo.');
    let t=S.templates.find(x=>x.type===e.type&&x.name.toLowerCase()===name.toLowerCase());
    if(t)t.fields=keys;else{t={id:uid(),type:e.type,name,fields:keys,createdAt:now()};S.templates.push(t);}
    await put('templates',t);closeModal();openEditor(e);toast('Modelo “'+name+'” salvo.');});}
  $('#modal').querySelectorAll('[data-tdel]').forEach(b=>b.addEventListener('click',async()=>{
    await del('templates',b.dataset.tdel);S.templates=S.templates.filter(x=>x.id!==b.dataset.tdel);openEditor(e);saveTemplateModal(e);}));
}

/* ---- menções: quem linka esta ficha, em que cenas o nome aparece, POV, eventos ---- */
export const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function mentionsOf(e){
  const t=(e.title||'').trim(),out={linked:[],scenes:[],pov:[],events:[]};
  if(t.length>=2){
    const wl=new RegExp('\\[\\[\\s*'+reEsc(t)+'\\s*(\\|[^\\]]*)?\\]\\]','i');
    out.linked=S.entities.filter(x=>x.id!==e.id&&wl.test(x.body||''));
    const word=new RegExp('(?<![\\p{L}\\p{N}])'+reEsc(t)+'(?![\\p{L}\\p{N}])','giu');
    S.docnodes.filter(n=>n.kind==='scene').forEach(s=>{const c=((s.body||'').match(word)||[]).length;if(c)out.scenes.push({s,c});});
    out.scenes.sort((a,b)=>b.c-a.c);
  }
  if(e.type==='character')out.pov=S.docnodes.filter(n=>n.kind==='scene'&&n.povId===e.id);
  out.events=S.events.filter(ev=>(ev.entityIds||[]).includes(e.id));
  return out;
}
export function scenePath(s){const ms=S.manuscripts.find(m=>m.id===s.manuscriptId);const ch=s.parentId?S.docnodes.find(n=>n.id===s.parentId):null;return[ms?ms.title:'?',ch?ch.title:null,s.title||'(sem título)'].filter(Boolean).join(' › ');}
export function renderMentions(e){
  const box=$('#mentions');if(!box)return;const m=mentionsOf(e);
  if(!(m.linked.length+m.scenes.length+m.pov.length+m.events.length)){
    box.innerHTML=`<div class="muted" style="font-size:12px">Ainda não aparece em lugar nenhum. Escreva <code>[[${esc(e.title)}]]</code> em outra ficha, ou use o nome numa cena.</div>`;return;}
  let h='';
  if(m.linked.length)h+=`<div class="mgroup"><div class="mh">🔗 Linkado por</div><div class="chips">${m.linked.map(x=>`<span class="chip mlink" data-goent="${x.id}">${TYPES[x.type].icon} ${esc(x.title)}</span>`).join('')}</div></div>`;
  if(m.scenes.length)h+=`<div class="mgroup"><div class="mh">✍️ Aparece em ${m.scenes.length} cena(s)</div>${m.scenes.slice(0,12).map(({s,c})=>`<div class="mrow" data-goscene="${s.id}" data-mention="1"><span>${esc(scenePath(s))}</span><span class="muted">${c}×</span></div>`).join('')}${m.scenes.length>12?`<div class="muted" style="font-size:12px">e mais ${m.scenes.length-12}…</div>`:''}</div>`;
  if(m.pov.length)h+=`<div class="mgroup"><div class="mh">👁️ Ponto de vista em</div>${m.pov.map(s=>`<div class="mrow" data-goscene="${s.id}"><span>${esc(scenePath(s))}</span></div>`).join('')}</div>`;
  if(m.events.length)h+=`<div class="mgroup"><div class="mh">🕰️ Na linha do tempo</div><div class="chips">${m.events.map(ev=>`<span class="chip mlink" data-goevent="${ev.id}">${esc(ev.when?ev.when+' · ':'')}${esc(ev.title)}</span>`).join('')}</div></div>`;
  box.innerHTML=h;
  box.onclick=ev=>{const a=ev.target.closest('[data-goent],[data-goscene],[data-goevent]');if(!a)return;
    if(a.dataset.goent){const x=entById(a.dataset.goent);S.view='type:'+x.type;S.sel=x.id;}
    else if(a.dataset.goscene){const s=S.docnodes.find(n=>n.id===a.dataset.goscene);S.view='manuscripts';S.manuscriptId=s.manuscriptId;S.selNode=s.id;S.msQuery=a.dataset.mention?e.title:'';S.msLabel='';}
    else{S.view='timeline';S.selEvent=a.dataset.goevent;}
    renderNav();renderMain();};
}
export async function createEntity(type,title){
  const e={id:uid(),projectId:S.projectId,type,title:title||('Novo '+TYPES[type].one),summary:'',body:'',tags:[],fields:[],createdAt:now(),updatedAt:now()};
  S.entities.unshift(e);await put('entities',e);S.view='type:'+type;S.sel=e.id;renderNav();renderMain();
  if(title)toast('“'+title+'” criado.');
  else setTimeout(()=>{const i=$('#f_title');if(i){i.focus();i.select();}},30);
}
export function confirmDeleteEntity(e){
  modal(`<h3>Excluir “${esc(e.title)}”?</h3><p class="muted">As conexões ligadas a ele também serão removidas. Não dá pra desfazer.</p>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Excluir</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{
    S.entities=S.entities.filter(x=>x.id!==e.id);await del('entities',e.id);
    const rm=S.links.filter(l=>l.fromId===e.id||l.toId===e.id);for(const l of rm)await del('links',l.id);
    S.links=S.links.filter(l=>l.fromId!==e.id&&l.toId!==e.id);
    for(const g of S.groups)if(g.memberIds.includes(e.id)){g.memberIds=g.memberIds.filter(x=>x!==e.id);await put('groups',g);}
    for(const v of S.snapshots.filter(x=>x.entityId===e.id))await del('snapshots',v.id);
    S.snapshots=S.snapshots.filter(x=>x.entityId!==e.id);if(V.openEntId===e.id)V.openEntId=null;
    for(const t of S.trees)if(t.members.some(mb=>mb.entityId===e.id)){t.members.forEach(mb=>{if(mb.entityId===e.id){mb.name=e.title;mb.entityId=null;}});await put('trees',t);}
    S.sel=null;closeModal();renderNav();renderMain();toast('Excluído.');});
}

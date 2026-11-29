import { del, put } from '../db.js';
import { S } from '../state.js';
import { renderNav } from '../ui/shell.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';


/* ============ moodboard: imagens (reduzidas e guardadas no navegador), notas e cores ============ */
export const moodById=id=>S.moodboards.find(b=>b.id===id);
export const moodItemsOf=bid=>S.mooditems.filter(i=>i.boardId===bid).sort((a,b)=>a.order-b.order);
export let dragMood=null;
export async function imageToDataURL(file,max=1600){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('imagem ilegível'));i.src=url;});
    const sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.naturalWidth*sc));c.height=Math.max(1,Math.round(img.naturalHeight*sc));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    let d=c.toDataURL('image/webp',0.86);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/jpeg',0.86);return d;}
  finally{URL.revokeObjectURL(url);}
}
export async function addMoodItem(b,kind,data,extra){
  const max=Math.max(-1,...moodItemsOf(b.id).map(i=>i.order));
  const it={id:uid(),projectId:S.projectId,boardId:b.id,kind,data,caption:'',order:max+1,createdAt:now(),...(extra||{})};
  S.mooditems.push(it);await put('mooditems',it);return it;
}
export async function ingestImages(b,files){
  const imgs=[...files].filter(f=>f.type&&f.type.startsWith('image/'));if(!imgs.length)return;
  toast(`Adicionando ${imgs.length} imagem(ns)…`);let ok=0;
  for(const f of imgs){try{await addMoodItem(b,'image',await imageToDataURL(f),{caption:f.name.replace(/\.[^.]+$/,'')});ok++;}catch(e){}}
  toast(ok===imgs.length?`${ok} imagem(ns) adicionada(s).`:`${ok} de ${imgs.length} adicionada(s) — alguma não pôde ser lida.`);
  if(S.view==='mood'&&S.moodId===b.id)renderMood($('#main'));
}
export function renderMood(m){const b=moodById(S.moodId);if(!b)return renderMoodList(m);renderMoodBoard(m,b);}
export function renderMoodList(m){
  m.innerHTML=`<div class="viewhead"><h1>🖼️ Moodboard</h1><span class="grow"></span><button class="btn primary" id="newmood">+ Novo moodboard</button></div>
   <div class="cards">${S.moodboards.length?S.moodboards.map(b=>{const its=moodItemsOf(b.id),cover=its.find(i=>i.kind==='image');
     return`<div class="card moodcard" data-mood="${b.id}">${cover?`<div class="mcover" style="background-image:url('${cover.data}')"></div>`:'<div class="mcover empty-c">🖼️</div>'}<h3>${esc(b.name)}</h3><div class="sm">${its.length} item(ns)</div></div>`;}).join('')
     :'<div class="empty"><div class="big">🖼️</div>Junte imagens, cores e notas que dão o clima do seu mundo — um por lugar, personagem ou capítulo.</div>'}</div>`;
  $('#newmood').addEventListener('click',()=>{
    modal(`<h3>Novo moodboard</h3><div class="field"><label>Nome</label><input id="nmn" placeholder="ex.: Clima geral, Forte de Ferro, Lady Corvina"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar</button></div>`);
    $('#nmn').focus();$('#mc').addEventListener('click',closeModal);
    const go=async()=>{const b={id:uid(),projectId:S.projectId,name:$('#nmn').value.trim()||'Moodboard',createdAt:now(),updatedAt:now()};S.moodboards.push(b);await put('moodboards',b);S.moodId=b.id;closeModal();renderNav();renderMood(m);};
    $('#mo').addEventListener('click',go);$('#nmn').addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  });
  m.querySelectorAll('[data-mood]').forEach(c=>c.addEventListener('click',()=>{S.moodId=c.dataset.mood;renderMood(m);}));
}
export function renderMoodBoard(m,b){
  const its=moodItemsOf(b.id);
  const itemHTML=i=>{
    const head=`<div class="mitem m-${i.kind}" draggable="true" data-mi="${i.id}"${i.kind==='note'?` style="--nc:${i.color||'#fde68a'}"`:''}><button class="mdel" data-mdel="${i.id}" title="remover">✕</button>`;
    if(i.kind==='image')return head+`<img src="${i.data}" data-mzoom="${i.id}" alt="${esc(i.caption)}" draggable="false"><input class="mcap" data-mcap="${i.id}" value="${esc(i.caption)}" placeholder="legenda…"></div>`;
    if(i.kind==='note')return head+`<textarea class="mtext" data-mtext="${i.id}" placeholder="Uma ideia, uma frase, um cheiro…" spellcheck="true">${esc(i.data)}</textarea></div>`;
    return head+`<div class="msw" style="background:${i.data}"></div><div class="mrowc"><input class="mcap" data-mcap="${i.id}" value="${esc(i.caption)}" placeholder="nome da cor"><code>${esc(i.data)}</code></div></div>`;
  };
  m.innerHTML=`<div class="viewhead"><button class="btn ghost sm" id="mback">← Moodboards</button><h1 id="mname" style="cursor:pointer" title="clique para renomear">🖼️ ${esc(b.name)}</h1><span class="grow"></span>
     <button class="btn" id="madd_i">🖼️ Imagens</button><button class="btn" id="madd_n">📝 Nota</button><button class="btn" id="madd_c">🎨 Cor</button><button class="btn ghost" id="mdelb" title="apagar moodboard">🗑️</button>
     <input type="file" id="mfile" accept="image/*" multiple style="display:none"></div>
   <div class="mdrop" id="mdrop">${its.length?`<div class="mood" id="moodgrid">${its.map(itemHTML).join('')}</div>`
     :'<div class="empty"><div class="big">🖼️</div>Arraste imagens do seu computador pra cá, cole com Ctrl+V, ou use os botões acima.</div>'}</div>
   <p class="muted" style="font-size:12px;margin-top:10px">As imagens são reduzidas (até 1600 px) e guardadas no navegador junto com o resto — entram no backup. Arraste os itens para reordenar.</p>`;
  const rerender=()=>renderMoodBoard(m,b);
  $('#mback').addEventListener('click',()=>{S.moodId=null;renderMood(m);});
  $('#mname').addEventListener('click',()=>{modal(`<h3>Renomear moodboard</h3><div class="field"><input id="rmb" value="${esc(b.name)}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
    $('#rmb').focus();$('#rmb').select();$('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',async()=>{b.name=$('#rmb').value.trim()||b.name;await put('moodboards',b);closeModal();rerender();});});
  $('#madd_i').addEventListener('click',()=>$('#mfile').click());
  $('#mfile').addEventListener('change',e=>ingestImages(b,e.target.files));
  $('#madd_n').addEventListener('click',async()=>{const it=await addMoodItem(b,'note','',{color:['#fde68a','#bbf7d0','#bfdbfe','#fbcfe8','#ddd6fe'][moodItemsOf(b.id).length%5]});rerender();const ta=document.querySelector(`[data-mtext="${it.id}"]`);if(ta)ta.focus();});
  $('#madd_c').addEventListener('click',()=>{
    modal(`<h3>🎨 Cor da paleta</h3><div class="kv" style="grid-template-columns:70px 1fr"><input type="color" id="mc_v" value="#7c5cbf" style="padding:2px;height:44px"><input id="mc_n" placeholder="nome — ex.: ferrugem do forte"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Adicionar</button></div>`);
    $('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',async()=>{await addMoodItem(b,'color',$('#mc_v').value,{caption:$('#mc_n').value.trim()});closeModal();rerender();});});
  $('#mdelb').addEventListener('click',()=>{const n=its.length;modal(`<h3>Apagar “${esc(b.name)}”?</h3><p class="muted">Remove o moodboard e ${n} item(ns) dele. Não dá pra desfazer.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Apagar</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{for(const i of its)await del('mooditems',i.id);S.mooditems=S.mooditems.filter(i=>i.boardId!==b.id);S.moodboards=S.moodboards.filter(x=>x.id!==b.id);await del('moodboards',b.id);S.moodId=null;closeModal();renderNav();renderMood(m);});});
  const drop=$('#mdrop');
  drop.addEventListener('dragover',e=>{if(dragMood)return;if([...(e.dataTransfer?.types||[])].includes('Files')){e.preventDefault();drop.classList.add('mover');}});
  drop.addEventListener('dragleave',e=>{if(e.target===drop)drop.classList.remove('mover');});
  drop.addEventListener('drop',e=>{if(dragMood)return;drop.classList.remove('mover');if(e.dataTransfer?.files?.length){e.preventDefault();ingestImages(b,e.dataTransfer.files);}});
  const grid=$('#moodgrid');if(!grid)return;
  grid.addEventListener('change',async e=>{
    const cap=e.target.dataset?.mcap,txt=e.target.dataset?.mtext,id=cap||txt;if(!id)return;const it=S.mooditems.find(x=>x.id===id);if(!it)return;
    if(cap)it.caption=e.target.value.trim();else it.data=e.target.value;await put('mooditems',it);});
  grid.addEventListener('click',e=>{
    const d=e.target.dataset?.mdel,z=e.target.dataset?.mzoom;
    if(d){const it=S.mooditems.find(x=>x.id===d);const go=async()=>{S.mooditems=S.mooditems.filter(x=>x.id!==d);await del('mooditems',d);closeModal();rerender();};
      if(it&&it.kind==='image'){modal(`<h3>Remover esta imagem?</h3><img src="${it.data}" style="max-width:100%;max-height:30vh;border-radius:8px;display:block;margin:0 auto 8px"><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Remover</button></div>`);$('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',go);}
      else go();}
    else if(z){const it=S.mooditems.find(x=>x.id===z);if(!it)return;modal(`<img src="${it.data}" style="max-width:100%;max-height:72vh;border-radius:10px;display:block;margin:0 auto">${it.caption?`<p style="text-align:center;margin:10px 0 0">${esc(it.caption)}</p>`:''}<div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);$('#modal').classList.add('wide');$('#mc').addEventListener('click',closeModal);}
  });
  grid.addEventListener('dragstart',e=>{const it=e.target.closest('[data-mi]');if(!it||e.target.closest('input,textarea'))return;dragMood=it.dataset.mi;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragMood);it.classList.add('dragging');});
  grid.addEventListener('dragend',()=>{dragMood=null;grid.querySelectorAll('.dragging,.dragover-before').forEach(x=>x.classList.remove('dragging','dragover-before'));});
  grid.addEventListener('dragover',e=>{if(!dragMood)return;const it=e.target.closest('[data-mi]');if(!it)return;e.preventDefault();grid.querySelectorAll('.dragover-before').forEach(x=>x.classList.remove('dragover-before'));if(it.dataset.mi!==dragMood)it.classList.add('dragover-before');});
  grid.addEventListener('drop',async e=>{if(!dragMood)return;const it=e.target.closest('[data-mi]');e.preventDefault();const id=dragMood;dragMood=null;if(!it||it.dataset.mi===id)return rerender();
    const list=moodItemsOf(b.id).filter(x=>x.id!==id),moved=S.mooditems.find(x=>x.id===id);list.splice(list.findIndex(x=>x.id===it.dataset.mi),0,moved);
    for(let i=0;i<list.length;i++)if(list[i].order!==i){list[i].order=i;await put('mooditems',list[i]);}rerender();});
}

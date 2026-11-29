import { del, put } from '../db.js';
import { chapterExport } from './compilar.js';
import { STATUS, addWords, chaptersOf, labelColor, msWords, openFocus, renderTree, scenesOf, wordCount, wordsToday } from './manuscritos.js';
import { SNAP_MAX, maybeSnapshot, openHistory, snapsOf } from './versoes.js';
import { S, V, spellAttr } from '../state.js';
import { renderMain } from '../ui/shell.js';
import { $, closeModal, debounce, esc, fmtDate, modal, now, toast, uid } from '../util.js';

/* ---- arrastar e soltar ---- */
export async function handleDrop(ms,drag,target){
  if(drag.id===target.id)return;
  const node=S.docnodes.find(n=>n.id===drag.id);if(!node)return;
  if(drag.kind==='folder'){
    if(target.kind!=='folder')return;
    const sibs=chaptersOf(ms.id).filter(c=>c.id!==node.id);
    sibs.splice(sibs.findIndex(c=>c.id===target.id),0,node);
    for(let i=0;i<sibs.length;i++){sibs[i].order=i*10;sibs[i].updatedAt=now();await put('docnodes',sibs[i]);}
    return;
  }
  let parent;
  if(target.kind==='loose')parent=null;
  else if(target.kind==='folder')parent=target.id;
  else{const t=S.docnodes.find(n=>n.id===target.id);parent=t?(t.parentId||null):null;}
  node.parentId=parent;
  const sibs=scenesOf(ms.id,parent).filter(s=>s.id!==node.id);
  if(target.kind==='scene'){const ti=sibs.findIndex(s=>s.id===target.id);sibs.splice(ti<0?sibs.length:ti,0,node);}else sibs.push(node);
  for(let i=0;i<sibs.length;i++){sibs[i].order=i*10;sibs[i].updatedAt=now();await put('docnodes',sibs[i]);}
}
export function bindDrag(ms){
  const tree=$('#tree');
  const clear=()=>tree.querySelectorAll('.dragover-before,.dragover-into').forEach(x=>x.classList.remove('dragover-before','dragover-into'));
  tree.addEventListener('dragstart',e=>{const row=e.target.closest('[data-kind]');if(!row||row.dataset.kind==='loose')return;V.dragItem={kind:row.dataset.kind,id:row.dataset.id};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',row.dataset.id);row.classList.add('dragging');});
  tree.addEventListener('dragend',()=>{V.dragItem=null;clear();tree.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'));});
  tree.addEventListener('dragover',e=>{if(!V.dragItem)return;const row=e.target.closest('[data-kind]');if(!row)return;const tk=row.dataset.kind;
    if(V.dragItem.kind==='folder'&&tk!=='folder')return;
    e.preventDefault();e.dataTransfer.dropEffect='move';clear();
    row.classList.add(V.dragItem.kind==='scene'&&(tk==='folder'||tk==='loose')?'dragover-into':'dragover-before');});
  tree.addEventListener('drop',async e=>{if(!V.dragItem)return;const row=e.target.closest('[data-kind]');if(!row)return;e.preventDefault();
    const d=V.dragItem;V.dragItem=null;await handleDrop(ms,d,{kind:row.dataset.kind,id:row.dataset.id});renderTree(ms);});
}
export async function snapshotNow(s){
  const body=s.body||'';const latest=snapsOf(s.id)[0];if(latest&&latest.body===body)return;
  const snap={id:uid(),projectId:S.projectId,sceneId:s.id,body,wordCount:s.wordCount||0,createdAt:now()};
  S.snapshots.push(snap);await put('snapshots',snap);
  const after=snapsOf(s.id);if(after.length>SNAP_MAX){for(const e of after.slice(SNAP_MAX)){await del('snapshots',e.id);S.snapshots=S.snapshots.filter(z=>z.id!==e.id);}}
}
export async function treeClick(e){
  const ms=S.manuscripts.find(x=>x.id===S.manuscriptId);if(!ms)return;
  const btn=e.target.closest('[data-act]');
  if(btn){e.stopPropagation();const act=btn.dataset.act,id=btn.dataset.id;
    if(act==='addchap')return addChapter(ms);
    if(act==='addscene')return addScene(ms,null);
    if(act==='chap-add')return addScene(ms,id);
    if(act==='chap-exp')return chapterExport(ms,id);
    if(act==='up')return moveNode(id,'folder',-1,ms);
    if(act==='down')return moveNode(id,'folder',1,ms);
    if(act==='del')return delNode(id,ms,true);
    if(act==='s-up')return moveNode(id,'scene',-1,ms);
    if(act==='s-down')return moveNode(id,'scene',1,ms);
    if(act==='s-del')return delNode(id,ms,false);
    return;}
  const lb=e.target.closest('[data-lbl]');
  if(lb){S.msLabel=S.msLabel===lb.dataset.lbl?'':lb.dataset.lbl;renderTree(ms);return;}
  const ren=e.target.closest('[data-ren-chap]');
  if(ren)return renameChapter(ren.dataset.renChap,ms);
  const sc=e.target.closest('[data-scene]');
  if(sc){S.selNode=sc.dataset.scene;document.querySelectorAll('#tree .scene').forEach(x=>x.classList.toggle('active',x.dataset.scene===S.selNode));openDocEditor();}
}
export async function addChapter(ms){const order=chaptersOf(ms.id).length;const ch={id:uid(),projectId:S.projectId,manuscriptId:ms.id,parentId:null,kind:'folder',title:'Capítulo '+(order+1),order,createdAt:now(),updatedAt:now()};S.docnodes.push(ch);await put('docnodes',ch);renderTree(ms);}
export async function addScene(ms,parentId){const order=scenesOf(ms.id,parentId).length;const s={id:uid(),projectId:S.projectId,manuscriptId:ms.id,parentId:parentId||null,kind:'scene',title:'Nova cena',order,body:'',synopsis:'',status:'rascunho',povId:'',target:0,wordCount:0,labels:[],createdAt:now(),updatedAt:now()};S.docnodes.push(s);await put('docnodes',s);S.selNode=s.id;renderTree(ms);openDocEditor();setTimeout(()=>{const i=$('#d_title');if(i){i.focus();i.select();}},30);}
export async function moveNode(id,kind,dir,ms){
  const node=S.docnodes.find(n=>n.id===id);if(!node)return;
  const sibs=kind==='folder'?chaptersOf(ms.id):scenesOf(ms.id,node.parentId);
  const i=sibs.findIndex(n=>n.id===id),j=i+dir;if(j<0||j>=sibs.length)return;
  const a=sibs[i],b=sibs[j],ao=a.order;a.order=b.order;b.order=ao;a.updatedAt=now();b.updatedAt=now();
  await put('docnodes',a);await put('docnodes',b);renderTree(ms);
}
export function delNode(id,ms,isChapter){
  const node=S.docnodes.find(n=>n.id===id);if(!node)return;
  const extra=isChapter?' e todas as cenas dentro dele':'';
  modal(`<h3>Excluir “${esc(node.title)}”?</h3><p class="muted">Remove${extra}. Não dá pra desfazer.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Excluir</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{
    let ids=[id];if(isChapter)ids=ids.concat(scenesOf(ms.id,id).map(s=>s.id));
    for(const x of ids)await del('docnodes',x);
    S.docnodes=S.docnodes.filter(n=>!ids.includes(n.id));
    if(ids.includes(S.selNode)){S.selNode=null;$('#doceditor').innerHTML='<div class="empty"><div class="big">📝</div>Escolha uma cena.</div>';}
    closeModal();renderTree(ms);toast('Excluído.');
  });
}
export function renameChapter(id,ms){const ch=S.docnodes.find(n=>n.id===id);if(!ch)return;
  modal(`<h3>Renomear capítulo</h3><div class="field"><input id="rc" value="${esc(ch.title)}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#rc').focus();$('#rc').select();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{ch.title=$('#rc').value.trim()||ch.title;ch.updatedAt=now();await put('docnodes',ch);closeModal();renderTree(ms);});
}
export function renameManuscript(ms){
  modal(`<h3>Renomear manuscrito</h3><div class="field"><input id="rmn" value="${esc(ms.title)}"></div><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#rmn').focus();$('#rmn').select();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{ms.title=$('#rmn').value.trim()||ms.title;ms.updatedAt=now();await put('manuscripts',ms);closeModal();renderMain();});
}
export function openDocEditor(){
  const s=S.docnodes.find(n=>n.id===S.selNode&&n.kind==='scene');if(!s){$('#doceditor').innerHTML='';return;}
  if(V.openSceneId&&V.openSceneId!==s.id){const prev=S.docnodes.find(n=>n.id===V.openSceneId&&n.kind==='scene');if(prev)maybeSnapshot(prev,false);}
  const chars=S.entities.filter(e=>e.type==='character').sort((a,b)=>a.title.localeCompare(b.title));
  $('#doceditor').innerHTML=`
   <input id="d_title" class="dtitle" value="${esc(s.title)}">
   <div class="dmeta">
     <span class="pill"><b id="d_wc">${s.wordCount||0}</b> palavras</span>
     <select id="d_status">${Object.keys(STATUS).map(k=>`<option value="${k}" ${(s.status||'rascunho')===k?'selected':''}>${STATUS[k].l}</option>`).join('')}</select>
     <select id="d_pov"><option value="">POV: —</option>${chars.map(c=>`<option value="${c.id}" ${s.povId===c.id?'selected':''}>POV: ${esc(c.title)}</option>`).join('')}</select>
     <span class="inline" style="width:auto"><label class="muted" style="font-size:12px">meta</label><input id="d_target" type="number" min="0" value="${s.target||0}" style="width:84px"></span>
     <span id="d_prog" class="muted" style="font-size:12px"></span>
     <span class="grow"></span>
     <button class="btn sm" id="d_focus" title="Modo foco (tela limpa)">⤢ Foco</button>
     <button class="btn sm" id="d_hist" title="Histórico de versões">🕓 Histórico</button>
   </div>
   <textarea id="d_body" class="dbody" placeholder="Escreva…" spellcheck="${spellAttr()}" lang="pt-BR">${esc(s.body||'')}</textarea>
   <div class="field" style="margin-top:12px"><label>Sinopse da cena (não entra na compilação)</label><textarea id="d_syn" style="min-height:60px">${esc(s.synopsis||'')}</textarea></div>
   <div class="field"><label>Etiquetas da cena — separe por vírgula (ex.: flashback, subtrama A, revisar)</label><input id="d_labels" value="${esc((s.labels||[]).join(', '))}" placeholder="flashback, revisar…"><div class="chips" id="d_lblchips" style="margin-top:6px"></div></div>
   <div class="field"><label>💬 Notas de revisão <span id="d_ccount" style="text-transform:none"></span></label>
     <div id="d_comments" class="clist"></div>
     <div class="inline" style="margin-top:6px"><input id="d_cnew" placeholder="Anote algo pra resolver nesta cena — Enter adiciona"><button class="btn sm" id="d_cadd">Adicionar</button></div></div>`;
  const prog=()=>{const t=Number($('#d_target').value)||0;$('#d_prog').textContent=t?`${Math.round(100*(s.wordCount||0)/t)}% da meta`:'';};
  prog();
  const saveMeta=debounce(()=>{put('docnodes',s);},300);
  $('#d_title').addEventListener('input',()=>{s.title=$('#d_title').value;s.updatedAt=now();const r=document.querySelector(`#tree .scene[data-scene="${s.id}"] .sname`);if(r)r.textContent=s.title||'(sem título)';saveMeta();});
  $('#d_status').addEventListener('change',()=>{s.status=$('#d_status').value;const d=document.querySelector(`#tree .scene[data-scene="${s.id}"] .dot`);if(d)d.style.background=STATUS[s.status].c;saveMeta();});
  $('#d_pov').addEventListener('change',()=>{s.povId=$('#d_pov').value;saveMeta();});
  $('#d_target').addEventListener('input',()=>{s.target=Number($('#d_target').value)||0;prog();saveMeta();});
  $('#d_syn').addEventListener('input',()=>{s.synopsis=$('#d_syn').value;saveMeta();});
  const lblChips=()=>{$('#d_lblchips').innerHTML=(s.labels||[]).map(l=>`<span class="chip" style="border-color:${labelColor(l)}"><i class="ldot" style="background:${labelColor(l)}"></i>${esc(l)}</span>`).join('');};
  lblChips();
  $('#d_labels').addEventListener('input',debounce(()=>{
    s.labels=[...new Set($('#d_labels').value.split(',').map(x=>x.trim()).filter(Boolean))];s.updatedAt=now();saveMeta();lblChips();
    const ms=S.manuscripts.find(x=>x.id===S.manuscriptId);if(ms)renderTree(ms);
  },450));
  // notas de revisão (ficam na própria cena: s.comments)
  const refreshTree=()=>{const ms=S.manuscripts.find(x=>x.id===S.manuscriptId);if(ms)renderTree(ms);};
  const renderComments=()=>{
    const list=s.comments||[],open=list.filter(c=>!c.done).length;
    $('#d_ccount').textContent=list.length?`· ${open} aberta(s) de ${list.length}`:'';
    $('#d_comments').innerHTML=list.length?[...list].sort((a,b)=>(a.done-b.done)||(b.createdAt-a.createdAt)).map(c=>
      `<div class="citem ${c.done?'done':''}"><input type="checkbox" data-ctog="${c.id}" ${c.done?'checked':''} title="resolvida"><div class="ctext">${esc(c.text)}<div class="muted" style="font-size:11px">${fmtDate(c.createdAt)}</div></div><button class="btn sm ghost" data-cdel="${c.id}" title="apagar">✕</button></div>`).join('')
      :'<div class="muted" style="font-size:12px">Nenhuma nota. Use pra lembrar o que revisar: “tom muito leve aqui”, “checar a data”…</div>';
  };
  renderComments();
  const addC=async()=>{const t=$('#d_cnew').value.trim();if(!t)return;s.comments=[...(s.comments||[]),{id:uid(),text:t,done:false,createdAt:now()}];$('#d_cnew').value='';await put('docnodes',s);renderComments();refreshTree();};
  $('#d_cadd').addEventListener('click',addC);
  $('#d_cnew').addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();addC();}});
  $('#d_comments').addEventListener('click',async ev=>{
    const tg=ev.target.dataset?.ctog,dl=ev.target.dataset?.cdel;
    if(tg){const c=(s.comments||[]).find(x=>x.id===tg);if(c){c.done=ev.target.checked;await put('docnodes',s);renderComments();refreshTree();}}
    else if(dl){s.comments=(s.comments||[]).filter(x=>x.id!==dl);await put('docnodes',s);renderComments();refreshTree();}
  });
  $('#d_body').addEventListener('input',()=>applyBody(s,$('#d_body').value));
  $('#d_focus').addEventListener('click',()=>openFocus(s));
  $('#d_hist').addEventListener('click',()=>openHistory(s));
  V.openSceneId=s.id;
  if(S.msQuery){const idx=(s.body||'').toLowerCase().indexOf(S.msQuery.toLowerCase());const ta=$('#d_body');if(ta&&idx>=0){ta.focus();ta.setSelectionRange(idx,idx+S.msQuery.length);const before=(s.body||'').slice(0,idx).split('\n').length;ta.scrollTop=Math.max(0,(before-3)*22);}}
}
/* grava o corpo em todos os lugares a partir de um texto (editor normal ou foco) */
export const saveNodeDeb=debounce(n=>put('docnodes',n),400);
export async function applyBody(s,val){
  const nw=wordCount(val),delta=nw-(s.wordCount||0);
  s.body=val;s.wordCount=nw;s.updatedAt=now();
  if(delta)await addWords(delta);
  const set=(sel,txt)=>{const e=$(sel);if(e)e.textContent=txt;};
  set('#d_wc',nw);set('#fx_wc',nw+' palavras');
  const tr=document.querySelector(`#tree .scene[data-scene="${s.id}"] .wc`);if(tr)tr.textContent=nw;
  set('#pwords',msWords(S.manuscriptId)+' palavras');set('#ptoday','hoje +'+wordsToday());
  const gf=$('#gfill');if(gf&&S.dailyGoal>0)gf.style.width=Math.min(100,Math.round(100*wordsToday()/S.dailyGoal))+'%';
  set('#gtext',wordsToday()+'/'+S.dailyGoal);
  const dp=$('#d_prog');if(dp){const t=s.target||0;dp.textContent=t?`${Math.round(100*nw/t)}% da meta`:'';}
  saveNodeDeb(s);
}

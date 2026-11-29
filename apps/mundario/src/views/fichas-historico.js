import { del, put } from '../db.js';
import { wordCount } from '../manuscritos/manuscritos.js';
import { md } from '../markdown.js';
import { S } from '../state.js';
import { renderMain } from '../ui/shell.js';
import { $, closeModal, esc, fmtDate, modal, now, toast, uid } from '../util.js';
import { trunc } from './linha-do-tempo.js';


/* ============ histórico das fichas (versões na tabela snapshots, com entityId) ============ */
export const ENT_SNAP_MIN=180000,ENT_SNAP_MAX=30;
export const entSnapsOf=id=>S.snapshots.filter(x=>x.entityId===id).sort((a,b)=>b.createdAt-a.createdAt);
export const entData=e=>({type:e.type,title:e.title,summary:e.summary||'',body:e.body||'',tags:[...(e.tags||[])],fields:(e.fields||[]).map(f=>({...f})),category:e.category||''});
export async function maybeEntSnap(e,force){
  if(!e)return;const d=entData(e),latest=entSnapsOf(e.id)[0];
  if(latest&&JSON.stringify(latest.data)===JSON.stringify(d)){if(force)toast('Sem mudanças desde a última versão.');return;}
  if(!force&&latest&&now()-latest.createdAt<ENT_SNAP_MIN)return;
  if(!force&&!latest&&!d.body&&!d.summary&&!d.fields.length)return;
  const v={id:uid(),projectId:S.projectId,entityId:e.id,data:d,createdAt:now()};S.snapshots.push(v);await put('snapshots',v);
  const all=entSnapsOf(e.id);for(const x of all.slice(ENT_SNAP_MAX)){await del('snapshots',x.id);S.snapshots=S.snapshots.filter(z=>z.id!==x.id);}
  if(force)toast('Versão salva.');
}
export function openEntHistory(e){
  const list=entSnapsOf(e.id);
  modal(`<h3>🕓 Histórico — ${esc(e.title)}</h3>
   <div class="toolbar"><button class="btn sm" id="evnow">💾 Salvar versão agora</button><span class="muted" style="font-size:12px">automático ao trocar de ficha e a cada ~3 min de edição · guarda ${ENT_SNAP_MAX}</span></div>
   <div class="vlist">${list.map(v=>`<div class="vrow"><div><b>${fmtDate(v.createdAt)}</b><div class="muted" style="font-size:12px">${esc(trunc(v.data.title,40))} · ${wordCount(v.data.body)} palavras · ${v.data.fields.length} campos</div></div><span class="grow"></span>
     <button class="btn sm" data-ev="view" data-v="${v.id}">Ver</button><button class="btn sm" data-ev="restore" data-v="${v.id}">Restaurar</button><button class="btn sm ghost" data-ev="del" data-v="${v.id}">✕</button></div>`).join('')
     ||'<p class="muted">Nenhuma versão ainda. Elas aparecem sozinhas conforme você edita — ou salve uma agora.</p>'}</div>
   <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#evnow').addEventListener('click',async()=>{await maybeEntSnap(e,true);openEntHistory(e);});
  const restore=v=>{modal(`<h3>Restaurar a versão de ${fmtDate(v.createdAt)}?</h3><p class="muted">A ficha atual vira uma versão antes, então dá pra voltar.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Restaurar</button></div>`);
    $('#mc').addEventListener('click',()=>openEntHistory(e));
    $('#mo').addEventListener('click',async()=>{await maybeEntSnap(e,true);const d=v.data;Object.assign(e,{title:d.title,summary:d.summary,body:d.body,tags:[...d.tags],fields:d.fields.map(f=>({...f})),category:d.category});
      e.updatedAt=now();await put('entities',e);closeModal();renderMain();toast('Versão restaurada.');});};
  $('#modal').querySelector('.vlist').addEventListener('click',async ev=>{const b=ev.target.closest('[data-ev]');if(!b)return;const v=S.snapshots.find(x=>x.id===b.dataset.v);if(!v)return;
    if(b.dataset.ev==='view'){const d=v.data;modal(`<h3>${esc(d.title)} <span class="muted" style="font-size:13px;font-weight:400">· ${fmtDate(v.createdAt)}</span></h3>
      ${d.summary?`<p><i>${esc(d.summary)}</i></p>`:''}${d.fields.length?`<div class="vfields">${d.fields.map(f=>`<div><b>${esc(f.k)}</b> ${esc(f.v)}</div>`).join('')}</div>`:''}
      <div class="preview" style="max-height:40vh;overflow:auto">${md(d.body)}</div>
      <div class="rowend"><button class="btn ghost" id="mc">Voltar</button><button class="btn primary" id="mo">Restaurar esta</button></div>`);
      $('#mc').addEventListener('click',()=>openEntHistory(e));$('#mo').addEventListener('click',()=>restore(v));}
    else if(b.dataset.ev==='restore')restore(v);
    else{await del('snapshots',v.id);S.snapshots=S.snapshots.filter(x=>x.id!==v.id);openEntHistory(e);}});
}

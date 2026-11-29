import { del, put } from '../db.js';
import { applyBody, openDocEditor } from './arrastar.js';
import { S } from '../state.js';
import { $, closeModal, esc, fmtDate, modal, now, toast, uid } from '../util.js';

/* ---- versões (autosave + histórico) ---- */
export const SNAP_MIN=120000, SNAP_MAX=40;
export function snapsOf(id){return S.snapshots.filter(x=>x.sceneId===id).sort((a,b)=>b.createdAt-a.createdAt);}
export async function maybeSnapshot(s,force){
  if(!s)return;const body=s.body||'';if(!body.trim()&&!force)return;
  const latest=snapsOf(s.id)[0];
  if(latest&&latest.body===body){if(force)toast('Sem mudanças desde a última versão.');return;}
  if(!force&&latest&&now()-latest.createdAt<SNAP_MIN)return;
  const snap={id:uid(),projectId:S.projectId,sceneId:s.id,body,wordCount:s.wordCount||0,createdAt:now()};
  S.snapshots.push(snap);await put('snapshots',snap);
  const after=snapsOf(s.id);if(after.length>SNAP_MAX){for(const e of after.slice(SNAP_MAX)){await del('snapshots',e.id);S.snapshots=S.snapshots.filter(z=>z.id!==e.id);}}
  if(force)toast('Versão salva.');
}
export function openHistory(s){
  const list=snapsOf(s.id);
  const rows=list.length?list.map(v=>`<div class="vrow"><div><b>${fmtDate(v.createdAt)}</b><div class="muted" style="font-size:12px">${v.wordCount} palavras</div></div>
     <span class="grow"></span>
     <button class="btn sm" data-vact="view" data-v="${v.id}">Ver</button>
     <button class="btn sm" data-vact="restore" data-v="${v.id}">Restaurar</button>
     <button class="btn sm ghost" data-vact="del" data-v="${v.id}" title="apagar versão">✕</button></div>`).join('')
     :'<p class="muted">Ainda não há versões. Elas são criadas sozinhas enquanto você escreve (a cada ~2 min), ou clique em “Salvar versão agora”.</p>';
  const bg=modal(`<h3>🕓 Histórico — ${esc(s.title)}</h3>
    <div class="toolbar"><button class="btn sm" id="snapnow">💾 Salvar versão agora</button><span class="muted" style="font-size:12px">guarda as ${SNAP_MAX} mais recentes</span></div>
    <div class="vlist">${rows}</div>
    <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#snapnow').addEventListener('click',async()=>{await maybeSnapshot(s,true);openHistory(s);});
  bg.querySelector('.vlist').addEventListener('click',async e=>{
    const b=e.target.closest('[data-vact]');if(!b)return;const v=S.snapshots.find(x=>x.id===b.dataset.v);if(!v)return;
    if(b.dataset.vact==='view'){modal(`<h3>${fmtDate(v.createdAt)} · ${v.wordCount} palavras</h3><div class="preview" style="max-height:48vh;overflow:auto;white-space:pre-wrap">${esc(v.body)||'<span class="muted">(vazio)</span>'}</div><div class="rowend"><button class="btn ghost" id="mc">Voltar</button><button class="btn primary" id="rr">Restaurar esta</button></div>`);$('#mc').addEventListener('click',()=>openHistory(s));$('#rr').addEventListener('click',()=>restoreSnap(s,v));}
    else if(b.dataset.vact==='restore')restoreSnap(s,v);
    else if(b.dataset.vact==='del'){await del('snapshots',v.id);S.snapshots=S.snapshots.filter(z=>z.id!==v.id);openHistory(s);}
  });
}
export function restoreSnap(s,v){
  modal(`<h3>Restaurar esta versão?</h3><p class="muted">O texto atual é salvo como versão antes de ser substituído, então dá pra voltar.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Restaurar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{await maybeSnapshot(s,true);await applyBody(s,v.body);closeModal();if(S.selNode===s.id)openDocEditor();toast('Versão restaurada.');});
}

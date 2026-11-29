import { boot, renderAll, seedFirst } from './boot.js';
import { shareModal } from './compartilhar.js';
import { lichCampaignsModal } from './lich-ui.js';
import { APP_NAME } from '../config.js';
import { db, del, getAll, put } from '../db.js';
import { replaceCloudWithLocal } from './nuvem.js';
import { B_STORES, S, curProject, loadProject } from '../state.js';
import { renderMain, renderNav, renderProjPop } from '../ui/shell.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';


/* ============ aviso de backup ============ */
export function backupDue(){const d=S.settings?+S.settings.backupDays:7;if(!d)return null;
  const hasStuff=S.entities.length>1||S.docnodes.some(n=>n.wordCount>0)||S.events.length;if(!hasStuff)return null;
  if(!S.lastBackup)return{never:true};const days=Math.floor((now()-S.lastBackup)/86400000);return days>=d?{days}:null;}
export function backupBanner(){const b=backupDue();if(!b)return'';
  return`<div class="banner">💾 <span>${b.never?'Você ainda não fez nenhum backup.':`Último backup há ${b.days} dias.`} Seus dados vivem só neste navegador — um backup guarda uma cópia em arquivo.</span><button class="btn sm primary" id="bk_now">⬇ Exportar backup agora</button></div>`;}

/* ============ backup ============ */
export function handleBackupAct(a){
  if(a==='export')return exportBackup();
  if(a==='import')return $('#importfile').click();
  if(a==='rename')return renameProject();
  if(a==='newproj')return newProjectPrompt();
  if(a==='delproj')return deleteProject();
  if(a==='share')return shareModal();
  if(a==='lich')return lichCampaignsModal();
}
export async function exportBackup(){
  const data={app:APP_NAME,version:2,exportedAt:new Date().toISOString(),
    projects:await getAll('projects'),entities:await getAll('entities'),links:await getAll('links'),events:await getAll('events'),
    manuscripts:await getAll('manuscripts'),docnodes:await getAll('docnodes'),sessions:await getAll('sessions'),snapshots:await getAll('snapshots'),
    todos:await getAll('todos'),templates:await getAll('templates')};
  for(const n of B_STORES)data[n]=await getAll(n);
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=`mundario-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Backup exportado.');
  S.lastBackup=now();await put('meta',{key:'lastBackup',value:S.lastBackup});
  if(S.view==='overview'||S.view==='settings')renderMain();
}
export function importBackup(ev){
  const file=ev.target.files[0];if(!file)return;const r=new FileReader();
  r.onload=async()=>{let data;try{data=JSON.parse(r.result);}catch{return toast('Arquivo inválido.');}
    if(!data.projects||!data.entities)return toast('Não parece um backup do Mundário.');
    modal(`<h3>Importar backup?</h3><p class="muted">Isso <b>substitui</b> todos os dados atuais (${data.projects.length} projeto(s), ${data.entities.length} entidade(s)). Exporte antes se quiser guardar o que tem.</p>
      <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Substituir e importar</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{
      // tudo numa transação só: se algo falhar no meio, nada é apagado
      const names=['projects','entities','links','events','manuscripts','docnodes','sessions','snapshots','todos','templates',...B_STORES];
      try{await new Promise((res,rej)=>{const tx=db.transaction(names,'readwrite');
        for(const n of names){const st=tx.objectStore(n);st.clear();for(const x of(data[n]||[]))st.put(x);}
        tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error||new Error('abortada'));});}
      catch(err){closeModal();return toast('Não deu para importar: '+(err&&err.message||err)+'. Seus dados continuam como estavam.');}
      try{await replaceCloudWithLocal();}catch{toast('Importado aqui, mas a nuvem não atualizou. Tente de novo com internet.');}
      closeModal();await boot(true);toast('Importado!');});
  };r.readAsText(file);ev.target.value='';
}
export function renameProject(){const p=curProject();if(!p)return;
  modal(`<h3>Renomear projeto</h3><div class="field"><input id="rn" value="${esc(p.name)}"></div>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
  $('#rn').focus();$('#rn').select();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{p.name=$('#rn').value.trim()||p.name;p.updatedAt=now();await put('projects',p);closeModal();renderNav();renderProjPop();renderMain();});
}
export function newProjectPrompt(){
  modal(`<h3>Novo projeto</h3><div class="field"><label>Nome do mundo / história</label><input id="np" placeholder="ex.: As Crônicas de Véu"></div>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar</button></div>`);
  $('#np').focus();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{const name=$('#np').value.trim()||'Novo mundo';
    const p={id:uid(),name,description:'',createdAt:now(),updatedAt:now()};S.projects.push(p);await put('projects',p);
    await loadProject(p.id);S.view='overview';closeModal();renderAll();});
}
export function deleteProject(){const p=curProject();if(!p)return;
  modal(`<h3>Excluir “${esc(p.name)}”?</h3><p class="muted">Remove o projeto e tudo dentro dele. Não dá pra desfazer.</p>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Excluir tudo</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{
    for(const e of S.entities)await del('entities',e.id);
    for(const l of S.links)await del('links',l.id);
    for(const e of S.events)await del('events',e.id);
    for(const x of S.docnodes)await del('docnodes',x.id);
    for(const x of S.manuscripts)await del('manuscripts',x.id);
    for(const x of S.sessions)await del('sessions',x.id);
    for(const x of S.snapshots)await del('snapshots',x.id);
    for(const x of S.todos)await del('todos',x.id);
    for(const n of B_STORES)for(const x of S[n])await del(n,x.id);
    await del('projects',p.id);S.projects=S.projects.filter(x=>x.id!==p.id);
    closeModal();
    if(!S.projects.length){await seedFirst();}
    await loadProject(S.projects[0].id);S.view='overview';renderAll();toast('Projeto excluído.');});
}

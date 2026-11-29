import { renderHelp } from '../app/ajuda.js';
import { handleBackupAct, importBackup } from '../app/backup.js';
import { applyTheme, renderAll } from '../app/boot.js';
import { renderSettings } from '../app/configuracoes.js';
import { APP_NAME, TYPES, TYPE_KEYS, ic } from '../config.js';
import { put } from '../db.js';
import { renderManuscripts } from '../manuscritos/manuscritos.js';
import { S, curProject, entByTitle, loadProject } from '../state.js';
import { $, esc, toast } from '../util.js';
import { renderTrees } from '../views/arvores.js';
import { renderCampaigns } from '../views/campanhas.js';
import { LICH_CAMPAIGNS, lichProjectOf, openOrLoadLich } from '../app/lich-ui.js';
import { renderType } from '../views/fichas.js';
import { renderLang } from '../views/idiomas.js';
import { renderTimeline } from '../views/linha-do-tempo.js';
import { renderMood } from '../views/moodboard.js';
import { renderNames } from '../views/nomes.js';
import { renderRelations, renderSearch } from '../views/relacoes.js';
import { renderTodos } from '../views/tarefas.js';
import { renderPlots } from '../views/tramas.js';
import { renderOverview } from '../views/visao-geral.js';


/* ============ render: shell ============ */
export function renderShell(){
  $('#app').innerHTML=`
  <header class="top">
    <div class="brand"><div class="logo">${ic('globe',17)}</div><span id="brandname">${esc(APP_NAME)}</span></div>
    <div class="menu" id="projmenu">
      <button class="btn ghost projbtn" id="projbtn">${ic('folder',16)} <b id="projlabel"></b> <span class="caret">▾</span></button>
      <div class="pop" id="projpop"></div>
    </div>
    <div class="search grow"><span class="ic">${ic('search',16)}</span>
      <input id="search" placeholder="Buscar em todo o projeto…" autocomplete="off"><kbd class="kbd">Ctrl K</kbd></div>
    <button class="btn ghost iconbtn" id="themebtn" title="Tema claro/escuro">${ic('sun')}</button>
    <div class="menu" id="backupmenu">
      <button class="btn ghost iconbtn" id="backupbtn" title="Backup, compartilhar e projetos">${ic('dots')}</button>
      <div class="pop" id="backuppop">
        <button data-act="export">⬇️  Exportar backup (.json)</button>
        <button data-act="import">⬆️  Importar backup</button>
        <button data-act="share">📤  Compartilhar projeto / wiki</button>
        <button data-act="lich">🎲  Campanhas do LICH</button>
        <button data-act="rename">✏️  Renomear projeto</button>
        <button data-act="newproj">+  Novo projeto</button>
        <button data-act="delproj">🗑️  Excluir projeto atual</button>
      </div>
    </div>
    <input type="file" id="importfile" accept="application/json" style="display:none">
  </header>
  <div class="layout">
    <aside class="nav" id="nav"></aside>
    <main class="main" id="main"></main>
  </div>`;
  $('#search').addEventListener('input',e=>{S.search=e.target.value;S.view=S.search?'search':'overview';if(!S.search){S.view='overview';}renderNav();renderMain();});
  $('#themebtn').addEventListener('click',async()=>{applyTheme(S.theme==='light'?'dark':'light');await put('meta',{key:'theme',value:S.theme});});
  // project menu
  const pm=$('#projmenu');$('#projbtn').addEventListener('click',()=>{pm.classList.toggle('open');renderProjPop();});
  // backup menu
  const bm=$('#backupmenu');$('#backupbtn').addEventListener('click',()=>bm.classList.toggle('open'));
  $('#backuppop').addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.act;if(a){bm.classList.remove('open');handleBackupAct(a);}});
  $('#importfile').addEventListener('change',importBackup);
  document.addEventListener('click',e=>{if(!pm.contains(e.target))pm.classList.remove('open');if(!bm.contains(e.target))bm.classList.remove('open');});
  // delegated wikilink clicks
  $('#main').addEventListener('click',e=>{const w=e.target.closest('.wikilink');if(w){const t=w.dataset.wiki;const ent=entByTitle(t);if(ent){S.view='type:'+ent.type;S.sel=ent.id;renderNav();renderMain();}else{toast('“'+t+'” ainda não existe — crie em '+TYPES.lore.label);}}});
}
export function renderProjPop(){
  const pop=$('#projpop');
  pop.innerHTML=S.projects.map(p=>`<button data-pid="${p.id}">${p.id===S.projectId?'● ':'　'}${esc(p.name)}</button>`).join('')
    +'<div class="navsep"></div><div class="popsec">🎲 Campanhas prontas do LICH</div>'
    +Object.entries(LICH_CAMPAIGNS).map(([k,c])=>`<button data-pid="__lich" data-k="${k}">${k==='lotm'?'🕯️':'⚡'} ${esc(c.name)}${lichProjectOf(k)?'':' <small class="muted">· carregar</small>'}</button>`).join('')
    +'<div class="navsep"></div><button data-pid="__new">+ Novo projeto</button>';
  pop.querySelectorAll('button').forEach(b=>b.addEventListener('click',async()=>{
    $('#projmenu').classList.remove('open');
    if(b.dataset.pid==='__new')return handleBackupAct('newproj');
    if(b.dataset.pid==='__lich')return openOrLoadLich(b.dataset.k);
    await loadProject(b.dataset.pid);S.view='overview';renderAll();
  }));
}

/* ============ render: nav ============ */
export function renderNav(){
  const counts={};TYPE_KEYS.forEach(k=>counts[k]=S.entities.filter(e=>e.type===k).length);
  const item=(view,icon,label,cnt,color)=>`<div class="navitem ${S.view===view?'active':''}" data-view="${view}"${color?` style="--tc:${color}"`:''}>
    ${ic(icon)}<span class="nl">${label}</span>${cnt?`<span class="cnt">${cnt}</span>`:''}</div>`;
  const sec=t=>`<div class="navsec">${t}</div>`;
  $('#nav').innerHTML=
    item('overview','home','Visão geral',null)+
    sec('Mesa')+
    item('camp','d20','Campanhas de RPG',S.campaigns.length)+
    sec('Mundo')+
    TYPE_KEYS.map(k=>item('type:'+k,TYPES[k].svg,TYPES[k].label,counts[k],TYPES[k].color)).join('')+
    sec('Tempo & laços')+
    item('timeline','clock','Linha do tempo',S.events.length)+
    item('relations','nodes','Relações',S.links.length)+
    item('trees','tree','Árvores genealógicas',S.trees.length)+
    item('plots','threads','Quadro de tramas',S.plots.length)+
    item('mood','image','Moodboard',S.moodboards.length)+
    sec('Escrita')+
    item('manuscripts','feather','Manuscritos',S.manuscripts.length)+
    sec('Língua & jogo')+
    item('lang','speech','Idiomas',S.langs.length)+
    sec('Ferramentas')+
    item('todos','check','Tarefas',S.todos.filter(t=>!t.done).length)+
    item('names','dice','Gerador de nomes',null)+
    `<div class="navfoot">`+item('settings','gear','Configurações',null)+item('help','help','Ajuda',null)+`</div>`;
  $('#projlabel').textContent=curProject()?.name||'—';
  $('#nav').querySelectorAll('.navitem').forEach(n=>n.addEventListener('click',()=>{S.view=n.dataset.view;S.sel=null;S.selEvent=null;S.search='';$('#search').value='';renderNav();renderMain();}));
}

/* ============ render: main dispatcher ============ */
export function renderMain(){
  const m=$('#main');
  if(S.search)return renderSearch(m);
  if(S.view==='overview')return renderOverview(m);
  if(S.view==='timeline')return renderTimeline(m);
  if(S.view==='relations')return renderRelations(m);
  if(S.view==='manuscripts')return renderManuscripts(m);
  if(S.view==='todos')return renderTodos(m);
  if(S.view==='trees')return renderTrees(m);
  if(S.view==='plots')return renderPlots(m);
  if(S.view==='mood')return renderMood(m);
  if(S.view==='lang')return renderLang(m);
  if(S.view==='settings')return renderSettings(m);
  if(S.view==='help')return renderHelp(m);
  if(S.view==='camp')return renderCampaigns(m);
  if(S.view==='names')return renderNames(m);
  if(S.view.startsWith('type:'))return renderType(m,S.view.slice(5));
}

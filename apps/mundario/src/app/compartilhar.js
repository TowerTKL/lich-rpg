import { renderAll } from './boot.js';
import { APP_NAME, TYPES, TYPE_KEYS } from '../config.js';
import { DB_VER, byIndex, getAll, put } from '../db.js';
import { downloadText } from '../manuscritos/compilar.js';
import { san } from '../manuscritos/manuscritos.js';
import { md, stripSecrets } from '../markdown.js';
import { B_STORES, S, curProject, entById, entByTitle, loadProject } from '../state.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';
import { byTitle, memberName } from '../views/arvores.js';
import { wikiCats } from '../views/fichas.js';
import { normKey } from '../views/idiomas.js';
import { evById } from '../views/linha-do-tempo.js';


/* ============ compartilhar: projeto avulso + wiki do mundo ============ */
export const PROJECT_STORES=['entities','links','events','manuscripts','docnodes','sessions','snapshots','todos',...B_STORES];
/* dá ids novos a tudo de um projeto (para importar sem colidir); referências trocadas pelo mesmo mapa */
export function remapIds(data,pid,fresh){
  const map=new Map([[pid,fresh()]]);
  for(const n of PROJECT_STORES)for(const r of(data[n]||[]))if(r.projectId===pid&&r.id&&n!=='sessions')map.set(r.id,fresh());
  const walk=v=>typeof v==='string'?(map.has(v)?map.get(v):v):Array.isArray(v)?v.map(walk):(v&&typeof v==='object')?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)])):v;
  const out={project:walk(data.projects.find(p=>p.id===pid))};
  for(const n of PROJECT_STORES)out[n]=(data[n]||[]).filter(r=>r.projectId===pid).map(r=>{const x=walk(r);if(n==='sessions')x.id=x.projectId+'|'+x.day;return x;});
  return out;
}
export function shareModal(){
  const p=curProject();
  modal(`<h3>📤 Compartilhar</h3>
   <div class="sharegrid">
     <button class="sharecard" id="sh_exp"><b>📦 Exportar este projeto</b><span>Só “${esc(p.name)}”, num arquivo. Quem receber importa como projeto novo, sem apagar o que já tem.</span></button>
     <button class="sharecard" id="sh_imp"><b>📥 Importar projeto como novo</b><span>Abre um projeto exportado (ou um backup completo) e adiciona ao lado dos seus.</span></button>
     <button class="sharecard" id="sh_wikip"><b>🌐 Wiki para os jogadores</b><span>Página HTML só com as fichas marcadas 👁, sem campos 🔒 e sem os %%segredos%%. Para mandar à mesa.</span></button>
     <button class="sharecard" id="sh_wiki"><b>📕 Wiki completa (do Mestre)</b><span>Tudo, inclusive segredos. Só para você.</span></button>
   </div><input type="file" id="sh_file" accept="application/json,.json" style="display:none">
   <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#sh_exp').addEventListener('click',exportProject);$('#sh_wiki').addEventListener('click',()=>exportWikiHTML(false));$('#sh_wikip').addEventListener('click',()=>exportWikiHTML(true));
  $('#sh_imp').addEventListener('click',()=>$('#sh_file').click());
  $('#sh_file').addEventListener('change',e=>{const f=e.target.files[0];if(f)importProjectFile(f);});
}
export async function exportProject(){
  const p=curProject(),d={app:APP_NAME,kind:'project',version:DB_VER,exportedAt:new Date().toISOString(),projects:[p]};
  for(const n of PROJECT_STORES)d[n]=await byIndex(n,'projectId',p.id);
  downloadText(JSON.stringify(d),san(p.name)+'.mundario.json','application/json');toast('Projeto exportado.');
}
export function importProjectFile(file){
  const r=new FileReader();
  r.onload=()=>{let data;try{data=JSON.parse(r.result);}catch{return toast('Arquivo inválido.');}
    if(!data.projects||!data.projects.length||!data.entities)return toast('Não parece um arquivo do Mundário.');
    modal(`<h3>📥 Importar como projeto novo</h3>${data.projects.length>1?`<div class="field"><label>Este arquivo tem ${data.projects.length} projetos — qual importar?</label><select id="ip_p">${data.projects.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>`:`<p>Projeto: <b>${esc(data.projects[0].name)}</b></p>`}
      <p class="muted" style="font-size:13px">Ele entra <b>ao lado</b> dos seus projetos. Nada do que você já tem é apagado.</p>
      <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Importar</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{
      const pid=$('#ip_p')?$('#ip_p').value:data.projects[0].id,out=remapIds(data,pid,uid);
      if(S.projects.some(x=>x.name===out.project.name))out.project.name+=' (importado)';
      out.project.updatedAt=now();await put('projects',out.project);
      for(const n of PROJECT_STORES)for(const x of out[n])await put(n,x);
      closeModal();S.projects=await getAll('projects');await loadProject(out.project.id);S.view='overview';renderAll();toast('Projeto “'+out.project.name+'” importado.');});
  };r.readAsText(file);
}
export function exportWikiHTML(player=false){
  const okE=e=>e&&(!player||e.pub);
  const p=curProject(),byType=k=>S.entities.filter(e=>e.type===k&&okE(e)).sort(byTitle),anchor=e=>'e-'+e.id;
  const body=txt=>md(txt||'',{player}).replace(/<span class="wikilink(?: missing)?" data-wiki="([^"]*)">([^<]*)<\/span>/g,(m,name,label)=>{const e=entByTitle(name.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>'));return okE(e)?`<a href="#${anchor(e)}">${label}</a>`:label;}).replace(/<span class="muted">Sem conteúdo ainda\.<\/span>/,'');
  const cats=wikiCats();
  const card=e=>{const out=S.links.filter(l=>l.fromId===e.id).map(l=>{const t=entById(l.toId);return okE(t)?`${esc(l.label||'→')} <a href="#${anchor(t)}">${esc(t.title)}</a>`:'';}).filter(Boolean);
    const inn=S.links.filter(l=>l.toId===e.id).map(l=>{const f=entById(l.fromId);return okE(f)?`<a href="#${anchor(f)}">${esc(f.title)}</a> ${esc(l.label||'→')}`:'';}).filter(Boolean);
    const grp=e.type==='character'?S.groups.filter(g=>g.memberIds.includes(e.id)).map(g=>esc(g.name)):[];const cat=e.type==='lore'?cats.find(c=>c.id===e.category):null;
    return`<article id="${anchor(e)}" class="w-card" data-s="${esc(normKey(e.title+' '+(e.summary||'')+' '+(e.body||'')))}"><h3>${TYPES[e.type].icon} ${esc(e.title)}</h3>${cat?`<div class="w-meta">${cat.icon} ${esc(cat.name)}</div>`:''}
      ${e.img?`<img class="w-img" src="${esc(e.img)}" alt="">`:''}${e.summary?`<p class="w-sum">${esc(player?stripSecrets(e.summary):e.summary)}</p>`:''}${(e.fields||[]).filter(f=>f.k&&f.v&&!(player&&f.s)).length?`<dl>${e.fields.filter(f=>f.k&&f.v&&!(player&&f.s)).map(f=>`<dt>${esc(f.k)}</dt><dd>${esc(player?stripSecrets(f.v):f.v)}</dd>`).join('')}</dl>`:''}
      ${(e.body||'').trim()?`<div class="w-body">${body(e.body)}</div>`:''}${grp.length?`<div class="w-meta">👥 ${grp.join(' · ')}</div>`:''}${out.length||inn.length?`<div class="w-meta">🔗 ${[...out,...inn].join(' · ')}</div>`:''}</article>`;};
  const sections=TYPE_KEYS.map(k=>{const l=byType(k);return l.length?`<section id="t-${k}"><h2>${TYPES[k].icon} ${TYPES[k].label}</h2>${l.map(card).join('')}</section>`:'';}).join('');
  const EVS=S.events.filter(ev=>!player||ev.pub);
  const tl=EVS.length?`<section id="t-tempo"><h2>🕰️ Linha do tempo</h2><ol class="w-tl">${EVS.map(ev=>`<li><span class="w-when">${esc(ev.when||'—')}</span> <b>${esc(ev.title)}</b>${ev.description?` — ${esc(player?stripSecrets(ev.description):ev.description)}`:''}${(ev.entityIds||[]).map(entById).filter(okE).length?`<div class="w-meta">${(ev.entityIds||[]).map(entById).filter(okE).map(x=>`<a href="#${anchor(x)}">${esc(x.title)}</a>`).join(' · ')}</div>`:''}${(ev.leadsTo||[]).map(evById).filter(Boolean).length?`<div class="w-meta">➜ ${(ev.leadsTo||[]).map(evById).filter(Boolean).map(x=>esc(x.title)).join(', ')}</div>`:''}</li>`).join('')}</ol></section>`:'';
  const fam=!player&&S.trees.length?`<section id="t-fam"><h2>🌳 Famílias</h2>${S.trees.map(t=>{const nm=id=>{const mb=t.members.find(x=>x.id===id);const e=mb&&mb.entityId?entById(mb.entityId):null;return e?`<a href="#${anchor(e)}">${esc(e.title)}</a>`:esc(memberName(mb));};
     return`<div class="w-card"><h3>${esc(t.name)}</h3><ul>${t.members.map(mb=>{const kids=t.edges.filter(x=>x.kind==='parent'&&x.a===mb.id).map(x=>nm(x.b)),pts=t.edges.filter(x=>x.kind==='partner'&&(x.a===mb.id||x.b===mb.id)).map(x=>nm(x.a===mb.id?x.b:x.a));
       return`<li>${nm(mb.id)}${mb.note?` <span class="w-meta">(${esc(mb.note)})</span>`:''}${pts.length?` ♥ ${pts.join(', ')}`:''}${kids.length?` — filhos: ${kids.join(', ')}`:''}</li>`;}).join('')}</ul></div>`;}).join('')}</section>`:'';
  const nav=[...TYPE_KEYS.filter(k=>byType(k).length).map(k=>`<a href="#t-${k}">${TYPES[k].icon} ${TYPES[k].label}</a>`),EVS.length?'<a href="#t-tempo">🕰️ Linha do tempo</a>':'',!player&&S.trees.length?'<a href="#t-fam">🌳 Famílias</a>':''].join('');
  const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.name)} — wiki</title><style>
body{margin:0;font:16px/1.6 Georgia,'Iowan Old Style',serif;background:#f7f4ee;color:#2b2520}header{background:#2b2520;color:#f7f4ee;padding:34px 24px}header h1{margin:0 0 6px;font-size:30px}header p{margin:0;opacity:.85;max-width:760px}
nav{position:sticky;top:0;background:#efe9df;border-bottom:1px solid #ddd3c4;padding:10px 24px;display:flex;gap:14px;flex-wrap:wrap;align-items:center;font:14px system-ui,sans-serif;z-index:2}nav a{color:#5b3e8e;text-decoration:none}nav input{margin-left:auto;padding:6px 10px;border:1px solid #cfc3b0;border-radius:8px;font:inherit}
main{max-width:860px;margin:0 auto;padding:10px 24px 60px}h2{margin:34px 0 12px;border-bottom:2px solid #ddd3c4;padding-bottom:6px}.w-card{background:#fff;border:1px solid #e6dccd;border-radius:12px;padding:16px 18px;margin-bottom:14px}
.w-card h3{margin:0 0 4px}.w-img{float:right;width:110px;height:110px;object-fit:cover;border-radius:10px;margin:0 0 8px 12px}.w-sum{font-style:italic;margin:4px 0 10px;color:#5c5047}dl{display:grid;grid-template-columns:auto 1fr;gap:3px 14px;margin:8px 0;font-size:14px}dt{font-weight:bold;color:#6b5a4b}dd{margin:0}
.w-meta{font:13px system-ui,sans-serif;color:#7a6b5d;margin-top:6px}a{color:#5b3e8e}.w-tl{padding-left:20px}.w-tl li{margin-bottom:10px}.w-when{font:12px system-ui,sans-serif;background:#efe9df;border-radius:6px;padding:2px 7px}
footer{text-align:center;font:12px system-ui,sans-serif;color:#9a8b7c;padding:20px}@media print{nav{display:none}.w-card{break-inside:avoid}}</style></head><body>
<header><h1>${esc(p.name)}</h1>${p.description?`<p>${esc(p.description)}</p>`:''}</header><nav>${nav}<input id="q" placeholder="buscar…" oninput="var q=this.value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();document.querySelectorAll('[data-s]').forEach(function(c){c.style.display=c.dataset.s.indexOf(q)>-1?'':'none';});"></nav>
<main>${sections}${tl}${fam}</main><footer>Wiki gerada com ${esc(APP_NAME)} em ${new Date().toLocaleDateString('pt-BR')}</footer></body></html>`;
  downloadText(html,san(p.name)+(player?' - wiki dos jogadores.html':' - wiki do Mestre.html'),'text/html');toast(player?'Wiki dos jogadores gerada (sem segredos).':'Wiki completa gerada (com segredos).');
}

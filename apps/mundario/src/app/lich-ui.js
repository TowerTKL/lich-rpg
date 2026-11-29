/* ============ LICH: campanhas prontas, importar/exportar fichas ============ */
import { getAll, put } from '../db.js';
import { downloadText } from '../manuscritos/compilar.js';
import { san } from '../manuscritos/manuscritos.js';
import { fromLich, toLich } from '../lich.js';
import { S, curProject, loadProject } from '../state.js';
import { $, closeModal, esc, modal, now, toast, uid } from '../util.js';
import { PROJECT_STORES, remapIds } from './compartilhar.js';
import { renderAll } from './boot.js';

export const LICH_CAMPAIGNS={
  lotm:{name:'Lord of Mysteries — Loen, 1349–1350',desc:'85 fichas: os 15 NPCs das três partes, 13 locais, 10 facções, os 22 Caminhos, 17 criaturas e os 8 Artefatos Selados. Calendário de Loen, linha do tempo e os arcos como missões ocultas.',load:()=>import('../data/campanhas/lotm.json')},
  pokemon:{name:'Pokémon Clássico — Kanto',desc:'Os 14 NPCs (líderes, Elite, Blue e Carvalho), 34 locais com a tabela do mato, a Equipe Rocket e a Liga. A jornada em 11 atos e as 8 insígnias como missões.',load:()=>import('../data/campanhas/pokemon.json')},
};
export async function loadLichCampaign(key){
  const c=LICH_CAMPAIGNS[key];if(!c)return;
  const data=(await c.load()).default;
  const out=remapIds(data,data.projects[0].id,uid);
  if(S.projects.some(x=>x.name===out.project.name))out.project.name+=' (nova cópia)';
  out.project.createdAt=out.project.updatedAt=now();
  await put('projects',out.project);
  for(const n of PROJECT_STORES)for(const x of out[n]||[])await put(n,x);
  S.projects=await getAll('projects');await loadProject(out.project.id);goToCampaign();
  toast('Campanha “'+out.project.name+'” carregada.');
}
/* depois de abrir uma campanha pronta, cai direto no painel dela */
function goToCampaign(){
  if(S.campaigns.length){S.view='camp';S.campId=S.campaigns[0].id;S.campSel=null;S.campTab='home';}else S.view='overview';
  renderAll();
}
/* projeto já carregado desta campanha pronta (o mais recente), se houver */
export function lichProjectOf(key){
  const c=LICH_CAMPAIGNS[key];if(!c)return null;
  return S.projects.filter(p=>p.name===c.name||p.name.startsWith(c.name+' (')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))[0]||null;
}
/* abre a campanha se já existe; senão carrega */
export async function openOrLoadLich(key){
  const p=lichProjectOf(key);
  if(!p)return loadLichCampaign(key);
  await loadProject(p.id);goToCampaign();toast('Abrindo “'+p.name+'”.');
}
/* cartões grandes das campanhas prontas (boas-vindas, visão geral, campanhas) */
export function lichCardsHTML(){
  return `<div class="lichpicks">${Object.entries(LICH_CAMPAIGNS).map(([k,c])=>{const p=lichProjectOf(k);return `<div class="lichpick lp-${k}">
    <div class="lpk">${k==='lotm'?'🕯️':'⚡'} Campanha pronta</div><b>${esc(c.name)}</b><span>${esc(c.desc)}</span>
    <div class="inline"><button class="btn sm primary" data-lcopen="${k}">${p?'▶ Abrir':'⬇ Carregar e abrir'}</button>${p?`<button class="btn sm ghost" data-lcnew="${k}">Carregar cópia nova</button>`:''}</div></div>`;}).join('')}</div>`;
}
export function bindLichCards(root,before){
  root.querySelectorAll('[data-lcopen]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;if(before)await before();await openOrLoadLich(b.dataset.lcopen);}));
  root.querySelectorAll('[data-lcnew]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;if(before)await before();await loadLichCampaign(b.dataset.lcnew);}));
}
export function lichCampaignsModal(){
  modal(`<h3>🎲 Campanhas prontas do LICH</h3><p class="muted" style="font-size:13px">Cada uma é um mundo separado, ao lado dos seus, com tudo o que já montamos. Nada do que você tem é apagado. “Cópia nova” traz a versão mais recente sem mexer na que você já tem.</p>
   ${lichCardsHTML()}
   <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#modal').classList.add('wide');
  $('#mc').addEventListener('click',closeModal);
  bindLichCards($('#modal'),closeModal);
}

/* ficha do LICH (.json) → personagem do Mundário */
export function importLichFiles(files,after){
  let ok=0,bad=0;const all=[...files];
  const next=async()=>{const f=all.shift();if(!f){toast(ok?`${ok} ficha(s) do LICH importada(s).${bad?` ${bad} arquivo(s) não eram fichas.`:''}`:'Nenhuma ficha do LICH nesses arquivos.');after&&after();return;}
    try{const d=JSON.parse(await f.text());const e=fromLich(d);const x={id:uid(),projectId:S.projectId,...e,createdAt:now(),updatedAt:now()};S.entities.unshift(x);await put('entities',x);ok++;S.sel=x.id;}catch{bad++;}next();};
  next();
}
/* personagem → ficha para "Importar Ficha" no LICH */
export function exportToLich(e){
  const p=curProject();const lotm=/mysteries|loen/i.test(p?.name||'')||p?.calendar?.era==='Quinta Época';
  const d=toLich(e,lotm?{systemName:'Mistérios (1d20 + atributo + perícia)'}:{});
  downloadText(JSON.stringify(d,null,2),san(e.title||'ficha')+'.lich.json','application/json');
  toast('Ficha pronta. No LICH: Personagens → Importar Ficha.');
}

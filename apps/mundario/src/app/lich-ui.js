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
  S.projects=await getAll('projects');await loadProject(out.project.id);S.view='overview';renderAll();
  toast('Campanha “'+out.project.name+'” carregada.');
}
export function lichCampaignsModal(){
  modal(`<h3>🎲 Campanhas do LICH</h3><p class="muted" style="font-size:13px">Cria um projeto novo, ao lado dos seus, com tudo o que já montamos para a campanha. Nada do que você tem é apagado.</p>
   <div class="sharegrid">${Object.entries(LICH_CAMPAIGNS).map(([k,c])=>`<button class="sharecard" data-lc="${k}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join('')}</div>
   <div class="rowend"><button class="btn ghost" id="mc">Fechar</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#modal').querySelectorAll('[data-lc]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;closeModal();await loadLichCampaign(b.dataset.lc);}));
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

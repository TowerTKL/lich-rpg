import { backupBanner, exportBackup } from '../app/backup.js';
import { TYPES, TYPE_KEYS, ic } from '../config.js';
import { put } from '../db.js';
import { last7Days, streakDays, totalWords } from '../manuscritos/manuscritos.js';
import { S, curProject } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, debounce, esc, now } from '../util.js';
import { bindCards, cardHTML, createEntity } from './fichas.js';
import { bindLichCards, lichCampaignsModal, lichCardsHTML } from '../app/lich-ui.js';
import { playersModal } from '../app/publicar.js';
import { ensure, newSession, nextSession, prepChecks, tableMode } from './campanha-mesa.js';


/* ---- overview ---- */
export function renderOverview(m){
  const p=curProject();
  const recent=[...S.entities].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,6);
  m.innerHTML=`
   ${backupBanner()}
   <div class="hero"><div class="eyebrow">Visão geral do mundo</div><h1 class="herotitle">${esc(p?.name||'')}</h1>
     <textarea id="projdesc" class="herodesc" placeholder="Do que se trata este mundo? Clique e escreva uma ou duas linhas…">${esc(p?.description||'')}</textarea></div>
   ${S.campaigns.length?'':`<div class="mesahome lichhero"><div class="cph"><h3>🎲 Suas campanhas do LICH estão prontas</h3></div>${lichCardsHTML()}</div>`}
   <div class="lichbar"><b>🎲 Mesa do LICH</b><button class="btn sm" id="ov_lc">Campanhas prontas</button><button class="btn sm" id="ov_pl">👥 O que os jogadores veem</button>
     <a class="btn sm ghost" href="https://towertkl.github.io/lich-rpg/pokedex/" target="_blank" rel="noopener">Pokédex ↗</a><a class="btn sm ghost" href="https://towertkl.github.io/lich-rpg/grimorio/" target="_blank" rel="noopener">Grimório ↗</a><a class="btn sm ghost" href="https://lichrpg.com.br/app" target="_blank" rel="noopener">LICH ↗</a></div>
   ${S.campaigns.length?`<div class="mesahome"><div class="cph"><h3>Sua mesa</h3><button class="btn sm ghost" data-goview="camp">todas as campanhas</button></div><div class="mesacards">${S.campaigns.map(c=>{ensure(c);const nx=nextSession(c);const pend=(c.secrets||[]).filter(s=>!s.rev).length;return `<div class="mesacard"><b>${esc(c.name)}</b><small>${esc(c.system||'')}</small>
     ${nx?`<p>Próxima: <b>Sessão ${nx.num}${nx.title?' — '+esc(nx.title):''}</b> · preparo ${prepChecks(c,nx).filter(z=>z[0]).length}/6</p>`:'<p class="muted">Nenhuma sessão planejada.</p>'}
     <p class="muted">🗺️ ${c.quests.filter(q=>q.status==='ativa').length} missão(ões) · 🔎 ${pend} pista(s) escondida(s) · ⏳ ${(c.clocks||[]).length}</p>
     <div class="inline"><button class="btn sm" data-oc="${c.id}" data-t="home">Abrir</button>${nx?`<button class="btn sm" data-oc="${c.id}" data-t="logs" data-s="${nx.id}">📝 Preparar</button><button class="btn sm primary" data-om="${c.id}" data-s="${nx.id}">▶ Modo mesa</button>`:`<button class="btn sm" data-onew="${c.id}">+ Planejar sessão</button>`}</div></div>`;}).join('')}</div></div>`:''}
   <div class="stats">
     ${TYPE_KEYS.map(k=>`<div class="stat" style="--tc:${TYPES[k].color}" data-goview="type:${k}"><div class="n">${S.entities.filter(e=>e.type===k).length}</div><div class="l">${ic(TYPES[k].svg,14)}${TYPES[k].label}</div></div>`).join('')}
     <div class="stat" style="--tc:var(--info)" data-goview="timeline"><div class="n">${S.events.length}</div><div class="l">${ic('clock',14)}Eventos</div></div>
     <div class="stat" style="--tc:var(--accent)" data-goview="manuscripts"><div class="n">${S.manuscripts.length}</div><div class="l">${ic('feather',14)}Manuscritos</div></div>
     <div class="stat" style="--tc:var(--txt)" data-goview="manuscripts"><div class="n">${totalWords().toLocaleString('pt-BR')}</div><div class="l">${ic('book',14)}Palavras escritas</div></div>
   </div>
   <div class="two" style="align-items:start">
     <div class="field"><label>Meta diária de palavras</label>
       <div class="inline"><input id="dailygoal" type="number" min="0" value="${S.dailyGoal||0}" style="max-width:130px"><span class="muted" style="font-size:12px">0 = desligada</span></div></div>
     <div class="field"><label>Ritmo dos últimos 7 dias${S.dailyGoal>0?` · 🔥 <b id="streaklbl">${streakDays(S.dailyGoal)}</b> dia(s) na meta`:''}</label>
       <div class="goalbox" id="goalbox"></div></div>
   </div>
   <div class="toolbar">${TYPE_KEYS.map(k=>`<button class="btn sm" data-new="${k}">+ ${TYPES[k].one}</button>`).join('')}</div>
   <h3 class="muted" style="margin:18px 0 8px">Editados recentemente</h3>
   <div class="cards">${recent.length?recent.map(cardHTML).join(''):'<div class="empty"><div class="big">🌱</div>Comece criando um personagem ou uma nota de lore.</div>'}</div>`;
  m.querySelectorAll('[data-oc]').forEach(b=>b.addEventListener('click',()=>{S.view='camp';S.campId=b.dataset.oc;S.campTab=b.dataset.t;S.campSel=b.dataset.s||null;renderNav();renderMain();}));
  m.querySelectorAll('[data-om]').forEach(b=>b.addEventListener('click',()=>{const c=S.campaigns.find(x=>x.id===b.dataset.om);tableMode(c,c.logs.find(l=>l.id===b.dataset.s),()=>renderOverview(m));}));
  m.querySelectorAll('[data-onew]').forEach(b=>b.addEventListener('click',async()=>{const c=S.campaigns.find(x=>x.id===b.dataset.onew);const x=newSession(c);await put('campaigns',c);S.view='camp';S.campId=c.id;S.campTab='logs';S.campSel=x.id;renderNav();renderMain();}));
  $('#ov_lc').addEventListener('click',lichCampaignsModal);bindLichCards(m);$('#ov_pl').addEventListener('click',playersModal);
  const pd=$('#projdesc'),fit=()=>{pd.style.height='auto';pd.style.height=(pd.scrollHeight+2)+'px';};fit();pd.addEventListener('input',fit);
  pd.addEventListener('input',debounce(async()=>{p.description=pd.value;p.updatedAt=now();await put('projects',p);},400));
  m.querySelectorAll('[data-goview]').forEach(s=>s.addEventListener('click',()=>{S.view=s.dataset.goview;S.sel=null;renderNav();renderMain();}));
  renderGoalBox();
  if($('#bk_now'))$('#bk_now').addEventListener('click',exportBackup);
  $('#dailygoal').addEventListener('input',debounce(async()=>{S.dailyGoal=Number($('#dailygoal').value)||0;await put('meta',{key:'dailyGoal',value:S.dailyGoal});renderOverview(m);},500));
  m.querySelectorAll('[data-new]').forEach(b=>b.addEventListener('click',()=>createEntity(b.dataset.new)));
  bindCards(m);
}
export function renderGoalBox(){
  const box=$('#goalbox');if(!box)return;const d7=last7Days();const goal=S.dailyGoal;
  const max=Math.max(goal,...d7.map(x=>x.words),1);
  box.innerHTML=d7.map((x,i)=>{const h=Math.round(50*x.words/max);const met=goal>0&&x.words>=goal;
    return `<div class="col"><div class="bar ${met?'met':''}" style="height:${Math.max(2,h)}px" title="${x.words} palavras"></div><span class="d">${i===6?'hoje':x.label}</span></div>`;}).join('')
    +`<div style="margin-left:auto;text-align:right"><div class="streak">${d7[6].words}</div><div class="muted" style="font-size:11px">palavras hoje${goal>0?` / ${goal}`:''}</div></div>`;
}

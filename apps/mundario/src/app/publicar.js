/* ============ mundo dos jogadores: o que o Mestre libera vai filtrado para /mundpub/<projeto> ============
   Fica de fora: fichas sem 👁, campos com 🔒, todo texto entre %%…%%, missões "ocultas", diário sem 👁. */
import { TYPES } from '../config.js';
import { put, setWriteHook } from '../db.js';
import { md, stripSecrets } from '../markdown.js';
import { S, curProject, entById } from '../state.js';
import { $, closeModal, esc, modal, now, toast } from '../util.js';
import { AUTH, CLOUD, fbPut } from './nuvem.js';
import { DEFAULT_CATS } from '../views/fichas.js';

export const SITE='https://towertkl.github.io/lich-rpg/mundario/jogadores.html';
export const playersLink=pid=>{const base=typeof location!=='undefined'&&location.protocol.startsWith('http')?new URL('jogadores.html',location.href).href:SITE;return base+'?m='+encodeURIComponent(pid);};

/* monta o pacote dos jogadores a partir do projeto aberto */
export function snapshot(){
  const p=curProject();if(!p)return null;
  const cats=p.wikiCats||DEFAULT_CATS;
  const vis=e=>e&&e.pub;
  const link=(e,label)=>vis(e)?`<a href="#e-${esc(e.id)}" data-e="${esc(e.id)}">${label}</a>`:label;
  const ents={};
  for(const e of S.entities.filter(vis)){
    const cat=e.type==='lore'?cats.find(c=>c.id===e.category):null;
    const rel=[...S.links.filter(l=>l.fromId===e.id&&vis(entById(l.toId))).map(l=>[stripSecrets(l.label||'→'),l.toId,1]),
               ...S.links.filter(l=>l.toId===e.id&&vis(entById(l.fromId))).map(l=>[stripSecrets(l.label||'→'),l.fromId,0])];
    ents[e.id]={ty:e.type,ti:e.title||'',su:stripSecrets(e.summary),img:e.img||'',cat:cat?cat.icon+' '+cat.name:'',
      f:(e.fields||[]).filter(f=>!f.s&&(f.k||'').trim()&&stripSecrets(f.v).trim()).map(f=>[f.k,stripSecrets(f.v)]),
      h:md(e.body||'',{player:true,link}),tags:(e.tags||[]).filter(t=>!/^segredo|mestre$/i.test(t)),at:e.pubAt||e.updatedAt||0,rel};
  }
  const evs=S.events.filter(ev=>ev.pub).map(ev=>({id:ev.id,w:ev.when||'',ti:ev.title||'',d:stripSecrets(ev.description),e:(ev.entityIds||[]).filter(id=>vis(entById(id))),at:ev.pubAt||0}));
  const quests=[],logs=[];
  for(const c of S.campaigns){
    for(const q of c.quests||[])if(q.status!=='oculta')quests.push({c:c.name,ti:q.title||'',st:q.status,d:stripSecrets(q.desc),rw:stripSecrets(q.reward),
      ob:(q.objectives||[]).filter(o=>!/^%%/.test(o.text)).map(o=>[stripSecrets(o.text),!!o.done]),gv:vis(entById(q.giver))?q.giver:'',pl:vis(entById(q.place))?q.place:''});
    for(const l of c.logs||[])if(l.pub)logs.push({c:c.name,n:l.num||0,dt:l.date||'',ti:l.title||'',sm:stripSecrets(l.summary),at:l.pubAt||0});
  }
  logs.sort((a,b)=>b.n-a.n);
  const clues=[],clocks=[],party=[];
  for(const c of S.campaigns){
    for(const s of c.secrets||[])if(s.rev)clues.push({c:c.name,tx:stripSecrets(s.text).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,a,b)=>b||a),at:s.revAt||0});
    for(const k of c.clocks||[])if(k.pub)clocks.push({c:c.name,n:k.name,seg:k.seg,fill:k.fill,d:stripSecrets(k.desc)});
    for(const id of c.pcs||[])if(vis(entById(id))&&!party.includes(id))party.push(id);
  }
  clues.sort((a,b)=>b.at-a.at);
  const camp=S.campaigns.map(c=>({n:c.name,p:stripSecrets(c.pitch||''),t:c.tone||[]})).filter(x=>x.p||x.t.length);
  return {name:p.name,desc:stripSecrets(p.description),cal:p.calendar||null,ents,evs,quests,logs,clues,clocks,party,camp};
}
let last={},autoT=0;
export async function publishNow(silent){
  const p=curProject();if(!p)return;
  if(!(await AUTH.token())){if(!silent)toast('Entre com a conta do Mestre (☁) para publicar.');return;}
  const snap=snapshot(),j=JSON.stringify(snap);
  if(silent&&last[p.id]===j)return;
  try{await fbPut('mundpub/'+p.id,{name:p.name,t:Date.now(),j});last[p.id]=j;if(!silent)toast('Publicado para os jogadores.');}
  catch{if(!silent)toast('Não deu para publicar. Confira a internet.');}
}
export async function unpublish(){const p=curProject();try{await fbPut('mundpub/'+p.id,null);delete last[p.id];toast('O mundo saiu do ar para os jogadores.');}catch{toast('Não deu para tirar do ar agora.');}}
/* publica sozinho alguns segundos depois de cada mudança, se o projeto estiver liberado */
setWriteHook((op,name,v)=>{if(name==='meta'||name==='snapshots')return;const p=curProject();if(!p||!p.pubOn)return;
  if(v&&typeof v==='object'&&v.projectId&&v.projectId!==p.id)return;clearTimeout(autoT);autoT=setTimeout(()=>{if(CLOUD.state==='ok'||CLOUD.state==='saving')publishNow(true);},4000);});

export function playersModal(){
  const p=curProject();const snap=snapshot();const nE=Object.keys(snap.ents).length;
  const byT={};for(const e of Object.values(snap.ents))byT[e.ty]=(byT[e.ty]||0)+1;
  const logged=CLOUD.state!=='off';
  modal(`<h3>👥 Mundo dos jogadores</h3>
   <p class="muted" style="font-size:13px">Os jogadores abrem um link e veem só o que você liberou, atualizado ao vivo. Fichas novas aparecem para eles com aviso.</p>
   <label class="pubtoggle"><input type="checkbox" id="pb_on" ${p.pubOn?'checked':''} ${logged?'':'disabled'}> Publicar “${esc(p.name)}” para os jogadores</label>
   ${logged?'':'<p class="banner" style="margin:8px 0">Entre com a conta do Mestre (botão ☁ no topo) para publicar.</p>'}
   <div class="pubstats"><b>${nE}</b> ficha(s) visíveis${nE?' — '+Object.entries(byT).map(([k,n])=>`${TYPES[k]?.icon||''} ${n}`).join(' · '):''}<br>
     <b>${snap.evs.length}</b> evento(s) · <b>${snap.quests.length}</b> missão(ões) · <b>${snap.logs.length}</b> sessão(ões) · <b>${snap.clues.length}</b> pista(s) descoberta(s) · <b>${snap.clocks.length}</b> relógio(s)</div>
   <div class="field"><label>Link para mandar aos jogadores</label><div class="inline"><input id="pb_link" readonly value="${esc(playersLink(p.id))}"><button class="btn sm" id="pb_copy">Copiar</button></div></div>
   <details class="pubhelp"><summary>Como escolher o que eles veem</summary><ul>
     <li>Na ficha, ligue <b>👁 Jogadores veem</b>. Sem isso, a ficha fica só sua.</li>
     <li>Num campo, o cadeado <b>🔒</b> esconde só aquele campo.</li>
     <li>No texto, escreva <code>%%assim%%</code> para um segredo. Pode ocupar várias linhas.</li>
     <li>Na linha do tempo e no diário, marque 👁 em cada item. Missões aparecem, menos as “ocultas”.</li><li>Pistas aparecem quando você clica em “revelar”. Relógios, só os marcados com 👁.</li></ul></details>
   <div class="rowend">${p.pubOn?'<button class="btn danger" id="pb_off">Tirar do ar</button>':''}<span class="grow"></span><button class="btn ghost" id="mc">Fechar</button><button class="btn primary" id="pb_now" ${logged?'':'disabled'}>Publicar agora</button></div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#pb_copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#pb_link').value);toast('Link copiado.');}catch{$('#pb_link').select();}});
  $('#pb_on').addEventListener('change',async()=>{p.pubOn=$('#pb_on').checked;p.updatedAt=now();await put('projects',p);if(p.pubOn)publishNow();else unpublish();playersModal();});
  $('#pb_now').addEventListener('click',()=>publishNow());
  if($('#pb_off'))$('#pb_off').addEventListener('click',async()=>{p.pubOn=false;await put('projects',p);await unpublish();playersModal();});
}
export function mountPlayersButton(){
  const anchor=$('#themebtn');if(!anchor||$('#playersbtn'))return;
  const b=document.createElement('button');b.className='btn ghost';b.id='playersbtn';b.textContent='👥 Jogadores';b.title='O que os jogadores veem';
  anchor.parentNode.insertBefore(b,anchor);b.addEventListener('click',playersModal);
}

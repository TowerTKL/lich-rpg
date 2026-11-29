/* ============ campanha: painel, preparo de sessão, segredos e pistas, relógios, grupo, geradores e assistente ============
   Tudo mora no próprio registro da campanha (tabela campaigns):
   c.pitch, c.tone[], c.secrets[{id,text,rev,revAt,sess,ent}], c.clocks[{id,name,seg,fill,desc,ent,pub}], c.pcs[entityId],
   e cada sessão (c.logs[]) ganhou: st ('planejada'|'jogada'), inicio, cenas[{id,t,done}], npcs[], lugares[], encs[], recomp. */
import { TYPES } from '../config.js';
import { put } from '../db.js';
import { mdInline } from '../markdown.js';
import { S, curProject, entById } from '../state.js';
import { renderMain, renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, modal, now, toast, uid } from '../util.js';
import { fmtCal, PRESETS, TERRESTRE } from './calendario.js';
import { genName } from './nomes.js';
import { bindDice, openPeek, rich } from './ficha.js';

export const TONES=['Mistério','Horror','Aventura','Intriga','Ação','Exploração','Drama','Humor','Épico','Sobrevivência'];
export const SYSTEMS=['1d20 + ATR + BONUS (LICH)','Pokémon d20 (LICH)','D&D 5e','Tormenta20','Ordem Paranormal','Call of Cthulhu','Sistema próprio'];
export const ensure=c=>{c.secrets=c.secrets||[];c.clocks=c.clocks||[];c.pcs=c.pcs||[];c.tone=c.tone||[];c.logs=c.logs||[];c.quests=c.quests||[];c.encounters=c.encounters||[];return c;};
const save=c=>{c.updatedAt=now();return put('campaigns',c);};
const saveDeb=debounce(c=>save(c),400);
const ents=types=>S.entities.filter(e=>types.includes(e.type)).sort((a,b)=>a.title.localeCompare(b.title));
const chipE=id=>{const e=entById(id);return e?`<span class="chip">${e.img?`<img class="chipimg" src="${esc(e.img)}" alt="">`:TYPES[e.type].icon} ${esc(e.title)}</span>`:'';};
export const nextSession=c=>[...ensure(c).logs].filter(l=>l.st==='planejada').sort((a,b)=>(a.num||0)-(b.num||0))[0]||null;
export const lastPlayed=c=>[...ensure(c).logs].filter(l=>l.st!=='planejada').sort((a,b)=>(b.num||0)-(a.num||0))[0]||null;

/* ---------- relógio (círculo dividido em fatias) ---------- */
export function clockSVG(seg,fill,size=64,color='var(--accent)'){
  const r=size/2-3,cx=size/2,cy=size/2;let p='';
  for(let i=0;i<seg;i++){const a0=(i/seg)*2*Math.PI-Math.PI/2,a1=((i+1)/seg)*2*Math.PI-Math.PI/2;
    const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1);
    p+=`<path d="M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${i<fill?color:'transparent'}" stroke="currentColor" stroke-width="1.5" data-seg="${i}"/>`;}
  return `<svg class="clock" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${fill} de ${seg}">${p}</svg>`;
}

/* ================= painel da campanha ================= */
export function renderCampHome(el,c,go){
  ensure(c);const p=curProject(),cal=p?.calendar;
  const nx=nextSession(c),lp=lastPlayed(c),act=c.quests.filter(q=>q.status==='ativa'),pend=c.secrets.filter(s=>!s.rev);
  el.innerHTML=`<div class="chome">
   <section class="cpanel cpitch"><div class="cph"><h3>A campanha</h3><span class="muted">${cal?`📅 ${esc(fmtCal(cal,cal.today))}`:''}</span></div>
     <textarea id="ch_pitch" class="pitchbox" placeholder="Do que se trata, em duas frases. Ex.: Em Tingen, 1349, um grupo de recrutas dos Falcões Noturnos descobre que o mundo é muito maior e mais perigoso do que parece.">${esc(c.pitch||'')}</textarea>
     <div class="tones">${TONES.map(t=>`<button type="button" class="tone ${c.tone.includes(t)?'on':''}" data-tone="${esc(t)}" aria-pressed="${c.tone.includes(t)}">${esc(t)}</button>`).join('')}</div></section>
   <section class="cpanel cnext">${nx?`<div class="cph"><h3>Próxima sessão</h3><span class="pill">Sessão ${nx.num}${nx.date?' · '+esc(nx.date.split('-').reverse().join('/')):''}</span></div>
       <p class="big">${esc(nx.title||'Sem título ainda')}</p>${nx.inicio?`<p class="muted">▶ ${esc(nx.inicio.slice(0,180))}${nx.inicio.length>180?'…':''}</p>`:''}
       <div class="prepbar">${prepChecks(c,nx).map(([ok,l])=>`<span class="${ok?'ok':''}">${ok?'✔':'○'} ${l}</span>`).join('')}</div>
       <div class="rowend"><button class="btn" data-go="logs" data-sel="${nx.id}">📝 Preparar</button><button class="btn primary" data-mesa="${nx.id}">▶ Modo mesa</button></div>`
     :`<div class="cph"><h3>Próxima sessão</h3></div><p class="muted">Nenhuma sessão planejada.</p><button class="btn primary" id="ch_newsess">+ Planejar a próxima sessão</button>`}</section>
   <section class="cpanel"><div class="cph"><h3>Grupo</h3><button class="btn sm ghost" data-go="party">ver</button></div>${c.pcs.length?`<div class="partyrow">${c.pcs.map(entById).filter(Boolean).map(e=>`<button type="button" class="pcmini" data-ent="${e.id}" title="${esc(e.title)}">${e.img?`<img src="${esc(e.img)}" alt="">`:`<span>${esc((e.title||'?')[0])}</span>`}<b>${esc(e.title)}</b><small>${esc(fieldOf(e,'Jogador')||'')}</small></button>`).join('')}</div>`:'<p class="muted">Ninguém no grupo ainda.</p><button class="btn sm" data-go="party">+ Adicionar personagens</button>'}</section>
   <section class="cpanel"><div class="cph"><h3>Missões ativas</h3><button class="btn sm ghost" data-go="quests">todas</button></div>${act.length?`<ul class="clean">${act.slice(0,6).map(q=>{const ob=q.objectives||[],d=ob.filter(o=>o.done).length;return `<li><b>${esc(q.title)}</b>${ob.length?` <span class="muted">${d}/${ob.length}</span><div class="mbar"><i style="width:${Math.round(d/ob.length*100)}%"></i></div>`:''}</li>`;}).join('')}</ul>`:'<p class="muted">Nenhuma missão ativa.</p>'}</section>
   <section class="cpanel"><div class="cph"><h3>Ameaças em andamento</h3><button class="btn sm ghost" data-go="clocks">relógios</button></div>${c.clocks.length?`<div class="clockrow">${c.clocks.map(k=>`<div class="clockmini" title="${esc(k.desc||'')}">${clockSVG(k.seg,k.fill,46,k.fill>=k.seg?'var(--danger)':'var(--accent)')}<small>${esc(k.name)}</small></div>`).join('')}</div>`:'<p class="muted">Use relógios para o que acontece se o grupo não agir.</p>'}</section>
   <section class="cpanel"><div class="cph"><h3>Segredos e pistas</h3><button class="btn sm ghost" data-go="secrets">todos</button></div><p><b>${pend.length}</b> ainda escondidos · <b>${c.secrets.length-pend.length}</b> já descobertos</p>${pend.slice(0,4).map(s=>`<p class="muted">🔒 ${esc(s.text.slice(0,90))}${s.text.length>90?'…':''}</p>`).join('')}</section>
   ${lp?`<section class="cpanel cwide"><div class="cph"><h3>Na última sessão</h3><span class="pill">Sessão ${lp.num}</span></div><p>${esc((lp.summary||'Sem resumo.').slice(0,420))}${(lp.summary||'').length>420?'…':''}</p></section>`:''}
  </div>`;
  const pt=$('#ch_pitch');pt.addEventListener('input',()=>{c.pitch=pt.value;saveDeb(c);});
  el.querySelectorAll('[data-tone]').forEach(b=>b.addEventListener('click',async()=>{const t=b.dataset.tone;c.tone=c.tone.includes(t)?c.tone.filter(x=>x!==t):[...c.tone,t];await save(c);b.classList.toggle('on');b.setAttribute('aria-pressed',c.tone.includes(t));}));
  el.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go,b.dataset.sel)));
  el.querySelectorAll('[data-mesa]').forEach(b=>b.addEventListener('click',()=>tableMode(c,c.logs.find(l=>l.id===b.dataset.mesa),()=>go('home'))));
  el.querySelectorAll('[data-ent]').forEach(b=>b.addEventListener('click',()=>openPeek(b.dataset.ent)));
  if($('#ch_newsess'))$('#ch_newsess').addEventListener('click',async()=>{const x=newSession(c);await save(c);go("logs",x.id);});
}
const fieldOf=(e,k)=>((e.fields||[]).find(f=>(f.k||'').toLowerCase()===k.toLowerCase())||{}).v;
export function openEnt(id){const e=entById(id);if(!e)return;closeModal();S.view='type:'+e.type;S.sel=e.id;renderNav();renderMain();}
export function prepChecks(c,x){const sec=c.secrets.filter(s=>s.sess===x.id);return [[!!(x.inicio||'').trim(),'começo forte'],[(x.cenas||[]).length>0,'cenas'],[sec.length>0,'pistas'],[(x.npcs||[]).length>0,'NPCs'],[(x.lugares||[]).length>0,'lugares'],[(x.encs||[]).length>0||!!(x.recomp||'').trim(),'desafios e recompensas']];}
export function newSession(c){ensure(c);const n=Math.max(0,...c.logs.map(l=>l.num||0))+1;const x={id:uid(),num:n,date:'',title:'',players:'',summary:'',loot:'',st:'planejada',inicio:'',cenas:[],npcs:[],lugares:[],encs:[],recomp:''};c.logs.push(x);return x;}

/* ================= preparo de sessão (o diário continua no mesmo registro) ================= */
export function sessionPrepHTML(c,x){
  ensure(c);const sec=c.secrets.filter(s=>s.sess===x.id),pend=c.secrets.filter(s=>!s.rev&&s.sess!==x.id);
  const pick=(key,types,label)=>`<div class="field"><label>${label}</label><div class="chips">${(x[key]||[]).map(id=>{const e=entById(id);return e?`<span class="chip">${TYPES[e.type].icon} ${esc(e.title)} <button data-unpick="${key}:${id}" title="tirar">✕</button></span>`:'';}).join('')}</div>
     <select data-pick="${key}" style="width:auto;margin-top:6px"><option value="">+ adicionar…</option>${ents(types).filter(e=>!(x[key]||[]).includes(e.id)).map(e=>`<option value="${e.id}">${TYPES[e.type].icon} ${esc(e.title)}</option>`).join('')}<option value="__gen">🎲 Gerar ${key==='npcs'?'um NPC':'um lugar'} novo…</option></select></div>`;
  return `<div class="prep">
   <p class="muted prephelp">Prepare o que importa, não um roteiro: um começo forte, cenas possíveis, segredos que os jogadores podem descobrir de vários jeitos, quem e onde.</p>
   <div class="field"><label>1 · Começo forte — a primeira cena, já com algo acontecendo</label><textarea id="sp_ini" style="min-height:70px" placeholder="Ex.: A sessão abre com um grito na Rua Daffodil: a senhoria encontrou pegadas molhadas que entram e não saem.">${esc(x.inicio||'')}</textarea></div>
   <div class="field"><label>2 · Cenas possíveis — marque as que aconteceram</label><div class="clist">${(x.cenas||[]).map(s=>`<div class="citem ${s.done?'done':''}" data-scene="${s.id}"><input type="checkbox" data-stog ${s.done?'checked':''}><div class="ctext">${rich(s.t)}</div><button class="btn sm ghost" data-sdel>✕</button></div>`).join('')}</div>
     <div class="inline" style="margin-top:6px"><input id="sp_scene" placeholder="Nova cena — Enter adiciona (aceita [[links]])"><button class="btn sm" id="sp_sadd">Adicionar</button></div></div>
   <div class="field"><label>3 · Segredos e pistas — o que dá para descobrir nesta sessão</label><div class="clist">${sec.map(s=>secretRow(s)).join('')||'<p class="muted" style="font-size:13px">Nenhuma pista ligada a esta sessão.</p>'}</div>
     <div class="inline" style="margin-top:6px"><input id="sp_sec" placeholder="Novo segredo — Enter adiciona"><button class="btn sm" id="sp_secadd">Adicionar</button>${pend.length?`<button class="btn sm ghost" id="sp_secpull" title="Pistas que ainda não foram descobertas em outras sessões">↧ Trazer ${pend.length} ainda escondida(s)</button>`:''}</div></div>
   <div class="two">${pick('npcs',['character'],'4 · NPCs que podem aparecer')}${pick('lugares',['location'],'5 · Lugares')}</div>
   <div class="field"><label>6 · Encontros</label><div class="chips">${(x.encs||[]).map(id=>{const k=c.encounters.find(e=>e.id===id);return k?`<span class="chip">⚔️ ${esc(k.title)} <button data-unenc="${id}">✕</button></span>`:'';}).join('')}</div>
     <select id="sp_enc" style="width:auto;margin-top:6px"><option value="">+ ligar um encontro…</option>${c.encounters.filter(k=>!(x.encs||[]).includes(k.id)).map(k=>`<option value="${k.id}">${esc(k.title)} (${esc(k.diff||'')})</option>`).join('')}<option value="__new">+ criar encontro novo</option></select></div>
   <div class="field"><label>7 · Recompensas</label><textarea id="sp_rec" style="min-height:50px" placeholder="Dinheiro, itens, favores, avanço na Sequência…">${esc(x.recomp||'')}</textarea></div>
   <div class="gens"><span class="muted">Ideias rápidas:</span><button class="btn sm" data-gen="npc">🎲 NPC</button><button class="btn sm" data-gen="hook">🎲 Gancho</button><button class="btn sm" data-gen="place">🎲 Lugar</button><button class="btn sm" data-gen="twist">🎲 Reviravolta</button></div>
  </div>`;
}
const secretRow=s=>`<div class="citem secrow ${s.rev?'done':''}" data-sec="${s.id}"><button class="btn sm ${s.rev?'':'primary'}" data-srev title="${s.rev?'Esconder de novo':'Marcar como descoberto: aparece para os jogadores'}">${s.rev?'👁 descoberto':'🔒 revelar'}</button><div class="ctext">${mdInline(s.text)}</div><button class="btn sm ghost" data-secdel>✕</button></div>`;
export function bindSessionPrep(c,x,rr){
  bindDice($('#ced'));
  const touch=()=>saveDeb(c);
  $('#sp_ini').addEventListener('input',e=>{x.inicio=e.target.value;touch();});
  $('#sp_rec').addEventListener('input',e=>{x.recomp=e.target.value;touch();});
  const addScene=async()=>{const t=$('#sp_scene').value.trim();if(!t)return;x.cenas=[...(x.cenas||[]),{id:uid(),t,done:false}];await save(c);rr();setTimeout(()=>$('#sp_scene')?.focus(),20);};
  $('#sp_sadd').addEventListener('click',addScene);$('#sp_scene').addEventListener('keydown',e=>{if(e.key==='Enter')addScene();});
  document.querySelectorAll('[data-scene]').forEach(r=>{const s=x.cenas.find(i=>i.id===r.dataset.scene);
    r.querySelector('[data-stog]').addEventListener('change',async e=>{s.done=e.target.checked;await save(c);r.classList.toggle('done',s.done);});
    r.querySelector('[data-sdel]').addEventListener('click',async()=>{x.cenas=x.cenas.filter(i=>i!==s);await save(c);rr();});});
  const addSec=async()=>{const t=$('#sp_sec').value.trim();if(!t)return;c.secrets.push({id:uid(),text:t,rev:false,sess:x.id});await save(c);rr();setTimeout(()=>$('#sp_sec')?.focus(),20);};
  $('#sp_secadd').addEventListener('click',addSec);$('#sp_sec').addEventListener('keydown',e=>{if(e.key==='Enter')addSec();});
  if($('#sp_secpull'))$('#sp_secpull').addEventListener('click',async()=>{c.secrets.filter(s=>!s.rev).forEach(s=>s.sess=x.id);await save(c);rr();});
  bindSecretRows(c,rr);
  document.querySelectorAll('[data-pick]').forEach(sel=>sel.addEventListener('change',async()=>{const key=sel.dataset.pick,v=sel.value;if(!v)return;
    if(v==='__gen'){const g=key==='npcs'?gen('npc'):gen('place');genModal(g,async e=>{x[key]=[...(x[key]||[]),e.id];await save(c);rr();});sel.value='';return;}
    x[key]=[...(x[key]||[]),v];await save(c);rr();}));
  document.querySelectorAll('[data-unpick]').forEach(b=>b.addEventListener('click',async()=>{const [key,id]=b.dataset.unpick.split(':');x[key]=(x[key]||[]).filter(i=>i!==id);await save(c);rr();}));
  $('#sp_enc').addEventListener('change',async e=>{const v=e.target.value;if(!v)return;
    if(v==='__new'){const k={id:uid(),title:'Encontro da sessão '+x.num,place:(x.lugares||[])[0]||'',diff:'médio',played:false,notes:'',combatants:[],round:1,turn:0};c.encounters.push(k);x.encs=[...(x.encs||[]),k.id];await save(c);toast('Encontro criado. Monte os combatentes na aba Encontros.');rr();return;}
    x.encs=[...(x.encs||[]),v];await save(c);rr();});
  document.querySelectorAll('[data-unenc]').forEach(b=>b.addEventListener('click',async()=>{x.encs=x.encs.filter(i=>i!==b.dataset.unenc);await save(c);rr();}));
  document.querySelectorAll('[data-gen]').forEach(b=>b.addEventListener('click',()=>{const g=gen(b.dataset.gen);if(b.dataset.gen==='hook'||b.dataset.gen==='twist'){genModal(g,null,async text=>{x.cenas=[...(x.cenas||[]),{id:uid(),t:text,done:false}];await save(c);rr();});}else genModal(g,async e=>{const key=b.dataset.gen==='npc'?'npcs':'lugares';x[key]=[...(x[key]||[]),e.id];await save(c);rr();});}));
}
function bindSecretRows(c,rr){
  document.querySelectorAll('[data-sec]').forEach(r=>{const s=c.secrets.find(i=>i.id===r.dataset.sec);if(!s)return;
    r.querySelector('[data-srev]').addEventListener('click',async()=>{s.rev=!s.rev;if(s.rev)s.revAt=now();await save(c);toast(s.rev?'Descoberto! Se o mundo estiver publicado, os jogadores veem esta pista.':'Pista escondida de novo.');rr();});
    r.querySelector('[data-secdel]').addEventListener('click',async()=>{c.secrets=c.secrets.filter(i=>i!==s);await save(c);rr();});});
}

/* ================= modo mesa: a sessão aberta durante o jogo ================= */
export function tableMode(c,x,after){
  if(!x)return;ensure(c);
  const draw=()=>{const sec=c.secrets.filter(s=>s.sess===x.id),others=c.secrets.filter(s=>!s.rev&&s.sess!==x.id);
    modal(`<div class="tablemode"><div class="cph"><h3>▶ Sessão ${x.num}${x.title?' — '+esc(x.title):''}</h3><button class="btn ghost" id="mc">Fechar</button></div>
     ${x.inicio?`<div class="tmstart"><b>Começo forte</b><p>${rich(x.inicio)}</p></div>`:''}
     <div class="tmgrid"><div><h4>Cenas</h4>${(x.cenas||[]).map(s=>`<label class="tmrow ${s.done?'done':''}"><input type="checkbox" data-tsc="${s.id}" ${s.done?'checked':''}> <span>${rich(s.t)}</span></label>`).join('')||'<p class="muted">—</p>'}
       <h4>Pistas desta sessão</h4>${sec.map(s=>`<div class="tmrow ${s.rev?'done':''}"><button class="btn sm ${s.rev?'':'primary'}" data-tsr="${s.id}">${s.rev?'👁':'revelar'}</button> <span>${rich(s.text)}</span></div>`).join('')||'<p class="muted">—</p>'}
       ${others.length?`<details><summary>Outras ${others.length} pistas escondidas</summary>${others.map(s=>`<div class="tmrow"><button class="btn sm" data-tsr="${s.id}">revelar</button> <span>${rich(s.text)}</span></div>`).join('')}</details>`:''}</div>
      <div><h4>Quem pode aparecer</h4><div class="tmcards">${(x.npcs||[]).map(entById).filter(Boolean).map(e=>`<button type="button" class="tmcard" data-tent="${e.id}">${e.img?`<img src="${esc(e.img)}" alt="">`:''}<b>${esc(e.title)}</b><small>${esc(e.summary||'')}</small></button>`).join('')||'<p class="muted">—</p>'}</div>
       <h4>Onde</h4><div class="tmcards">${(x.lugares||[]).map(entById).filter(Boolean).map(e=>`<button type="button" class="tmcard" data-tent="${e.id}">${e.img?`<img src="${esc(e.img)}" alt="">`:''}<b>${esc(e.title)}</b><small>${esc(e.summary||'')}</small></button>`).join('')||'<p class="muted">—</p>'}</div>
       ${(x.encs||[]).length?`<h4>Encontros</h4><p>${(x.encs||[]).map(id=>c.encounters.find(k=>k.id===id)).filter(Boolean).map(k=>`⚔️ ${esc(k.title)}`).join('<br>')}</p>`:''}
       ${x.recomp?`<h4>Recompensas</h4><p>${esc(x.recomp)}</p>`:''}
       <h4>Anotações rápidas</h4><textarea id="tm_notes" style="min-height:90px" placeholder="O que aconteceu — vai para o diário da sessão.">${esc(x.summary||'')}</textarea></div></div>
     <div class="rowend"><button class="btn primary" id="tm_done">✔ Encerrar sessão (vira “jogada”)</button></div></div>`);
    $('#modal').classList.add('wide');
    $('#mc').addEventListener('click',()=>{closeModal();after&&after();});
    $('#modal').querySelectorAll('[data-tsc]').forEach(i=>i.addEventListener('change',async()=>{const s=x.cenas.find(z=>z.id===i.dataset.tsc);s.done=i.checked;await save(c);i.closest('.tmrow').classList.toggle('done',s.done);}));
    $('#modal').querySelectorAll('[data-tsr]').forEach(b=>b.addEventListener('click',async()=>{const s=c.secrets.find(z=>z.id===b.dataset.tsr);s.rev=!s.rev;if(s.rev){s.revAt=now();s.sess=x.id;}await save(c);draw();}));
    $('#modal').querySelectorAll('[data-tent]').forEach(b=>b.addEventListener('click',()=>openPeek(b.dataset.tent)));
    $('#modal').querySelectorAll('.wikilink').forEach(w=>w.addEventListener('click',()=>{const x=S.entities.find(e=>e.title.toLowerCase()===w.dataset.wiki.toLowerCase());if(x)openPeek(x.id);}));
    bindDice($('#modal'));
    $('#tm_notes').addEventListener('input',e=>{x.summary=e.target.value;saveDeb(c);});
    $('#tm_done').addEventListener('click',async()=>{x.st='jogada';if(!x.date){const d=new Date();x.date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}await save(c);closeModal();toast('Sessão encerrada. Complete o diário quando quiser.');after&&after();});
  };draw();
}

/* ================= segredos e pistas (todas) ================= */
export function renderSecrets(el,c,rr){
  ensure(c);const pend=c.secrets.filter(s=>!s.rev),done=c.secrets.filter(s=>s.rev).sort((a,b)=>(b.revAt||0)-(a.revAt||0));
  const sessName=id=>{const l=c.logs.find(x=>x.id===id);return l?`Sessão ${l.num}`:'';};
  el.innerHTML=`<p class="muted prephelp">Segredos são coisas que os jogadores podem descobrir. Escreva cada um numa frase, sem amarrar a uma cena só: deixe que apareçam do jeito que a mesa levar. Quando descobrirem, clique em “revelar”: se o mundo estiver publicado, a pista aparece para eles.</p>
   <div class="inline" style="margin-bottom:12px"><input id="sc_new" placeholder="Novo segredo — Enter adiciona (aceita [[links]])"><button class="btn" id="sc_add">Adicionar</button></div>
   <h4>Escondidos (${pend.length})</h4><div class="clist">${pend.map(s=>secretRow(s).replace('</div><button class="btn sm ghost" data-secdel>',`${s.sess?` <span class="pill">${esc(sessName(s.sess))}</span>`:''}</div><button class="btn sm ghost" data-secdel>`)).join('')||'<p class="muted">Nenhum.</p>'}</div>
   <h4 style="margin-top:18px">Descobertos (${done.length})</h4><div class="clist">${done.map(s=>secretRow(s)).join('')||'<p class="muted">Nenhum ainda.</p>'}</div>`;
  const add=async()=>{const t=$('#sc_new').value.trim();if(!t)return;c.secrets.push({id:uid(),text:t,rev:false});await save(c);rr();setTimeout(()=>$('#sc_new')?.focus(),20);};
  $('#sc_add').addEventListener('click',add);$('#sc_new').addEventListener('keydown',e=>{if(e.key==='Enter')add();});
  bindSecretRows(c,rr);
}

/* ================= relógios de ameaça ================= */
export function renderClocks(el,c,rr){
  ensure(c);
  el.innerHTML=`<p class="muted prephelp">Um relógio mostra uma ameaça que avança se o grupo não agir: “O ritual da Ordem Aurora”, “A Rocket toma a Silph Co.”. Pinte uma fatia quando o tempo passar ou o grupo falhar. Quando encher, acontece.</p>
   <div class="clockgrid">${c.clocks.map(k=>`<div class="clockcard ${k.fill>=k.seg?'full':''}" data-clk="${k.id}">${clockSVG(k.seg,k.fill,96,k.fill>=k.seg?'var(--danger)':'var(--accent)')}
     <input class="ctitle-in" data-kf="name" value="${esc(k.name)}" aria-label="Nome do relógio">
     <div class="inline"><button class="btn sm" data-kd="-1" aria-label="Apagar uma fatia">−</button><b>${k.fill}/${k.seg}</b><button class="btn sm" data-kd="1" aria-label="Pintar uma fatia">+</button>
       <select data-kseg aria-label="Fatias">${[4,6,8,10,12].map(n=>`<option ${n===k.seg?'selected':''}>${n}</option>`).join('')}</select></div>
     <textarea data-kf="desc" placeholder="Quando encher, acontece…" style="min-height:52px">${esc(k.desc||'')}</textarea>
     <select data-kent><option value="">— quem está por trás —</option>${ents(['faction','character']).map(e=>`<option value="${e.id}" ${k.ent===e.id?'selected':''}>${TYPES[e.type].icon} ${esc(e.title)}</option>`).join('')}</select>
     <div class="inline"><label class="pubchk ${k.pub?'on':''}"><input type="checkbox" data-kpub ${k.pub?'checked':''}> 👁 Jogadores veem</label><span class="grow"></span><button class="btn sm ghost" data-kdel>Apagar</button></div></div>`).join('')}
    <button type="button" class="clockcard clocknew" id="ck_new"><span>+</span>Novo relógio</button></div>`;
  $('#ck_new').addEventListener('click',async()=>{c.clocks.push({id:uid(),name:'Nova ameaça',seg:6,fill:0,desc:'',ent:'',pub:false});await save(c);rr();});
  el.querySelectorAll('[data-clk]').forEach(card=>{const k=c.clocks.find(i=>i.id===card.dataset.clk);
    card.querySelectorAll('[data-kd]').forEach(b=>b.addEventListener('click',async()=>{k.fill=Math.max(0,Math.min(k.seg,k.fill+ +b.dataset.kd));await save(c);if(k.fill>=k.seg)toast(`“${k.name}” encheu!`);rr();}));
    card.querySelectorAll('svg [data-seg]').forEach(p=>p.addEventListener('click',async()=>{const i=+p.dataset.seg;k.fill=k.fill===i+1?i:i+1;await save(c);rr();}));
    card.querySelector('[data-kseg]').addEventListener('change',async e=>{k.seg=+e.target.value;k.fill=Math.min(k.fill,k.seg);await save(c);rr();});
    card.querySelectorAll('[data-kf]').forEach(i=>i.addEventListener('input',()=>{k[i.dataset.kf]=i.value;saveDeb(c);}));
    card.querySelector('[data-kent]').addEventListener('change',async e=>{k.ent=e.target.value;await save(c);});
    card.querySelector('[data-kpub]').addEventListener('change',async e=>{k.pub=e.target.checked;await save(c);rr();});
    card.querySelector('[data-kdel]').addEventListener('click',async()=>{c.clocks=c.clocks.filter(i=>i!==k);await save(c);rr();});});
}

/* ================= grupo (personagens dos jogadores) ================= */
export function renderParty(el,c,rr){
  ensure(c);const pcs=c.pcs.map(entById).filter(Boolean);
  const top=e=>(e.fields||[]).filter(f=>f.k&&f.v&&!f.s&&!/^jogador$/i.test(f.k)).slice(0,6);
  el.innerHTML=`<div class="partygrid">${pcs.map(e=>`<article class="pccard"><button type="button" class="pcimg" data-ent="${e.id}">${e.img?`<img src="${esc(e.img)}" alt="">`:`<span>${esc((e.title||'?')[0])}</span>`}</button>
     <div><h3><button type="button" class="linkbtn" data-ent="${e.id}">${esc(e.title)}</button></h3><p class="muted">${esc(fieldOf(e,'Jogador')?'Jogador: '+fieldOf(e,'Jogador'):'Sem jogador')}${e.summary?' · '+esc(e.summary):''}</p>
     <dl>${top(e).map(f=>`<dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd>`).join('')}</dl></div><button class="btn sm ghost pcout" data-pcout="${e.id}" title="Tirar do grupo">✕</button></article>`).join('')}</div>
   <div class="inline" style="margin-top:14px;flex-wrap:wrap"><select id="pc_add" style="width:auto"><option value="">+ pôr um personagem no grupo…</option>${ents(['character']).filter(e=>!c.pcs.includes(e.id)).map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join('')}</select>
     <span class="muted">ou crie:</span><input id="pc_name" placeholder="Nome do personagem" style="max-width:200px"><input id="pc_player" placeholder="Jogador" style="max-width:150px"><button class="btn" id="pc_new">Criar</button></div>`;
  el.querySelectorAll('[data-ent]').forEach(b=>b.addEventListener('click',()=>openPeek(b.dataset.ent)));
  el.querySelectorAll('[data-pcout]').forEach(b=>b.addEventListener('click',async()=>{c.pcs=c.pcs.filter(i=>i!==b.dataset.pcout);await save(c);rr();}));
  $('#pc_add').addEventListener('change',async e=>{if(!e.target.value)return;c.pcs.push(e.target.value);await save(c);rr();});
  $('#pc_new').addEventListener('click',async()=>{const n=$('#pc_name').value.trim();if(!n)return toast('Escreva o nome do personagem.');const e=await createPC(n,$('#pc_player').value.trim());c.pcs.push(e.id);await save(c);rr();});
}
export async function createPC(name,player){
  const e={id:uid(),projectId:S.projectId,type:'character',title:name,summary:'Personagem de jogador',body:'',tags:['PJ'],fields:[{k:'Jogador',v:player||''}],pub:true,pubAt:now(),createdAt:now(),updatedAt:now()};
  S.entities.unshift(e);await put('entities',e);return e;
}

/* ================= geradores ================= */
const flavor=()=>{const era=curProject()?.calendar?.era||'';return /Quinta/.test(era)?'lotm':/Jornada/.test(era)?'poke':'geral';};
const T={
  geral:{prof:['taverneira','guarda da ponte','escriba','ferreiro','mercadora de especiarias','sacerdote','caçadora','contrabandista','nobre falido','curandeira','marinheiro','bibliotecário'],
    jeito:['fala baixo e olha demais para a porta','ri de tudo, inclusive do que não tem graça','manca e não admite','coleciona botões de casaco','tem a voz de quem já mandou em muita gente','esconde as mãos','repete o nome de quem fala com ele','cheira a fumaça e lavanda'],
    quer:['pagar uma dívida antes da lua cheia','encontrar o irmão desaparecido','sair da cidade sem que ninguém saiba','provar que não é culpado','vingar um amigo','conseguir um lugar na guilda','recuperar uma carta comprometedora'],
    seg:['trabalha para a facção rival','viu o crime e não contou','é procurado em outra cidade','deve a vida a um dos vilões','tem um poder que não controla','é quem mandou o grupo para cá'],
    lugar:['estalagem','ponte velha','capela abandonada','mercado coberto','torre de vigia','moinho','cais','biblioteca'],
    det:['com o teto meio desabado','onde todo mundo fala baixo','cheia de corvos','em festa','com uma porta que ninguém abre','que muda de lugar à noite'],
    perigo:['o chão cede','há alguém vigiando do alto','os donos não querem visitas','uma criatura dorme no porão','a guarda chega em minutos','o lugar está amaldiçoado'],
    hook:['Um bilhete sem assinatura marca um encontro à meia-noite.','Alguém conhecido aparece morto, mas com um sorriso.','Uma criança entrega ao grupo um objeto que não deveria existir.','Um rival oferece ajuda, e parece sincero.','O pagamento da última missão era falso.','Um sino toca na igreja abandonada.'],
    twist:['O aliado mais confiável é quem armou tudo.','O vilão está tentando impedir algo pior.','O objeto procurado já foi destruído; o que existe é uma cópia.','A vítima forjou o próprio desaparecimento.','Dois NPCs são a mesma pessoa.','A recompensa é a isca.']},
  lotm:{prof:['estivador das docas','professora de história','funcionário da Espinho Negro','vendedor de jornais','padre da Igreja da Noite Eterna','detetive particular','dono de penhores','enfermeira','alfaiate','cocheiro'],
    jeito:['ajeita o monóculo a cada frase','fala de Backlund como se fosse o paraíso','nunca tira as luvas','tem tinta nos dedos','conta as badaladas do relógio','sorri com a boca e não com os olhos'],
    quer:['comprar uma fórmula de poção','descobrir quem mandou a carta','sair de Tingen antes da Lua Vermelha','esconder que é Beyonder','encontrar o caderno da Quarta Época','pagar o aluguel da Rua Daffodil'],
    seg:['é cultista da Ordem Aurora','perdeu o controle uma vez e matou alguém','vende ingredientes falsos','ouve sussurros desde criança','está possuído pelo Parasita de Amon','é informante da Igreja das Tempestades'],
    lugar:['armazém nas docas','salão de chá','ponto de carruagens','cemitério de bairro','sala dos fundos de um pub','biblioteca da universidade','sótão de pensão'],
    det:['cheirando a querosene','com espelhos cobertos','com um gramofone tocando sozinho','sob a névoa da manhã','com marcas de giz no batente'],
    perigo:['um espírito preso ao lugar','cultistas no porão','a polícia está de olho','uma característica Beyonder esquecida','o chão é de outra época'],
    hook:['O jornal de amanhã chegou hoje, e fala do grupo.','Uma carta de tarô aparece no bolso de alguém.','Um paciente do sanatório desenha o rosto de um dos personagens.','A Lua Vermelha nasce dois dias antes do previsto.','O professor sumido manda um telegrama.'],
    twist:['Quem pediu ajuda é o Beyonder fora de controle.','O artefato selado escolheu um dos personagens.','A Igreja já sabia de tudo e deixou acontecer.','O sonho que todos tiveram é uma memória de outra pessoa.']},
  poke:{prof:['criador de Pokémon','enfermeira do Centro Pokémon','treinador de rota','pescador','recruta da Equipe Rocket','pesquisadora','vendedor da Poké Mart','guarda de rota','campista'],
    jeito:['só fala do seu Rattata','usa o boné ao contrário','anota tudo num caderninho','desafia todo mundo para batalha','tem medo de Pokémon fantasma','está sempre com fome'],
    quer:['capturar um Pokémon raro','vencer o ginásio da cidade','encontrar o Pokémon que fugiu','provar que a Rocket está na rota','completar a sua Pokédex','ganhar dinheiro para o Centro'],
    seg:['é recruta da Rocket disfarçado','roubou o Pokémon que carrega','sabe onde dorme um lendário','perdeu a insígnia e mente que tem','é parente de um líder de ginásio'],
    lugar:['caverna','rota com mato alto','casa de um colecionador','lago','prédio abandonado','farol','floresta'],
    det:['cheia de Zubat','com placas apagadas','com um Snorlax bloqueando','com rastros de pneu de bicicleta','em neblina'],
    perigo:['um bando de Spearow','recrutas da Rocket','um Pokémon selvagem nível alto','o caminho alaga','o Repelente acabou'],
    hook:['Um Pokémon ferido segue o grupo.','O Professor Carvalho pede uma entrega urgente.','Um treinador desafia: quem perder entrega a melhor Pokébola.','Na rota, uma placa nova: "Proibido passar. Ordem da Silph Co."','Um Pikachu foge com a mochila de alguém.'],
    twist:['O líder do ginásio sabia da Rocket.','O Pokémon raro é de alguém.','O rival salvou o grupo sem contar.','A recompensa é uma Pokébola vazia com um bilhete.']}};
export function gen(kind,rnd=Math.random){const pick=a=>a[Math.floor(rnd()*a.length)];const f=T[flavor()],g=T.geral,both=k=>[...f[k],...(f===g?[]:g[k].slice(0,3))];
  const style=curProject()?.calendar?.era?'imperial':'arcano';
  if(kind==='npc'){const nm=genName(style),pr=pick(both('prof'));return {kind,type:'character',title:nm,summary:pr[0].toUpperCase()+pr.slice(1),fields:[{k:'Jeito',v:pick(both('jeito'))},{k:'Quer',v:pick(both('quer'))},{k:'Segredo',v:pick(both('seg')),s:true}]};}
  if(kind==='place'){const t=pick(both('lugar'));return {kind,type:'location',title:t[0].toUpperCase()+t.slice(1)+' '+pick(both('det')),summary:'',fields:[{k:'Perigo',v:pick(both('perigo')),s:true}]};}
  if(kind==='hook')return {kind,text:pick(both('hook'))};
  return {kind:'twist',text:pick(both('twist'))};}
export function genModal(g,onEntity,onText){
  const isEnt=!!g.type;
  modal(`<h3>🎲 ${isEnt?(g.type==='character'?'NPC':'Lugar'):(g.kind==='hook'?'Gancho':'Reviravolta')}</h3>
   ${isEnt?`<div class="field"><label>Nome</label><input id="gn_t" value="${esc(g.title)}"></div>${g.summary?`<div class="field"><label>Resumo</label><input id="gn_s" value="${esc(g.summary)}"></div>`:''}
     ${g.fields.map((f,i)=>`<div class="field"><label>${esc(f.k)}${f.s?' 🔒':''}</label><input data-gf="${i}" value="${esc(f.v)}"></div>`).join('')}`:`<p class="big">${esc(g.text)}</p>`}
   <div class="rowend"><button class="btn ghost" id="mc">Fechar</button><button class="btn" id="gn_again">🎲 Outro</button>${isEnt&&onEntity?'<button class="btn primary" id="gn_ok">Criar ficha e usar</button>':''}${!isEnt&&onText?'<button class="btn primary" id="gn_ok">Pôr nas cenas</button>':''}</div>`);
  $('#mc').addEventListener('click',closeModal);
  $('#gn_again').addEventListener('click',()=>genModal(gen(g.kind==='hook'||g.kind==='twist'?g.kind:g.type==='character'?'npc':'place'),onEntity,onText));
  if($('#gn_ok'))$('#gn_ok').addEventListener('click',async()=>{
    if(!isEnt){closeModal();onText(g.text);return;}
    const e={id:uid(),projectId:S.projectId,type:g.type,title:$('#gn_t').value.trim()||g.title,summary:$('#gn_s')?$('#gn_s').value.trim():'',body:'',tags:['gerado'],
      fields:g.fields.map((f,i)=>({...f,v:$(`[data-gf="${i}"]`).value})),createdAt:now(),updatedAt:now()};
    S.entities.unshift(e);await put('entities',e);closeModal();renderNav();toast(`Ficha “${e.title}” criada.`);onEntity(e);});
}

/* ================= assistente: nova campanha ================= */
export function campaignWizard(after){
  const p=curProject();
  modal(`<h3>⚔️ Nova campanha</h3><p class="muted" style="font-size:13px">Responda o que souber agora; tudo pode mudar depois.</p>
   <div class="field"><label>Nome</label><input id="wz_n" placeholder="ex.: A Queda da Casa Voss"></div>
   <div class="two"><div class="field"><label>Sistema</label><select id="wz_s">${SYSTEMS.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div>
     <div class="field"><label>Calendário do mundo</label><select id="wz_cal"><option value="">${p.calendar?'manter: '+esc(p.calendar.name):'sem calendário'}</option><option value="loen">Loen · Quinta Época</option><option value="kanto">Kanto · Ano da Jornada</option><option value="terra">Meses da Terra</option></select></div></div>
   <div class="field"><label>Tom</label><div class="tones">${TONES.map(t=>`<button type="button" class="tone" data-wt="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div></div>
   <div class="field"><label>Premissa — do que se trata, em duas frases</label><textarea id="wz_p" style="min-height:60px"></textarea></div>
   <div class="field"><label>Jogadores — um por linha, “Jogador: Personagem”</label><textarea id="wz_pl" style="min-height:70px" placeholder="Ana: Klein Moretti&#10;Beto: Audrey Hall"></textarea></div>
   <div class="field"><label>Primeira ameaça (vira um relógio) — opcional</label><input id="wz_th" placeholder="ex.: O ritual da Ordem Aurora"></div>
   <label class="pubtoggle"><input type="checkbox" id="wz_s1" checked> Criar a Sessão 1 para preparar</label>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Criar campanha</button></div>`);
  const tones=new Set();$('#modal').querySelectorAll('[data-wt]').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.wt;tones.has(t)?tones.delete(t):tones.add(t);b.classList.toggle('on',tones.has(t));b.setAttribute('aria-pressed',tones.has(t));}));
  $('#wz_n').focus();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{
    const name=$('#wz_n').value.trim()||'Nova campanha';
    const c=ensure({id:uid(),projectId:S.projectId,name,system:$('#wz_s').value,notes:'',pitch:$('#wz_p').value.trim(),tone:[...tones],quests:[],encounters:[],logs:[],createdAt:now(),updatedAt:now()});
    const cal=$('#wz_cal').value;if(cal){p.calendar=JSON.parse(JSON.stringify(PRESETS[cal]||{name:'Calendário',era:'',months:TERRESTRE,today:{y:1,m:1,d:1}}));p.updatedAt=now();await put('projects',p);}
    for(const line of $('#wz_pl').value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)){const [a,b]=line.includes(':')?line.split(':').map(s=>s.trim()):['',line];const e=await createPC(b||a,b?a:'');c.pcs.push(e.id);}
    if(c.pcs.length){const g={id:uid(),projectId:S.projectId,name:'Grupo · '+name,color:'#d6a75c',memberIds:[...c.pcs],createdAt:now()};S.groups.push(g);await put('groups',g);}
    const th=$('#wz_th').value.trim();if(th)c.clocks.push({id:uid(),name:th,seg:6,fill:0,desc:'',ent:'',pub:false});
    if($('#wz_s1').checked)newSession(c);
    S.campaigns.push(c);await put('campaigns',c);S.campId=c.id;S.campTab='home';S.campSel=null;closeModal();renderNav();after&&after();toast('Campanha criada. Comece preparando a Sessão 1.');
  });
}

import { TYPES } from '../config.js';
import { del, put } from '../db.js';
import { S } from '../state.js';
import { renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, modal, now, toast, uid } from '../util.js';
import { byTitle } from './arvores.js';
import { localDay } from './tarefas.js';
import { stripSecrets } from '../markdown.js';
import { bindSessionPrep, campaignWizard, clockSVG, ensure, newSession, nextSession, prepChecks, renderCampHome, renderClocks, renderParty, renderSecrets, sessionPrepHTML, tableMode } from './campanha-mesa.js';
import pokedex from '@pokedata/pokedex.json';
import { bindLichCards, lichCampaignsModal, lichCardsHTML } from '../app/lich-ui.js';


/* ============ campanhas de RPG: missões, encontros (iniciativa), diário de sessões, dados ============ */
export const campById=id=>S.campaigns.find(c=>c.id===id);
export const QSTATUS={ativa:{l:'Ativa',c:'#3b82f6'},concluida:{l:'Concluída',c:'#10b981'},falhou:{l:'Falhou',c:'#ef4444'},oculta:{l:'Oculta dos jogadores',c:'#a3a3a3'}};
export const DIFF=['trivial','fácil','médio','difícil','mortal'];
export const saveCampDeb=debounce(c=>put('campaigns',c),400);
/* "2d6+3", "d20", "4d6-1d4+2" → {total, detail}; null se a expressão for inválida */
export function rollExpr(expr,rnd=Math.random){
  const s=String(expr||'').toLowerCase().replace(/\s+/g,'');
  if(!s||!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s))return null;
  let total=0,bad=false;const parts=[];
  s.replace(/([+-]?)(\d*d\d+|\d+)/g,(m,sign,term)=>{const k=sign==='-'?-1:1;
    if(term.includes('d')){let[n,f]=term.split('d');n=n===''?1:+n;f=+f;if(n<1||n>100||f<2||f>1000){bad=true;return m;}
      const rolls=Array.from({length:n},()=>1+Math.floor(rnd()*f)),sum=rolls.reduce((a,b)=>a+b,0);total+=k*sum;parts.push(`${sign}${n}d${f} [${rolls.join(', ')}]`);}
    else{total+=k*(+term);parts.push(`${sign}${term}`);}return m;});
  return bad?null:{total,detail:parts.join(' ').replace(/^\+/,'')};
}
export const CTABS=[['home',()=>'🏠 Painel'],['logs',c=>`📓 Sessões (${c.logs.length})`],['quests',c=>`🗺️ Missões (${c.quests.filter(q=>q.status==='ativa').length})`],['enc',c=>`⚔️ Encontros (${c.encounters.length})`],['secrets',c=>`🔎 Pistas (${(c.secrets||[]).filter(s=>!s.rev).length})`],['clocks',c=>`⏳ Ameaças (${(c.clocks||[]).length})`],['party',c=>`👥 Grupo (${(c.pcs||[]).length})`]];
export function renderCampaigns(m){const c=campById(S.campId);if(!c)return renderCampList(m);renderCamp(m,c);}
export function renderCampList(m){
  m.innerHTML=`<div class="viewhead"><h1>⚔️ Campanhas de RPG</h1><span class="grow"></span><button class="btn" id="lichready">🎲 Campanhas prontas</button><button class="btn primary" id="newcamp">+ Nova campanha</button></div>
   <div class="campgrid">${S.campaigns.length?S.campaigns.map(c=>{ensure(c);const nx=nextSession(c);return `<button type="button" class="campcard" data-camp="${c.id}"><span class="ck">${esc(c.system||'sistema livre')}</span><h3>${esc(c.name)}</h3>${c.pitch?`<p>${esc(c.pitch.slice(0,160))}${c.pitch.length>160?'…':''}</p>`:''}
     <div class="tones">${c.tone.map(t=>`<span class="tone on">${esc(t)}</span>`).join('')}</div>
     <div class="cstats"><span>📓 ${c.logs.filter(l=>l.st!=='planejada').length} jogada(s)</span><span>🗺️ ${c.quests.filter(q=>q.status==='ativa').length} ativa(s)</span><span>👥 ${c.pcs.length}</span>${c.clocks.length?`<span>⏳ ${c.clocks.length}</span>`:''}</div>
     ${nx?`<div class="cnextline">Próxima: Sessão ${nx.num}${nx.title?' — '+esc(nx.title):''} · preparo ${prepChecks(c,nx).filter(z=>z[0]).length}/6</div>`:''}</button>`;}).join('')
     :'<div class="empty"><div class="big">⚔️</div>Para quem mestra: painel da campanha, preparo de sessão, pistas que os jogadores descobrem, relógios de ameaça, missões, encontros e diário — tudo ligado ao seu mundo.</div>'}</div>
   ${S.campaigns.length?'':`<h3 class="lichh">Ou comece por uma campanha pronta do LICH</h3>${lichCardsHTML()}`}`;
  bindLichCards(m);$('#lichready').addEventListener('click',lichCampaignsModal);
  $('#newcamp').addEventListener('click',()=>campaignWizard(()=>renderCampaigns(m)));
  m.querySelectorAll('[data-camp]').forEach(x=>x.addEventListener('click',()=>{S.campId=x.dataset.camp;S.campSel=null;S.campTab='home';renderCampaigns(m);}));
}
export function renderCamp(m,c){
  ensure(c);if(!S.campTab||!CTABS.some(([k])=>k===S.campTab))S.campTab='home';
  const tab=S.campTab,arr=tab==='quests'?c.quests:tab==='enc'?c.encounters:c.logs;
  const label={quests:'Missão',enc:'Encontro',logs:'Sessão'}[tab];
  const special=['home','secrets','clocks','party'].includes(tab);
  let items=[...arr];
  if(tab==='quests'){const o=['ativa','oculta','concluida','falhou'];items.sort((a,b)=>o.indexOf(a.status)-o.indexOf(b.status)||a.title.localeCompare(b.title));}
  if(tab==='logs')items.sort((a,b)=>(b.num||0)-(a.num||0));
  const row=x=>{
    if(tab==='quests'){const st=QSTATUS[x.status]||QSTATUS.ativa,ob=x.objectives||[],d=ob.filter(o=>o.done).length;
      return`<div class="litem ${S.campSel===x.id?'active':''}" data-ci="${x.id}"><div class="t"><i class="ldot" style="background:${st.c}"></i> ${esc(x.title||'(sem título)')}</div><div class="s">${st.l}${ob.length?` · ${d}/${ob.length} objetivos`:''}</div></div>`;}
    if(tab==='enc')return`<div class="litem ${S.campSel===x.id?'active':''}" data-ci="${x.id}"><div class="t">${x.played?'✔︎ ':''}${esc(x.title||'(sem título)')}</div><div class="s">${esc(x.diff||'')} · ${(x.combatants||[]).length} combatente(s)</div></div>`;
    return`<div class="litem ${S.campSel===x.id?'active':''}" data-ci="${x.id}"><div class="t">${x.st==='planejada'?'<span class="stchip plan">planejada</span> ':''}Sessão ${x.num||'?'}${x.title?' — '+esc(x.title):''}</div><div class="s">${x.date?x.date.split('-').reverse().join('/'):''} ${esc(x.players||'')}${x.st==='planejada'?` · preparo ${prepChecks(c,x).filter(z=>z[0]).length}/6`:''}</div></div>`;};
  m.innerHTML=`<div class="viewhead"><button class="btn ghost sm" id="cback">← Campanhas</button><h1 id="cname" style="cursor:pointer" title="clique para editar">⚔️ ${esc(c.name)}</h1>${c.system?`<span class="pill">${esc(c.system)}</span>`:''}<span class="grow"></span>
     <button class="btn" id="cdice">🎲 Dados</button>${special?'':`<button class="btn primary" id="cadd">+ ${label}</button>`}</div>
   <div class="dicebox" id="dicebox" ${S.diceOpen?'':'style="display:none"'}></div>
   <div class="seg ctabs" style="margin-bottom:12px" role="tablist">${CTABS.map(([k,l])=>`<button class="${tab===k?'on':''}" data-ct="${k}" role="tab" aria-selected="${tab===k}">${l(c)}</button>`).join('')}</div>
   ${special?'<div id="cview" class="cview"></div>':`<div class="split"><div class="list" id="clist">${items.map(row).join('')||`<div class="empty" style="padding:24px">Nada ainda. Use + ${label}.</div>`}</div><div class="editor" id="ced"></div></div>`}`;
  const rr=()=>renderCamp(m,c);
  $('#cback').addEventListener('click',()=>{S.campId=null;S.campSel=null;renderCampaigns(m);});
  $('#cname').addEventListener('click',()=>{modal(`<h3>Campanha</h3><div class="field"><label>Nome</label><input id="ecn" value="${esc(c.name)}"></div><div class="field"><label>Sistema</label><input id="ecs" value="${esc(c.system||'')}"></div><div class="field"><label>Notas do mestre</label><textarea id="ecno" style="min-height:90px">${esc(c.notes||'')}</textarea></div>
     <div class="rowend"><button class="btn danger" id="ecdel">Apagar campanha</button><span class="grow"></span><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Salvar</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{c.name=$('#ecn').value.trim()||c.name;c.system=$('#ecs').value.trim();c.notes=$('#ecno').value;await put('campaigns',c);closeModal();rr();});
    $('#ecdel').addEventListener('click',()=>{modal(`<h3>Apagar “${esc(c.name)}”?</h3><p class="muted">Remove missões, encontros e diário desta campanha. Fichas do mundo não são tocadas.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Apagar</button></div>`);
      $('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',async()=>{S.campaigns=S.campaigns.filter(x=>x.id!==c.id);await del('campaigns',c.id);S.campId=null;closeModal();renderNav();renderCampaigns(m);});});});
  $('#cdice').addEventListener('click',()=>{S.diceOpen=!S.diceOpen;$('#dicebox').style.display=S.diceOpen?'':'none';if(S.diceOpen)drawDice();});
  if(S.diceOpen)drawDice();
  m.querySelectorAll('[data-ct]').forEach(b=>b.addEventListener('click',()=>{S.campTab=b.dataset.ct;S.campSel=null;rr();}));
  const go=(t,sel)=>{S.campTab=t;S.campSel=sel||null;rr();};
  if(special){const v=$('#cview');({home:()=>renderCampHome(v,c,go),secrets:()=>renderSecrets(v,c,rr),clocks:()=>renderClocks(v,c,rr),party:()=>renderParty(v,c,rr)})[tab]();return;}
  $('#cadd').addEventListener('click',async()=>{let x;
    if(tab==='quests'){x={id:uid(),title:'Nova missão',status:'ativa',giver:'',place:'',reward:'',desc:'',objectives:[]};c.quests.push(x);}
    else if(tab==='enc'){x={id:uid(),title:'Novo encontro',place:'',diff:'médio',played:false,notes:'',combatants:[],round:1,turn:0};c.encounters.push(x);}
    else{x=newSession(c);}
    S.campSel=x.id;c.updatedAt=now();await put('campaigns',c);rr();setTimeout(()=>{const i=$('#ced input');if(i){i.focus();i.select&&i.select();}},40);});
  $('#clist').addEventListener('click',e=>{const it=e.target.closest('[data-ci]');if(!it)return;S.campSel=it.dataset.ci;rr();});
  const x=arr.find(i=>i.id===S.campSel);
  if(!x){$('#ced').innerHTML=`<div class="empty"><div class="big">${{quests:'🗺️',enc:'⚔️',logs:'📓'}[tab]}</div>Escolha à esquerda ou crie com + ${label}.</div>`;return;}
  const touch=()=>{c.updatedAt=now();saveCampDeb(c);};
  const delBtn=`<div class="rowend"><button class="btn danger" id="cx_del">🗑️ Excluir</button></div>`;
  const bindDel=()=>$('#cx_del').addEventListener('click',async()=>{const k=tab==='quests'?'quests':tab==='enc'?'encounters':'logs';c[k]=c[k].filter(i=>i.id!==x.id);S.campSel=null;await put('campaigns',c);rr();});
  const entOpts=(types,sel)=>`<option value="">— nenhum —</option>${S.entities.filter(e=>types.includes(e.type)).sort(byTitle).map(e=>`<option value="${e.id}" ${sel===e.id?'selected':''}>${TYPES[e.type].icon} ${esc(e.title)}</option>`).join('')}`;
  const bindText=(sel,key,live)=>{const el=$(sel);el.addEventListener('input',()=>{x[key]=el.type==='checkbox'?el.checked:el.value;touch();if(live)live();});};
  const liveTitle=()=>{const t=document.querySelector(`[data-ci="${x.id}"] .t`);if(t&&tab!=='logs')t.lastChild.textContent=' '+(x.title||'(sem título)');};
  if(tab==='quests'){
    $('#ced').innerHTML=`<input id="cx_t" class="dtitle" value="${esc(x.title)}">
     <div class="two"><div class="field"><label>Situação</label><select id="cx_st">${Object.entries(QSTATUS).map(([k,v])=>`<option value="${k}" ${x.status===k?'selected':''}>${v.l}</option>`).join('')}</select></div>
       <div class="field"><label>Recompensa</label><input id="cx_rw" value="${esc(x.reward||'')}" placeholder="ex.: 300 PO, o favor do Conselho"></div></div>
     <div class="two"><div class="field"><label>Quem dá a missão</label><select id="cx_gv">${entOpts(['character','faction'],x.giver)}</select></div>
       <div class="field"><label>Onde</label><select id="cx_pl">${entOpts(['location'],x.place)}</select></div></div>
     <div class="field"><label>Descrição</label><textarea id="cx_d" style="min-height:90px">${esc(x.desc||'')}</textarea></div>
     <div class="field"><label>Objetivos</label><div class="clist" id="cx_obs">${(x.objectives||[]).map(o=>`<div class="citem ${o.done?'done':''}" data-oid="${o.id}"><input type="checkbox" data-otog ${o.done?'checked':''}><div class="ctext">${esc(o.text)}</div><button class="btn sm ghost" data-odel>✕</button></div>`).join('')}</div>
       <div class="inline" style="margin-top:6px"><input id="cx_on" placeholder="Novo objetivo — Enter adiciona"><button class="btn sm" id="cx_oa">Adicionar</button></div></div>${delBtn}`;
    bindText('#cx_t','title',liveTitle);bindText('#cx_rw','reward');bindText('#cx_d','desc');
    $('#cx_st').addEventListener('change',async()=>{x.status=$('#cx_st').value;await put('campaigns',c);rr();});
    $('#cx_gv').addEventListener('change',()=>{x.giver=$('#cx_gv').value;touch();});$('#cx_pl').addEventListener('change',()=>{x.place=$('#cx_pl').value;touch();});
    const addO=async()=>{const t=$('#cx_on').value.trim();if(!t)return;x.objectives=[...(x.objectives||[]),{id:uid(),text:t,done:false}];$('#cx_on').value='';await put('campaigns',c);rr();$('#cx_on').focus();};
    $('#cx_oa').addEventListener('click',addO);$('#cx_on').addEventListener('keydown',e=>{if(e.key==='Enter')addO();});
    $('#cx_obs').addEventListener('click',async e=>{const r=e.target.closest('[data-oid]');if(!r)return;const o=x.objectives.find(i=>i.id===r.dataset.oid);
      if('otog' in e.target.dataset){o.done=e.target.checked;await put('campaigns',c);rr();}else if('odel' in e.target.dataset){x.objectives=x.objectives.filter(i=>i.id!==o.id);await put('campaigns',c);rr();}});
  }
  else if(tab==='enc'){
    const cb=x.combatants||(x.combatants=[]);
    $('#ced').innerHTML=`<input id="cx_t" class="dtitle" value="${esc(x.title)}">
     <div class="two"><div class="field"><label>Onde</label><select id="cx_pl">${entOpts(['location'],x.place)}</select></div>
       <div class="field"><label>Dificuldade</label><select id="cx_df">${DIFF.map(d=>`<option ${x.diff===d?'selected':''}>${d}</option>`).join('')}</select></div></div>
     <div class="field"><label class="inline" style="text-transform:none;gap:6px"><input type="checkbox" id="cx_pd" ${x.played?'checked':''} style="width:auto"> já foi jogado</label></div>
     <div class="field"><label>Iniciativa · rodada <b id="cx_rd">${x.round||1}</b></label>
       <div class="initwrap"><table class="init"><thead><tr><th></th><th>Nome</th><th title="bônus de iniciativa">Bôn.</th><th>Inic.</th><th>PV</th><th>Máx</th><th></th></tr></thead>
       <tbody>${cb.map((k,i)=>`<tr data-k="${k.id}" class="${i===x.turn&&cb.length?'turn':''} ${k.hp<=0&&k.max?'down':''}"><td>${i===x.turn&&cb.length?'▶':''}</td>
         <td><input data-f="name" value="${esc(k.name)}"></td><td><input data-f="bonus" type="number" value="${k.bonus||0}" style="width:54px"></td>
         <td><div class="inline" style="gap:3px"><input data-f="init" type="number" value="${k.init??''}" style="width:58px"><button class="btn sm ghost" data-roll title="rolar d20 + bônus">🎲</button></div></td>
         <td><div class="inline" style="gap:3px"><button class="btn sm ghost" data-hp="-5">−5</button><button class="btn sm ghost" data-hp="-1">−1</button><input data-f="hp" type="number" value="${k.hp??''}" style="width:58px"><button class="btn sm ghost" data-hp="1">+1</button><button class="btn sm ghost" data-hp="5">+5</button></div></td>
         <td><input data-f="max" type="number" value="${k.max??''}" style="width:58px"></td><td><button class="btn sm ghost" data-kdel title="remover">✕</button></td></tr>`).join('')}</tbody></table></div>
       <div class="toolbar" style="margin-top:8px"><button class="btn sm" id="cx_ka">+ Combatente</button><select id="cx_kf" class="sm" style="width:auto"><option value="">+ de uma ficha…</option>${S.entities.filter(e=>e.type==='character'||(e.type==='lore'&&e.category==='criaturas')).sort(byTitle).map(e=>`<option value="${e.id}">${TYPES[e.type].icon} ${esc(e.title)}</option>`).join('')}</select><button class="btn sm" id="cx_kp">+ Pokémon</button><button class="btn sm" id="cx_ks">⇅ Ordenar por iniciativa</button><button class="btn sm" id="cx_kr">🎲 Rolar todas</button><button class="btn sm primary" id="cx_kn">▶ Próximo turno</button><button class="btn sm ghost" id="cx_k0">↺ Reiniciar</button></div></div>
     <div class="field"><label>Notas do encontro</label><textarea id="cx_n" style="min-height:80px">${esc(x.notes||'')}</textarea></div>${delBtn}`;
    bindText('#cx_t','title');bindText('#cx_n','notes');$('#cx_t').addEventListener('change',()=>rr());
    $('#cx_pl').addEventListener('change',()=>{x.place=$('#cx_pl').value;touch();});
    $('#cx_df').addEventListener('change',async()=>{x.diff=$('#cx_df').value;await put('campaigns',c);rr();});
    $('#cx_pd').addEventListener('change',async()=>{x.played=$('#cx_pd').checked;await put('campaigns',c);rr();});
    const tb=$('#ced .init tbody'),num=v=>v===''?null:Number(v);
    tb.addEventListener('input',e=>{const tr=e.target.closest('[data-k]'),f=e.target.dataset.f;if(!tr||!f)return;const k=cb.find(i=>i.id===tr.dataset.k);k[f]=f==='name'?e.target.value:num(e.target.value);touch();});
    tb.addEventListener('change',e=>{if(['hp','max'].includes(e.target.dataset.f))rr();});
    tb.addEventListener('click',async e=>{const tr=e.target.closest('[data-k]');if(!tr)return;const k=cb.find(i=>i.id===tr.dataset.k),d=e.target.dataset;
      if('roll' in d){k.init=1+Math.floor(Math.random()*20)+(k.bonus||0);}
      else if(d.hp){k.hp=(k.hp??k.max??0)+Number(d.hp);}
      else if('kdel' in d){const i=cb.indexOf(k);cb.splice(i,1);if(x.turn>=cb.length)x.turn=0;}
      else return;await put('campaigns',c);rr();});
    $('#cx_kf').addEventListener('change',async()=>{const e=S.entities.find(x=>x.id===$('#cx_kf').value);if(!e)return;const k=fromEntity(e,cb);cb.push(k);await put('campaigns',c);rr();toast(`${k.name} entrou com ${k.max??'?'} de Vida.`);});
    $('#cx_kp').addEventListener('click',()=>pokemonPicker(async k=>{cb.push({...k,id:uid(),name:k.name+(cb.filter(x=>x.name.startsWith(k.name)).length?' '+(cb.filter(x=>x.name.startsWith(k.name)).length+1):'')});await put('campaigns',c);rr();}));
    $('#cx_ka').addEventListener('click',async()=>{cb.push({id:uid(),name:'Combatente '+(cb.length+1),bonus:0,init:null,hp:null,max:null});await put('campaigns',c);rr();});
    $('#cx_ks').addEventListener('click',async()=>{const cur=cb[x.turn];cb.sort((a,b)=>(b.init??-99)-(a.init??-99)||(b.bonus||0)-(a.bonus||0));x.turn=Math.max(0,cb.indexOf(cur));await put('campaigns',c);rr();});
    $('#cx_kr').addEventListener('click',async()=>{cb.forEach(k=>k.init=1+Math.floor(Math.random()*20)+(k.bonus||0));cb.sort((a,b)=>b.init-a.init||(b.bonus||0)-(a.bonus||0));x.turn=0;x.round=1;await put('campaigns',c);rr();});
    $('#cx_kn').addEventListener('click',async()=>{if(!cb.length)return;let t=x.turn,guard=0;do{t=(t+1)%cb.length;if(t===0)x.round=(x.round||1)+1;guard++;}while(cb[t].max&&cb[t].hp<=0&&guard<=cb.length);x.turn=t;await put('campaigns',c);rr();});
    $('#cx_k0').addEventListener('click',async()=>{x.turn=0;x.round=1;await put('campaigns',c);rr();});
  }
  else{
    const mode=x.st==='planejada'&&S.sessMode!=='diary'?'prep':(S.sessMode==='prep'?'prep':'diary');
    const head=`<div class="sesshead"><div class="seg"><button class="${mode==='prep'?'on':''}" data-sm="prep">📝 Preparar</button><button class="${mode==='diary'?'on':''}" data-sm="diary">📓 O que aconteceu</button></div>
      <select id="cx_st" style="width:auto"><option value="planejada" ${x.st==='planejada'?'selected':''}>planejada</option><option value="jogada" ${x.st!=='planejada'?'selected':''}>jogada</option></select><span class="grow"></span><button class="btn primary" id="cx_mesa">▶ Modo mesa</button></div>`;
    const bindHead=()=>{document.querySelectorAll('[data-sm]').forEach(b=>b.addEventListener('click',()=>{S.sessMode=b.dataset.sm;rr();}));
      $('#cx_st').addEventListener('change',async()=>{x.st=$('#cx_st').value;S.sessMode=null;await put('campaigns',c);rr();});
      $('#cx_mesa').addEventListener('click',()=>tableMode(c,x,rr));};
    if(mode==='prep'){
      $('#ced').innerHTML=head+`<div class="two"><div class="field"><label>Sessão nº</label><input id="cx_num" type="number" min="1" value="${x.num||1}"></div><div class="field"><label>Data marcada</label><input id="cx_dt" type="date" value="${x.date||''}"></div></div>
       <div class="field"><label>Título</label><input id="cx_t" value="${esc(x.title||'')}" placeholder="ex.: O cerco começa"></div>${sessionPrepHTML(c,x)}${delBtn}`;
      bindHead();bindText('#cx_t','title');bindText('#cx_dt','date');['#cx_t','#cx_dt'].forEach(s=>$(s).addEventListener('change',()=>rr()));
      $('#cx_num').addEventListener('change',async()=>{x.num=Number($('#cx_num').value)||x.num;await put('campaigns',c);rr();});
      bindSessionPrep(c,x,rr);bindDel();return;
    }
    $('#ced').innerHTML=head+`<div class="two"><div class="field"><label>Sessão nº</label><input id="cx_num" type="number" min="1" value="${x.num||1}"></div><div class="field"><label>Data</label><input id="cx_dt" type="date" value="${x.date||''}"></div></div>
     <div class="field"><label>Título</label><input id="cx_t" value="${esc(x.title||'')}" placeholder="ex.: O cerco começa"></div>
     <div class="field"><label>Quem jogou</label><input id="cx_pp" value="${esc(x.players||'')}" placeholder="ex.: Ana (Lyra), Beto (Thorg), Caio (Sef)"></div>
     <div class="field"><label>O que aconteceu</label><textarea id="cx_sm" style="min-height:160px" spellcheck="true">${esc(x.summary||'')}</textarea></div>
     <div class="field"><label>Tesouros, XP, ganchos para a próxima — um gancho por linha</label><textarea id="cx_lt" style="min-height:70px">${esc(x.loot||'')}</textarea></div>
     <div class="toolbar"><label class="pubchk ${x.pub?'on':''}"><input type="checkbox" id="cx_pub" ${x.pub?'checked':''}> 👁 Jogadores veem esta sessão</label><button class="btn sm" id="cx_hk" title="Cada linha dos ganchos vira uma missão oculta">🗺️ Ganchos → missões</button><button class="btn sm" id="cx_jr" title="Copia a sessão em Markdown para colar no Jornal da Campanha">📋 Copiar para o Jornal</button></div>${delBtn}`;
    bindText('#cx_t','title');bindText('#cx_pp','players');bindText('#cx_sm','summary');bindText('#cx_lt','loot');bindText('#cx_dt','date');
    $('#cx_num').addEventListener('change',async()=>{x.num=Number($('#cx_num').value)||x.num;await put('campaigns',c);rr();});
    ['#cx_t','#cx_dt','#cx_pp'].forEach(s=>$(s).addEventListener('change',()=>rr()));
    bindHead();
    $('#cx_pub').addEventListener('change',async()=>{x.pub=$('#cx_pub').checked;if(x.pub)x.pubAt=now();await put('campaigns',c);rr();});
    $('#cx_hk').addEventListener('click',async()=>{const hooks=hooksOf(x.loot);if(!hooks.length)return toast('Escreva os ganchos, um por linha, no campo de baixo.');
      const have=new Set(c.quests.map(q=>q.title.toLowerCase()));const add=hooks.filter(h=>!have.has(h.toLowerCase()));
      for(const h of add)c.quests.push({id:uid(),title:h,status:'oculta',giver:'',place:'',reward:'',desc:`Gancho da sessão ${x.num}${x.title?' — '+x.title:''}.`,objectives:[]});
      await put('campaigns',c);toast(add.length?`${add.length} missão(ões) criada(s), ocultas até você revelar.`:'Esses ganchos já viraram missões.');});
    $('#cx_jr').addEventListener('click',async()=>{const t=journalMD(c,x);try{await navigator.clipboard.writeText(t);toast('Copiado. Cole no Jornal da Campanha.');}catch{modal(`<h3>Copiar para o Jornal</h3><textarea style="min-height:240px">${esc(t)}</textarea><div class="rowend"><button class="btn primary" id="mc">Fechar</button></div>`);$('#mc').addEventListener('click',closeModal);}});
  }
  bindDel();
}
export function drawDice(){
  const b=$('#dicebox');if(!b)return;
  b.innerHTML=`<div class="toolbar" style="margin:0">${[4,6,8,10,12,20,100].map(f=>`<button class="btn sm" data-die="d${f}">d${f}</button>`).join('')}
    <input id="dx" placeholder="ou digite: 2d6+3" style="width:150px"><button class="btn sm primary" id="dxr">Rolar</button></div>
    <div class="dlog">${S.diceLog.map((r,i)=>`<div class="${i===0?'last':''}"><b>${r.total}</b> <span class="muted">${esc(r.expr)} → ${esc(r.detail)}</span>${r.crit?` <span class="pill" style="color:${r.crit==='20'?'var(--ok)':'var(--danger)'}">${r.crit==='20'?'crítico!':'falha crítica'}</span>`:''}</div>`).join('')||'<span class="muted" style="font-size:12px">As rolagens aparecem aqui.</span>'}</div>`;
  const roll=ex=>{const r=rollExpr(ex);if(!r)return toast('Expressão inválida. Ex.: d20, 2d6+3, 4d6-1');
    const single=/^1?d20$/.test(String(ex).toLowerCase().replace(/\s+/g,''));
    S.diceLog.unshift({expr:ex,total:r.total,detail:r.detail,crit:single&&r.total===20?'20':single&&r.total===1?'1':''});S.diceLog=S.diceLog.slice(0,8);drawDice();};
  b.querySelectorAll('[data-die]').forEach(x=>x.addEventListener('click',()=>roll(x.dataset.die)));
  $('#dxr').addEventListener('click',()=>roll($('#dx').value));$('#dx').addEventListener('keydown',e=>{if(e.key==='Enter')roll($('#dx').value);});
}

/* ---- combatentes que vêm das fichas e da Pokédex ---- */
const fnum=(e,keys)=>{const f=(e.fields||[]).find(x=>keys.includes(String(x.k||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()));const m=f&&String(f.v).match(/-?\d+/);return m?+m[0]:null;};
export function fromEntity(e,cb=[]){
  const hp=fnum(e,['vida','pv','hp','pontos de vida']),agi=fnum(e,['iniciativa','agi','agilidade']);
  const same=cb.filter(k=>k.entityId===e.id).length;
  return {id:uid(),entityId:e.id,name:e.title+(same?' '+(same+1):''),bonus:agi??0,init:null,hp,max:hp};
}
/* status no nível L, igual à Pokédex do LICH */
export const pokeStats=(p,L)=>{const[h,a,d,sa,sd,sp]=p.b;return{vida:Math.floor(2*h*L/100)+L+10,AGI:1+Math.floor(sp/25),CD:10+Math.floor((d+sd)/50)+Math.floor(L/10)};};
export const POKE=pokedex.P;
export function pokemonPicker(onPick){
  modal(`<h3>+ Pokémon no encontro</h3><div class="two"><div class="field"><label>Espécie</label><input id="pk_q" list="pk_list" placeholder="nome ou número"><datalist id="pk_list">${POKE.map(p=>`<option value="${p.n} · ${esc(p.nm)}">`).join('')}</datalist></div>
   <div class="field"><label>Nível</label><input id="pk_l" type="number" min="1" max="100" value="5"></div></div><p class="muted" id="pk_info" style="min-height:2.6em;font-size:13px"></p>
   <div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">Adicionar</button></div>`);
  const find=()=>{const v=$('#pk_q').value.trim().toLowerCase();const n=parseInt(v,10);return POKE.find(p=>p.n===n)||POKE.find(p=>p.nm.toLowerCase()===v.replace(/^\d+\s*·\s*/,''))||POKE.find(p=>p.nm.toLowerCase().startsWith(v));};
  const info=()=>{const p=find(),L=Math.max(1,Math.min(100,+$('#pk_l').value||5));if(!p){$('#pk_info').textContent='';return;}const s=pokeStats(p,L);$('#pk_info').textContent=`${p.nm} · ${p.t.join('/')} · nível ${L}: ${s.vida} de Vida, AGI ${s.AGI}, CD de captura base ${s.CD}.`;};
  $('#pk_q').addEventListener('input',info);$('#pk_l').addEventListener('input',info);$('#pk_q').focus();
  $('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',()=>{const p=find();if(!p)return toast('Escolha uma espécie da lista.');const L=Math.max(1,Math.min(100,+$('#pk_l').value||5));const s=pokeStats(p,L);
    closeModal();onPick({name:`${p.nm} nv. ${L}`,poke:p.n,lv:L,bonus:s.AGI,init:null,hp:s.vida,max:s.vida});});
}
/* ---- diário ---- */
export const hooksOf=t=>String(t||'').split(/\r?\n/).map(l=>l.replace(/^\s*[-*•\d.)]+\s*/,'').trim()).filter(l=>l.length>3&&!/^(xp|tesouro|ouro|libras?)\b/i.test(l));
export function journalMD(c,x){
  const d=x.date?x.date.split('-').reverse().join('/'):'';
  return `## Sessão ${x.num||''}${x.title?' — '+x.title:''}\n*${[d,c.name,x.players].filter(Boolean).join(' · ')}*\n\n${stripSecrets(x.summary||'').trim()}\n${x.loot?`\n**Tesouros e ganchos**\n${stripSecrets(x.loot).trim().split(/\r?\n/).map(l=>l.trim()?'- '+l.replace(/^\s*[-*•]\s*/,''):'').filter(Boolean).join('\n')}\n`:''}`;
}

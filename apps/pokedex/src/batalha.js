// Batalha ao vivo, evolução, apelidos e PC, jornada do treinador e "rolar o mato" pelo mapa.
// Dados no Firebase (/pkx): bat (a batalha, só o Mestre grava), bcmd/<treinador> (golpe que o jogador escolheu),
// nick/<treinador>/<nº> (apelidos), evo (última evolução, para a animação) e hist/<treinador>/<id> (jornada).
import {SFX} from './sfx.js';

export {attack,dieOf} from './regras-batalha.js';
/* "Ivysaur (nível 16)", "Vaporeon (Pedra da Água), Jolteon (Pedra do Trovão)" → [{nm,lv,how}] */
export function evolutionsOf(p){
  return String(p.ev||'').split(/,\s*|\s+ou\s+/).map(x=>x.match(/^\s*([^(]+?)\s*\(([^)]*)\)/)).filter(Boolean).map(m=>({nm:m[1].trim(),how:m[2].trim(),lv:+((m[2].match(/n[ií]vel\s*(\d+)/i)||[])[1]||0)}));
}

export function installBattle(C){
const {$,esc,st,byNo,img,toast,FB}=C;
const S={bat:null,bcmd:{},nick:{},evo:null,hist:{},live:null,hp:{}};
let own=false;FB.token&&FB.token().then(t=>{own=!!t});
const tname=t=>(C.TR()[t]||{}).nome||'?';
const lvOf=(t,n)=>((C.TR()[t]||{}).lvs||{})[n]||5;
const nickOf=(t,n)=>((S.nick[t]||{})[n])||'';
const label=(t,n)=>nickOf(t,n)||byNo(n).nm;
const maxHp=(t,n)=>st(byNo(n),lvOf(t,n)).vida;
const hpOf=(t,n)=>{const v=(S.hp[t]||{})[n];return v==null?maxHp(t,n):Math.max(0,Math.min(maxHp(t,n),+v))};
/* ficha de batalha de um Pokémon do treinador (usada pela tela de batalha) */
C.isShiny=(t,n)=>!!(((C.TR()[t]||{}).sh||{})[n]);
C.mon=(t,n)=>({n,lv:lvOf(t,n),hp:hpOf(t,n),max:maxHp(t,n),nm:label(t,n),...(C.isShiny(t,n)?{sh:1}:{}),...(C.bsOf&&C.bsOf(t,n)?{bs:C.bsOf(t,n)}:{})});
C.hooks.monInfo=(t,n)=>C.FBMODE()?C.mon(t,n):null;
C.trainerName=tname;
const writeM=(p,v)=>FB.write(p,v).catch(()=>toast(own?'Não deu para salvar. Confira a internet.':'Conecte a conta do Mestre (🔑) primeiro.'));
const writeO=(p,v)=>FB.writeOpen(p,v).catch(()=>toast('Não deu para salvar. Confira a internet.'));

/* ---------- jornada ---------- */
C.journal=(t,k,tx)=>{if(!t||!C.canEdit())return;writeM(`hist/${t}/h${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`,{k,tx,t:Date.now()})};
const ICON={cap:'🔴',ins:'🏅',evo:'✨',tro:'🔁',bat:'⚔️',cen:'🏥',loc:'📍'};

/* ---------- evolução (animação para todos) ---------- */
const eo=document.createElement('div');eo.className='evoov';eo.hidden=true;eo.setAttribute('role','dialog');eo.setAttribute('aria-live','polite');document.body.appendChild(eo);
let seenEvo=0;try{seenEvo=+(sessionStorage.getItem('dexEvoSeen')||0)}catch(e){}
function showEvo(e){if(!e||e.ts<=seenEvo||Date.now()-e.ts>120000){return}seenEvo=e.ts;try{sessionStorage.setItem('dexEvoSeen',e.ts)}catch(x){}
 const a=byNo(e.from),z=byNo(e.to);const red=document.documentElement.classList.contains('menos-anim')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 eo.innerHTML=`<div class="ebox${red?' calmo':''}"><div class="estage"><span class="eglow"></span><img class="e1" src="${img(e.from)}" alt=""><img class="e2" src="${img(e.to)}" alt=""><span class="eflash"></span></div><p class="e0">O quê? ${esc(e.nick||a.nm)} está evoluindo!</p><p class="e3">Parabéns! ${esc(e.nick||a.nm)} de ${esc(tname(e.t))} evoluiu para <b>${esc(z.nm)}</b>!</p><button type="button">Fechar</button></div>`;
 eo.hidden=false;SFX.shine&&SFX.shine();SFX.badge&&setTimeout(()=>SFX.badge(),red?600:4600);eo.querySelector('button').onclick=()=>{eo.hidden=true};setTimeout(()=>{eo.hidden=true},13000)}
async function evolve(t,from,to){
 const REG=C.TREG(),T=C.TR();if(!REG[t]||REG[t][from]!==2)return toast('Este treinador não tem esse Pokémon.');
 const nk=nickOf(t,from),lv=lvOf(t,from),hp=(S.hp[t]||{})[from];
 const ev=C.estEvolve?await C.estEvolve(t,from,to):null;
 /* aplica na ficha ATUAL (ela pode ser recarregada do banco durante cada gravação): repetido antes de cada gravação */
 const xpf=((T[t]||{}).xp||{})[from];
 const aplicar=()=>{const R2=C.TREG(),T2=C.TR();if(!R2[t]||!T2[t])return false;R2[t][from]=ev&&ev.ainda?2:1;R2[t][to]=2;
  if(!(ev&&ev.temAlvo)){T2[t].lvs={...(T2[t].lvs||{}),[to]:lv};if(xpf)T2[t].xp={...(T2[t].xp||{}),[to]:xpf}}
  if(!(ev&&ev.ainda)&&T2[t].xp&&T2[t].xp[from]){T2[t].xp={...T2[t].xp};delete T2[t].xp[from]}return true};
 if(!aplicar())return;
 const eq=[...new Set(C.teamOf(t).map(n=>n===from?to:n))];C.setEQP(t,eq);C.saveCache();C.render();
 try{aplicar();await C.writeTrainer(t);aplicar();await C.saveTr(t);aplicar();await C.writeTrainer(t);await FB.writeOpen('eqp/'+t,eq.length?eq:null);
  if(nk){await FB.writeOpen(`nick/${t}/${to}`,nk);await FB.writeOpen(`nick/${t}/${from}`,null)}
  if(hp!=null){const nm=st(byNo(to),lv).vida,om=st(byNo(from),lv).vida;await FB.write(`hp/${t}/${to}`,Math.max(0,Math.min(nm,+hp+nm-om)));await FB.write(`hp/${t}/${from}`,null)}
  C.musicaEvento&&C.musicaEvento('evolucao',14000);await FB.write('evo',{t,from,to,nick:nk||'',ts:Date.now()});C.journal(t,'evo',`${nk||byNo(from).nm} evoluiu para ${byNo(to).nm}`)}
 catch(e){toast('Não deu para salvar a evolução. Confira a internet.')}
}

C.evolve=evolve;
/* ---------- ficha do treinador: equipe, PC, apelidos, evolução e jornada ---------- */
const prevTE=C.hooks.trainerExtra,prevBT=C.hooks.bindTrainer,prevCE=C.hooks.capExtra,prevBC=C.hooks.bindCap,prevStart=C.hooks.start;
C.hooks.trainerExtra=(id,edit)=>{
 const base=prevTE(id,edit);if(!C.FBMODE())return base;
 const owner=C.isP()&&C.ME()===id,master=!C.isP()&&C.canEdit();
 const eq=C.teamOf(id),pc=C.capOf(id).filter(n=>!eq.includes(n));
 const row=(n,inTeam)=>{const p=byNo(n),lv=lvOf(id,n),evs=evolutionsOf(p).map(e=>({...e,to:C.P.find(q=>q.nm===e.nm)})).filter(e=>e.to);
  const sh=C.isShiny(id,n);
  return `<li class="${inTeam&&hpOf(id,n)<=0?'ko':''}"><img src="${img(n)}" alt="" class="${sh?'shiny':''}" style="${sh?C.shStyle(n):''}"><span class="pn"><b>${sh?'✦ ':''}${esc(label(id,n))}</b>${nickOf(id,n)?` <small>(${esc(p.nm)})</small>`:''}<small>Nv ${lv}${inTeam?(hpOf(id,n)<=0?' · <b class="sv">✖ Sem Vida</b>':` · ${hpOf(id,n)}/${maxHp(id,n)} de Vida`):''}</small>${C.xpBar?C.xpBar(id,n):''}</span>
   <span class="pa">${owner||master?`<button type="button" data-nick="${n}" title="Dar apelido">✏️</button>`:''}${owner&&!inTeam&&eq.length<6?`<button type="button" data-toteam="${n}">→ Equipe</button>`:''}${owner&&inTeam?`<button type="button" data-topc="${n}">→ PC</button>`:''}${(owner||master)&&inTeam&&C.itemBtns?C.itemBtns(id,n):''}
   ${master?`<button type="button" class="xpb" data-xp="${n}" title="Dar XP">+XP</button>`:''}${master?`<button type="button" class="shb ${sh?'on':''}" data-shiny="${n}" title="${sh?'Tirar o shiny':'Marcar como shiny'}">✦</button>`:''}${master?evs.map(e=>`<button type="button" class="evb ${e.lv&&lv<e.lv?'early':''}" data-evo="${n}" data-to="${e.to.n}" title="${esc(e.how)}">✨ ${esc(e.nm)}${e.lv&&lv<e.lv?` (nv ${e.lv})`:''}</button>`).join(''):''}</span></li>`};
 const H=Object.values(S.hist[id]||{}).sort((a,b)=>b.t-a.t).slice(0,12);
 return base+`<div class="xbt"><h3 class="th">Equipe</h3><ul class="plist">${eq.map(n=>row(n,true)).join('')}</ul>
  ${pc.length?`<p class="sub" style="margin:10px 0 4px">Fora da equipe (${pc.length})</p><ul class="plist pc">${pc.map(n=>row(n,false)).join('')}</ul>`:''}${C.estResumo?C.estResumo(id):''}${C.misHTML?C.misHTML(id):''}${C.rouboHTML?C.rouboHTML(id):''}${C.conqHTML?C.conqHTML(id):''}${C.mosHTML?C.mosHTML():''}
  ${master?'<p class="note">✨ mostra para quem a espécie evolui. Ela fica marcada em amarelo se ainda não chegou no nível; você decide.</p>':''}
  <h3 class="th">📜 Jornada</h3>${H.length?`<ol class="jlist">${H.map(h=>`<li><span>${ICON[h.k]||'•'}</span> ${esc(h.tx)} <small>${new Date(h.t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</small></li>`).join('')}</ol>`:'<p class="note">As capturas, insígnias, trocas, evoluções e vitórias aparecem aqui.</p>'}</div>`};
C.hooks.bindTrainer=t=>{prevBT(t);const root=$('out');if(!root||!C.FBMODE())return;C.estBind&&C.estBind(root,t);C.xpBind&&C.xpBind(root,t);C.misBind&&C.misBind(root,t);C.itemBind&&C.itemBind(root,t);
 root.querySelectorAll('[data-nick]').forEach(b=>b.onclick=()=>{const n=+b.dataset.nick;const li=b.closest('li');const cur=nickOf(t,n);
  li.querySelector('.pn').innerHTML=`<form class="nkf"><input maxlength="20" value="${esc(cur)}" placeholder="${esc(byNo(n).nm)}" aria-label="Apelido"><button>Salvar</button></form>`;const f=li.querySelector('form');f.querySelector('input').focus();
  f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value.trim().slice(0,20);(S.nick[t]=S.nick[t]||{})[n]=v;writeO(`nick/${t}/${n}`,v||null);C.render()}});
 const setTeam=async eq=>{C.setEQP(t,eq);C.render();await writeO('eqp/'+t,eq.length?eq:null)};
 root.querySelectorAll('[data-toteam]').forEach(b=>b.onclick=()=>{const eq=C.teamOf(t);if(eq.length>=6)return toast('A equipe já tem 6.');setTeam([...eq,+b.dataset.toteam])});
 root.querySelectorAll('[data-topc]').forEach(b=>b.onclick=()=>setTeam(C.teamOf(t).filter(n=>n!==+b.dataset.topc)));
 root.querySelectorAll('[data-shiny]').forEach(b=>b.onclick=async()=>{const n=+b.dataset.shiny,tr=C.TR()[t];if(!tr)return;tr.sh={...(tr.sh||{})};if(tr.sh[n])delete tr.sh[n];else tr.sh[n]=1;C.render();await C.saveTr(t)});
 root.querySelectorAll('[data-evo]').forEach(b=>b.onclick=()=>{if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirmar evolução';return}evolve(t,+b.dataset.evo,+b.dataset.to)});
};

/* ---------- mapa: rolar o mato no lugar escolhido ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mapmato');if(!b)return;const sel=+(C.load('dexMap')||0);C.save('dexR',sel);C.setT('mato');setTimeout(()=>{const r=$('rmato');if(r)r.click()},80)});

/* ---------- assinaturas ---------- */
C.hooks.start=()=>{prevStart&&prevStart();if(!C.FBMODE())return;
 FB.stream('nick',v=>{S.nick=v&&typeof v=='object'?v:{};if(C.tab()=='trein'&&!document.activeElement?.closest?.('.nkf'))C.render()},()=>{});
 FB.stream('evo',v=>{S.evo=v;if(v&&v.ts)showEvo(v)},()=>{});
 FB.stream('hist',v=>{S.hist=v&&typeof v=='object'?v:{};if(C.tab()=='trein')C.render()},()=>{});
 FB.stream('live',v=>{S.live=v&&typeof v=='object'?v:null},()=>{});
 FB.stream('hp',v=>{S.hp=v&&typeof v=='object'?v:{}},()=>{});
};
}

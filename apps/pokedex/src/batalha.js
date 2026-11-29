// Batalha ao vivo, evolução, apelidos e PC, jornada do treinador e "rolar o mato" pelo mapa.
// Dados no Firebase (/pkx): bat (a batalha, só o Mestre grava), bcmd/<treinador> (golpe que o jogador escolheu),
// nick/<treinador>/<nº> (apelidos), evo (última evolução, para a animação) e hist/<treinador>/<id> (jornada).
import {SFX} from './sfx.js';

/* ---------- regras da batalha (sem tela: dá para testar) ---------- */
export const dieOf=m=>m&&m[4]?[+m[4][0],+m[4].slice(1)]:null;
export function attack({MV,st,byNo,mult,SPEC},atk,def,i,rnd=Math.random){
  const m=MV[i],pa=byNo(atk.n),pd=byNo(def.n),sp=SPEC.includes(m[1]),s=st(pa,atk.lv),a=sp?s.INT:s.FOR,cd=st(pd,def.lv).CD;
  const r=1+Math.floor(rnd()*20),who=atk.nm||pa.nm,out={r,tot:r+a,cd,dmg:0,hit:false,mul:1,txt:''};
  const die=dieOf(m);
  if(!die){out.txt=`${who} usou ${m[0]}. ${m[5]||'Efeito à escolha do Mestre.'}`;return out;}
  out.hit=r===20||(r!==1&&r+a>=cd);
  if(!out.hit){out.txt=`${who} usou ${m[0]}: ${r===1?'1 natural, errou feio':`errou (${r}+${a}=${r+a} contra ${cd})`}.`;return out;}
  const crit=r===20||(r===19&&/Crítico com 19/.test(m[5]||''));const n=die[0]*(crit?2:1);let sum=0;for(let k=0;k<n;k++)sum+=1+Math.floor(rnd()*die[1]);
  const stab=pa.t.includes(m[1])?2:0;out.mul=mult(m[1],pd.t);out.dmg=out.mul===0?0:Math.max(1,Math.floor((sum+a+stab)*out.mul));
  const ef=out.mul===0?' Não afeta…':out.mul>=2?' É super eficaz!':out.mul<1?' Não é muito eficaz…':'';
  out.txt=`${who} usou ${m[0]}: ${crit?'CRÍTICO! ':''}${out.dmg} de dano.${ef}`;return out;
}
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
const writeM=(p,v)=>FB.write(p,v).catch(()=>toast(own?'Não deu para salvar. Confira a internet.':'Conecte a conta do Mestre (🔑) primeiro.'));
const writeO=(p,v)=>FB.writeOpen(p,v).catch(()=>toast('Não deu para salvar. Confira a internet.'));

/* ---------- jornada ---------- */
C.journal=(t,k,tx)=>{if(!t||!C.canEdit())return;writeM(`hist/${t}/h${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`,{k,tx,t:Date.now()})};
const ICON={cap:'🔴',ins:'🏅',evo:'✨',tro:'🔁',bat:'⚔️'};

/* ---------- tela da batalha (todos veem) ---------- */
const ov=document.createElement('div');ov.className='batov';ov.hidden=true;ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Batalha');
document.body.appendChild(ov);
let closedId='';try{closedId=sessionStorage.getItem('dexBatClosed')||''}catch(e){}
function side(x,who){const p=byNo(x.n),pct=Math.max(0,Math.round(x.hp/x.max*100));
 return `<div class="bside ${who}"><div class="binfo"><b>${esc(x.nm||p.nm)}</b> <small>Nv ${x.lv}${x.t?' · '+esc(tname(x.t)):''}</small><div class="bhp"><i style="width:${pct}%" class="${pct<=20?'r':pct<=50?'y':''}"></i></div><small>${x.hp}/${x.max}</small></div><img src="${img(x.n)}" alt="${esc(p.nm)}" class="${x.hp<=0?'ko':''}"></div>`}
function moves(x){return C.knownIdx(x.n,x.lv).map(i=>{const m=C.MV[i];return `<button type="button" data-mv="${i}" style="--tc:${C.TC[m[1]]||'#888'}"><b>${esc(m[0])}</b><small>${esc(m[1])}${m[4]?'':' · efeito'}</small></button>`}).join('')}
let lastLog=0;
function drawBat(){
 const b=S.bat;if(!b||closedId===b.id&&!C.canEdit()){ov.hidden=true;return}
 const me=C.ME(),mine=C.isP()&&b.A.t===me,master=C.canEdit()&&!C.isP();
 const turnTxt=b.st==='fim'?`${b.win==='A'?esc(b.A.nm||byNo(b.A.n).nm):esc(b.B.nm||byNo(b.B.n).nm)} venceu!`:`Vez de ${esc((b.turn==='A'?b.A:b.B).nm||byNo((b.turn==='A'?b.A:b.B).n).nm)}`;
 const waiting=b.st!=='fim'&&b.turn==='A'&&S.bcmd[b.A.t]&&S.bcmd[b.A.t].ts>(b.lc||0);
 ov.hidden=false;ov.classList.toggle('mini',master);
 ov.innerHTML=`<div class="bbox"><div class="barena">${side(b.B,'foe')}${side(b.A,'ally')}</div>
  <p class="blog" aria-live="polite">${(b.log||[]).slice(-3).map(l=>esc(l.tx)).join('<br>')||'A batalha começou!'}</p>
  <p class="bturn">${turnTxt}${waiting?' · golpe escolhido, o Mestre resolve…':''}</p>
  ${b.st!=='fim'&&mine&&b.turn==='A'&&!waiting?`<div class="bmoves">${moves(b.A)}</div>`:''}
  ${b.st!=='fim'&&master?`<div class="bmaster"><span>${b.turn==='A'?'Golpe de '+esc(b.A.nm||byNo(b.A.n).nm)+':':'Golpe de '+esc(b.B.nm||byNo(b.B.n).nm)+':'}</span><div class="bmoves">${moves(b.turn==='A'?b.A:b.B)}</div><button type="button" data-rand>🎲 Golpe aleatório</button></div>`:''}
  <div class="bact">${master?`<button type="button" data-end>Encerrar batalha</button>`:''}<button type="button" data-close>${master?'Minimizar':'Fechar'}</button></div></div>`;
 ov.querySelectorAll('[data-mv]').forEach(x=>x.onclick=()=>{const i=+x.dataset.mv;if(master)resolve(b.turn,i);else{writeO('bcmd/'+me,{mv:i,ts:Date.now()});x.closest('.bmoves').innerHTML='<small>Golpe enviado. Aguardando o Mestre…</small>'}});
 const rd=ov.querySelector('[data-rand]');if(rd)rd.onclick=()=>{const x=b.turn==='A'?b.A:b.B,ks=C.knownIdx(x.n,x.lv);resolve(b.turn,ks[Math.floor(Math.random()*ks.length)])};
 const en=ov.querySelector('[data-end]');if(en)en.onclick=()=>{writeM('bat',null);writeM('bcmd',null)};
 ov.querySelector('[data-close]').onclick=()=>{if(master){ov.classList.toggle('min')}else{closedId=b.id;try{sessionStorage.setItem('dexBatClosed',b.id)}catch(e){}ov.hidden=true}};
 const nl=(b.log||[]).length;if(nl>lastLog){const l=b.log[nl-1];if(l&&/super eficaz|CRÍTICO/.test(l.tx))SFX.shake&&SFX.shake();else SFX.bip&&SFX.bip();if(b.st==='fim')SFX.caught&&SFX.caught()}lastLog=nl;
}
async function resolve(sideK,i){
 const b=JSON.parse(JSON.stringify(S.bat));if(!b||b.st==='fim'||b.turn!==sideK)return;
 const atk=b[sideK],defK=sideK==='A'?'B':'A',def=b[defK];
 const res=attack(C,atk,def,i);def.hp=Math.max(0,def.hp-res.dmg);
 b.log=[...(b.log||[]),{tx:res.txt,t:Date.now()}].slice(-12);
 if(def.hp<=0){b.st='fim';b.win=sideK;b.log.push({tx:`${def.nm||byNo(def.n).nm} desmaiou!`,t:Date.now()});
   if(b.A.t)C.journal(b.A.t,'bat',sideK==='A'?`${label(b.A.t,b.A.n)} venceu ${b.B.nm||byNo(b.B.n).nm} (nível ${b.B.lv})`:`${label(b.A.t,b.A.n)} perdeu para ${b.B.nm||byNo(b.B.n).nm}`)}
 else b.turn=defK;
 b.lc=Date.now();S.bat=b;drawBat();
 await writeM('bat',b);if(b.A.t)await writeM(`hp/${b.A.t}/${b.A.n}`,b.A.hp);
 if(b.B.t)await writeM(`hp/${b.B.t}/${b.B.n}`,b.B.hp);
}
/* o Mestre resolve o golpe que o jogador escolheu */
function checkCmd(){const b=S.bat;if(!own||!b||b.st==='fim'||b.turn!=='A'||!C.canEdit())return;const c=S.bcmd[b.A.t];if(c&&c.ts>(b.lc||0)&&C.knownIdx(b.A.n,b.A.lv).includes(+c.mv)){writeM('bcmd/'+b.A.t,null);resolve('A',+c.mv)}}

/* ---------- evolução (animação para todos) ---------- */
const eo=document.createElement('div');eo.className='evoov';eo.hidden=true;eo.setAttribute('role','dialog');eo.setAttribute('aria-live','polite');document.body.appendChild(eo);
let seenEvo=0;try{seenEvo=+(sessionStorage.getItem('dexEvoSeen')||0)}catch(e){}
function showEvo(e){if(!e||e.ts<=seenEvo||Date.now()-e.ts>120000){return}seenEvo=e.ts;try{sessionStorage.setItem('dexEvoSeen',e.ts)}catch(x){}
 const a=byNo(e.from),z=byNo(e.to);eo.innerHTML=`<div class="ebox"><div class="estage"><img class="e1" src="${img(e.from)}" alt=""><img class="e2" src="${img(e.to)}" alt=""></div><p>O que? ${esc(e.nick||a.nm)} está evoluindo!</p><p class="e3">Parabéns! ${esc(e.nick||a.nm)} de ${esc(tname(e.t))} evoluiu para <b>${esc(z.nm)}</b>!</p><button type="button">Fechar</button></div>`;
 eo.hidden=false;SFX.badge&&setTimeout(()=>SFX.badge(),2600);eo.querySelector('button').onclick=()=>{eo.hidden=true};setTimeout(()=>{eo.hidden=true},9000)}
async function evolve(t,from,to){
 const REG=C.TREG(),T=C.TR();if(!REG[t]||REG[t][from]!==2)return toast('Este treinador não tem esse Pokémon.');
 const nk=nickOf(t,from),lv=lvOf(t,from),hp=(S.hp[t]||{})[from];
 REG[t][from]=1;REG[t][to]=2;T[t].lvs={...(T[t].lvs||{}),[to]:lv};
 const eq=C.teamOf(t).map(n=>n===from?to:n);C.setEQP(t,eq);C.saveCache();C.render();
 try{await C.writeTrainer(t);await C.saveTr(t);await FB.writeOpen('eqp/'+t,eq.length?eq:null);
  if(nk){await FB.writeOpen(`nick/${t}/${to}`,nk);await FB.writeOpen(`nick/${t}/${from}`,null)}
  if(hp!=null){const nm=st(byNo(to),lv).vida,om=st(byNo(from),lv).vida;await FB.write(`hp/${t}/${to}`,Math.max(0,Math.min(nm,+hp+nm-om)));await FB.write(`hp/${t}/${from}`,null)}
  await FB.write('evo',{t,from,to,nick:nk||'',ts:Date.now()});C.journal(t,'evo',`${nk||byNo(from).nm} evoluiu para ${byNo(to).nm}`)}
 catch(e){toast('Não deu para salvar a evolução. Confira a internet.')}
}

/* ---------- ficha do treinador: equipe, PC, apelidos, evolução e jornada ---------- */
const prevTE=C.hooks.trainerExtra,prevBT=C.hooks.bindTrainer,prevCE=C.hooks.capExtra,prevBC=C.hooks.bindCap,prevStart=C.hooks.start;
C.hooks.trainerExtra=(id,edit)=>{
 const base=prevTE(id,edit);if(!C.FBMODE())return base;
 const owner=C.isP()&&C.ME()===id,master=!C.isP()&&C.canEdit();
 const eq=C.teamOf(id),pc=C.capOf(id).filter(n=>!eq.includes(n));
 const row=(n,inTeam)=>{const p=byNo(n),lv=lvOf(id,n),evs=evolutionsOf(p).map(e=>({...e,to:C.P.find(q=>q.nm===e.nm)})).filter(e=>e.to);
  return `<li><img src="${img(n)}" alt=""><span class="pn"><b>${esc(label(id,n))}</b>${nickOf(id,n)?` <small>(${esc(p.nm)})</small>`:''}<small>Nv ${lv}${inTeam?` · ${hpOf(id,n)}/${maxHp(id,n)} de Vida`:''}</small></span>
   <span class="pa">${owner||master?`<button type="button" data-nick="${n}" title="Dar apelido">✏️</button>`:''}${(owner||master)&&!inTeam&&eq.length<6?`<button type="button" data-toteam="${n}">→ Equipe</button>`:''}${(owner||master)&&inTeam?`<button type="button" data-topc="${n}">→ PC</button>`:''}
   ${master?evs.map(e=>`<button type="button" class="evb ${e.lv&&lv<e.lv?'early':''}" data-evo="${n}" data-to="${e.to.n}" title="${esc(e.how)}">✨ ${esc(e.nm)}${e.lv&&lv<e.lv?` (nv ${e.lv})`:''}</button>`).join(''):''}</span></li>`};
 const H=Object.values(S.hist[id]||{}).sort((a,b)=>b.t-a.t).slice(0,12);
 return base+`<div class="xbt"><h3 class="th">Equipe e PC de Bill</h3><ul class="plist">${eq.map(n=>row(n,true)).join('')}</ul>
  ${pc.length?`<p class="sub" style="margin:10px 0 4px">No PC (${pc.length})</p><ul class="plist pc">${pc.map(n=>row(n,false)).join('')}</ul>`:''}
  ${master?'<p class="note">✨ mostra para quem a espécie evolui. Ela fica marcada em amarelo se ainda não chegou no nível; você decide.</p>':''}
  <h3 class="th">📜 Jornada</h3>${H.length?`<ol class="jlist">${H.map(h=>`<li><span>${ICON[h.k]||'•'}</span> ${esc(h.tx)} <small>${new Date(h.t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</small></li>`).join('')}</ol>`:'<p class="note">As capturas, insígnias, trocas, evoluções e vitórias aparecem aqui.</p>'}</div>`};
C.hooks.bindTrainer=t=>{prevBT(t);const root=$('out');if(!root||!C.FBMODE())return;
 root.querySelectorAll('[data-nick]').forEach(b=>b.onclick=()=>{const n=+b.dataset.nick;const li=b.closest('li');const cur=nickOf(t,n);
  li.querySelector('.pn').innerHTML=`<form class="nkf"><input maxlength="20" value="${esc(cur)}" placeholder="${esc(byNo(n).nm)}" aria-label="Apelido"><button>Salvar</button></form>`;const f=li.querySelector('form');f.querySelector('input').focus();
  f.onsubmit=e=>{e.preventDefault();const v=f.querySelector('input').value.trim().slice(0,20);(S.nick[t]=S.nick[t]||{})[n]=v;writeO(`nick/${t}/${n}`,v||null);C.render()}});
 const setTeam=async eq=>{C.setEQP(t,eq);C.render();await writeO('eqp/'+t,eq.length?eq:null)};
 root.querySelectorAll('[data-toteam]').forEach(b=>b.onclick=()=>{const eq=C.teamOf(t);if(eq.length>=6)return toast('A equipe já tem 6.');setTeam([...eq,+b.dataset.toteam])});
 root.querySelectorAll('[data-topc]').forEach(b=>b.onclick=()=>setTeam(C.teamOf(t).filter(n=>n!==+b.dataset.topc)));
 root.querySelectorAll('[data-evo]').forEach(b=>b.onclick=()=>{if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirmar evolução';return}evolve(t,+b.dataset.evo,+b.dataset.to)});
};

/* ---------- aba Captura: começar uma batalha ---------- */
C.hooks.capExtra=()=>{const base=prevCE();if(!C.FBMODE()||C.isP()||!C.canEdit())return base;
 const TR=C.TR(),ids=Object.keys(TR).sort((a,b)=>TR[a].nome.localeCompare(TR[b].nome)),L=S.live;
 const opts=ids.flatMap(id=>C.teamOf(id).map(n=>`<option value="${id}:${n}">${esc(TR[id].nome)} · ${esc(label(id,n))} (Nv ${lvOf(id,n)}, ${hpOf(id,n)}/${maxHp(id,n)})</option>`)).join('');
 return base+`<div class="lvpanel xbt"><h3 class="th">⚔️ Batalha ao vivo</h3>${S.bat&&S.bat.st!=='fim'?`<p>Batalha em andamento. <button type="button" id="batshow">Abrir</button></p>`:`
  <label for="bta">Pokémon do treinador</label><select id="bta">${opts||'<option value="">Nenhum treinador com equipe</option>'}</select>
  <label for="btb">Adversário</label><select id="btb">${L&&L.st!=='fuga'&&L.st!=='pego'?`<option value="live">${esc(byNo(L.n).nm)} selvagem do encontro (Nv ${L.lv})</option>`:''}<option value="esp">Escolher espécie e nível…</option></select>
  <div id="btesp" class="row2"><div><label for="btn">Espécie</label><input id="btn" list="btlist" placeholder="nome ou nº"><datalist id="btlist">${C.P.map(p=>`<option value="${p.n} · ${esc(p.nm)}">`).join('')}</datalist></div><div><label for="btl">Nível</label><input id="btl" type="number" min="1" max="100" value="10"></div></div>
  <label for="btnm">Nome do adversário (opcional)</label><input id="btnm" maxlength="30" placeholder="Ex.: Onix do Brock">
  <button type="button" class="main" id="btgo">Começar a batalha</button><p class="note">Todos veem a batalha. Na vez do Pokémon do jogador, ele mesmo escolhe o golpe no celular, e o seu aparelho resolve a rolagem (d20 + atributo contra a CD, dano pelo poder do golpe × tipo).</p>`}</div>`};
C.hooks.bindCap=()=>{prevBC();const go=$('btgo'),sh=$('batshow');if(sh)sh.onclick=()=>{ov.classList.remove('min');drawBat()};if(!go)return;
 const esp=()=>{$('btesp').hidden=$('btb').value!=='esp'};esp();$('btb').onchange=esp;
 go.onclick=()=>{const [t,ns]=($('bta').value||'').split(':');const n=+ns;if(!t||!n)return toast('Escolha o Pokémon do treinador.');
  let B;if($('btb').value==='live'&&S.live){B={n:S.live.n,lv:S.live.lv,wild:true}}else{const v=$('btn').value.trim().toLowerCase(),num=parseInt(v,10);const p=C.P.find(q=>q.n===num)||C.P.find(q=>q.nm.toLowerCase()===v.replace(/^\d+\s*·\s*/,''))||C.P.find(q=>q.nm.toLowerCase().startsWith(v));if(!p)return toast('Escolha a espécie do adversário.');B={n:p.n,lv:Math.max(1,Math.min(100,+$('btl').value||10))}}
  const bm=st(byNo(B.n),B.lv).vida;B.hp=bm;B.max=bm;B.nm=$('btnm').value.trim()||byNo(B.n).nm+(B.wild?' selvagem':'');
  const A={t,n,lv:lvOf(t,n),hp:hpOf(t,n),max:maxHp(t,n),nm:label(t,n)};if(A.hp<=0)return toast(`${A.nm} está desmaiado. Leve ao Centro Pokémon ou use Reviver.`);
  const first=st(byNo(A.n),A.lv).AGI>=st(byNo(B.n),B.lv).AGI?'A':'B';
  const b={id:'b'+Date.now().toString(36),st:'on',A,B,turn:first,log:[{tx:`${B.nm} (Nv ${B.lv}) contra ${A.nm} de ${tname(t)}! ${first==='A'?A.nm:B.nm} é mais rápido e começa.`,t:Date.now()}],lc:Date.now(),t:Date.now()};
  closedId='';S.bat=b;drawBat();writeM('bcmd/'+t,null);writeM('bat',b)}};

/* ---------- mapa: rolar o mato no lugar escolhido ---------- */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mapmato');if(!b)return;const sel=+(C.load('dexMap')||0);C.save('dexR',sel);C.setT('mato');setTimeout(()=>{const r=$('rmato');if(r)r.click()},80)});

/* ---------- assinaturas ---------- */
C.hooks.start=()=>{prevStart&&prevStart();if(!C.FBMODE())return;
 FB.stream('bat',v=>{S.bat=v&&typeof v=='object'&&v.A&&v.B?v:null;if(!S.bat){ov.hidden=true;lastLog=0}else drawBat();checkCmd();if(C.tab()=='cap')C.render()},()=>{});
 FB.stream('bcmd',v=>{S.bcmd=v&&typeof v=='object'?v:{};checkCmd();if(S.bat)drawBat()},()=>{});
 FB.stream('nick',v=>{S.nick=v&&typeof v=='object'?v:{};if(C.tab()=='trein'&&!document.activeElement?.closest?.('.nkf'))C.render()},()=>{});
 FB.stream('evo',v=>{S.evo=v;if(v&&v.ts)showEvo(v)},()=>{});
 FB.stream('hist',v=>{S.hist=v&&typeof v=='object'?v:{};if(C.tab()=='trein')C.render()},()=>{});
 FB.stream('live',v=>{S.live=v&&typeof v=='object'?v:null},()=>{});
 FB.stream('hp',v=>{S.hp=v&&typeof v=='object'?v:{}},()=>{});
};
}

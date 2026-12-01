// Recursos de mesa ao vivo (versão com Firebase): encontro, captura animada, mochila, Vida/Centro Pokémon e trocas.
import {SFX} from './sfx.js';

export function installExtras(C){
const {$,esc,st,r,byNo,img,toast,FB,spMod,TC}=C;
const BALLS=[['pb','Pokébola',0],['gb','Great Ball',3],['ub','Ultra Ball',6],['mb','Master Ball',99]];
const ITEMS=[['pot','Poção',20],['spot','Super Poção',50],['hpot','Hiper Poção',200],['rev','Reviver',0]];
const S={live:null,bag:{},hp:{},trade:{},lastRes:''};
let seenLive='',seenThrow=0,busy=false;
try{seenLive=sessionStorage.getItem('dexLiveSeen')||''}catch(e){}

/* ---------- assinaturas no Firebase ---------- */
function subscribe(){
 if(!C.FBMODE())return;
 FB.stream('live',v=>{S.live=v&&typeof v=='object'?v:null;onLive()},()=>{});
 FB.stream('bag',v=>{S.bag=v&&typeof v=='object'?v:{};refresh()},()=>{});
 FB.stream('hp',v=>{S.hp=v&&typeof v=='object'?v:{};refresh()},()=>{});
 FB.stream('trade',v=>{const old=S.trade;S.trade=v&&typeof v=='object'?v:{};notifyTrades(old);refresh()},()=>{});
}
function refresh(){if(C.tab()=='trein'&&!document.activeElement?.closest?.('.xtr'))C.render()}
const bagOf=t=>({pb:0,gb:0,ub:0,mb:0,pot:0,spot:0,hpot:0,rev:0,money:0,...(S.bag[t]||{})});
const lvOf=(t,n)=>((C.TR()[t]||{}).lvs||{})[n]||5;
const maxHp=(t,n)=>st(byNo(n),lvOf(t,n)).vida;
const hpOf=(t,n)=>{const v=(S.hp[t]||{})[n];return v==null?maxHp(t,n):Math.max(0,Math.min(maxHp(t,n),+v))};
const tname=t=>(C.TR()[t]||{}).nome||'?';
/* usado pela tela de batalha */
C.bagOf=bagOf;C.BAGITENS=[...BALLS,...ITEMS];
C.setBag=async(t,b)=>{S.bag[t]=b;await FB.write('bag/'+t,b)};
C.registerCapture=async(t,n,lv,sh)=>{const TR=C.TREG();if(!TR[t])TR[t]={};TR[t][n]=2;C.saveCache();await C.writeTrainer(t);C.journal&&C.journal(t,'cap','Capturou '+byNo(n).nm+(sh?' ✦ shiny':'')+' (nível '+lv+')');
 const tr=C.TR()[t];if(tr){tr.lvs={...(tr.lvs||{})};let ch=false;if(!tr.lvs[n]){tr.lvs[n]=lv;ch=true}if(sh){tr.sh={...(tr.sh||{}),[n]:1};ch=true}if(ch)await C.saveTr(t)}C.render()};

/* ---------- encontro ao vivo: tela sobreposta ---------- */
const ov=document.createElement('div');ov.className='liveov';ov.hidden=true;ov.setAttribute('role','dialog');ov.setAttribute('aria-live','polite');
ov.innerHTML=`<div class="lvbox"><div class="lvsky"><div class="lvgrass"></div><img class="lvmon" alt=""><div class="lvball" aria-hidden="true"></div><div class="lvstars" aria-hidden="true">★ ★ ★</div></div><p class="lvtxt"></p><div class="lvact"><button type="button" class="lvclose">Fechar</button></div></div>`;
document.body.appendChild(ov);
const q=s=>ov.querySelector(s);
q('.lvclose').onclick=()=>{ov.hidden=true;if(S.live){seenLive=S.live.id+':'+(S.live.t||0);try{sessionStorage.setItem('dexLiveSeen',seenLive)}catch(e){}}};
const say=t=>{q('.lvtxt').textContent=t};
const wait=ms=>new Promise(res=>setTimeout(res,ms));

async function onLive(){
 const L=S.live;
 if(!L){ov.hidden=true;return}
 const key=L.id+':'+(L.t||0);if(key===seenLive)return;
 const mini=()=>ov.classList.toggle('mini',!C.isP());
 const p=byNo(L.n);if(!p)return;
 const mon=q('.lvmon');mon.src=img(L.n);mon.alt=p.nm;ov.classList.toggle('shiny',!!L.sh);
 if(L.st==='aparece'){
  if(ov.hidden||ov.dataset.id!=L.id){ov.dataset.id=L.id;ov.hidden=false;ov.className='liveov in'+(L.sh?' shiny':'');void ov.offsetWidth;ov.classList.add('go');
   mini();say(`Um ${p.nm}${L.sh?' brilhante':''} selvagem apareceu! (nível ${L.lv} · ${L.loc||'mato'})`);SFX.cry(L.n)}
  return}
 if(L.st==='bola'&&L.t!==seenThrow){seenThrow=L.t;ov.dataset.id=L.id;ov.hidden=false;ov.className='liveov in go'+(L.sh?' shiny':'');
  mini();const ball=(BALLS.find(b=>b[0]===L.ball)||BALLS[0])[1];
  say(`${tname(L.by)} jogou uma ${ball}!`);SFX.throw();ov.classList.add('throw');await wait(700);
  ov.classList.add('inball');
  for(let i=0;i<Math.min(3,L.shakes|0);i++){await wait(650);ov.classList.remove('shk');void ov.offsetWidth;ov.classList.add('shk');SFX.shake()}
  await wait(800);
  if(L.ok){ov.classList.add('done');SFX.caught();say(`Gotcha! ${p.nm} foi capturado por ${tname(L.by)}!`)}
  else if(L.flee){ov.classList.remove('inball','throw');ov.classList.add('fled');SFX.flee();say(`Ah não! O ${p.nm} saiu da bola e fugiu!`)}
  else{ov.classList.remove('inball','throw','shk');SFX.escape();say(`Ah! O ${p.nm} escapou da bola!`)}
  return}
 if(L.st==='fim'){ov.hidden=true}
}

/* ---------- Mestre: lançar o resultado do Mato ---------- */
C.hooks.onMato=info=>{
 const box=$('omato');if(!box||!C.FBMODE()||C.isP())return;
 const b=document.createElement('div');b.className='lvctl';
 b.innerHTML=C.canEdit()?`<button type="button" class="go" id="lvsend">⚡ Lançar para os jogadores</button><p class="note">Aparece na tela de todo mundo. A captura é feita na aba Captura.</p>`:`<p class="note">Conecte para lançar o encontro aos jogadores.</p>`;
 box.appendChild(b);
 const bt=$('lvsend');if(bt)bt.onclick=async()=>{bt.disabled=true;try{await FB.write('live',{id:Date.now(),n:info.n,lv:info.lv,sh:info.shiny?1:0,loc:info.loc,st:'aparece',t:Date.now()});toast('Encontro lançado para os jogadores.')}catch(e){toast('Não deu para lançar. Confira a conexão.');bt.disabled=false}};
};

/* ---------- Mestre: jogar a bola no encontro ao vivo (aba Captura) ---------- */
C.hooks.capExtra=()=>{
 const L=S.live;if(!C.FBMODE()||C.isP()||!L||L.st==='fim')return '';
 const p=byNo(L.n),ids=Object.keys(C.TR()).sort((a,b)=>tname(a).localeCompare(tname(b)));
 const tsel=C.curT()!=='grupo'?C.curT():ids[0];
 return `<div class="lvpanel xtr"><h3 class="th">⚡ Encontro ao vivo: ${esc(p.nm)} nível ${L.lv}${L.sh?' (brilhante)':''}</h3>
 <div class="form"><div><label for="lvt">Quem joga a bola</label><select id="lvt">${ids.map(t=>`<option value="${esc(t)}" ${t===tsel?'selected':''}>${esc(tname(t))}</option>`).join('')}</select></div>
 <div><label for="lvb">Bola (da mochila)</label><select id="lvb"></select></div>
 <div><label for="lvs">Situação</label><select id="lvs"><option value="0">Vida cheia</option><option value="3">Vida até 50% (+3)</option><option value="6">Vida até 20% (+6)</option><option value="9">Até 20% e dormindo ou paralisado (+9)</option><option value="3">Dormindo ou paralisado (+3)</option></select></div>
 <div><label for="lvh">Habilidade + Captura</label><input id="lvh" type="number" value="3"></div></div>
 <button type="button" class="go" id="lvthrow">Jogar a bola!</button> <button type="button" id="lvend">Encerrar encontro</button><p class="note" id="lvres">${esc(S.lastRes||'')}</p></div>`;
};
C.hooks.bindCap=()=>{
 const tsel=$('lvt');if(!tsel)return;
 const fill=()=>{const b=bagOf(tsel.value);$('lvb').innerHTML=BALLS.map(([k,nm])=>`<option value="${k}" ${b[k]>0?'':'disabled'}>${nm} (${b[k]||0})</option>`).join('')+`<option value="pb!">Pokébola sem descontar da mochila</option>`;const f=[...$('lvb').options].find(o=>!o.disabled);if(f)f.selected=true};
 fill();tsel.onchange=fill;
 $('lvend').onclick=async()=>{try{await FB.write('live',null);toast('Encontro encerrado.')}catch(e){}};
 $('lvthrow').onclick=async()=>{if(busy||!C.canEdit())return;const L=S.live;if(!L)return;busy=true;
  const t=tsel.value,raw=$('lvb').value,free=raw==='pb!',bk=free?'pb':raw,bonusB=(BALLS.find(b=>b[0]===bk)||BALLS[0])[2];
  const dc=8+Math.floor(L.lv/2)+spMod(L.n)+(L.sh?2:0),bonus=(bonusB===99?0:bonusB)+(+$('lvs').value)+(+$('lvh').value||0),d=r(20);
  const ok=bonusB===99||(d!==1&&d+bonus>=dc),flee=!ok&&d===1,shakes=ok?3:flee?0:Math.min(2,Math.max(0,Math.floor((d+bonus-dc+8)/4)));
  S.lastRes=bonusB===99?'Master Ball: captura garantida.':`d20 = ${d} + ${bonus} = ${d+bonus} contra dificuldade ${dc}: ${ok?'capturado!':flee?'1 natural, fugiu.':'escapou.'}`;$('lvres').textContent=S.lastRes;
  try{
   if(!free){const b=bagOf(t);if(b[bk]>0){b[bk]--;S.bag[t]=b;await FB.write('bag/'+t,b)}}
   await FB.write('live',{...L,st:'bola',ball:bk,by:t,shakes,ok:ok?1:0,flee:flee?1:0,t:Date.now()});
   if(ok){await wait(3600);const TR=C.TREG();if(!TR[t])TR[t]={};TR[t][L.n]=2;C.saveCache();await C.writeTrainer(t);C.journal&&C.journal(t,'cap','Capturou '+byNo(L.n).nm+(L.sh?' ✦ shiny':'')+' (nível '+L.lv+')');
    const tr=C.TR()[t];if(tr){tr.lvs={...(tr.lvs||{})};let ch=false;if(!tr.lvs[L.n]){tr.lvs[L.n]=L.lv;ch=true}if(L.sh){tr.sh={...(tr.sh||{}),[L.n]:1};ch=true}if(ch)await C.saveTr(t)}
    C.render()}
   if(flee){await wait(3000);await FB.write('live',null).catch(()=>{})}
  }catch(e){toast('Não deu para registrar a jogada. Confira a conexão.')}
  busy=false};
};

/* ---------- Treinador: mochila, Vida e trocas ---------- */
C.hooks.trainerExtra=(id,edit)=>{
 if(!C.FBMODE())return '';
 const b=bagOf(id),team=C.teamOf(id),me=C.isP();
 const bag=`<h3 class="th">Mochila</h3><div class="bag">${[...BALLS,...ITEMS].map(([k,nm])=>`<div class="it"><span>${nm}</span>${edit?`<span class="ctr"><button type="button" data-bag="${k}" data-d="-1" aria-label="Tirar ${nm}">−</button><b>${b[k]||0}</b><button type="button" data-bag="${k}" data-d="1" aria-label="Dar ${nm}">+</button></span>`:`<b>${b[k]||0}</b>`}</div>`).join('')}
  <div class="it money"><span>Dinheiro</span>${edit?`<span class="ctr"><input type="number" id="bagmoney" value="${b.money||0}" step="50" aria-label="Dinheiro"></span>`:`<b>₽ ${(b.money||0).toLocaleString('pt-BR')}</b>`}</div></div>`;
 const hp=team.length?`<h3 class="th">Vida da equipe</h3><div class="hpl">${team.map(n=>{const m=maxHp(id,n),c=hpOf(id,n),pc=Math.round(c/m*100);return `<div class="hp"><img src="${img(n)}" alt=""><span class="nm">${esc(byNo(n).nm)} <small>Nv ${lvOf(id,n)}</small></span><span class="hb"><i style="width:${pc}%;background:${pc>50?'#3fbf5f':pc>20?'#f2c230':'#e2453b'}"></i></span><span class="hv">${edit?`<input type="number" min="0" max="${m}" value="${c}" data-hp="${n}" aria-label="Vida de ${esc(byNo(n).nm)}">`:c} / ${m}</span>${edit?`<span class="its">${ITEMS.filter(i=>i[0]!=='rev').map(([k,nm,v])=>`<button type="button" data-use="${k}" data-n="${n}" ${b[k]>0&&c<m?'':'disabled'} title="Usar ${nm} (+${v})">${nm.replace(' Poção','')}</button>`).join('')}<button type="button" data-use="rev" data-n="${n}" ${b.rev>0&&c===0?'':'disabled'} title="Reviver: volta com metade da Vida">Reviver</button></span>`:''}</div>`}).join('')}</div>`:'';
 return `<div class="xtr">${bag}${hp}${tradeHtml(id,me)}</div>`;
};
C.hooks.rosterExtra=()=>{
 if(!C.FBMODE()||C.isP())return '';
 return `<div class="xtr"><button type="button" class="go" id="centro">🏥 Centro Pokémon: curar todos</button>${tradeHtml(null,false)}</div>`;
};
function tradeHtml(id,me){
 const all=Object.entries(S.trade).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
 const mine=id?all.filter(([k,x])=>x.from===id||x.to===id):all;
 const ST={proposta:'aguardando resposta',aceita:'aceita, falta o Mestre aprovar',recusada:'recusada',feita:'feita',cancelada:'cancelada'};
 const rows=mine.filter(([k,x])=>!['recusada','cancelada'].includes(x.st)||Date.now()-(x.t||0)<864e5).map(([k,x])=>{
  const g=byNo(x.give),w=x.want?byNo(x.want):null;
  let act='';
  if(me&&x.st==='proposta'&&x.to===id)act=`<button type="button" data-tr="${k}" data-st="aceita">Aceitar</button><button type="button" data-tr="${k}" data-st="recusada">Recusar</button>`;
  else if(me&&x.st==='proposta'&&x.from===id)act=`<button type="button" data-tr="${k}" data-st="cancelada">Cancelar</button>`;
  else if(!me&&C.canEdit()&&x.st==='aceita')act=`<button type="button" class="go" data-ok="${k}">Aprovar e trocar</button><button type="button" data-tr="${k}" data-st="cancelada">Cancelar</button>`;
  else if(!me&&C.canEdit()&&x.st==='proposta')act=`<button type="button" data-tr="${k}" data-st="cancelada">Cancelar</button>`;
  return `<li><span><b>${esc(tname(x.from))}</b> dá <img src="${img(x.give)}" alt="">${esc(g.nm)}${w?` e recebe <img src="${img(x.want)}" alt="">${esc(w.nm)}`:''} para <b>${esc(tname(x.to))}</b><small> · ${ST[x.st]||esc(x.st)}</small></span><span class="ta">${act}</span></li>`}).join('');
 let form='';
 if(me&&id){const caps=C.capOf(id),others=Object.keys(C.TR()).filter(t=>t!==id);
  if(caps.length&&others.length)form=`<div class="form tform"><div><label for="tg">Eu dou</label><select id="tg">${caps.map(n=>`<option value="${n}">${esc(byNo(n).nm)}</option>`).join('')}</select></div><div><label for="tt">Para</label><select id="tt">${others.map(t=>`<option value="${esc(t)}">${esc(tname(t))}</option>`).join('')}</select></div><div><label for="tw">E recebo</label><select id="tw"></select></div></div><button type="button" id="tprop">Propor troca</button>`;}
 return `<h3 class="th">Trocas</h3>${form}${rows?`<ul class="trl">${rows}</ul>`:'<p class="note">Nenhuma troca por enquanto.</p>'}`;
}
C.hooks.bindTrainer=id=>{
 if(!C.FBMODE())return;
 const root=$('out');
 root.querySelectorAll('[data-bag]').forEach(bt=>bt.onclick=async()=>{const t=id,b=bagOf(t),k=bt.dataset.bag;b[k]=Math.max(0,(b[k]||0)+(+bt.dataset.d));S.bag[t]=b;C.render();await FB.write('bag/'+t,b).catch(()=>toast('Não deu para salvar a mochila.'))});
 const m=$('bagmoney');if(m)m.onchange=async()=>{const b=bagOf(id);b.money=Math.max(0,Math.round(+m.value||0));S.bag[id]=b;await FB.write('bag/'+id,b).catch(()=>{})};
 root.querySelectorAll('[data-hp]').forEach(inp=>inp.onchange=async()=>{const n=+inp.dataset.hp,v=Math.max(0,Math.min(maxHp(id,n),Math.round(+inp.value||0)));S.hp[id]={...(S.hp[id]||{}),[n]:v};C.render();await FB.write('hp/'+id+'/'+n,v).catch(()=>{})});
 root.querySelectorAll('[data-use]').forEach(bt=>bt.onclick=async()=>{const k=bt.dataset.use,n=+bt.dataset.n,b=bagOf(id);if(!(b[k]>0))return;const it=ITEMS.find(i=>i[0]===k);const m=maxHp(id,n),c=hpOf(id,n);
  const v=k==='rev'?Math.ceil(m/2):Math.min(m,c+it[2]);b[k]--;S.bag[id]=b;S.hp[id]={...(S.hp[id]||{}),[n]:v};SFX.heal();C.render();
  try{await FB.write('bag/'+id,b);await FB.write('hp/'+id+'/'+n,v)}catch(e){toast('Não deu para salvar.')}});
 const tg=$('tg'),tt=$('tt'),tw=$('tw');
 if(tg&&tt&&tw){const fill=()=>{const caps=C.capOf(tt.value);tw.innerHTML=`<option value="0">Nada (é um presente)</option>`+caps.map(n=>`<option value="${n}">${esc(byNo(n).nm)}</option>`).join('')};fill();tt.onchange=fill;
  $('tprop').onclick=async()=>{const k='t'+Date.now().toString(36);const v={from:id,to:tt.value,give:+tg.value,want:+tw.value,st:'proposta',t:Date.now()};S.trade[k]=v;C.render();
   try{await FB.writeOpen('trade/'+k,v);toast('Troca proposta. Agora o outro treinador precisa aceitar.')}catch(e){toast('Não deu para propor a troca.')}}}
 root.querySelectorAll('[data-tr]').forEach(bt=>bt.onclick=async()=>{const k=bt.dataset.tr,x=S.trade[k];if(!x)return;const v={...x,st:bt.dataset.st,t:Date.now()};S.trade[k]=v;C.render();try{await FB.writeOpen('trade/'+k,v)}catch(e){toast('Não deu para salvar.')}});
 root.querySelectorAll('[data-ok]').forEach(bt=>bt.onclick=()=>approve(bt.dataset.ok));
 const cen=$('centro');if(cen)cen.onclick=async()=>{if(cen.disabled)return;cen.disabled=true;if(C.centro){S.hp={};await C.centro('todos');C.render();return}try{await FB.write('hp',null);S.hp={};SFX.heal();toast('Centro Pokémon: todos curados!');C.render()}catch(e){toast('Não deu para curar agora.')}};
};
async function approve(k){
 const x=S.trade[k];if(!x||!C.canEdit())return;const TR=C.TREG(),T=C.TR();
 const has=(t,n)=>TR[t]&&TR[t][n]===2;
 if(!has(x.from,x.give))return toast(`Não deu para trocar: ${tname(x.from)} não tem mais esse Pokémon.`);
 if(x.want&&!has(x.to,x.want))return toast(`Não deu para trocar: ${tname(x.to)} não tem mais esse Pokémon.`);
 // Tudo muda de uma vez, antes de qualquer espera, para nenhuma atualização do banco desfazer a troca no meio.
 const eqWrites=[];
 const ja={};if(C.estMove){if(x.give)ja.give=C.estMove(x.from,x.to,x.give);if(x.want)ja.want=C.estMove(x.to,x.from,x.want)}
 const move=(from,to,n,r)=>{if(!n)return;TR[from][n]=r&&r.aindaTem?2:1;if(!TR[to])TR[to]={};TR[to][n]=2;
  const lvFrom=(T[from]&&T[from].lvs||{})[n];if(T[to]&&lvFrom&&!(r&&r.jaTinha))T[to].lvs={...(T[to].lvs||{}),[n]:lvFrom};
  if(!(r&&r.aindaTem)){const eq=C.teamOf(from).filter(m=>m!==n);eqWrites.push(['eqp/'+from,eq.length?eq:null])}};
 move(x.from,x.to,x.give,ja.give);move(x.to,x.from,x.want,ja.want);C.saveCache();
 const w=[C.writeTrainer(x.from),C.writeTrainer(x.to)];
 try{await Promise.all(w);for(const r of [ja.give,ja.want])if(r)await r.gravar();for(const[pth,v]of eqWrites)await FB.writeOpen(pth,v).catch(()=>{});await C.saveTr(x.from);await C.saveTr(x.to);
  await FB.writeOpen('trade/'+k,{...x,st:'feita',t:Date.now()});SFX.trade();if(C.journal){C.journal(x.from,'tro','Trocou '+byNo(x.give).nm+(x.want?' por '+byNo(x.want).nm:'')+' com '+tname(x.to));C.journal(x.to,'tro','Recebeu '+byNo(x.give).nm+' de '+tname(x.from))}toast('Troca feita!');C.render()}catch(e){toast('Não deu para concluir a troca. Confira a conexão.')}
}
function notifyTrades(old){const me=C.ME();if(!C.isP()||!me)return;for(const[k,x]of Object.entries(S.trade)){const o=old[k];if(x.to===me&&x.st==='proposta'&&!o){SFX.trade();toast(`${tname(x.from)} quer trocar com você! Veja na aba Treinador.`)}if(x.from===me&&o&&o.st!==x.st&&x.st==='feita'){SFX.trade();toast('A sua troca foi feita!')}}}

/* ---------- botão de som ---------- */
const sb=document.createElement('button');sb.type='button';sb.id='sombtn';const lbl=()=>{sb.textContent=SFX.on?'🔊 Som':'🔇 Som';sb.setAttribute('aria-pressed',SFX.on)};lbl();
sb.onclick=()=>{SFX.set(!SFX.on);lbl()};const tb=document.querySelector('.topbar');if(tb)tb.appendChild(sb);

C.SFX=SFX;
let started=false;C.hooks.start=()=>{if(started)return;started=true;subscribe()};
}

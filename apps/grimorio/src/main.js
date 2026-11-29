import {AMB} from './ambiente.js';
import './style.css';
import CAMINHOS from './data/caminhos.json';
import {installMestre} from './mestre.js';
import {registerSW} from 'virtual:pwa-register';
if(location.protocol.startsWith('http'))registerSW({immediate:true});

{
const MON=[
{p:'I',n:'Cultista da Ordem Aurora',hp:26,d:13,a:5,k:[[1,10,2],[1,6,2]],m:1,flee:1},
{p:'I',n:'Espectro Rancoroso',hp:40,d:14,a:6,k:[[1,8,2],[1,6,2]],m:2,imm:.5},
{p:'I',n:'Pirata Raivoso do Mar Sônia',hp:40,d:14,a:6,k:[[1,10,4],[2,6,2]],m:1},
{p:'I',n:'Lobisomem Fora de Controle',hp:65,d:14,a:6,k:[[2,6,4],[1,8,4]],m:2,reg:3},
{p:'I',n:'Bruxa da Seita Demoníaca',hp:75,d:16,a:6,k:[[2,8,2],[1,6,2]],m:2},
{p:'I',n:'Pesadelo Errante',hp:65,d:16,a:5,k:[[2,8,2],[2,6,2]],m:2},
{p:'I',n:'Assassino em Série do Abismo',hp:65,d:16,a:7,k:[[2,6,3],[1,10,2]],m:2},
{p:'II',n:'Fanático da Aurora',hp:36,d:14,a:7,k:[[1,10,3],[1,6,3]],m:1},
{p:'II',n:'Sem Rosto Impostor',hp:120,d:17,a:9,k:[[2,6,4],[2,6,3]],m:2},
{p:'II',n:'Horror da Névoa',hp:110,d:15,a:8,k:[[2,8,3],[1,10,3]],m:2,imm:.25},
{p:'II',n:'Bispo Sombrio da Ordem Aurora',hp:130,d:16,a:8,k:[[2,8,4],[2,6,2]],m:2},
{p:'III',n:'Pirata Amaldiçoado',hp:42,d:15,a:8,k:[[1,10,4]],m:1},
{p:'III',n:'Cantora das Profundezas',hp:180,d:17,a:9,k:[[2,8,4],[2,6,4]],m:2},
{p:'III',n:'Capitão Fantasma do Cerúleo',hp:125,d:17,a:10,k:[[2,8,5],[2,10,3]],m:2,reg:5},
{p:'III',n:'Filhote do Abismo',hp:240,d:17,a:10,k:[[2,10,5],[2,8,4]],m:2},
{p:'III',n:'Gideon Price, Barão da Corrupção',hp:170,d:17,a:10,k:[[2,8,5],[2,6,4]],m:2}];
const PL={9:{hp:18,d:12,a:5,f:3},8:{hp:26,d:12,a:7,f:6},7:{hp:35,d:13,a:8,f:8},6:{hp:42,d:14,a:9,f:11},5:{hp:50,d:15,a:10,f:13}};
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('mcm-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('mcm-'+k,JSON.stringify(v))}catch(e){}}};
let qty=store.get('qty',{'Lobisomem Fora de Controle':1});
const r=n=>1+Math.floor(Math.random()*n);const dice=(c,f)=>{let s=0;for(let i=0;i<c;i++)s+=r(f);return s};
function hit(b,def,c,f,x){const d=r(20);if(d===1)return 0;if(d===20)return 2*(dice(c,f)+x);return d+b>=def?dice(c,f)+x:0}
function fight(P,M){const hp=P.map(p=>p.hp),mh=M.map(m=>m.hp);let rd=0;
for(rd=1;rd<=20;rd++){for(let i=0;i<P.length;i++){if(hp[i]<=0)continue;let j=-1;for(let k=0;k<M.length;k++)if(mh[k]>0&&(j<0||mh[k]<mh[j]))j=k;if(j<0)break;if(Math.random()>(M[j].imm||0))mh[j]-=hit(P[i].a,M[j].d,1,10,P[i].f)}
if(mh.every(h=>h<=0))return[1,hp.filter(h=>h<=0).length,rd];
for(let j=0;j<M.length;j++){if(mh[j]<=0)continue;const m=M[j];if(m.reg)mh[j]=Math.min(m.hp,mh[j]+m.reg);if(m.flee&&mh[j]<m.hp/2){mh[j]=0;continue}
for(let t=0;t<(m.m||1);t++){const al=hp.map((h,i)=>h>0?i:-1).filter(i=>i>=0);if(!al.length)return[0,P.length,rd];const ti=al[r(al.length)-1],a=m.k[t%m.k.length];hp[ti]-=hit(m.a,P[ti].d,a[0],a[1],a[2])}}
if(hp.every(h=>h<=0))return[0,P.length,rd]}return[0,hp.filter(h=>h<=0).length,20]}
function sim(mult,N){const s=+$('seq').value,n=+$('np').value,P=Array.from({length:n},()=>PL[s]);const M=[];MON.forEach(m=>{for(let i=0;i<(qty[m.n]||0);i++)M.push({...m,hp:Math.round(m.hp*mult)})});
let w=0,f=0,t=0,rd=0;for(let i=0;i<N;i++){const o=fight(P,M.map(x=>({...x})));w+=o[0];f+=o[1];rd+=o[2];if(!o[0]&&o[1]===n)t++}return{w:w/N,f:f/N,t:t/N,rd:rd/N,M}}
function renderMons(){const p=$('part').value;$('mons').innerHTML=MON.filter(m=>!p||m.p===p).map(m=>`<div class="mon"><div><b>${m.n}</b><small>Parte ${m.p} · Vida ${m.hp} · Def ${m.d} · +${m.a} · ${m.m>1?m.m+' ataques':'1 ataque'}</small></div><div class="qty"><button type="button" data-n="${m.n}" data-d="-1" aria-label="Menos ${m.n}">−</button><b>${qty[m.n]||0}</b><button type="button" data-n="${m.n}" data-d="1" aria-label="Mais ${m.n}">+</button></div></div>`).join('');renderDefs()}
function renderDefs(){const ch=MON.filter(m=>qty[m.n]);$('defs').innerHTML=ch.length?ch.map(m=>`<tr><td>${m.n} ×${qty[m.n]}</td><td class="n">${m.d}</td><td class="n">${Math.round(m.hp*+$('hpm').value)}</td><td class="n">+${m.a}</td></tr>`).join(''):'<tr><td colspan="4">Nenhum inimigo escolhido.</td></tr>'}
function boss(){return MON.some(m=>qty[m.n]&&m.m>1&&m.hp>=60)}
function run(){const N=3000,mult=+$('hpm').value,o=sim(mult,N);if(!o.M.length){$('verdict').textContent='Escolha ao menos um inimigo.';return}
const w=o.w,lo=boss()?.62:.85,hi=boss()?.8:.97;$('pct').textContent=Math.round(w*100)+'%';
const arc=$('arc');arc.style.strokeDashoffset=314.2*(1-w);const cls=w<lo?'hard':w>hi?'easy':'ok';arc.style.stroke=`var(--${cls==='ok'?'ok':cls==='easy'?'warn':'red'})`;
$('stamp').className='seal '+cls;$('stamp').textContent=cls==='ok'?'No ponto':cls==='easy'?'Fácil':'Perigoso';
$('verdict').textContent=cls==='ok'?(boss()?'Luta de chefe difícil, mas vencível: deve custar recursos e alguém caído.':'Escaramuça com risco real, sem ameaça de massacre.'):cls==='easy'?'O grupo vence quase sempre. Aumente a Vida ou some inimigos.':'Grande chance de massacre. Reduza a Vida, tire um inimigo ou dê um aliado ao grupo.';
$('fall').textContent=o.f.toFixed(1);$('tpk').textContent=Math.round(o.t*100)+'%';$('rds').textContent=o.rd.toFixed(1);
if(cls!=='ok'){const tgt=(lo+hi)/2;let a=.4,b=2.2;for(let i=0;i<9;i++){const m=(a+b)/2;(sim(m,500).w>tgt)?a=m:b=m}$('sugg').textContent=`Para ficar no ponto (cerca de ${Math.round(tgt*100)}%), use cerca de ${Math.round((a+b)/2*100)}% da Vida dos inimigos.`}else $('sugg').textContent='';store.set('qty',qty)}
$('mons').addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(!b)return;const n=b.dataset.n;qty[n]=Math.max(0,Math.min(8,(qty[n]||0)+ +b.dataset.d));renderMons();run()});
['seq','np','hpm'].forEach(id=>$(id).addEventListener('change',()=>{store.set(id,$(id).value);renderDefs();run()}));$('part').addEventListener('change',renderMons);
$('clear').addEventListener('click',()=>{qty={};renderMons();run()});$('run').addEventListener('click',run);
['seq','np','hpm'].forEach(id=>{const v=store.get(id,null);if(v)$(id).value=v});
const C1=['Mapa enviado em HD e a grade combinando com o tamanho dos tokens (opção Grade no preparo da mesa).','Inimigos invocados de Bestiário → Privadas, um por um.','Defesa de cada criatura invocada ajustada no Escudo do Mestre (entra com 0).','Tokens de emboscada ocultos: botão direito → Ajustar → Visível/Oculto.','"Ocultar para jogadores" ligado no Escudo do Mestre.','Fichas dos jogadores com o nó da Sequência certa desbloqueado, Vida e Defesa ajustadas à mão.','Responsável por cada personagem escolhido (aba Turnos).','Notas da cena no Jornal (ficam só neste navegador).'];
const C2=['Preparar combate: ordenar os turnos com as setas (use a aba Iniciativa).','Em cada ataque, marcar a barra Vida em "Barras afetadas" antes de confirmar.','Conferir a Espiritualidade gasta: no teste ela caiu 4 num poder de custo 2 (possível cobrança dupla).','Passar o turno (ou ligar "Passar após habilidade" na aba Turnos).','Revelar tokens na hora certa e mover os inimigos.','Encerrar o combate. A Vida das criaturas NÃO volta sozinha: restaure no Escudo ou remova e invoque de novo.','Anotar no Jornal quem caiu, o que foi gasto e o que foi descoberto.'];
const done=store.get('chk',{});
function renderChk(){[['chk1',C1],['chk2',C2]].forEach(([id,L])=>{$(id).innerHTML=L.map((t,i)=>{const k=id+i;return `<li class="${done[k]?'done':''}"><input type="checkbox" id="${k}" ${done[k]?'checked':''}><span><label for="${k}" style="color:inherit;font-size:16px;margin:0">${t}</label></span></li>`}).join('')})}
document.addEventListener('change',e=>{if(e.target.matches('.check input')){done[e.target.id]=e.target.checked;store.set('chk',done);renderChk()}});
$('reset').addEventListener('click',()=>{for(const k in done)delete done[k];store.set('chk',done);renderChk()});
let ini=store.get('ini',[['Jogador 1',2],['Jogador 2',3],['Jogador 3',1],['Jogador 4',2],['Lobisomem',3]]);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderIni(){$('ini').innerHTML=ini.map((x,i)=>`<tr><td><input data-i="${i}" data-f="0" value="${esc(x[0])}" aria-label="Nome"></td><td><input data-i="${i}" data-f="1" type="number" value="${x[1]}" aria-label="Agilidade" style="width:90px"></td><td><button type="button" data-del="${i}" aria-label="Remover">×</button></td></tr>`).join('')}
$('ini').addEventListener('input',e=>{const t=e.target;if(t.dataset.i==null)return;ini[t.dataset.i][t.dataset.f]=t.dataset.f==='1'?+t.value:t.value;store.set('ini',ini)});
$('ini').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b){ini.splice(+b.dataset.del,1);store.set('ini',ini);renderIni()}});
$('add').addEventListener('click',()=>{ini.push(['Novo',0]);renderIni()});
let last=[];$('roll').addEventListener('click',()=>{last=ini.map(x=>{const d=r(20);return{n:x[0],v:d+ +x[1],d,b:+x[1]}}).sort((a,b)=>b.v-a.v||b.b-a.b);$('order').innerHTML=last.map(o=>`<li><b>${esc(o.n)}</b> · ${o.v} <span class="hint">(${o.d} + ${o.b})</span></li>`).join('')});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(last.map((o,i)=>`${i+1}. ${o.n} (${o.v})`).join('\n'));$('copied').textContent='Copiado.'}catch(e){$('copied').textContent='Não deu para copiar aqui.'}});
$('rules').innerHTML=[[9,'+5','dado + 4'],[8,'+7','dado + 5'],[7,'+8','dado + 5'],[6,'+9','dado + 5'],[5,'+10','dado + 5']].map(x=>{const p=PL[x[0]];return `<tr><td>Seq. ${x[0]}</td><td class="n">1d20 ${x[1]}</td><td>${x[2]}</td><td>Vida ${p.hp} · Def ${p.d}</td></tr>`}).join('');
$('steps').innerHTML=['Mesa 2D/Combate → Entrar na mesa.','Adicionar token → Invocar criatura do bestiário → Privadas.','Iniciar combate: ordene os turnos e escolha os responsáveis.','Na vez do personagem: Ações → escolha o poder ou arma → Único, Múltiplos ou Área → clique no alvo → Atacar.','Em "Barras afetadas", marque Vida e confirme. O LICH compara ataque com a Defesa (CD) e desconta a Vida sozinho.','Passar turno. No fim, Encerrar: a Vida fica como terminou.'].map(t=>`<li style="padding:6px 0">${t}</li>`).join('');
renderMons();renderChk();renderIni();run();
}

{
const $=id=>document.getElementById(id);
const S={get(k,d){try{const v=localStorage.getItem('grim-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('grim-'+k,JSON.stringify(v))}catch(e){}}};
const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
const MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>';
function setTheme(th){document.documentElement.dataset.theme=th;S.set('theme',th);const b=$('themebtn');const dark=th=='dark';b.innerHTML=dark?SUN:MOON;b.setAttribute('aria-label',dark?'Páginas claras':'Páginas escuras');b.title=dark?'Páginas claras':'Páginas escuras'}
setTheme(S.get('theme','light')=='dark'?'dark':'light');
$('themebtn').onclick=()=>setTheme(document.documentElement.dataset.theme=='dark'?'light':'dark');
const ids=['sumario','encontro','preparo','iniciativa','regras','sanidade','caminhos','bestiario','artefatos','tabelas','pressagios'];
const CH=[['sumario','','Sumário'],['encontro','I','O Encontro'],['preparo','II','O Rito de Preparo'],['iniciativa','III','A Ordem dos Turnos'],['regras','IV','Leis do Extraordinário'],['sanidade','V','Sanidade e Digestão'],['caminhos','VI','Os 22 Caminhos'],['bestiario','VII','Bestiário'],['artefatos','VIII','Artefatos Selados'],['tabelas','IX','Tabelas do Mestre'],['pressagios','X','Presságios']];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur=null;
const tome=$('tome'),openEl=$('open'),book=document.querySelector('.book');
const wide=()=>innerWidth>860;
function show(open,anim){$('closed').hidden=open;openEl.hidden=!open;openEl.classList.remove('leaving');if(anim)AMB.page(1);if(open&&anim){openEl.classList.remove('appear');void openEl.offsetWidth;openEl.classList.add('appear')}S.set('open',open)}
function ink(v){const c=$(v);c.classList.remove('ink');void c.offsetWidth;c.classList.add('ink');setTimeout(()=>c.classList.remove('ink'),1500)}
function flip(dir,n){if(reduce||!wide())return;for(let k=0;k<n;k++){const l=document.createElement('div');l.className='leaf '+dir;l.setAttribute('aria-hidden','true');l.innerHTML='<i class="f"></i><i class="b"></i>';
  l.style.animationDelay=(k*.16)+'s';l.querySelectorAll('i').forEach(x=>x.style.setProperty('animation-delay',(k*.16)+'s'));book.appendChild(l);l.addEventListener('animationend',e=>{if(e.target===l)l.remove()})}
 const c=document.createElement('div');c.className='cast '+dir;c.style.animationDelay=((n-1)*.16)+'s';book.appendChild(c);c.addEventListener('animationend',()=>c.remove())}
function route(anim){const h=(location.hash||'').slice(1);const v=ids.includes(h)?h:(cur||'sumario');
 if(anim&&cur&&v!==cur){const d=ids.indexOf(v)-ids.indexOf(cur);AMB.page(Math.min(3,Math.abs(d)));flip(d>0?'fwd':'bwd',Math.min(3,Math.abs(d)));ink(v)}
 ids.forEach(i=>$(i).hidden=i!==v);document.querySelectorAll('#nav a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+v));cur=v;S.set('ch',v)}
/* fitas, sumário, fólios, cantos e marcas d'água */
const RS=['Sumário','Encontro','Preparo','Iniciativa','Regras','Sanidade','Caminhos','Bestiário','Artefatos','Tabelas','Presságios'];
const RC=['#5a1420','#7a1622','#1f3d33','#6a4a12','#2b2f55','#4b1a4a','#3d2a5e','#24414a','#5e3a1a','#2a3a22','#4a0f2a'];
$('rib').innerHTML=CH.map((c,i)=>`<a href="#${c[0]}" style="--c:${RC[i]}" title="${c[1]?'Capítulo '+c[1]+' · ':''}${c[2]}"><i>${c[1]||'❦'}</i><b>${RS[i]}</b></a>`).join('');
$('toc').innerHTML=CH.slice(1).map((c,i)=>`<li><a href="#${c[0]}"><span class="rn">${c[1]}</span><span>${c[2]}</span><span class="pg">${2*i+1}</span></a></li>`).join('');
const sigil=k=>{const n=k+3,R=46,pts=[...Array(n)].map((_,j)=>{const a=-Math.PI/2+j*2*Math.PI/n;return[50+R*Math.cos(a),50+R*Math.sin(a)]});const step=n%2?2:Math.max(1,Math.floor(n/2)-1);
 let d='';for(let j=0;j<n;j++){const a=pts[j],b=pts[(j+step)%n];d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}
 return `<svg class="wm" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" stroke-width=".8"/><circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width=".5"/><path d="${d}" stroke="currentColor" stroke-width=".7" fill="none"/></svg>`};
document.querySelectorAll('.book .page').forEach(pg=>{const pc=document.createElement('div');pc.className='pc';[...pg.childNodes].forEach(n=>{if(!(n.nodeType==1&&n.matches('.run,.folio')))pc.appendChild(n)});pg.insertBefore(pc,pg.querySelector('.folio'));
 const upd=()=>pg.classList.toggle('more',pc.scrollHeight-pc.scrollTop-pc.clientHeight>8);pc.addEventListener('scroll',upd,{passive:true});new ResizeObserver(upd).observe(pc);new MutationObserver(upd).observe(pc,{childList:true,subtree:true})});
ids.forEach((id,i)=>{const sec=$(id),pl=sec.querySelector('.page.l'),pr=sec.querySelector('.page.r');
 if(i>0){pl.insertAdjacentHTML('afterbegin',sigil(i));sec.querySelectorAll('.folio').forEach((f,k)=>f.textContent=2*(i-1)+1+k)}
 if(i>0)pl.insertAdjacentHTML('beforeend',`<button class="corner prev" type="button" aria-label="Capítulo anterior: ${CH[i-1][2]}"></button>`);
 if(i<ids.length-1)pr.insertAdjacentHTML('beforeend',`<button class="corner next" type="button" aria-label="Próximo capítulo: ${CH[i+1][2]}"></button>`)});
const go=d=>{const k=ids.indexOf(cur)+d;if(k>=0&&k<ids.length)location.hash=ids[k]};
book.addEventListener('click',e=>{const c=e.target.closest('.corner');if(c)go(c.classList.contains('next')?1:-1)});
addEventListener('keydown',e=>{if(openEl.hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key=='ArrowRight')go(1);if(e.key=='ArrowLeft')go(-1)});
let busy=false;
function openBook(){if(busy)return;if(reduce){show(true,false);route();return}busy=true;
 if(!wide()){tome.classList.add('opening');setTimeout(()=>{tome.classList.remove('opening');show(true,true);route();ink(cur);busy=false},1250);return}
 tome.classList.add('opening');setTimeout(()=>{openEl.hidden=false;openEl.classList.remove('leaving','appear');void openEl.offsetWidth;openEl.classList.add('appear');route();ink(cur);$('closed').classList.add('fadeout');
  setTimeout(()=>{$('closed').classList.remove('fadeout');tome.classList.remove('opening');show(true,false);busy=false},700)},1350)}
function closeBook(){if(busy)return;history.replaceState(null,'',location.pathname+location.search);if(reduce){show(false);$('cover').focus();return}busy=true;
 openEl.classList.add('leaving');tome.classList.add('closing');tome.style.animationPlayState='paused';tome.querySelectorAll('.cover,.shade').forEach(x=>x.style.animationPlayState='paused');$('closed').hidden=false;$('closed').classList.add('fadein');
 setTimeout(()=>{show(false);$('closed').classList.remove('fadein');tome.style.animationPlayState='';tome.querySelectorAll('.cover,.shade').forEach(x=>x.style.animationPlayState='');
  setTimeout(()=>{tome.classList.remove('closing');tome.classList.add('thud');setTimeout(()=>tome.classList.remove('thud'),400);$('cover').focus({preventScroll:true});busy=false},1300)},420)}
$('cover').addEventListener('click',openBook);
$('shut').addEventListener('click',closeBook);
addEventListener('hashchange',()=>{if(openEl.hidden)show(true,true);route(true)});
{const sv=S.get('ch',null);if(!location.hash&&ids.includes(sv))cur=sv}
if(ids.includes(location.hash.slice(1))||S.get('open',false)){show(true,false)}route();
/* vídeo de fundo: parado para quem prefere menos movimento */

/* selo carimba de novo a cada simulação */
new MutationObserver(()=>{const s=$('stamp');s.classList.remove('stamped');void s.offsetWidth;s.classList.add('stamped')}).observe($('stamp'),{childList:true});
/* PRESSÁGIOS: 22 arcanos; textos próprios para improviso */
const A=[
['0','O Louco','Sinal','Alguém ri baixo onde não há ninguém. Um objeto comum some e reaparece no bolso de um jogador, com uma marca nova.','Um jogador sente que está sendo observado de muito acima da névoa. Ninguém mais percebe. Role Sanidade (perda 1).'],
['I','O Mago','Pista','A testemunha mente, mas o truque deixa rastro: um cheiro de cera de vela e enxofre que leva ao culpado.','A pista é falsa, plantada por um Beyonder que quer o grupo longe da verdade.'],
['II','A Sacerdotisa','Pista','Um sonho compartilhado revela um lugar: escadas que descem sob uma igreja antiga.','O sonho mostra a resposta certa, mas em símbolos. Só faz sentido depois do próximo encontro.'],
['III','A Imperatriz','Sinal','Flores fora de época brotam onde houve morte recente. Alguém está alimentando algo com vida.','As flores murcham de uma vez quando o grupo chega: o ritual já terminou.'],
['IV','O Imperador','Complicação','A polícia chega antes da hora e fecha a cena. Para entrar, o grupo precisa de papéis, suborno ou uma mentira bem contada.','Um superior da Igreja exige um relatório hoje mesmo e proíbe a investigação de seguir sem autorização.'],
['V','O Hierofante','Pista','Um clérigo sabe mais do que diz. Com a pergunta certa, ele entrega o nome de uma seita.','O clérigo é membro da seita e avisa os outros assim que o grupo sai.'],
['VI','Os Amantes','Complicação','Dois NPCs pedem ajuda ao mesmo tempo, em lugares opostos. O grupo terá de escolher.','Alguém próximo de um jogador está envolvido e implora segredo.'],
['VII','O Carro','Sinal','Uma carruagem sem cocheiro para diante do grupo e abre a porta. Ela leva a um lugar que importa.','A carruagem leva a uma armadilha, mas o cocheiro invisível pede para ser libertado.'],
['VIII','A Força','Complicação','Um Beyonder descontrolado surge no meio da multidão. Contê-lo sem revelar o oculto ao povo é o desafio.','A fera é um conhecido do grupo perdendo o controle. Há tempo para salvá-lo? Teste de Digestão do caso.'],
['IX','O Eremita','Pista','Um velho colecionador vende um diário rasgado. As páginas que faltam estão com o inimigo.','O diário tem uma página que não devia ser lida. Quem ler perde 1d4 de Sanidade e ganha uma visão.'],
['X','A Roda da Fortuna','Sinal','Tudo dá certo demais por uma cena: dados altos e portas abertas. Depois, a conta chega.','Uma coincidência absurda junta o grupo e o inimigo no mesmo lugar, sem que nenhum lado estivesse pronto.'],
['XI','A Justiça','Complicação','O inocente que o grupo protege será julgado amanhã. Provas precisam aparecer até lá.','A lei está do lado do vilão. Agir abertamente põe os personagens na mira dos Punidores.'],
['XII','O Enforcado','Pista','Só quem aceita perder algo (dinheiro, um item ou 2 de Espiritualidade) consegue ver a verdade nesta cena.','O sacrifício é feito, mas a revelação vem incompleta e cobra mais depois.'],
['XIII','A Morte','Sinal','Um espírito recente quer falar. Ele sabe quem o matou, mas só responde a três perguntas.','O morto não sabe que morreu e confunde um jogador com o assassino.'],
['XIV','A Temperança','Complicação','A poção pede calma: quem agir com pressa nesta cena faz um teste de Sanidade. Quem agir pela persona ganha +5 de Digestão.','A Digestão de um jogador trava: ele agiu contra o princípio do seu Caminho.'],
['XV','O Diabo','Complicação','Uma oferta tentadora: poder, dinheiro ou um ingrediente raro, em troca de um favor futuro.','A oferta já foi aceita por alguém do grupo, em sonho, sem lembrar.'],
['XVI','A Torre','Sinal','Algo desaba: um prédio, uma aliança ou um disfarce. A cena muda de rumo na hora.','O desabamento expõe um Artefato Selado que estava escondido ali e acorda o que ele prende.'],
['XVII','A Estrela','Pista','Uma ajuda inesperada: um aliado de outra facção oferece uma informação de graça.','A ajuda vem, mas quem ajuda é seguido. Agora os dois estão marcados.'],
['XVIII','A Lua','Sinal','A lua fica vermelha esta noite. Feras e Beyonders instáveis ficam mais fortes (+1 nos ataques).','Sob a Lua Vermelha, um jogador ouve o próprio nome sussurrado. Role Sanidade (perda 1d4).'],
['XIX','O Sol','Pista','A verdade aparece à luz do dia: um detalhe óbvio que todos ignoraram resolve o caso.','A luz revela demais: uma testemunha comum vê o sobrenatural e precisa ser acalmada ou silenciada.'],
['XX','O Julgamento','Complicação','Um erro antigo do grupo volta para cobrar: um inimigo poupado, uma promessa esquecida.','O passado de um NPC aliado vem à tona e ele some antes da próxima cena.'],
['XXI','O Mundo','Sinal','Os fios se juntam: o caso atual liga-se a algo maior. Revele uma conexão com a próxima Parte da campanha.','A conexão aparece, mas o grupo ainda não está pronto. Deixe só uma sombra dela.']];
let deck=S.get('deck',null),hist=S.get('hist',[]);
const shuffle=()=>{deck=A.map((_,i)=>i);for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}S.set('deck',deck)};
if(!Array.isArray(deck)||!deck.length)shuffle();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderHist(){$('hist').innerHTML=hist.length?'Já saíram: '+hist.map(h=>esc(A[h[0]][1])+(h[1]?' (invertida)':'')).join(' · ')+`. Restam ${deck.length} no baralho.`:`${deck.length} cartas no baralho.`}
function draw(){if(!deck.length){shuffle();hist=[]}const i=deck.pop(),inv=Math.random()<.5;S.set('deck',deck);hist.push([i,inv]);if(hist.length>22)hist.shift();S.set('hist',hist);const c=A[i];
 $('omen').innerHTML=`<div class="card flip ${inv?'inv':''}"><div class="rn">${c[0]}</div><div class="an">${esc(c[1])}</div><div class="ty">${esc(c[2])}${inv?' · invertida':''}</div><p>${esc(inv?c[4]:c[3])}</p></div>`;renderHist();dispatchEvent(new CustomEvent('grim:card',{detail:{rn:c[0],nome:c[1],tipo:c[2],inv,texto:inv?c[4]:c[3]}}))}
$('draw').onclick=draw;$('draw2').onclick=draw;$('shuffle').onclick=()=>{shuffle();hist=[];S.set('hist',hist);$('omen').innerHTML='<div class="card"><div class="ty">O baralho foi embaralhado.</div></div>';renderHist()};
renderHist();
}

{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r=n=>1+Math.floor(Math.random()*n);
const roll=(c,f)=>{let s=0;for(let i=0;i<c;i++)s+=r(f);return s};
const S={get(k,d){try{const v=localStorage.getItem('grim-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('grim-'+k,JSON.stringify(v))}catch(e){}}};

/* ---------- V. Sanidade ---------- */
$('sn-roll').onclick=()=>{const[cd,dmg]=$('sn-sit').value.split('|');const b=+$('sn-bon').value||0;const d=r(20),tot=d+b;
 const[c,f]=dmg.split('d').map(Number);const loss=roll(c,f);const ok=d!==1&&(d===20||tot>=+cd);
 $('sn-out').innerHTML=`<div class="seal ${ok?'ok':'hard'} stamped">${ok?'Resistiu':'Falhou'}</div><p style="margin:0;text-align:center">1d20 = ${d} + ${b} = <b>${tot}</b> contra CD ${cd}.<br>${ok?'A mente aguenta, por enquanto.':`Perde <b>${loss}</b> de Sanidade (${dmg}).`}</p>`};

/* ---------- VI. Caminhos ---------- */
const PW=CAMINHOS;
const pg=$('pathgrid');
pg.innerHTML=PW.map((p,i)=>`<button type="button" data-i="${i}" style="--pc:${esc(p.c)}"><span class="pn">${i+1}</span>${esc(p.n)}</button>`).join('');
function showPath(i){const p=PW[i];S.set('path',i);pg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===i));
 $('pathout').innerHTML=`<div class="pathhead" style="--pc:${esc(p.c)}"><div class="num" style="color:var(--pc)">Caminho ${i+1} de 22</div><h2>Caminho ${['Porta','Torre Branca','Escuridão','Morte','Demônia','Roda da Fortuna','Mãe','Lua'].includes(p.n)?'da':'do'} ${esc(p.n)}</h2>
 <p class="tagline">${esc(p.tag)}</p></div>
 <p>${esc(p.lore)}</p>
 <p class="hint" style="margin-top:6px"><b>Papel:</b> ${esc(p.papel)} · <b>Forte:</b> ${esc(p.forte)} · <b>Cuidado:</b> ${esc(p.cuidado)}</p>
 <p class="hint"><b>Fórmulas:</b> ${esc(p.deus)}</p>
 <ol class="seqs">${p.s.map(s=>`<li><div class="sq"><span class="sn" style="background:${esc(p.c)}">${esc(s.n)}</span><b>${esc(s.t)}</b> <small>${esc(s.a)}</small></div>
  ${s.act?`<p class="act"><i>Atuação:</i> ${esc(s.act)}</p>`:''}${s.f?`<p class="act"><i>Poção:</i> ${esc(s.f)}</p>`:''}
  <ul class="pw">${s.p.map(x=>`<li><b>${esc(x[1])}</b>${x[2]&&!/^0d/.test(x[2])?` <span class="die">${esc(x[2])}</span>`:''} <span class="${x[0]=='P'?'pas':'abi'}">${x[0]=='P'?'passiva':'poder'}</span> — ${esc(x[3])}</li>`).join('')}</ul></li>`).join('')}</ol>
 <p class="hint"><b>Acima da Seq. 5:</b> ${esc(p.altos)}</p>`;
 {const pc=$('pathout').closest('.pc');if(pc)pc.scrollTop=0}}
pg.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b){showPath(+b.dataset.i);if(innerWidth<=860)$('pathout').scrollIntoView({behavior:'smooth'})}});
showPath(S.get('path',0));

/* ---------- VII. Bestiário ---------- */
const B=[
{n:'Cultista da Ordem Aurora',p:'I',th:'Comum',hp:26,d:13,a:5,at:[['Revólver','1d10+2'],['Adaga ritual','1d6+2']],sp:'Prefere sequestro e sacrifício à luta aberta. Foge abaixo de metade da Vida.',fr:'',lo:'Devoto do “Verdadeiro Criador”, de roupas comuns e um pingente de olho dentro do triângulo.',dr:'Livro de orações, 1d6 libras, pista do próximo ritual.'},
{n:'Espectro Rancoroso',p:'I',th:'Comum',hp:40,d:14,a:6,at:[['Toque Gélido','1d8+2, -1 Espiritualidade'],['Grito','1d6+2 em área']],sp:'Intangível: armas comuns acertam só metade das vezes; prata e poderes espirituais acertam normalmente. Possessão (1x por cena): Vontade CD 14 ou o alvo perde o turno.',fr:'Luz Sagrada, rituais de purificação.',lo:'Alguém morto com violência, preso à casa onde morreu. Sem Visão Espiritual, é só frio súbito e luzes que apagam.'},
{n:'Pirata Raivoso do Mar Sônia',p:'I',th:'Comum',hp:40,d:14,a:6,at:[['Machadinha','1d10+4'],['Soco Raivoso','2d6+2 (+1d6 abaixo da metade da Vida)']],sp:'Fúria: imune a medo. Equilíbrio perfeito no navio.',fr:'',lo:'Beyonder do Caminho do Tirano (Seq. 8, Raivoso) a serviço de um almirante pirata. Mais perigoso quanto mais apanha.',dr:'2d6 libras, mapa de rotas.'},
{n:'Lobisomem Fora de Controle',p:'I',th:'Forte',hp:65,d:14,a:6,at:[['Garras','2d6+4'],['Mordida','1d8+4 e Vontade CD 13 ou -1d6 Sanidade']],sp:'Regenera 3 de Vida por rodada (não regenera dano de prata ou fogo). Ver a transformação: Vontade CD 12 ou -1d4 Sanidade.',fr:'Prata, fogo, Luz Sagrada (dano dobrado).',lo:'Acorrentado (Seq. 7) que perdeu o controle. Ainda veste os trapos de operário e grita o nome da filha entre uivos.',dr:'Características Beyonder (poção Lobisomem).'},
{n:'Bruxa da Seita Demoníaca',p:'I',th:'Forte',hp:75,d:16,a:6,at:[['Chama Negra','2d8+2, fria, congela'],['Fio de Cabelo Venenoso','1d6+2 e veneno (Vigor CD 13 ou 1d6 por turno, 3 turnos)']],sp:'Substituição pelo Espelho (1x por cena troca de lugar com um reflexo e evita um ataque). Encanto: Vontade CD 14 ou o alvo hesita em atacá-la.',fr:'',lo:'Demônia (Seq. 7), linda e cruel. Usa espelhos como portas e espalha doenças por diversão.',dr:'Característica Beyonder (Seq. 7 Demônia).'},
{n:'Pesadelo Errante',p:'I',th:'Forte',hp:65,d:16,a:5,at:[['Garra Onírica','2d8+2'],['Terror','2d6+2 em Sanidade (Vontade CD 14 reduz à metade)']],sp:'No mundo dos sonhos ganha +3 em tudo. No mundo real, só pode ser ferido enquanto o corpo dorme, escondido num porão.',fr:'',lo:'Escuridão (Seq. 7) que perdeu o controle e vive nos sonhos de Tingen. Toda noite uma família da rua não acorda.'},
{n:'Assassino em Série do Abismo',p:'I',th:'Forte',hp:65,d:16,a:7,at:[['Bisturis','2d6+3, crítico em 18–20'],['Golpe Sujo','1d10+2 e sangramento (1d4 por turno)']],sp:'Sente desejos e pecados de quem está perto (sabe quem mente). +4 em Furtividade na névoa.',fr:'',lo:'Abismo (Seq. 7). Corta órgãos para oferendas ao Diabo. Os jornais o chamam de “Cirurgião da Névoa”.'},
{n:'Fanático da Aurora',p:'II',th:'Comum',hp:36,d:14,a:7,at:[['Pistola','1d10+3'],['Faca ritual','1d6+3']],sp:'Ao morrer grita o nome do Criador: quem ouve faz Vontade CD 13 ou perde 1d4 de Sanidade.',fr:'',lo:'Os soldados do Bispo nos becos de East Borough. Use 1 por jogador.'},
{n:'Sem Rosto Impostor',p:'II',th:'Forte',hp:120,d:17,a:9,at:[['Bengala-espada','2d6+4'],['Pistola','2d6+3']],sp:'Troca de rosto em uma ação. Descobrir quem ele é: Percepção ou Adivinhação CD 16. Foge pela água abaixo de 30 de Vida e volta como vilão recorrente.',fr:'',lo:'Caminho do Tolo (Seq. 6). Veste os rostos dos mortos do cais a serviço do Bispo.'},
{n:'Horror da Névoa',p:'II',th:'Forte',hp:110,d:15,a:8,at:[['Tentáculo','2d8+3'],['Sufocar','1d10+3']],sp:'Balas comuns fazem metade do dano. Some se o círculo de invocação for quebrado (Ritualística CD 15).',fr:'Fogo e Luz Sagrada (dano dobrado).',lo:'Criatura invocada pela Aurora. A névoa de East Borough fica negra quando ele caça.'},
{n:'Bispo Sombrio da Ordem Aurora',p:'II',th:'Chefe',hp:130,d:16,a:8,at:[['Lâmina de Sombra','2d8+4'],['Sussurro do Criador','2d6+2']],sp:'Funde-se às sombras: só pode ser alvo com luz forte ou Visão Espiritual. Com a semente, cura 20 de Vida uma vez por combate.',fr:'Luz forte.',lo:'Enforcado (Seq. 7, Asceta das Sombras). Monta a Catedral Invertida nos esgotos sob a Ponte.'},
{n:'Pirata Amaldiçoado',p:'III',th:'Comum',hp:42,d:15,a:8,at:[['Sabre','1d10+4']],sp:'“Mortos não se afogam”: luta debaixo d’água e volta uma vez com 10 de Vida se cair no mar. Use no máximo 4 por onda.',fr:'',lo:'Pele cinza, olhos de peixe e a tatuagem de um olho fechado.'},
{n:'Cantora das Profundezas',p:'III',th:'Forte',hp:180,d:17,a:9,at:[['Garras','2d8+4'],['Arrastar','2d6+4']],sp:'Canção: no início de cada rodada, Vontade CD 15 ou -1d6 Sanidade e o alvo anda 3 m para a borda. Abaixo da metade da Vida, mergulha e ataca por baixo do casco.',fr:'',lo:'Vive sob os navios na Rota das Brumas. O Doutor Crane quer o sangue dela.'},
{n:'Capitão Fantasma do Cerúleo',p:'III',th:'Chefe',hp:125,d:17,a:10,at:[['Sabre Espectral','2d8+5'],['Canhão Fantasma','2d10+3']],sp:'Ainda no comando: regenera 5 de Vida por turno enquanto o timão do Cerúleo existir (timão: 30 de Vida, Defesa 12).',fr:'Destruir o timão.',lo:'O navio fantasma que ataca o porto de Bayam.'},
{n:'Filhote do Abismo',p:'III',th:'Chefe',hp:240,d:17,a:10,at:[['Tentáculo','2d10+5'],['Mordida','2d8+4']],sp:'Cada acerto agarra o alvo (Atletismo CD 16 para soltar). No navio, tira 1d10 do Casco por rodada.',fr:'',lo:'O guardião do recife na Ilha do Olho Fechado.'},
{n:'Gideon Price, Barão da Corrupção',p:'III',th:'Chefe',hp:170,d:17,a:10,at:[['Bengala de Ébano','2d8+5'],['Contrato Sombrio','2d6+4']],sp:'Acordo Impossível (1x por luta): Vontade CD 17 ou o alvo fica um turno sem atacar Price. Covarde: abaixo de 30 de Vida tenta fugir com o fragmento. Luta com 2 Piratas Amaldiçoados.',fr:'',lo:'Imperador das Trevas (Seq. 6). O empresário que nunca luta, até a Maré Vermelha.'},
{n:'Parasita de Amon',p:'—',th:'Lendário',hp:null,sp:'Não é para ser derrotado em combate. Pode estar dentro de qualquer NPC. Tocar nele sem proteção pode transferir o parasita. Ver a forma verdadeira: -2d6 Sanidade.',fr:'',lo:'Avatar de Amon, o Anjo do Tempo (Caminho do Erro). Monóculo e chapéu pontudo. Rouba, engana e se diverte.'}];
const PART={'I':'Parte I · Tingen','II':'Parte II · Backlund','III':'Parte III · Mar de Sonia','—':'Fora de escala'};
$('bestlist').innerHTML=Object.keys(PART).map(pt=>`<h3>${PART[pt]}</h3><div class="bl">${B.map((b,i)=>b.p===pt?`<button type="button" data-i="${i}"><span class="th th-${b.th}">${b.th}</span>${esc(b.n)}</button>`:'').join('')}</div>`).join('');
function showBeast(i){const b=B[i];S.set('beast',i);$('bestlist').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i===i));
 $('bestout').innerHTML=`<div class="num">${PART[b.p]}</div><h2>${esc(b.n)}</h2><p class="tagline">${esc(b.lo)}</p>
 ${b.hp?`<div class="statline"><div><b>${b.hp}</b><span>Vida</span></div><div><b>${b.d}</b><span>Defesa</span></div><div><b>+${b.a}</b><span>Ataque</span></div><div><b>${b.at.length}</b><span>ataques/turno</span></div></div>
 <h3>Ataques</h3><ul class="ink-list">${b.at.map(x=>`<li><b>${esc(x[0])}</b> — ${esc(x[1])}</li>`).join('')}</ul>`:'<div class="statline"><div><b>∞</b><span>Não lute</span></div></div>'}
 <h3>Especial</h3><p>${esc(b.sp)}</p>${b.fr?`<p><b>Fraqueza:</b> ${esc(b.fr)}</p>`:''}${b.dr?`<p class="hint"><b>Espólio:</b> ${esc(b.dr)}</p>`:''}
 ${b.hp?`<button class="main" type="button" id="toenc">Levar para o Encontro</button> <span class="hint" id="toenc-ok"></span>`:''}`;
 const t=$('toenc');if(t)t.onclick=()=>{const part=$('part');part.value='';part.dispatchEvent(new Event('change'));const btn=[...document.querySelectorAll('#mons button[data-d="1"]')].find(x=>x.dataset.n===b.n);if(btn){btn.click();const ok=$('toenc-ok');if(ok)ok.textContent='Adicionado ao capítulo I.'}}}
$('bestlist').addEventListener('click',e=>{const x=e.target.closest('button[data-i]');if(x){showBeast(+x.dataset.i);if(innerWidth<=860)$('bestout').scrollIntoView({behavior:'smooth'})}});
showBeast(S.get('beast',3));

/* ---------- VIII. Artefatos ---------- */
const AR=[
['Relógio de Bolso Parado',3,'1x por dia, repete os últimos 6 segundos para o portador.','-1d4 Sanidade, e o portador esquece um detalhe da própria vida.','Caixa de chumbo; os ponteiros nunca podem ser acertados.'],
['Luva de Couro do Coveiro',3,'+1d6 de dano contra mortos-vivos e espíritos; permite tocar seres intangíveis.','Os mortos sussurram ao portador toda noite (-1 Sanidade por noite com ela).',''],
['Espelho de Mão Rachado',2,'Mostra o que um alvo deseja esconder (Vontade CD 15 resiste).','1 em 6 de chance de a imagem sair do espelho e agir sozinha por uma cena.',''],
['Caderno da Família Antigonus',2,'Diário da Quarta Época em hermes antigo: pistas sobre o Caminho do Tolo e a fórmula do Vidente.','Quem lê atrai a Ordem Secreta e sonha com uma névoa cinzenta. Vontade CD 15 por capítulo lido.','Item central da primeira aventura.'],
['Moeda do Mendigo Sorridente',3,'1x por dia, rerrola um teste.','No mesmo dia, o portador precisa dar 1 libra a um estranho ou perde 1d4 de Sanidade.',''],
['Vela de Sebo Pálido',2,'Acesa, revela espíritos e rastros espirituais para todos no cômodo.','Atrai qualquer espírito num raio de 1 km e pode acordar o que estava dormindo.',''],
['Medalhão da Lua Carmesim',3,'+2 em Vontade contra medo e controle mental.','Só funciona para fiéis da Deusa da Noite Eterna; outros sentem frio constante (-1 Vida por hora).',''],
['Retrato de Família Sem Rostos',1,'Quem olha por mais de 3 segundos tem o rosto “roubado” pelo quadro (Vontade CD 20).','Proibido: só existe como perigo ou objetivo de missão.','Nunca deve sair do Portão de Chanis.']];
const GR={1:'Grau 1 · proibido',2:'Grau 2 · perigoso',3:'Grau 3 · uso controlado'};
$('artlist').innerHTML=AR.map((a,i)=>`<button type="button" data-i="${i}"><span class="gr g${a[1]}">${a[1]}</span>${esc(a[0])}</button>`).join('');
function showArt(i){const a=AR[i];S.set('art',i);$('artlist').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i===i));
 $('artout').innerHTML=`<div class="artcard g${a[1]}"><div class="num">${GR[a[1]]}</div><h2>${esc(a[0])}</h2><div class="rule"></div>
 <h3>Efeito</h3><p>${esc(a[2])}</p><h3>Custo</h3><p>${esc(a[3])}</p>${a[4]?`<h3>Selamento</h3><p>${esc(a[4])}</p>`:''}
 <div class="sealmark">Selado<br>pela<br>Igreja</div></div>`}
$('artlist').addEventListener('click',e=>{const x=e.target.closest('button[data-i]');if(x){showArt(+x.dataset.i);if(innerWidth<=860)$('artout').scrollIntoView({behavior:'smooth'})}});
showArt(S.get('art',0));


/* ---------- III. Rodadas e condições ---------- */
{const CD={Sangrando:'Perde 1d4 Vida no início do turno',Amedrontado:'-2 nos ataques contra quem causou o medo',Atordoado:'Perde a próxima ação',Caído:'Ataques corpo a corpo contra ele têm +2; levantar gasta movimento',Envenenado:'-2 em testes de Vigor e 1 de dano por rodada',Cego:'-4 nos ataques; não usa poderes de visão',Agarrado:'Não se move; Força CD 13 para escapar',Possuído:'Vontade CD 14 no início do turno ou age para o Mestre',Abalado:'-1d4 Sanidade se falhar em Vontade CD 12'};
 const sel=$('cd-what');sel.innerHTML=Object.keys(CD).map(k=>`<option>${k}</option>`).join('');
 let rd=S.get('round',1),cl=S.get('cond',[]);
 const draw=()=>{$('rd-n').textContent=rd;$('cd-l').innerHTML=cl.length?cl.map((c,i)=>`<li><span><b>${esc(c.w)}</b> · ${esc(c.c)}<small>${esc(CD[c.c]||'')}</small></span><span class="left">${c.n}</span><button type="button" data-i="${i}" aria-label="Tirar ${esc(c.c)} de ${esc(c.w)}">×</button></li>`).join(''):'<li><span class="hint">Ninguém com condição.</span></li>';S.set('round',rd);S.set('cond',cl)};
 $('rd-p').onclick=()=>{rd++;const gone=cl.filter(c=>c.n<=1).map(c=>c.w+' · '+c.c);cl=cl.map(c=>({...c,n:c.n-1})).filter(c=>c.n>0);draw();$('cd-hint').textContent=gone.length?'Acabou: '+gone.join(', ')+'.':'Rodada '+rd+'.'};
 $('rd-m').onclick=()=>{if(rd>1){rd--;draw()}};
 $('rd-0').onclick=()=>{rd=1;cl=[];draw();$('cd-hint').textContent='Combate zerado.'};
 $('cd-f').addEventListener('submit',e=>{e.preventDefault();const w=$('cd-who').value.trim();if(!w)return;cl.push({w,c:sel.value,n:Math.max(1,Math.min(20,+$('cd-n').value||1))});$('cd-who').value='';draw();$('cd-who').focus()});
 $('cd-l').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b){cl.splice(+b.dataset.i,1);draw()}});
 draw()}
/* ---------- IX. Tabelas ---------- */
const TB=[
{t:'Eventos na rua à noite',d:8,h:['Evento'],rows:[['A névoa engrossa; Percepção CD 12 ou o grupo se separa'],['Um mendigo sorridente oferece uma moeda “de sorte” (Moeda do Mendigo Sorridente)'],['Policiais param o grupo e pedem documentos'],['Um gato preto segue um personagem por três quarteirões'],['Grito numa casa: é só um pesadelo, mas a criança descreve um rosto que o grupo conhece'],['Um cultista da Ordem Aurora cola cartazes do “Verdadeiro Criador”'],['Lua vermelha: +1 em poderes do Caminho da Lua e da Demônia nesta noite'],['Um Espectro Rancoroso atravessa a rua; só quem tem Visão Espiritual vê']]},
{t:'Rumores no Bar do Dragão Maligno',d:6,h:['Rumor','Verdade?'],rows:[['“O padeiro da Rua Daffodil não envelhece.”','Sim: é um Beyonder aposentado'],['“Têm vendido poções falsas no mercado.”','Sim: causam alucinações'],['“A Igreja do Senhor das Tempestades vai fechar a Espinho Negro.”','Meia verdade: estão investigando'],['“Um navio de Bayam trouxe um ídolo amaldiçoado.”','Sim: leva ao arco do mar'],['“O professor sumido foi visto vivo em Backlund.”','Falso, mas alguém quer que pensem isso'],['“Quem dorme no Cemitério Raphael sonha com os mortos.”','Sim: porta para o Arco C']]},
{t:'Ambientes de Tingen: cena forte',d:8,h:['Onde','O que acontece'],rows:[['Rua Daffodil','À noite alguém bate três vezes na porta. Não há ninguém, só pegadas molhadas que entram e não saem'],['Segurança Espinho Negro','Rozanne entrega um envelope lacrado e diz, rindo, que o último novato “durou três semanas”'],['Catedral de Santa Selena','No turno do Portão de Chanis, um artefato de Grau 2 sussurra o nome de um personagem'],['Universidade de Khoy','Na escavação, um sarcófago vazio tem marcas de unhas por dentro'],['Bar do Dragão Maligno','Leilão secreto de uma característica Beyonder: lances em libras e em segredos'],['Clube de Adivinhação','No tarô, sai a mesma carta três vezes seguidas para o mesmo personagem'],['Cemitério Raphael','Um túmulo recente está aberto de dentro para fora'],['Docas do Rio Tussock','Um barco chega sem tripulação, com a mesa posta para o jantar']]},
{t:'Perda de Sanidade: o que a mente faz',d:6,san:true,h:['Efeito','Perda'],rows:[['Tremores e suor frio até o fim da cena','1'],['Vê o horror de novo ao fechar os olhos: -1 em testes de Vontade até dormir','1'],['Fala sozinho em voz baixa; quem ouve fica desconfiado','2'],['Paranoia: não deixa ninguém andar atrás de si por 1 dia','2'],['Ouve sussurros; Espiritualidade -2 e um sonho estranho à noite','3'],['Perde o controle por 1 turno: foge, grita ou ataca o que estiver perto (Mestre decide)','3']]},
{t:'Eventos no mar (Parte III)',d:8,h:['Evento'],rows:[['Calmaria: o navio para 1 dia e a água rende menos'],['Tempestade: Sobrevivência CD 15 ou 2d10 de dano no Casco'],['Vela no horizonte: 2 Piratas Amaldiçoados ou um navio de Morwen Kesh'],['Marinha Real: inspeção. Quem esconde algo, Enganação CD 14'],['Náufrago numa tábua: aliado ou espião de Price'],['Cardume luminoso: quem olhar demais, -1 Sanidade e uma visão da ilha'],['Garrafa com mensagem: pista sobre o Ambição ou a Maré Vermelha'],['Canção ao longe: começa o Arco 2 (ou um eco da Cantora)']]}];
TB.push(
{t:'Clima em Loen',d:6,h:['Clima','Na mesa'],rows:[['Névoa amarela de carvão','Percepção à distância -2; perseguições viram esconde-esconde'],['Chuva fina e fria','Rastros somem; quem fica ao relento perde 1d4 Vida por hora'],['Céu limpo e lua visível','Poderes da Lua e da Demônia +1; ninguém se esconde fácil'],['Vento forte do mar','Armas de fogo -2 a distância; velas e lampiões se apagam'],['Garoa com fuligem','Roupas manchadas: Persuasão -1 em lugares chiques'],['Lua vermelha','Criaturas do Abismo e Beyonders instáveis ficam inquietos: Vontade CD 12 para perder o controle']]},
{t:'Pistas de investigação',d:8,h:['Pista'],rows:[['Uma carta queimada pela metade com um selo de cera vermelha'],['Pegadas que entram num beco e não saem'],['Um bilhete de penhor com nome falso e endereço verdadeiro'],['Cheiro de incenso de ritual numa roupa comum'],['Um relógio parado sempre na mesma hora em todas as cenas do crime'],['Um mendigo que viu tudo, mas só fala por uma moeda de ouro'],['Marcas de unhas por dentro de uma porta trancada por fora'],['Um recibo de compra de ervas raras numa botica de Tingen']]},
{t:'Quem está na multidão',d:10,h:['Pessoa','Segredo'],rows:[['Vendedora de jornais de 12 anos','Leva recados para a Ordem Aurora sem saber'],['Policial cansado','Aceita propina, mas é honesto quando importa'],['Senhora de luto com véu','É uma Beyonder do Caminho da Morte'],['Estivador enorme','Deve dinheiro a agiotas e topa qualquer serviço'],['Padre jovem da Igreja da Deusa','Duvida da própria fé'],['Cocheiro falador','Ouviu algo que não devia numa corrida noturna'],['Estudante de Khoy','Coleciona livros proibidos'],['Cavalheiro de cartola','Está seguindo um dos jogadores'],['Cartomante de rua','Acerta demais: tem um traço de Vidente'],['Menino com um gato preto','O gato é que manda']]},
{t:'Complicações em combate',d:6,h:['Complicação'],rows:[['Um lampião cai: fogo se espalha 1 quadrado por rodada'],['Civis aparecem; ferir um deles custa 1d6 Sanidade'],['O chão cede: Agilidade CD 13 ou cai e perde o próximo turno'],['Reforços chegam em 2 rodadas'],['Um apito da polícia: 3 rodadas até os Falcões Noturnos chegarem'],['A Espiritualidade do lugar oscila: poderes custam +1 nesta cena']]},
{t:'Espólio pequeno',d:8,h:['Item','Valor'],rows:[['Bolsa com 2 libras e 7 soli','Dinheiro'],['Caderno com anotações cifradas','Pista para a próxima sessão'],['Frasco de poção sem rótulo','Pode ser cura… ou não'],['Medalhão com retrato de família','Alguém vai querer de volta'],['Revólver com 3 balas de prata','Vale ouro contra lobisomens'],['Mapa de esgoto marcado a lápis','Atalho em Tingen'],['Carta de recomendação assinada','Abre uma porta nobre'],['Moeda estrangeira antiga','Fria ao toque; atrai espíritos']]});
$('tablist').innerHTML=TB.map((t,i)=>`<button type="button" data-i="${i}"><span class="die">d${t.d}</span>${esc(t.t)}</button>`).join('');
let tcur=S.get('tab',0);
function showTab(i,hit){tcur=i;S.set('tab',i);const t=TB[i];$('tablist').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i===i));
 $('tabout').innerHTML=`<h2>${esc(t.t)}</h2><div class="rule"></div><button class="main" type="button" id="tb-roll">Rolar 1d${t.d}</button><div id="tb-res" class="tbres" aria-live="polite">${hit?`<span class="bigdie">${hit}</span>`:''}</div>
 <div class="scroll"><table class="rolltab"><thead><tr><th>d${t.d}</th>${t.h.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${t.rows.map((rw,k)=>`<tr class="${hit===k+1?'hit':''}"><td class="n">${k+1}</td>${rw.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 $('tb-roll').onclick=()=>{const v=r(t.d);showTab(i,v);dispatchEvent(new CustomEvent('grim:tab',{detail:{t,k:v}}));const h=document.querySelector('#tabout tr.hit');if(h)setTimeout(()=>h.scrollIntoView({block:'nearest',behavior:'smooth'}),60)}}
$('tablist').addEventListener('click',e=>{const x=e.target.closest('button[data-i]');if(x){showTab(+x.dataset.i);if(innerWidth<=860)$('tabout').scrollIntoView({behavior:'smooth'})}});
showTab(tcur);
const NM={h:['Albert Fenton','Harvey Coal','Silas Breck','Oswin Lark','Wendell Price','Gideon Marsh','Edmund Hale','Rupert Vance','Cyril Ashdown','Ambrose Kettle','Percival Rook','Jasper Whitlow'],m:['Edith Moore','Clara Vane','Agatha Thorne','Mabel Grey','Lillian Ashby','Rosa Whitfield','Beatrice Hollow','Imogen Crane','Winifred Lake','Eleanor Pike','Cordelia Frost','Henrietta Bell'],l:['Pub do Corvo Cansado','Farmácia Hornbeam','Rua do Lampião','Gráfica Stenton','Casa de Penhores Gilt','Livraria da Vela Torta','Beco dos Sete Sinos','Hospedaria Maré Baixa','Relojoaria Quill','Banhos Públicos de Iron Lane']};
['h','m','l'].forEach(k=>$('nm-'+k).onclick=()=>{const o=$('nm-out');o.textContent=NM[k][r(NM[k].length)-1];o.classList.remove('ink1');void o.offsetWidth;o.classList.add('ink1')});
}

installMestre(Array.isArray(CAMINHOS)?CAMINHOS:(CAMINHOS.caminhos||Object.values(CAMINHOS)));

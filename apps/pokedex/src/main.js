import './style.css';
import {installExtras} from './extras.js';
import {installBattle} from './batalha.js';
import {installArena} from './arena.js';
import {installCentro} from './centro.js';
import {installLocal} from './localidade.js';
import {installMusica} from './musica.js';
import {installPerfil} from './perfil.js';
import {installInicial} from './inicial.js';
import {installEstoque} from './estoque.js';
import {installPainel} from './painel.js';
import {installXP} from './xp.js';
import {installMissoes} from './missoes.js';
import {installMatoTabela} from './mato-tabela.js';
import {installEventos} from './eventos.js';
import {installMundo} from './mundo.js';
import {installEncontros} from './encontros.js';
import {installRegistro} from './registro.js';
import DATA from './data/pokedex.json';
import EXT from './data/gen1.json';
import {pokeImg,KANTO,POSTER} from '@assets';
import {startFundo} from './fundo.js';
const IS_FILE=import.meta.env.MODE==='arquivo';
document.documentElement.style.setProperty('--poster','url("'+POSTER+'")');
startFundo();
{
const APPV=+import.meta.env.VITE_APPV||0;const PAGE_SRC=IS_FILE?(()=>{try{return '<!DOCTYPE html>\n'+document.documentElement.outerHTML}catch(e){return ''}})():'';
const D=DATA;const XD=EXT;const MV=XD.MV,XX=XD.X;
const TC={Normal:'#a8a878',Fogo:'#f08030','Água':'#6890f0',Planta:'#78c850','Elétrico':'#d4a800',Gelo:'#5fb6b6',Lutador:'#c03028',Veneno:'#a040a0',Terra:'#c0a050',Voador:'#8e7ad8','Psíquico':'#f85888',Inseto:'#98a820',Pedra:'#b8a038',Fantasma:'#705898','Dragão':'#7038f8'};
const T=Object.keys(TC),P=D.P,$=id=>document.getElementById(id);
const byN=n=>P.find(p=>p.nm==n),byNo=n=>P[n-1];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=pokeImg;
/* shiny: a mesma imagem com outra paleta (cor fixa por espécie) */
const shHue=n=>40+(n*67)%280;const shStyle=n=>`--shue:${shHue(n)}deg`;
const chip=t=>`<span class="chip" style="background:${TC[t]}">${esc(t)}</span>`;
const st=(p,L)=>{const[h,a,d,sa,sd,sp]=p.b;return{vida:Math.floor(2*h*L/100)+L+10,FOR:1+Math.floor(a/25)+Math.floor(L/10),INT:1+Math.floor(sa/25)+Math.floor(L/10),VIG:1+Math.floor(d/25),AGI:1+Math.floor(sp/25),HAB:Math.max(1,Math.floor(L/5)),CD:10+Math.floor((d+sd)/50)+Math.floor(L/10)}};
const mult=(t,defs)=>defs.reduce((m,d)=>m*((D.E[t]||{})[d]??1),1);
const r=n=>1+Math.floor(Math.random()*n);
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},load=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
let cur=+(load('dexN')||25),tab=load('dexT')||'dados',L=+(load('dexL')||10);
let MODE='jogador',own=false,offline=false,db=null,REG={},syncS='loading',PWD=null;const pend={};
let GROUP={},TR={},TREG={},TARGET=null,ME=null,MPW=null;
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const canEdit=()=>db?own:true;
/* código de registro: 151 Pokémon × 2 bits (0 oculto, 1 visto, 2 capturado) em base64url */
function encReg(R){const by=new Uint8Array(38);for(let n=1;n<=151;n++){const v=R[n]||0,i=(n-1)*2;by[i>>3]|=v<<(i&7)}let s=btoa(String.fromCharCode(...by)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return 'PKX1.'+s}
function decReg(c){c=String(c||'').trim().replace(/\s+/g,'');if(!c.startsWith('PKX1.'))return null;try{let s=c.slice(5).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);if(b.length!==38)return null;const R={};
 for(let n=1;n<=151;n++){const i=(n-1)*2,v=(b.charCodeAt(i>>3)>>(i&7))&3;if(v===1||v===2)R[n]=v;else if(v===3)return null}return R}catch(e){return null}}
TARGET=LS.get('dexTarget')||'grupo';ME=LS.get('dexMe')||null;
const curT=()=>isP()?(ME&&TR[ME]?ME:'grupo'):(TARGET!='grupo'&&TR[TARGET]?TARGET:'grupo');
const tName=t=>t=='grupo'?'Grupo (todos)':(TR[t]?.nome||'?');
function syncREG(){const t=curT();if(t=='grupo')REG=GROUP;else{if(!TREG[t])TREG[t]={};REG=TREG[t]}}
/* cache no aparelho: último estado conhecido, para campanhas de vários dias e quedas de conexão */
function saveCache(){const tr={};for(const k in TREG)tr[k]=encReg(TREG[k]);LS.set('dexCache',JSON.stringify({g:encReg(GROUP),tr:TR,treg:tr,t:Date.now()}));LS.set('dexREG',encReg(GROUP))}
function loadCache(){try{const m=JSON.parse(LS.get('dexMPW')||'null');if(m&&m.h&&m.salt)MPW=m}catch(e){}try{const c=JSON.parse(LS.get('dexCache')||'null');if(c){GROUP=decReg(c.g)||{};TR=c.tr&&typeof c.tr=='object'?c.tr:{};TREG={};for(const k in (c.treg||{}))TREG[k]=decReg(c.treg[k])||{};return c.t||true}}catch(e){}GROUP=decReg(LS.get('dexREG'))||{};return false}
const saveLocal=()=>saveCache();
const rid=()=>'t'+Math.random().toString(36).slice(2,10);
async function pinHash(pin,salt){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+'|'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
/* grava o registro de um treinador (um documento por treinador, uma gravação por vez) */
const wpend={},wdirty={};
async function writeTrainer(t){if(!db)return saveCache();if(wpend[t]){wdirty[t]=1;return}wpend[t]=1;
 try{await db.doc('reg/'+t).set({r:encReg(TREG[t]||{})})}catch(e){toast('Não deu para salvar agora. Tente de novo.')}finally{wpend[t]=0;if(wdirty[t]){wdirty[t]=0;writeTrainer(t)}}}
const isP=()=>MODE=='jogador',lv=n=>REG[n]||0,known=n=>!isP()||lv(n)>0;
const PKEYS=['dados','golpes','fraq','evo','lista','mapa','trein','est'];
const no3=n=>'#'+String(n).padStart(3,'0');
if(!(cur>=1&&cur<=151))cur=25;
const out=$('out'),cv=$('cv'),cx=cv.getContext('2d'),lvl=$('lvl');
$('names').innerHTML=P.map(p=>`<option value="${esc(p.nm)}">`).join('');
const blink=()=>{['l1','l2','l3','yl'].forEach((id,i)=>{const e=$(id);e.classList.remove('on');setTimeout(()=>{void e.offsetWidth;e.classList.add('on')},i*60)})};
/* desenho em pixel: reduz e amplia sem suavizar */
const cache={};
function draw(n){const go=im=>{const s=56,o=document.createElement('canvas');o.width=o.height=s;const ox=o.getContext('2d');const k=Math.min(s/im.width,s/im.height);const w=im.width*k,h=im.height*k;ox.drawImage(im,(s-w)/2,(s-h)/2,w,h);
  cx.clearRect(0,0,256,256);cx.imageSmoothingEnabled=false;cx.drawImage(o,0,0,256,256)};
 if(cache[n])return go(cache[n]);const im=new Image();im.onload=()=>{cache[n]=im;if(n==cur)go(im)};im.src=img(n)}
function drawQ(){cx.clearRect(0,0,256,256);cx.fillStyle='#ffffffb0';cx.font='bold 150px "Pixelify Sans", monospace';cx.textAlign='center';cx.fillText('?',128,185)}
function setP(n){cur=((n-1+151)%151)+1;save('dexN',cur);const p=byNo(cur);const k=isP()?lv(cur):2;
 $('no').textContent=no3(cur);
 if(k==0){cv.setAttribute('aria-label','Pokémon não registrado');drawQ();$('nm').textContent='???';$('meta').innerHTML='<span>Ainda não registrado</span>'}
 else{cv.setAttribute('aria-label',p.nm);draw(cur);$('nm').textContent=p.nm;
  $('meta').innerHTML=p.t.map(chip).join(' ')+`<span>${esc(XX[p.n].gn)}</span>`+(k==1?'<span>Visto · ainda não capturado</span>':`<span>Altura ${String(p.h).replace('.',',')} m</span><span>Peso ${String(p.w).replace('.',',')} kg</span>`)+(isP()&&k==2?'<span>◓ Capturado</span>':'')}
 regUI();
 if(document.activeElement!==$('q'))$('q').value='';render()}
function boundT(){if(isP())return ME&&TR[ME]&&lv(cur)==2?ME:null;const t=curT();return t!='grupo'&&TR[t]&&(TREG[t]||{})[cur]==2?t:null}
function syncLevel(){const bt=boundT();if(bt){L=(TR[bt].lvs||{})[cur]||5}else if(!isP())L=+(load('dexL')||10);else L=5;lvl.value=L;
 const w=$('lvwho');if(isP()){w.textContent=bt?((TR[bt].lvs||{})[cur]?'definido pelo Mestre':'o Mestre ainda não definiu'):''}else w.textContent=bt?'de '+TR[bt].nome:'só para contas';
 document.body.classList.toggle('lvlock',isP());lvl.readOnly=isP()}
function setL(v){if(isP())return;v=Math.max(1,Math.min(100,Math.round(+v||1)));const bt=boundT();
 if(bt){if(!canEdit()){toast((FBMODE?'Toque na sua foto (no canto) e em “🔑 Conectar para liberar” para mexer daqui.':'Só a conta dona desta Pokédex muda o nível.'));lvl.value=L;return}const o={...(TR[bt].lvs||{})};o[cur]=v;TR[bt].lvs=o;L=v;lvl.value=L;render();clearTimeout(setL.t);setL.t=setTimeout(()=>saveTr(bt),500);return}
 L=v;lvl.value=L;save('dexL',L);render()}
const keys=[...document.querySelectorAll('.keys button')];
function setT(t){tab=t;save('dexT',t);keys.forEach(b=>b.setAttribute('aria-selected',b.dataset.t==t));render()}
keys.forEach(b=>b.onclick=()=>setT(b.dataset.t));
document.querySelectorAll('.pad button').forEach(b=>b.onclick=()=>setP(cur+ +b.dataset.d));
$('rnd').onclick=()=>{blink();if(!isP())return setP(r(151));const ks=Object.keys(REG).map(Number);if(ks.length)setP(ks[r(ks.length)-1])};
$('q').addEventListener('change',async e=>{const v=e.target.value.trim();if(await isCode(v)){e.target.value='';e.target.blur();if(MODE!='mestre'){MODE='mestre';sess.set(true);applyMode();blink()}return}
 if(MODE=='mestre'&&v.length>=10&&crypto.subtle){const c=CMD[await h256(v)];if(c){e.target.value='';e.target.blur();askBulk(c);return}}const k=+v.replace('#','');const Q=P.filter(x=>known(x.n));const p=k?byNo(k):Q.find(x=>x.nm.toLowerCase()==v.toLowerCase())||Q.find(x=>x.nm.toLowerCase().startsWith(v.toLowerCase()));if(p){setP(p.n);e.target.value='';e.target.blur()}});
$('lvm').onclick=()=>setL(L-1);$('lvp').onclick=()=>setL(L+1);lvl.onchange=()=>setL(lvl.value);
document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const m={ArrowUp:-1,ArrowDown:1,ArrowLeft:-10,ArrowRight:10}[e.key];if(m){e.preventDefault();setP(cur+m)}});
const statRow=s=>`<table><tr>${['Vida','FOR','INT','VIG','AGI','HAB','CD'].map(k=>`<th class="n">${k}</th>`).join('')}</tr><tr>${['vida','FOR','INT','VIG','AGI','HAB','CD'].map(k=>`<td class="n">${s[k]}</td>`).join('')}</tr></table>`;

const learned=(n,lv)=>(XX[n]||{ls:[]}).ls.filter(([l])=>l<=lv);
function knownIdx(n,lv){const seen=[];learned(n,lv).forEach(([l,i])=>{const k=seen.indexOf(i);if(k>=0)seen.splice(k,1);seen.push(i)});return seen.slice(-4)}
const STRUGGLE=['Luta','Normal',50,100,'18',''];
function atkMoves(n,lv){const k=knownIdx(n,lv).map(i=>MV[i]).filter(m=>m[4]);return (k.length?k:[STRUGGLE]).map(m=>[m[0],m[1],m[2],m[4]])}
const spMod=n=>Math.round((255-XX[n].cr)/255*10);
const xpAt=(g,lv)=>((XD.XP[g]||[])[lv]||0);
const SORTS=[['Número',x=>x.n],['Nome',null],['Vida (PS)',x=>-x.b[0]],['Ataque',x=>-x.b[1]],['Defesa',x=>-x.b[2]],['Ataque especial',x=>-x.b[3]],['Velocidade',x=>-x.b[5]],['Total dos atributos',x=>-x.b.reduce((a,b)=>a+b,0)],['Mais fácil de capturar',x=>-XX[x.n].cr]];
function sortP(a){const o=SORTS[+load('dexO')||0]||SORTS[0];const kn=a.filter(x=>known(x.n)),un=a.filter(x=>!known(x.n));if(o[0]=='Nome')kn.sort((x,y)=>x.nm.localeCompare(y.nm));else kn.sort((x,y)=>o[1](x)-o[1](y)||x.n-y.n);return o[0]=='Número'?a:kn.concat(un)}
const H={monInfo:()=>null,onMato(){},capExtra:()=>'',bindCap(){},trainerExtra:()=>'',rosterExtra:()=>'',bindTrainer(){}};
const V={},SCR={};const LEG=[144,145,146,150,151];
V.dados=p=>{const s=st(p,L),lab=['PS','Ataque','Defesa','At. esp.','Def. esp.','Veloc.'];
 return `<h2>Ficha no nível ${L}</h2><div class="scroll">${statRow(s)}</div><p class="sub" style="margin:14px 0 6px">Base do jogo original (soma ${p.b.reduce((a,b)=>a+b,0)})</p>${p.b.map((v,i)=>`<div class="sb"><span>${lab[i]}</span><b><i style="width:${Math.min(100,v/1.6)}%"></i></b><span class="n">${v}</span></div>`).join('')}<p class="note">${p.ev?'Evolui: '+esc(p.ev)+'. ':''}Na mesa, a Defesa do token é a CD.</p>${isP()?'':(()=>{const x=XX[p.n],nx=Math.min(100,L+1),need=xpAt(x.gr,nx)-xpAt(x.gr,L),w=Math.floor(x.bx*L/7);return `<div class="xpbox"><h3 class="th">Experiência <small>(só o Mestre vê)</small></h3><table><tr><td>Ritmo de crescimento</td><td class="n">${{1:'Lento',2:'Médio',3:'Rápido',4:'Médio-lento'}[x.gr]}</td></tr><tr><td>Experiência total no nível ${L}</td><td class="n">${xpAt(x.gr,L).toLocaleString('pt-BR')}</td></tr><tr><td>Falta para o nível ${nx}</td><td class="n">${need.toLocaleString('pt-BR')}</td></tr><tr><td>Quem derrota ${esc(p.nm)} nível ${L} ganha</td><td class="n">${w.toLocaleString('pt-BR')} (de treinador: ${Math.floor(w*1.5).toLocaleString('pt-BR')})</td></tr></table><p class="note">Conta dos jogos originais, só como referência. Quem decide quando o Pokémon sobe é você.</p></div>`})()}`};
V.golpes=p=>{const s=st(p,L),x=XX[p.n],kn=knownIdx(p.n,L),pl=isP();
 const rows=x.ls.filter(([l])=>!pl||l<=L).map(([l,i])=>{const m=MV[i],sp=D.S.includes(m[1]),a=sp?'INT':'FOR',av=sp?s.INT:s.FOR,stab=p.t.includes(m[1])?2:0,on=kn.includes(i),fut=l>L;
  const dmg=m[4]?`${m[4][0]}d${m[4].slice(1)} + ${a}${stab?' + 2':''} <small>(média ${Math.round(+m[4][0]*(+m[4].slice(1)+1)/2+av+stab)})</small>`:'<small>sem dano</small>';
  return `<tr class="${on?'kn':fut?'fut':'old'}"><td class="n">${l<=1?'início':l}</td><td><b>${esc(m[0])}</b>${on?' <span class="tag">sabe</span>':fut?' <span class="tag lk">🔒</span>':''}${m[5]?`<br><small>${esc(m[5])}</small>`:''}</td><td>${chip(m[1])}</td><td>${dmg}</td><td class="n">${m[3]?m[3]+'%':'—'}</td></tr>`}).join('');
 return `<h2>Golpes por nível</h2><p class="sub" style="margin-top:0">No nível ${L}, ${esc(p.nm)} sabe os 4 últimos golpes que aprendeu${pl?'':'. Os com cadeado vêm nos próximos níveis'}.</p><div class="scroll"><table class="gl"><tr><th class="n">Nv</th><th>Golpe</th><th>Tipo</th><th>Dano</th><th class="n">Prec.</th></tr>${rows}</table></div><p class="note">Acerto: 1d20 + FOR (físico, perícia Luta) ou INT (especial, perícia Pontaria) contra a CD do alvo. +2 quando o golpe é do mesmo tipo do Pokémon. Depois aplique a fraqueza do alvo.</p>`};
V.fraq=p=>{const rows=T.map(t=>[t,mult(t,p.t)]);const cls=m=>m==4?'x4':m==2?'x2':m==.5?'h':m==.25?'q':m==0?'z':'';const lbl=m=>m==1?'×1':m==.5?'×½':m==.25?'×¼':'×'+m;
 return `<h2>Dano recebido por tipo</h2><div class="tg">${rows.map(([t,m])=>`<div class="${cls(m)}"><span>${t}</span><b>${lbl(m)}</b></div>`).join('')}</div><p class="note">Tabela da 1ª geração. Vermelho: leva mais dano. Verde: resiste. Preto: imune.</p>`};
V.evo=p=>{const fam=P.filter(x=>x.r==p.r);const node=x=>known(x.n)?`<button data-n="${x.n}" aria-current="${x.n==cur}"><img src="${img(x.n)}" alt=""><span>${esc(x.nm)}</span></button>`:`<button data-n="${x.n}" aria-current="${x.n==cur}"><span class="unk">?</span><span>${no3(x.n)}</span></button>`;
 if(fam.length==1)return `<h2>Evolução</h2><div class="evo">${node(p)}</div><p class="note">Não evolui.</p>`;
 const lvl1=fam.filter(x=>!x.f),rest=fam.filter(x=>x.f);let h='';
 const walk=x=>{h+=node(x);const kids=fam.filter(k=>k.f==x.n);if(!kids.length)return;h+=`<span class="arr">→<br>${kids.every(k=>known(k.n))?esc(x.ev):'???'}</span>`;if(kids.length>1){h+='<span class="evo">'+kids.map(node).join('')+'</span>'}else walk(kids[0])};
 lvl1.forEach(walk);return `<h2>Evolução</h2><div class="evo">${h}</div>`};
V.hab=p=>{const band=['01–45','46–75','76–92','93–97','98–99'],rar=['Comum','Comum','Incomum','Raro','Evoluído'];const hits=[];
 D.R.forEach(R=>R[2].forEach((nm,i)=>{if(nm==p.nm)hits.push([R[0],R[1],band[i],rar[i]])}));
 return `<h2>Onde achar</h2>${hits.length?`<div class="scroll"><table><tr><th>Local</th><th>Nível</th><th>d100</th><th>Raridade</th></tr>${hits.map(h=>`<tr><td>${esc(h[0])}</td><td>${esc(h[1])}</td><td>${h[2]}</td><td>${h[3]}</td></tr>`).join('')}</table></div>`:`<p>Não aparece no mato. Ele vem de presente, fóssil, troca, evolução ou evento: veja o Guia do Mestre.</p>`}<p class="note">Faixas do 1d100 da tabela de mato. A Busca do treinador soma no dado.</p>`};
V.lista=p=>{const sel=load('dexF')||'';return `<h2>Os 151</h2><div class="form" style="grid-template-columns:minmax(0,1fr)"><label for="ft">Filtrar por tipo</label><select id="ft"><option value="">Todos</option>${T.map(t=>`<option ${t==sel?'selected':''}>${t}</option>`).join('')}</select><label for="fo">Ordenar por</label><select id="fo">${SORTS.map((s,i)=>`<option value="${i}" ${i==(+load('dexO')||0)?'selected':''}>${s[0]}</option>`).join('')}</select></div>${cntLine()}<p class="note">Os 151 aparecem na telinha. Toque num número para abrir o Pokémon.</p>`};
SCR.lista=p=>{const sel=load('dexF')||'';return `<div class="list" id="lst">${sortP(P.filter(x=>!sel||(known(x.n)&&x.t.includes(sel)))).map(x=>{const k=lv(x.n),bd=k==2?'<span class="bd" title="Capturado">◓</span>':k==1?'<span class="bd" title="Visto">👁</span>':'';
 return known(x.n)?`<button data-n="${x.n}" aria-current="${x.n==cur}" title="${esc(x.nm)}" class="${isP()&&k==1?'seen':''}"><img loading="lazy" src="${img(x.n)}" alt="">${no3(x.n)}${bd}</button>`:`<button data-n="${x.n}" aria-current="${x.n==cur}" title="Não registrado"><span class="unk">?</span>${no3(x.n)}</button>`}).join('')}</div>`};
const cntLine=()=>{const v=Object.values(REG);return `<p class="sub" style="margin:4px 0 0">${isP()?'Sua Pokédex':'Liberados para os jogadores'}: <b>${v.length}</b> vistos · <b>${v.filter(x=>x==2).length}</b> capturados de 151</p>`};
let lastMato='',lastInfo=null;
V.mato=p=>{const ri=+(load('dexR')||0),bu=+(load('dexB')||0);return `<h2>Explorar o mato</h2><div class="form"><div><label for="rt">Local</label><select id="rt">${D.R.map((x,i)=>`<option value="${i}" ${i==ri?'selected':''}>${esc(x[0])} (nív. ${esc(x[1])})</option>`).join('')}</select></div><div><label for="bu">Busca do treinador (0 a 10)</label><input id="bu" type="number" min="0" max="10" value="${bu}"></div></div><button class="go" id="rmato">Rolar 1d100</button><div id="omato">${lastMato||'<p class="sub">O Pokémon encontrado aparece na tela da esquerda.</p>'}</div>`};
V.cap=p=>`<h2>Captura de ${esc(p.nm)} (nível ${L})</h2><div class="form"><div><label for="cr">Dificuldade da espécie</label><select id="cr"><optgroup label="Pela espécie (taxa ${XX[p.n].cr} de 255)"><option value="${spMod(p.n)}" selected>${esc(p.nm)}: +${spMod(p.n)}</option><option value="${spMod(p.n)+2}">${esc(p.nm)} shiny: +${spMod(p.n)+2}</option></optgroup><optgroup label="Manual (tabela do Guia)"><option value="0">Comum +0</option><option value="2">Incomum +2</option><option value="4">Raro +4</option><option value="5">Evoluído +5</option><option value="6">Shiny +6</option><option value="8">Lendário +8</option></optgroup></select></div><div><label for="cb">Bola</label><select id="cb"><option value="0">Pokébola (+0)</option><option value="3">Great Ball (+3)</option><option value="6">Ultra Ball (+6)</option><option value="99">Master Ball</option></select></div><div><label for="cs">Situação</label><select id="cs"><option value="0">Vida cheia</option><option value="3">Vida até 50% (+3)</option><option value="6">Vida até 20% (+6)</option><option value="9">Até 20% e dormindo ou paralisado (+9)</option><option value="3">Dormindo ou paralisado (+3)</option></select></div><div><label for="ch">Habilidade + Captura do treinador</label><input id="ch" type="number" value="3"></div></div><div id="ocap"></div>${H.capExtra()}`;

const BADGE=[['Rocha','Brock','#9c8a5a','M12 3l8 5v8l-8 5-8-5V8z'],['Cascata','Misty','#4f86e8','M12 3c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z'],['Trovão','Lt. Surge','#e0b000','M12 2l2.6 6.6L21 9l-5 4.4L17.6 21 12 17l-5.6 4 1.6-7.6L3 9l6.4-.4z'],['Arco-Íris','Erika','#5fb84a','M12 4a3 3 0 0 1 3 3 3 3 0 0 1 3 5 3 3 0 0 1-3 5 3 3 0 0 1-6 0 3 3 0 0 1-3-5 3 3 0 0 1 3-5 3 3 0 0 1 3-3z'],['Alma','Koga','#a040a0','M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z'],['Pântano','Sabrina','#e8a000','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'],['Vulcão','Blaine','#e8502a','M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 3 1 4 2 4 0-3 0-5 1-8z'],['Terra','Giovanni','#3fa070','M4 14c0-6 6-11 16-11 0 10-5 16-11 16-3 0-5-2-5-5z']];
const badgeSvg=(b,on)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${b[3]}" fill="${on?b[2]:'#0000'}" stroke="${on?'#1a1a1a':'#8a8a8a'}" stroke-width="1.4" stroke-dasharray="${on?'':'2 2'}"/></svg>`;
async function setTeam(id,k,n){const eq=teamOf(id).slice();if(n&&eq.includes(n)&&eq.indexOf(n)!==k){toast('Esse Pokémon já está na equipe.');render();return}eq[k]=n;const nx=eq.filter(Boolean).slice(0,6);
 if(FBMODE){EQP[id]=nx;render();try{await FB.writeOpen('eqp/'+id,nx.length?nx:null)}catch(e){toast('Não deu para salvar a equipe. Confira a internet.')}}else{TR[id].eq=nx;render();await saveTr(id)}}
async function saveTr(id){const x=TR[id];if(!x)return;saveCache();if(db){try{await db.doc('trainers/'+id).set({nome:x.nome,salt:x.salt,pinh:x.pinh,ins:x.ins|0,eq:x.eq||[],lvs:x.lvs||{},sh:x.sh||{},nv:x.nv||1,xp:x.xp||{},txp:x.txp||0,mis:x.mis||{},cq:x.cq||{}})}catch(e){toast('Não deu para salvar agora. Tente de novo.')}}}
const capOf=id=>Object.entries(TREG[id]||{}).filter(([n,s])=>s==2).map(([n])=>+n).sort((a,b)=>a-b);
let EQP={};const teamOf=id=>(EQP[id]||(TR[id]&&TR[id].eq)||[]).filter(n=>n>=1&&n<=151).slice(0,6);
function trCard(id,edit,tedit){if(tedit===undefined)tedit=edit;const x=TR[id],ins=x.ins|0,eq=teamOf(id),caps=capOf(id),nb=BADGE.filter((b,i)=>ins>>i&1).length;
 const bl=BADGE.map((b,i)=>{const on=!!(ins>>i&1);return edit?`<button type="button" class="bdg" data-b="${i}" aria-pressed="${on}" title="Insígnia ${b[0]} (${b[1]})">${badgeSvg(b,on)}<span>${b[0]}</span></button>`:`<span class="bdg ${on?'':'off'}" title="Insígnia ${b[0]} (${b[1]})">${badgeSvg(b,on)}<span>${b[0]}</span></span>`}).join('');
 const slots=[0,1,2,3,4,5].map(k=>{const n=eq[k];if(tedit){return `<label class="slot"><span class="sr">Vaga ${k+1}</span>${n?(()=>{const mi=H.monInfo(id,n),sh=(x.sh||{})[n],pc=mi?Math.round(mi.hp/mi.max*100):100;return `<button type="button" class="op${mi&&mi.hp<=0?' ko':''}" data-n="${n}" title="Abrir ${esc(byNo(n).nm)}"><img src="${img(n)}" alt="" class="${sh?'shiny':''}" style="${sh?shStyle(n):''}"></button><span class="nv">${sh?'✦ ':''}${(x.lvs||{})[n]?'Nv '+(x.lvs||{})[n]:'Nv —'}</span>${mi?`<span class="shp"><i style="width:${pc}%" class="${pc<=20?'r':pc<=50?'y':''}"></i></span><span class="shv">${mi.hp<=0?'✖ Sem Vida':mi.hp+'/'+mi.max}</span>`:''}`})():'<span class="unk">·</span>'}<select data-k="${k}"><option value="">—</option>${caps.filter(c=>c==n||!eq.includes(c)).map(c=>`<option value="${c}" ${c==n?'selected':''}>${esc(byNo(c).nm)}</option>`).join('')}</select></label>`}
  const mi=n&&H.monInfo(id,n),sh=n&&(x.sh||{})[n],pc=mi?Math.round(mi.hp/mi.max*100):100;
  return n?`<button type="button" class="slot${mi&&mi.hp<=0?' ko':''}" data-n="${n}"><img src="${img(n)}" alt="" class="${sh?'shiny':''}" style="${sh?shStyle(n):''}"><span>${sh?'✦ ':''}${esc(mi?mi.nm:byNo(n).nm)}</span><span class="nv">${(x.lvs||{})[n]?'Nv '+(x.lvs||{})[n]:'Nv —'}</span>${mi?`<span class="shp"><i style="width:${pc}%" class="${pc<=20?'r':pc<=50?'y':''}"></i></span><span class="shv">${mi.hp<=0?'✖ Sem Vida':mi.hp+'/'+mi.max}</span>`:''}</button>`:`<span class="slot empty"><span class="unk">·</span><span>vaga</span></span>`}).join('');
 return `<h2>${esc(x.nome)} <span class="tnv">Nv. ${x.nv||1}</span></h2>${edit&&!isP()?`<label class="tnvl">Nível do treinador <input type="number" min="1" max="50" data-tnv value="${x.nv||1}"></label>`:''}<p class="sub" style="margin-top:0">${nb} de 8 insígnias · ${caps.length} Pokémon capturados</p><h3 class="th">Insígnias</h3><div class="bdgs">${bl}</div><h3 class="th">Equipe</h3><div class="team">${slots}</div>${!isP()&&FBMODE?'<p class="note">Só o jogador monta e muda a equipe, no aparelho dele. Aqui você vê como ela está.</p>':''}${tedit&&!caps.length?(isP()?'<p class="note">Assim que você capturar Pokémon, eles aparecem aqui para montar a sua equipe.</p>':'<p class="note">A equipe só aceita Pokémon que este treinador já capturou. Marque “Capturado” para ele primeiro.</p>'):''}${tedit&&isP()&&caps.length?'<p class="note">Monte a sua equipe com até 6 dos Pokémon que você já capturou. O Mestre vê na hora.</p>':''}${edit?'<p class="note">Clique numa insígnia para dar ou tirar. Para mudar o nível de um Pokémon dele, abra o Pokémon (toque na imagem) e use − e + embaixo: com este treinador escolhido, o nível fica salvo para ele. Tudo aparece para o jogador.</p>':''}${H.trainerExtra(id,isP()?false:edit)}`}
V.est=p=>H.estView?H.estView():'<h2>Estoque</h2><p class="note">Carregando…</p>';
V.trein=p=>{const ids=Object.keys(TR).sort((a,b)=>TR[a].nome.localeCompare(TR[b].nome));
 if(isP()){if(ME&&TR[ME])return trCard(ME,false,FBMODE);return `<h2>Treinador</h2><p>Entre com o seu nome e PIN para ver as suas insígnias e a sua equipe.</p>`}
 const t=curT();if(t!='grupo'&&TR[t])return trCard(t,canEdit(),canEdit()&&!FBMODE);
 if(!ids.length)return `<h2>Treinadores</h2><p>Nenhum treinador cadastrado. Use o botão “Treinadores” para cadastrar.</p>`;
 return `<h2>Treinadores</h2><p class="sub" style="margin-top:0">Escolha um nome em “Liberando para” para editar insígnias e equipe.</p>${ids.map(id=>{const x=TR[id],ins=x.ins|0;return `<div class="trow"><b>${esc(x.nome)}</b><span class="mini">${BADGE.map((b,i)=>badgeSvg(b,!!(ins>>i&1))).join('')}</span><span class="mteam">${teamOf(id).map(n=>`<img src="${img(n)}" alt="${esc(byNo(n).nm)}" title="${esc(byNo(n).nm)}">`).join('')}</span></div>`}).join('')}${H.rosterExtra()}`};
const MAPC=[['Pallet',62,262],['Viridian',62,190],['Pewter',62,82],['Cerulean',250,62],['Saffron',250,150],['Vermilion',250,228],['Lavender',345,150],['Celadon',160,150],['Fuchsia',190,272],['Cinnabar',62,318],['Planalto Índigo',22,40]];
const MAPR=[['Pallet','Viridian'],['Viridian','Pewter'],['Viridian',[22,190]],[[22,190],'Planalto Índigo'],['Pewter',[160,70]],[[160,70],'Cerulean'],['Cerulean','Saffron'],['Saffron','Vermilion'],['Saffron','Lavender'],['Saffron','Celadon'],['Cerulean',[345,62]],[[345,62],'Lavender'],['Lavender',[345,250]],[[345,250],'Fuchsia'],['Celadon',[110,150]],[[110,150],[110,272]],[[110,272],'Fuchsia'],['Vermilion',[300,228]],['Cerulean',[250,20]]];
const MAPL={'Rota 1':[62,228],'Rota 22':[36,190],'Rota 2':[62,150],'Floresta de Viridian':[82,118],'Rota 3':[112,74],'Mt. Moon':[168,62],'Rota 4':[208,64],'Rotas 24 e 25':[262,24],'Rotas 5 e 6':[268,108],'Caverna do Diglett':[220,240],'Rotas 9 e 10':[300,62],'Túnel de Pedra':[345,98],'Rotas 11 e 12':[306,228],'Torre Pokémon':[362,168],'Rotas 13, 14 e 15':[300,262],'Rotas 16, 17 e 18':[110,212],'Usina Elétrica':[368,80],'Zona Safari':[190,298],'Mar (pescando e surfando)':[140,320],'Ilhas Seafoam':[110,340],'Mansão Pokémon (Cinnabar)':[40,338],'Estrada da Vitória':[22,112],'Caverna Cerulean':[224,40]};
const pt=v=>Array.isArray(v)?v:MAPC.find(c=>c[0]==v).slice(1);
V.mapa=p=>{const sel=+(load('dexMap')||0),R=D.R[sel],band=['01–45','46–75','76–92','93–97','98–99'],rar=['Comum','Comum','Incomum','Raro','Evoluído'];
 const roads=MAPR.map(([a,b])=>{const[x1,y1]=pt(a),[x2,y2]=pt(b);return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`}).join('');
 const cities=MAPC.map(c=>`<g class="city"><rect x="${c[1]-7}" y="${c[2]-7}" width="14" height="14"/><text x="${c[1]+10}" y="${c[2]-9}">${c[0]}</text></g>`).join('');
 const locs=D.R.map((r,i)=>{const q=MAPL[r[0]];if(!q)return '';return `<g class="loc${i==sel?' on':''}" data-m="${i}" tabindex="0" role="button" aria-label="${esc(r[0])}, nível ${esc(r[1])}"><circle cx="${q[0]}" cy="${q[1]}" r="${i==sel?8:6}"/><title>${esc(r[0])}</title></g>`}).join('');
 const rows=R[2].map((nm,k)=>{const q=byN(nm);const kn=q&&known(q.n);return `<tr><td class="n">${band[k]}</td><td>${rar[k]}</td><td>${kn?`<button type="button" class="mp" data-n="${q.n}"><img src="${img(q.n)}" alt="">${esc(nm)}</button>`:'<span class="unk">?</span> Desconhecido'}</td></tr>`}).join('');
 return `<h2>Mapa de Kanto</h2><p class="sub" style="margin-top:0">O mapa está na telinha. Toque num círculo amarelo.</p><h3 class="th">${esc(R[0])} <small>nível ${esc(R[1])}</small></h3><div class="scroll"><table><tr><th>d100</th><th>Raridade</th><th>Pokémon</th></tr>${rows}</table></div>${isP()?'':'<p><button type="button" class="main" id="mapmato">🌿 Rolar o mato aqui</button></p>'}${H.mapExtra?H.mapExtra(sel):''}<p class="note">Toque num círculo amarelo do mapa para ver quem aparece ali. As bolinhas vermelhas da imagem são as cidades.</p>`};
const MAPL2={"Rota 1": [22.83, 66.67], "Rota 22": [17.39, 58.33], "Rota 2": [22.83, 52.54], "Floresta de Viridian": [22.83, 44.38], "Rota 3": [33.97, 35.87], "Mt. Moon": [43.61, 30.25], "Rota 4": [54.35, 30.43], "Rotas 24 e 25": [64.67, 20.29], "Rotas 5 e 6": [64.67, 38.77], "Caverna do Diglett": [68.89, 63.41], "Rotas 9 e 10": [73.37, 30.43], "Túnel de Pedra": [81.25, 35.87], "Rotas 11 e 12": [76.09, 63.41], "Torre Pokémon": [82.34, 48.55], "Rotas 13, 14 e 15": [68.61, 75.72], "Rotas 16, 17 e 18": [36.01, 65.22], "Usina Elétrica": [81.25, 30.43], "Zona Safari": [57.07, 81.88], "Mar (pescando e surfando)": [22.83, 83.7], "Ilhas Seafoam": [39.54, 91.49], "Mansão Pokémon (Cinnabar)": [23.91, 92.93], "Estrada da Vitória": [14.54, 35.87], "Caverna Cerulean": [65.76, 31.88]},MAPC2={"Pallet": [22.83, 74.28], "Viridian": [22.83, 58.33], "Pewter": [22.83, 35.87], "Cerulean": [64.67, 30.43], "Saffron": [64.67, 47.1], "Vermilion": [64.67, 63.41], "Lavender": [81.25, 46.74], "Celadon": [52.04, 47.1], "Fuchsia": [56.39, 80.62], "Cinnabar": [22.83, 92.39], "Planalto Índigo": [14.54, 30.25]};
SCR.mapa=p=>{const sel=+(load('dexMap')||0);return `<div class="kmap" role="group" aria-label="Mapa de Kanto"><img src="${KANTO}" alt="" draggable="false">${Object.entries(MAPC2).map(([n,q])=>`<span class="kc" style="left:${q[0]}%;top:${q[1]}%" title="${esc(n)}"><b>${esc(n)}</b></span>`).join('')}${D.R.map((r,i)=>{const q=MAPL2[r[0]];if(!q)return '';return `<button type="button" class="loc${i==sel?' on':''}" data-m="${i}" style="left:${q[0]}%;top:${q[1]}%" title="${esc(r[0])} · nível ${esc(r[1])}" aria-label="${esc(r[0])}, nível ${esc(r[1])}"></button>`}).join('')}${H.mapHere?H.mapHere():''}</div>`};
V.duel=p=>{const b=load('dexD')||'Onix',lb=+(load('dexDL')||12);return `<h2>Duelo: ${esc(p.nm)} nível ${L}</h2><div class="form"><div><label for="db">Adversário</label><select id="db">${P.map(x=>`<option ${x.nm==b?'selected':''}>${esc(x.nm)}</option>`).join('')}</select></div><div><label for="dlb">Nível do adversário</label><input id="dlb" type="number" min="1" max="100" value="${lb}"></div></div><button class="go" id="rduel">Simular 2.000 lutas</button><div id="oduel"><p class="sub">Use para calibrar líderes e rivais.</p></div>`};
V.tipos=p=>`<h2>Tabela de tipos</h2><p class="sub" style="margin-top:0">A tabela aparece na telinha. Atacante na linha, defensor na coluna. Verde ×2, vermelho ×½, preto ×0.</p><p class="note">Para ver só o que acerta ${esc(p.nm)} em cheio, use a aba Fraquezas.</p>`;
SCR.tipos=p=>`<div class="scroll"><table class="tt"><tr><th>⚔</th>${T.map(t=>`<th title="${t}">${t.slice(0,3)}</th>`).join('')}</tr>${T.map(a=>`<tr><th style="text-align:left">${a}</th>${T.map(d=>{const m=mult(a,[d]);return `<td class="${m==2?'a2':m==.5?'a5':m==0?'a0':''}">${m==1?'':m==.5?'½':m}</td>`}).join('')}</tr>`).join('')}</table></div>`;
function cap(){const p=byNo(cur),dc=8+Math.floor(L/2)+(+$('cr').value),ball=+$('cb').value,o=$('ocap');
 if(ball==99){o.innerHTML=`<div class="big">100%</div><p>Master Ball: captura garantida.</p>`;return}
 const bonus=ball+(+$('cs').value)+(+$('ch').value||0);let ok=0;for(let d=2;d<=20;d++)if(d+bonus>=dc)ok++;const pc=Math.round(ok/20*100);
 o.innerHTML=`<p class="sub">Dificuldade ${dc} · bônus +${bonus}</p><div class="big">${pc}%</div><div class="bar"><b style="width:${pc}%"></b></div><p>Precisa tirar <b>${Math.max(2,dc-bonus)}</b> ou mais no d20. O 1 natural faz o Pokémon fugir. Em média, ${pc?Math.ceil(100/pc):'∞'} bola(s).</p>`}
function fight(A,B){const a={...A},b={...B};for(let i=0;i<80;i++){const ord=a.s.AGI>=b.s.AGI?[[a,b],[b,a]]:[[b,a],[a,b]];for(const[x,y]of ord){if(x.hp<=0||y.hp<=0)continue;let best=null,bv=-1;const cp=x.p.n==132,XM=cp?y.mv:x.mv,XT=cp?y.p.t:x.p.t,XS=cp?y.s:x.s;for(const m of XM){const at=D.S.includes(m[1])?XS.INT:XS.FOR;const n=+m[3][0],f=+m[3].slice(1);const ev=((n*(f+1))/2+at+(XT.includes(m[1])?2:0))*mult(m[1],y.p.t);if(ev>bv){bv=ev;best=[m,at,n,f]}}
 if(!best)continue;const[m,at,n,f]=best;if(r(20)+at>=y.s.CD){let dmg=at+(XT.includes(m[1])?2:0);for(let k=0;k<n;k++)dmg+=r(f);y.hp-=Math.floor(dmg*mult(m[1],y.p.t))}}if(a.hp<=0)return 0;if(b.hp<=0)return 1}return 0}
function gate(p){const k=lv(p.n);if(tab=='lista'||tab=='evo'||tab=='mapa'||tab=='trein'||tab=='est')return null;
 if(k==0)return `<div class="lock"><p class="sub">${no3(p.n)}</p><div class="big">???</div><p>Este Pokémon ainda não foi registrado. Quando o grupo encontrar, o Mestre libera aqui.</p></div>`;
 if(k==1)return `<div class="lock"><p class="sub">${no3(p.n)} · Visto</p><div class="big">${esc(p.nm)}</div><p>Você já viu este Pokémon, mas ainda não capturou. Capture um para ver ${tab=='golpes'?'os golpes':tab=='fraq'?'as fraquezas':'os dados'}.</p></div>`;return null}
function sizeOut(){const Lp=document.querySelector('.L'),Rp=document.querySelector('.R');if(!Lp||!Rp)return;if(innerWidth<=700){out.style.height='';return}out.style.height='330px';const extra=Rp.offsetHeight-Lp.offsetHeight;out.style.height=Math.max(240,330-extra)+'px'}
addEventListener('resize',()=>sizeOut());
function render(){syncLevel();const p=byNo(cur);const g=isP()?gate(p):null;out.innerHTML=g||V[tab](p);out.scrollTop=0;
 {const sx=$('scrx'),f=!g&&SCR[tab];sx.innerHTML=f?SCR[tab](p):'';sx.hidden=!f;sx.dataset.t=f?tab:'';cv.style.visibility=f?'hidden':'';$('no').style.visibility=f?'hidden':'';sx.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>setP(+b.dataset.n));sx.scrollTop=0}
 sizeOut();
 out.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>setP(+b.dataset.n));
 if(tab=='lista'){$('ft').onchange=e=>{save('dexF',e.target.value);render()};$('fo').onchange=e=>{save('dexO',e.target.value);render()};const sx=$('scrx'),c=sx.querySelector('[aria-current=true]');if(c)sx.scrollTop=c.offsetTop-sx.clientHeight/2}
 if(tab=='cap'){['cr','cb','cs','ch'].forEach(id=>$(id).oninput=cap);cap();H.bindCap()}
 if(tab=='mapa'){$('scrx').querySelectorAll('.loc').forEach(g=>{g.onclick=()=>{save('dexMap',g.dataset.m);render()}});H.bindMap&&H.bindMap()}
 if(tab=='trein'){const id=curT();if(!isP()&&TR[id]&&canEdit()){const tv=out.querySelector('[data-tnv]');if(tv)tv.onchange=async()=>{const v=Math.max(1,Math.min(50,Math.round(+tv.value||1)));if(X.setNivelTreinador){await X.setNivelTreinador(id,v);return}TR[id].nv=v;render();await saveTr(id)};out.querySelectorAll('.bdg[data-b]').forEach(b=>b.onclick=async()=>{TR[id].ins=(TR[id].ins|0)^(1<<+b.dataset.b);if(TR[id].ins>>(+b.dataset.b)&1){X.SFX&&X.SFX.badge();X.journal&&X.journal(id,'ins','Ganhou a Insígnia '+BADGE[+b.dataset.b][0]+' ('+BADGE[+b.dataset.b][1]+')')}render();await saveTr(id)});if(!FBMODE)out.querySelectorAll('select[data-k]').forEach(s=>s.onchange=()=>setTeam(id,+s.dataset.k,+s.value||0))}
 if(tab=='trein'&&isP()&&FBMODE&&ME&&TR[ME]){out.querySelectorAll('select[data-k]').forEach(s=>s.onchange=()=>setTeam(ME,+s.dataset.k,+s.value||0))}
 if(tab=='trein')H.bindTrainer(isP()?ME:curT());
 }
 if(tab=='mato'){$('rt').onchange=e=>save('dexR',e.target.value);$('bu').onchange=e=>save('dexB',e.target.value);
  $('rmato').onclick=()=>{const R=D.R[+$('rt').value],nat=r(100),bu=Math.max(0,Math.min(10,+$('bu').value||0)),v=nat==100?100:Math.min(99,nat+bu);
   const col=v==100?0:v<=45?0:v<=75?1:v<=92?2:v<=97?3:4,ceu=H.matoTroca?H.matoTroca(R,col,v==100):null,nm=ceu?ceu.nm:R[2][col],[lo,hi]=R[1].split('–').map(Number),lv=col==4?hi:lo+Math.floor(Math.random()*(hi-lo+1)),q=byN(nm);
   lastMato=`<p class="sub">1d100 = ${nat}${bu?` + ${bu} de Busca`:''} → ${v} · ${esc(R[0])}</p><div class="big">${v==100?'✦ ':''}${esc(nm)}${v==100?' shiny':''}</div><p>Nível <b>${lv}</b> · ${['Comum','Comum','Incomum','Raro','Evoluído'][col]} · dificuldade de captura <b>${8+Math.floor(lv/2)+[0,0,2,4,5][col]+(v==100?6:0)}</b></p>${ceu?`<p class="note mato-ceu">${esc(ceu.tx)}</p>`:''}`;
   if(db&&!offline&&!FBMODE)lastMato+=`<p class="note">Os jogadores ainda não veem este Pokémon? Use os botões “Para os jogadores” acima.</p>`;
   lastInfo={n:q.n,lv,shiny:v==100,loc:R[0]};blink();L=lv;lvl.value=lv;save('dexL',lv);setP(q.n)}
  if(lastInfo)H.onMato(lastInfo)}
 if(tab=='duel'){$('db').onchange=e=>save('dexD',e.target.value);$('dlb').onchange=e=>save('dexDL',e.target.value);
  $('rduel').onclick=()=>{const pa=byNo(cur),pb=byN($('db').value),Lb=+$('dlb').value||1,A={p:pa,s:st(pa,L),mv:atkMoves(pa.n,L)},B={p:pb,s:st(pb,Lb),mv:atkMoves(pb.n,Lb)};A.hp=A.s.vida;B.hp=B.s.vida;let w=0;for(let i=0;i<2000;i++)w+=fight(A,B);const pc=Math.round(w/20);blink();
   $('oduel').innerHTML=`<p class="sub">${esc(pa.nm)} ${L} contra ${esc(pb.nm)} ${Lb}</p><div class="big">${pc}% de vitória</div><div class="bar"><b style="width:${pc}%"></b></div><p class="sub">Sem poções nem trocas. Cada lado usa o golpe de maior dano esperado.</p>`}}
 /* depois de cada desenho, em qualquer aba: os módulos (equipe, lugar, música, estoque…) se atualizam */
 H.afterRender&&H.afterRender();}
/* ---------- modos e sincronização ---------- */
function regUI(){const r=$('reg');r.hidden=MODE!='mestre';const k=lv(cur);r.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.s==k);b.disabled=!!pend[cur]||!canEdit()});
 let n=r.querySelector('.regnote');const msg=!canEdit()?(FBMODE?'Toque na sua foto (no canto) e em “🔑 Conectar para liberar” para mexer daqui.':'Só a conta dona desta Pokédex consegue liberar Pokémon.'):!db?'Modo local: fica salvo só neste navegador. Use “Código para os jogadores” para enviar.':'';
 if(msg){if(!n){n=document.createElement('span');n.className='regnote';r.appendChild(n)}n.textContent=msg}else if(n)n.remove()}
function counts(){$('names').innerHTML=P.filter(x=>known(x.n)).map(p=>`<option value="${esc(p.nm)}">`).join('');const v=Object.values(REG);$('cnt').innerHTML=`${isP()?(curT()=='grupo'?'Registrados':esc(tName(curT()))):esc(tName(curT()))+' vê'}: <b>${v.length}</b> · capturados: <b>${v.filter(x=>x==2).length}</b>`}
function syncUI(){const s=$('sync');s.className='sync '+(syncS=='ok'?'ok':syncS=='loading'?'loading':syncS=='off'?'':'err');
 s.textContent={ok:'Sincronizado',loading:'Conectando…',off:'Modo local (sem sincronizar)',err:'Sem conexão com a Pokédex compartilhada',signin:'Sem conta Claude: não atualiza sozinha. Entre numa conta Claude (grátis) ou peça um código novo ao Mestre'}[syncS]||''}
function applyMode(){const pl=isP();{const fb=$('fbbtn');if(fb){fb.hidden=!(FBMODE&&!pl);fb.textContent=own?'🔑 Conectado (sair)':'🔑 Conectar para liberar'}if(FBMODE)$('online').hidden=true}$('ttl').textContent=pl?'Pokédex do Treinador':'Pokédex do Mestre';document.title=pl?'Pokédex do Treinador':'Pokédex do Mestre';
 $('lead').textContent=pl?'Os Pokémon aparecem aqui conforme o grupo encontra e captura. Visto mostra o nome e a imagem; capturado mostra os dados completos.':!db?'Modo local: marque os Pokémon aqui e envie o “Código para os jogadores” por mensagem. Para sincronizar ao vivo, use a versão online.':'Escolha em “Liberando para” o Grupo ou um treinador e marque os Pokémon. Cadastre os jogadores em “Treinadores”. Eles abrem este mesmo link, escolhem o nome e digitam o PIN.';
 keys.forEach(b=>b.hidden=pl&&!PKEYS.includes(b.dataset.t));if(pl&&!PKEYS.includes(tab))tab='dados';keys.forEach(b=>b.setAttribute('aria-selected',b.dataset.t==tab));
 syncREG();$('mbtn').hidden=pl;$('online').hidden=!offline||pl;
 const nT=Object.keys(TR).length;const wb=$('whobtn');wb.hidden=!(pl&&nT)||!!(ME&&TR[ME]);wb.textContent='👤 Quem é você?';
 const sel=$('tgt');sel.innerHTML=['grupo',...Object.keys(TR).sort((a,b)=>TR[a].nome.localeCompare(TR[b].nome))].map(k=>`<option value="${k}">${esc(tName(k))}</option>`).join('');sel.value=curT();
 if(pl&&ME&&TR[ME])$('lead').textContent='Pokédex de '+TR[ME].nome+'. Os Pokémon aparecem aqui conforme o Mestre libera. Visto mostra o nome e a imagem; capturado mostra os dados completos.';
 const cb=$('codebtn');cb.hidden=pl&&!!db;cb.textContent=pl?'Inserir código do Mestre':'Código para os jogadores';
 counts();syncUI();setP(cur)}
/* palavra secreta na busca: só o hash fica no código */
const MH='b5582ddd82735ef6ddd2589c89cfd039e941cc995f1a6128afb566918215c649';
async function h256(v){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.trim().toLowerCase()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const CMD={'cc2df62be0647423f36561f9cde7dc68ef874a797bfaf6ce6eeb154bd78382e8':'liberar','03b50aca574f0b7a792bb888f46c76826a19a754dfed88530568da95eb17b1ba':'bloquear'};
async function isCode(v){if(!v||v.length<8||!crypto.subtle)return false;const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.trim().toLowerCase()));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')===MH}
const sess={get:()=>{try{return sessionStorage.getItem('dexM')===MH}catch(e){return false}},set:on=>{try{on?sessionStorage.setItem('dexM',MH):sessionStorage.removeItem('dexM')}catch(e){}}};
$('mbtn').onclick=()=>{MODE='jogador';sess.set(false);applyMode();$('q').focus();maybeAskWho()};
$('reg').addEventListener('click',async e=>{const b=e.target.closest('button[data-s]');if(!b||!canEdit())return;const n=cur,s=+b.dataset.s;if(pend[n]||lv(n)==s)return;
 if(!db){if(s)REG[n]=s;else delete REG[n];saveLocal();blink();regUI();counts();if(tab=='lista')render();return}
 if(curT()!='grupo'){const t=curT();if(s)REG[n]=s;else delete REG[n];saveCache();regUI();counts();if(tab=='lista')render();blink();writeTrainer(t);return}
 const old=REG[n];if(s)REG[n]=s;else delete REG[n];pend[n]=1;regUI();counts();if(tab=='lista')render();
 try{if(s)await db.doc('dex/'+n).set({s});else await db.doc('dex/'+n).delete();blink()}
 catch(err){if(old)REG[n]=old;else delete REG[n];toast('Não deu para salvar agora. Tente de novo.')}
 finally{pend[n]=0;regUI();counts()}});
/* código: Mestre gera, jogador cola */
let cmode='show';
function openCode(){const m=$('cmodal');$('cerr').textContent='';
 if(MODE=='mestre'){cmode='show';$('ct').textContent=curT()=='grupo'?'Código para os jogadores':'Código de '+tName(curT());$('cmsg').textContent='Mande este código por mensagem (WhatsApp, Discord…). O jogador abre a Pokédex, toca em “Inserir código do Mestre” e cola. Gere um novo sempre que liberar Pokémon.';
  $('ctext').value=encReg(REG);$('ctext').readOnly=true;$('cok').textContent='Copiar'}
 else{cmode='paste';$('ct').textContent='Código do Mestre';$('cmsg').textContent='Cole aqui o código que o Mestre mandou. A sua Pokédex vai mostrar os Pokémon liberados.';$('ctext').value='';$('ctext').readOnly=false;$('cok').textContent='Atualizar'}
 m.hidden=false;setTimeout(()=>{$('ctext').focus();if(cmode=='show')$('ctext').select()},30)}
const closeCode=()=>{$('cmodal').hidden=true;$('codebtn').focus()};
$('codebtn').onclick=openCode;$('ccancel').onclick=closeCode;
$('cmodal').addEventListener('keydown',e=>{if(e.key=='Escape')closeCode()});$('cmodal').addEventListener('click',e=>{if(e.target.id=='cmodal')closeCode()});
$('cform').addEventListener('submit',async e=>{e.preventDefault();
 if(cmode=='show'){try{await navigator.clipboard.writeText($('ctext').value);$('cerr').textContent='Copiado!'}catch(err){$('ctext').select();$('cerr').textContent='Selecionei o código: use Ctrl+C para copiar.'}return}
 const R=decReg($('ctext').value);if(!R){$('cerr').textContent='Esse código não é válido. Confira se colou ele inteiro (começa com PKX1.).';return}
 const t0=curT();if(t0=='grupo')GROUP=R;else TREG[t0]=R;syncREG();saveLocal();closeCode();applyMode();blink();const v=Object.values(REG);toast(`Pokédex atualizada: ${v.length} vistos, ${v.filter(x=>x==2).length} capturados.`)});
/* abrir e fechar a Pokédex */
let dexBusy=false;
function typeName(){const nm=$('nm'),full=nm.textContent;let k=0;nm.textContent='';nm.classList.add('typing');const iv=setInterval(()=>{k++;nm.textContent=full.slice(0,k);if(k>=full.length){clearInterval(iv);nm.classList.remove('typing')}},45)}
function openDex(first){const dex=$('dex');if(dexBusy||!dex.classList.contains('shut'))return;dexBusy=true;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduce){dex.classList.remove('shut','off');dexBusy=false;$('dexbtn').textContent='Fechar Pokédex';return}
 const d=first?800:150;setTimeout(blink,first?250:0);
 setTimeout(()=>{dex.classList.add('opening');dex.classList.remove('shut')},d);
 setTimeout(()=>{blink();dex.classList.remove('off');dex.classList.add('poweron')},d+900);
 setTimeout(typeName,d+1000);
 setTimeout(()=>{dex.classList.remove('opening','poweron');dexBusy=false},d+1800);$('dexbtn').textContent='Fechar Pokédex'}
function closeDex(){const dex=$('dex');if(dexBusy||dex.classList.contains('shut'))return;dexBusy=true;$('dexbtn').textContent='Abrir Pokédex';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce){dex.classList.add('shut','off');dexBusy=false;return}
 dex.classList.add('off');setTimeout(()=>{dex.classList.add('closing')},250);
 setTimeout(()=>{dex.classList.remove('closing');dex.classList.add('shut');dexBusy=false},1300)}
$('dexbtn').onclick=()=>$('dex').classList.contains('shut')?openDex(false):closeDex();
$('dex').addEventListener('click',e=>{if($('dex').classList.contains('shut')&&!dexBusy){e.preventDefault();openDex(false)}},true);
/* comandos do Mestre na busca: LiberarTudo / BloquearTudo (com confirmação) */
let bulkBusy=false;
function askBulk(c){if(!canEdit()){toast((FBMODE?'Toque na sua foto (no canto) e em “🔑 Conectar para liberar” para mexer daqui.':'Só a conta dona desta Pokédex consegue liberar ou bloquear.'));return}if(bulkBusy)return;
 const el=$('toast');el.innerHTML='';const sp=document.createElement('span');sp.textContent=c=='liberar'?'Liberar os 151 Pokémon como Capturados para os jogadores?':'Bloquear todos os Pokémon (voltar tudo para Oculto)?';el.appendChild(sp);
 const ok=document.createElement('button');ok.textContent=c=='liberar'?'Liberar tudo':'Bloquear tudo';ok.onclick=()=>{el.hidden=true;runBulk(c)};
 const no=document.createElement('button');no.textContent='Cancelar';no.style.background='#ddd';no.onclick=()=>{el.hidden=true};el.append(ok,no);el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,10000);ok.focus()}
async function runBulk(c){bulkBusy=true;const target=c=='liberar'?2:0;const todo=[];for(let n=1;n<=151;n++)if(lv(n)!==target)todo.push(n);
 if(!todo.length){toast(c=='liberar'?'Todos já estão liberados.':'Nada para bloquear.');bulkBusy=false;return}
 if(curT()!='grupo'){for(const n of todo){if(target)REG[n]=target;else delete REG[n]}saveCache();applyMode();blink();await writeTrainer(curT());toast((c=='liberar'?'Os 151 foram liberados para ':'Tudo bloqueado para ')+tName(curT())+'.');bulkBusy=false;return}
 if(!db){for(const n of todo){if(target)REG[n]=target;else delete REG[n]}saveLocal();applyMode();blink();toast(c=='liberar'?'Os 151 foram liberados (modo local). Gere um novo código para os jogadores.':'Tudo bloqueado (modo local).');bulkBusy=false;return}
 let done=0,fail=0;const el=$('toast');const prog=()=>{el.innerHTML='';const s=document.createElement('span');s.textContent=`${c=='liberar'?'Liberando':'Bloqueando'}… ${done}/${todo.length}`;el.appendChild(s);el.hidden=false;clearTimeout(tt)};prog();
 const one=async n=>{for(let k=0;k<3;k++){try{if(target)await db.doc('dex/'+n).set({s:target});else await db.doc('dex/'+n).delete();if(target)REG[n]=target;else delete REG[n];return}catch(err){await new Promise(r=>setTimeout(r,400+Math.random()*600))}}fail++};
 const q=todo.slice();const workers=[...Array(4)].map(async()=>{while(q.length){await one(q.shift());done++;if(done%5==0||!q.length)prog()}});await Promise.all(workers);
 bulkBusy=false;applyMode();blink();toast(fail?`Pronto, mas ${fail} não salvaram. Digite o comando de novo para completar.`:(c=='liberar'?'Os 151 Pokémon foram liberados para os jogadores.':'Tudo bloqueado. Os jogadores voltaram a ver ???.'))}
/* ---------- treinadores ---------- */
$('tgt').onchange=e=>{TARGET=e.target.value;LS.set('dexTarget',TARGET);applyMode();blink()};
function openWho(){const m=$('tmodal');$('tpin').hidden=true;$('tlist').hidden=false;
 $('tlist').innerHTML=Object.keys(TR).sort((a,b)=>TR[a].nome.localeCompare(TR[b].nome)).map(k=>`<button type="button" data-t="${k}">👤 ${esc(TR[k].nome)}</button>`).join('')+'<button type="button" class="grp" data-t="mestre">🔒 Mestre</button>';
 m.hidden=false;setTimeout(()=>$('tlist').querySelector('button')?.focus(),30)}
let pickT=null;
$('tlist').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;const k=b.dataset.t;
 pickT=k;$('pin').maxLength=k=='mestre'?32:4;$('pin').inputMode=k=='mestre'?'text':'numeric';
 if(k=='mestre'){$('pinlbl').textContent='Senha do Mestre'}else{$('pinlbl').innerHTML='PIN de <b id="tname"></b> (4 números)';$('tname').textContent=TR[k].nome}$('pin').value='';$('terr').textContent='';$('tlist').hidden=true;$('tpin').hidden=false;setTimeout(()=>$('pin').focus(),30)});
$('tback').onclick=()=>{$('tpin').hidden=true;$('tlist').hidden=false};
$('tpin').addEventListener('submit',async e=>{e.preventDefault();
 if(pickT=='mestre'){const v=$('pin').value.trim();const sec=await isCode(v);if(!MPW&&!sec){$('terr').textContent='A senha do Mestre ainda não foi criada. Digite aqui a palavra secreta (PokeDexMestre) e depois crie a senha em Treinadores.';return}
  if(!sec&&(v.length<8||await pinHash(v,MPW.salt)!==MPW.h)){$('terr').textContent='Senha errada.';$('pin').select();return}
  MODE='mestre';sess.set(true);$('tmodal').hidden=true;applyMode();blink();if(!MPW&&canEdit()){toast('Modo Mestre. Agora crie a sua senha em Treinadores.');setTimeout(()=>$('gbtn').click(),700)}else toast('Modo Mestre.');return}
 const tr=TR[pickT];if(!tr)return;const h=await pinHash($('pin').value.trim(),tr.salt||'');
 if(h!==tr.pinh){$('terr').textContent='PIN errado.';$('pin').select();return}
 ME=pickT;LS.set('dexMe',ME);$('tmodal').hidden=true;applyMode();blink();toast('Bem-vindo, '+tr.nome+'!')});
$('whobtn').onclick=openWho;
$('tmodal').addEventListener('keydown',e=>{if(e.key=='Escape'&&ME&&TR[ME])$('tmodal').hidden=true});
function maybeAskWho(){if(isP()&&Object.keys(TR).length&&!(ME&&TR[ME])&&$('tmodal').hidden)openWho()}
/* gerenciar (Mestre) */
function renderTrainers(){const ks=Object.keys(TR).sort((a,b)=>TR[a].nome.localeCompare(TR[b].nome));
 $('glist').innerHTML=ks.length?ks.map(k=>{const v=Object.values(TREG[k]||{});return `<div class="grow"><div><b>${esc(TR[k].nome)}</b><small>${v.length} vistos · ${v.filter(x=>x==2).length} capturados</small></div><button type="button" data-v="${k}">Ver e liberar</button><button type="button" class="del" data-d="${k}">Remover</button></div>`}).join(''):'<p class="msub" style="margin:0">Nenhum treinador ainda.</p>'}
$('gbtn').onclick=()=>{if(!canEdit()){toast((FBMODE?'Toque na sua foto (no canto) e em “🔑 Conectar para liberar” para mexer daqui.':'Só a conta dona desta Pokédex cadastra treinadores.'));return}renderTrainers();mpwLabel();$('mpwerr').textContent='';$('gerr').textContent='';$('gmodal').hidden=false;setTimeout(()=>$('gnome').focus(),30)};
$('gclose').onclick=()=>{$('gmodal').hidden=true;$('gbtn').focus()};
$('mpwf').addEventListener('submit',async e=>{e.preventDefault();const v=$('mpw').value;if(v.length<8||/\s/.test(v)){$('mpwerr').textContent='A senha precisa ter pelo menos 8 caracteres, sem espaços (letras, números e símbolos valem).';return}
 const salt=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join(''),h=await pinHash(v,salt);
 if(db){try{await db.doc('cfg/mestre').set({h,salt})}catch(err){$('mpwerr').textContent='Não deu para salvar. Tente de novo.';return}}
 MPW={h,salt};LS.set('dexMPW',JSON.stringify(MPW));$('mpw').value='';$('mpwerr').textContent='Senha do Mestre salva. Use “🔒 Mestre” na tela “Quem é você?”.';mpwLabel()});
function mpwLabel(){$('mpwl').textContent=MPW?'Trocar a senha do Mestre (mín. 8 caracteres)':'Criar a senha do Mestre (mín. 8 caracteres)'}
$('gmodal').addEventListener('keydown',e=>{if(e.key=='Escape')$('gclose').click()});
$('glist').addEventListener('click',async e=>{const v=e.target.closest('[data-v]'),d=e.target.closest('[data-d]');
 if(v){TARGET=v.dataset.v;LS.set('dexTarget',TARGET);$('gmodal').hidden=true;applyMode();blink();return}
 if(d){const k=d.dataset.d;if(!d.classList.contains('sure')){d.classList.add('sure');d.textContent='Confirmar?';setTimeout(()=>{d.classList.remove('sure');d.textContent='Remover'},4000);return}
  delete TR[k];delete TREG[k];if(TARGET==k){TARGET='grupo';LS.set('dexTarget','grupo')}saveCache();renderTrainers();applyMode();
  if(db){try{await db.doc('trainers/'+k).delete();await db.doc('reg/'+k).delete();if(FBMODE)for(const p of ['eqp','est','ess','estres','bcmd','hp','bag','nick','foto','hist'])await FB.write(p+'/'+k,null).catch(()=>{})}catch(err){$('gerr').textContent='Não deu para remover agora. Tente de novo.'}}}});
$('gadd').addEventListener('submit',async e=>{e.preventDefault();const nome=$('gnome').value.trim().slice(0,24),pin=$('gpin').value.trim();
 if(!nome){$('gerr').textContent='Escreva o nome.';return}if(!/^\d{4}$/.test(pin)){$('gerr').textContent='O PIN precisa ter 4 números.';return}
 if(Object.values(TR).some(x=>x.nome.toLowerCase()==nome.toLowerCase())){$('gerr').textContent='Já existe um treinador com esse nome.';return}
 const id=rid(),salt=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join(''),pinh=await pinHash(pin,salt);
 TR[id]={nome,salt,pinh};TREG[id]={};saveCache();
 if(db){try{await db.doc('trainers/'+id).set({nome,salt,pinh});await db.doc('reg/'+id).set({r:encReg({})})}catch(err){$('gerr').textContent='Não deu para salvar. Tente de novo.';return}}
 $('gnome').value='';$('gpin').value='';$('gerr').textContent='Cadastrado: '+nome+'.';renderTrainers();applyMode();$('gnome').focus()});
let tt=0;function toast(msg,n){const el=$('toast');el.innerHTML='';const sp=document.createElement('span');sp.textContent=msg;el.appendChild(sp);
 if(n){const b=document.createElement('button');b.textContent='Ver';b.onclick=()=>{setP(n);el.hidden=true};el.appendChild(b)}
 el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,6000)}

/* ---------- Sincronização pelo Firebase (versão arquivo, sem conta Claude) ---------- */
const FB={url:'https://pokedex-lich-default-rtdb.firebaseio.com/pkx',appUrl:'https://pokedex-lich-default-rtdb.firebaseio.com/pkxapp',
 async writeApp(path,val){const tk=await FB.token();if(!tk)throw new Error('sem login');const r=await fetch(FB.appUrl+'/'+path+'.json?auth='+encodeURIComponent(tk),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(val)});if(!r.ok)throw new Error('HTTP '+r.status)},key:'AIzaSyC4tdyVJ3Wsbh3ZIOkWMtvLOekrKyRZOXw',tok:null,exp:0,
 rt:()=>LS.get('dexFBrt'),
 async signIn(email,password){const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||'erro');FB.tok=j.idToken;FB.exp=Date.now()+(+j.expiresIn-60)*1000;LS.set('dexFBrt',j.refreshToken);return true},
 async token(){if(FB.tok&&Date.now()<FB.exp)return FB.tok;const rt=FB.rt();if(!rt)return null;try{const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)});const j=await r.json();if(!r.ok){if(r.status==400)LS.set('dexFBrt','');return null}FB.tok=j.id_token;FB.exp=Date.now()+(+j.expires_in-60)*1000;return FB.tok}catch(e){return null}},
 signOut(){FB.tok=null;FB.exp=0;LS.set('dexFBrt','')},
 async writeOpen(path,val){const tk=await FB.token();const r=await fetch(FB.url+'/'+path+'.json'+(tk?'?auth='+encodeURIComponent(tk):''),{method:val===null?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:val===null?undefined:JSON.stringify(val)});if(!r.ok)throw new Error('HTTP '+r.status)},
 async write(path,val){const tk=await FB.token();if(!tk)throw new Error('sem login');const r=await fetch(FB.url+(path?'/'+path:'')+'.json?auth='+encodeURIComponent(tk),{method:val===null?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:val===null?undefined:JSON.stringify(val)});if(!r.ok)throw new Error('HTTP '+r.status)},
 // Uma única conexão ao vivo com /pkx (o navegador limita as conexões por site); cada parte assina o seu pedaço.
 hub:null,
 stream(path,cb,onerr){const parts=String(path).split('/').filter(Boolean);
  if(!FB.hub){const H={state:undefined,subs:new Set(),es:null};FB.hub=H;
   const setAt=(obj,ps,v)=>{if(!ps.length)return v;obj=(obj&&typeof obj=='object')?{...obj}:{};const[k,...rest]=ps;const nv=setAt(obj[k],rest,v);if(nv===null||nv===undefined)delete obj[k];else obj[k]=nv;return obj};
   const emit=()=>{for(const s of H.subs)s.push()};
   const open=()=>{const es=new EventSource(FB.url+'.json');H.es=es;
    const h=e=>{try{const m=JSON.parse(e.data);const ps=m.path.split('/').filter(Boolean);if(e.type=='put')H.state=setAt(H.state,ps,m.data);else{for(const k in m.data)H.state=setAt(H.state,[...ps,...k.split('/').filter(Boolean)],m.data[k])}if(H.state===undefined)H.state=null;emit()}catch(err){}};
    es.addEventListener('put',h);es.addEventListener('patch',h);es.addEventListener('cancel',()=>{for(const s of H.subs)s.err&&s.err()});
    es.onerror=()=>{if(es.readyState===2){for(const s of H.subs)s.err&&s.err();setTimeout(open,4000)}}};
   open()}
  const H=FB.hub,sub={last:Symbol(),err:onerr,push(){if(H.state===undefined)return;const v=parts.reduce((o,k)=>o&&typeof o=='object'?o[k]:undefined,H.state);const val=v===undefined?null:v;if(val===sub.last)return;sub.last=val;cb(val)}};
  H.subs.add(sub);sub.push();return()=>H.subs.delete(sub)}};
const arr2obj=v=>Array.isArray(v)?Object.fromEntries(v.map((x,i)=>[i,x]).filter(([i,x])=>x!=null)):(v&&typeof v=='object'?v:{});
function fbDB(){const snapOf=o=>({metadata:{fromCache:false},docs:Object.entries(arr2obj(o)).map(([id,v])=>({id,data:()=>v}))});
 return{collection:c=>({onSnapshot:(cb,err)=>FB.stream(c,s=>cb(snapOf(s)),err)}),
  doc:p=>({set:v=>FB.write(p,v),delete:()=>FB.write(p,null),onSnapshot:(cb,err)=>FB.stream(p,s=>cb({exists:s!=null,data:()=>s}),err)})}}
let FBMODE=false;
const FBSEED={"trainers": {"tns83o361": {"eq": [1], "ins": 0, "lvs": {"1": 7}, "nome": "Ricardo", "pinh": "a6a77a7ac1612b3cb03ea3c88bf5e8384d5f8f4960131e5fc519f7f04486245f", "salt": "bc62edebd77bc81b"}}, "reg": {"tns83o361": {"r": "PKX1.AgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}}, "cfg": {"mestre": {"h": "698b0f9b645187b4de08f6c3528cfaa4b4c4801c09d4fef9eda58adf470a66b2", "salt": "8651eedcb1393475"}}};
async function fbSeed(){try{const r=await fetch(FB.url+'.json?shallow=true');const j=await r.json();if(j==null){await FB.write('',FBSEED);toast('Pokédex copiada da versão online para o Firebase.')}}catch(e){}}

/* ---------- Atualização automática do arquivo (via Firebase) ---------- */
const IDB={open:()=>new Promise((res,rej)=>{const r=indexedDB.open('pokedex-app',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}),
 async get(k){const d=await IDB.open();return new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})},
 async set(k,v){const d=await IDB.open();return new Promise(res=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)})}};
function swapTo(html){document.open();document.write(html);document.close()}
async function selfUpdate(){
 try{const c=await IDB.get('app');if(c&&c.v>APPV&&c.html){swapTo(c.html);return true}}catch(e){}
 try{const v=await (await fetch(FB.appUrl+'/v.json')).json();if(!(v>APPV))return false;
  const n=await (await fetch(FB.appUrl+'/n.json')).json();if(!(n>0))return false;
  toast('Atualizando a Pokédex para a versão nova…');
  const parts=await Promise.all([...Array(n).keys()].map(i=>fetch(FB.appUrl+'/c/'+i+'.json').then(r=>r.json())));
  if(parts.some(x=>typeof x!='string'))return false;const html=parts.join('');
  if(!html.startsWith('<!DOCTYPE html>')||!html.includes('name="pkx-version" content="'+v+'"'))return false;
  try{await IDB.set('app',{v,html})}catch(e){}
  swapTo(html);return true}catch(e){return false}}
async function publishApp(){if(!FBMODE||!own)return;try{let SRC=PAGE_SRC,AV=APPV;if(!IS_FILE){const r=await fetch(import.meta.env.BASE_URL+'pokedex-arquivo.html',{cache:'no-store'});if(!r.ok)return;SRC=await r.text();const m=SRC.match(/name="pkx-version" content="(\d+)"/);if(!m)return;AV=+m[1]}
 const v=await (await fetch(FB.appUrl+'/v.json')).json();if(v>=AV)return;
 const sz=2000000,n=Math.ceil(SRC.length/sz);toast('Enviando esta versão da Pokédex para os jogadores…');
 for(let i=0;i<n;i++)await FB.writeApp('c/'+i,SRC.slice(i*sz,(i+1)*sz));
 await FB.writeApp('n',n);await FB.writeApp('v',AV);await FB.write('app',null).catch(()=>{});toast('Pronto: quem usa o arquivo recebe esta versão ao abrir a Pokédex.')}catch(e){toast('Não deu para enviar a versão nova agora. Tento de novo da próxima vez.')}}
async function boot(){
 let C=window.claude;if(!C||typeof C.use!='function'){await new Promise(r=>setTimeout(r,1500));C=window.claude}
 if(!C||typeof C.use!='function'){if(typeof EventSource=='undefined'){offline=true;MODE=sess.get()?'mestre':'jogador';syncS='off';loadCache();applyMode();return}
  FBMODE=true;if(IS_FILE&&await selfUpdate())return;db=fbDB();H.start&&H.start();own=!!(await FB.token());if(own)setTimeout(publishApp,4000);MODE=sess.get()?'mestre':'jogador'}
 else{const[u,d]=await Promise.all([C.use('user').catch(()=>null),C.use('db').catch(()=>null)]);
 own=u?await Promise.resolve(u.isOwner()).catch(()=>false):false;MODE=sess.get()?'mestre':'jogador';db=d}
 if(!db){syncS='signin';loadCache();applyMode();maybeAskWho();return}
 loadCache();applyMode();
 let first=true;const timer=setTimeout(()=>{if(first){syncS='err';syncUI()}},10000);
 const got={dex:0,tr:0,reg:0};
 const after=(prev,firstLoad)=>{syncREG();const nx=REG;const news=Object.keys(nx).map(Number).filter(n=>nx[n]>(prev[n]||0));
   if(!firstLoad&&isP()&&news.length){const n=news[news.length-1];blink();toast(`${nx[n]==2?'Capturado':'Novo registro'}: ${no3(n)} ${byNo(n).nm}!`,n)}
   saveCache();applyMode();if(got.tr)maybeAskWho()};
 const fin=m=>{if(!m.fromCache){clearTimeout(timer);syncS='ok'}};
 db.collection('dex').onSnapshot(snap=>{const prev={...REG},nx={};snap.docs.forEach(x=>{const v=(x.data()||{}).s;const n=+x.id;if((v===1||v===2)&&n>=1&&n<=151)nx[n]=v});
   fin(snap.metadata);GROUP=nx;const f=!got.dex;got.dex=1;after(prev,f||first)},err=>{clearTimeout(timer);syncS='err';syncUI()});
 db.collection('trainers').onSnapshot(snap=>{const prev={...REG},nx={};snap.docs.forEach(x=>{const d=x.data()||{};if(typeof d.nome=='string'&&typeof d.pinh=='string')nx[x.id]={nome:d.nome.slice(0,24),salt:String(d.salt||''),pinh:d.pinh,ins:(+d.ins||0)&255,eq:Array.isArray(d.eq)?d.eq.filter(x=>x!=null).map(Number).filter(n=>n>=1&&n<=151).slice(0,6):[],lvs:Object.fromEntries(Object.entries(arr2obj(d.lvs)).map(([k,v])=>[+k,Math.round(+v)]).filter(([k,v])=>k>=1&&k<=151&&v>=1&&v<=100)),sh:Object.fromEntries(Object.entries(arr2obj(d.sh)).filter(([k,v])=>v&&+k>=1&&+k<=151).map(([k])=>[+k,1])),nv:Math.max(1,Math.min(100,Math.round(+d.nv||1))),xp:Object.fromEntries(Object.entries(arr2obj(d.xp)).filter(([k,v])=>+k>=1&&+k<=151&&+v>0).map(([k,v])=>[+k,Math.round(+v)])),txp:Math.max(0,Math.round(+d.txp||0)),mis:Object.fromEntries(Object.entries(d.mis&&typeof d.mis==='object'?d.mis:{}).filter(([k,v])=>v).map(([k,v])=>[k,+v||1])),cq:Object.fromEntries(Object.entries(arr2obj(d.cq)).filter(([k,v])=>v&&+k>0).map(([k,v])=>[+k,+v||1]))}});
   fin(snap.metadata);TR=nx;got.tr=1;after(prev,true)},()=>{});
 if(FBMODE)FB.stream('eqp',s=>{const o={};for(const[k,v]of Object.entries(s&&typeof s=='object'?s:{}))o[k]=Object.values(arr2obj(v)).map(Number).filter(n=>n>=1&&n<=151).slice(0,6);EQP=o;if(tab=='trein'&&!document.activeElement?.matches?.('select[data-k]'))render()},()=>{});
 db.collection('reg').onSnapshot(snap=>{const prev={...REG},nx={};snap.docs.forEach(x=>{const R=decReg((x.data()||{}).r);if(R)nx[x.id]=R});for(const k in nx)if((wpend[k]||wdirty[k])&&TREG[k])nx[k]=TREG[k];
   fin(snap.metadata);TREG=nx;const f=!got.reg;got.reg=1;after(prev,f)},()=>{});
 setTimeout(()=>{first=false},2500);
 db.doc('cfg/mestre').onSnapshot(s=>{const v=s.exists?s.data():null;if(v&&typeof v.h=='string'&&typeof v.salt=='string'){MPW={h:v.h,salt:v.salt};LS.set('dexMPW',JSON.stringify(MPW))}},()=>{});

 applyMode()}

$('fbbtn').onclick=()=>{if(own){FB.signOut();own=false;applyMode();toast('Desconectado. Este navegador não libera mais.');return}$('fberr').textContent='';$('fbmodal').hidden=false;setTimeout(()=>$('fbe').focus(),30)};
$('fbcancel').onclick=()=>{$('fbmodal').hidden=true};
$('fbform').addEventListener('submit',async e=>{e.preventDefault();$('fberr').textContent='Conectando…';try{await FB.signIn($('fbe').value.trim(),$('fbp').value);$('fbp').value='';own=true;$('fbmodal').hidden=true;applyMode();toast('Conectado. Agora você libera ao vivo para todos.');fbSeed().then(()=>setTimeout(publishApp,2500))}catch(err){$('fberr').textContent=/INVALID|PASSWORD|EMAIL|USER/.test(err.message)?'E-mail ou senha errados.':'Não deu para conectar. Confira a internet e tente de novo.'}});
$('meta').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;save('dexF',c.textContent.trim());setT('lista')});
lvl.value=L;applyMode();boot();
/* vídeo de fundo: parado para quem prefere menos movimento */

/* abertura ao carregar */
{const dex=$('dex');const fit=()=>{const rw=$('rwrap').offsetWidth,hg=dex.querySelector('.hinge').offsetWidth;dex.style.setProperty('--shift',((rw+hg)/2)+'px')};
 const zoom=()=>{if(innerWidth<=700){dex.style.zoom='';return}const cs=getComputedStyle(document.body),avail=document.documentElement.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);dex.style.zoom=Math.min(1,avail/1160).toFixed(4)};
 zoom();fit();addEventListener('resize',()=>{zoom();fit()});openDex(true);
}
const X={$,esc,st,r,byNo,img,toast,FB,spMod,TC,hooks:H,shStyle,
 FBMODE:()=>FBMODE,isP,canEdit,curT,ME:()=>ME,TR:()=>TR,TREG:()=>TREG,teamOf,capOf,tab:()=>tab,render,saveCache,writeTrainer,saveTr,
 MV,XX,knownIdx,mult,SPEC:D.S,P,KANTO,BADGE:()=>BADGE,badgeSvg:(b,on)=>badgeSvg(b,on),openWho,MAPL:MAPL2,MAPC:MAPC2,EQP:()=>EQP,setEQP:(id,v)=>{EQP[id]=v},save,load,setT,REGS:D.R};
installExtras(X);installBattle(X);installArena(X);installCentro(X);installLocal(X);installMusica(X);installInicial(X);installEstoque(X);installXP(X);installMissoes(X);installMatoTabela(X);installEventos(X);installMundo(X);installEncontros(X);installRegistro(X);installPerfil(X);installPainel(X);

}
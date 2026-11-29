import './mesa.css';
import {FB,esc} from './fb.js';
import {AMB} from './ambiente.js';
import CAMINHOS from './data/caminhos.json';
import {actOf,nextSeqOf} from './beyonder.js';
import {registerSW} from 'virtual:pwa-register';
if(location.protocol.startsWith('http'))registerSW({immediate:true});
const $=id=>document.getElementById(id);
const KINDS={pista:'Pista',jornal:'Jornal',carta:'Carta de presságio',imagem:'Imagem'};
let REV=null,BEY={},me=null,seen=0;
try{me=localStorage.getItem('mesaMe');seen=+(localStorage.getItem('mesaSeen')||0)}catch(e){}
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

function sheet(){
 const x=me&&BEY[me];$('pick').hidden=!!x||!Object.keys(BEY).length;$('sheet').hidden=!x;$('who').hidden=!x;
 $('names').innerHTML=Object.entries(BEY).sort((a,b)=>String(a[1].nome).localeCompare(String(b[1].nome))).map(([k,b])=>`<button type="button" data-k="${esc(k)}">${esc(b.nome)}</button>`).join('');
 $('names').querySelectorAll('button').forEach(b=>b.onclick=()=>{me=b.dataset.k;save('mesaMe',me);sheet()});
 if(!x){notes();return}$('who').textContent='👤 '+x.nome+' · trocar';
 const sp=Math.round(x.san/x.sanM*100),seq=+x.seq;
 $('sheet').innerHTML=`<h2>${esc(x.nome)}</h2><p class="sub">${esc(x.cam||'Ainda sem caminho')} · Sequência ${seq}</p>
 <div class="bars"><div class="bar san"><label><span>Sanidade</span><span>${x.san} / ${x.sanM}</span></label><div class="t"><i style="width:${sp}%"></i></div>${sp<=30?'<small>A mente está por um fio. Cuidado com o que olha.</small>':''}</div>
 <div class="bar dig"><label><span>Digestão da poção</span><span>${x.dig}%</span></label><div class="t"><i style="width:${x.dig}%"></i></div>${x.dig>=100?'<small>Poção digerida. Fale com o Mestre sobre o avanço.</small>':''}</div></div>
 ${(()=>{const a=actOf(CAMINHOS,x);return a?`<p class="act"><b>Como atuar (${esc(a.t)}):</b> ${esc(a.act)}</p>${(x.log||[]).length?`<p class="act"><small>Últimas atuações: ${(x.log||[]).slice(-3).reverse().map(l=>esc(l.l)).join(' · ')}</small></p>`:''}`:''})()}
 ${(()=>{const n=nextSeqOf(CAMINHOS,x),ing=x.ing||[];return n&&ing.length?`<div class="ing"><b>Próxima poção: ${esc(n.t)}</b> <small>${ing.filter(i=>i.ok).length} de ${ing.length} ingredientes</small><ul>${ing.map(i=>`<li class="${i.ok?'ok':''}">${i.ok?'☑':'☐'} ${esc(i.n)}</li>`).join('')}</ul></div>`:''})()}`;
 notes();
}
$('who').onclick=()=>{me=null;save('mesaMe','');sheet()};
function card(x,cls){return `<span class="k">${esc(KINDS[x.k]||x.k)}</span><h3 id="${cls?'rvt':''}">${esc(x.ti)}</h3>${x.tx?`<p>${esc(x.tx)}</p>`:''}${x.im&&String(x.im).startsWith('data:image/')?`<img src="${esc(x.im)}" alt="">`:''}`}
function feed(){
 const list=Object.values(REV||{}).sort((a,b)=>(b.t||0)-(a.t||0));$('empty').hidden=list.length>0;
 $('items').innerHTML=list.map((x,i)=>`<li class="${esc(x.k)}" style="--r:${((i*37)%5-2)*.4}deg">${card(x)}<div class="when">${new Date(x.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</div></li>`).join('');
 const nw=list.filter(x=>(x.t||0)>seen);
 if(REV!==null&&nw.length&&seen){const x=nw[0];$('paper').className='paper '+esc(x.k);$('paper').innerHTML=card(x,1);$('reveal').hidden=false;AMB.unfold();$('rvclose').focus()}
 const mx=Math.max(seen,...list.map(x=>x.t||0));if(!seen)seen=mx||1;else seen=mx;save('mesaSeen',seen)
}
$('rvclose').onclick=()=>{$('reveal').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape')$('reveal').hidden=true});
let D=null;
function notes(){const box=$('notes');box.hidden=!me||!BEY[me];if(box.hidden)return;const N=((D&&D.notas)||{})[me]||{};
 const list=Object.entries(N).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
 $('nlist').innerHTML=list.map(([k,n])=>`<li><p>${esc(n.tx)}</p><small>${new Date(n.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · <button type="button" data-nd="${esc(k)}">apagar</button></small></li>`).join('')||'<li class="hint">Nada anotado ainda.</li>';
 $('nlist').querySelectorAll('[data-nd]').forEach(b=>b.onclick=()=>writeOpen('notas/'+me+'/'+b.dataset.nd,null));}
async function writeOpen(path,val){try{const r=await fetch(FB.url+'/'+path+'.json',{method:val===null?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:val===null?undefined:JSON.stringify(val)});if(!r.ok)throw 0}catch(e){alert('Não deu para salvar. Confira a internet.')}}
$('nform').onsubmit=e=>{e.preventDefault();const tx=$('ntx').value.trim();if(!tx||!me)return;writeOpen('notas/'+me+'/n'+Date.now().toString(36),{tx:tx.slice(0,1500),t:Date.now()});$('ntx').value=''};
let mapSeen=+(localStorage.getItem('mesaMapSeen')||0);
function map(){const M=(D&&D.mapa)||{};const pins=Object.values(M.pins||{}).filter(p=>p.vis);$('mapbox').hidden=!M.img;if(!M.img)return;
 $('mapw').innerHTML=`<img src="${esc(M.img)}" alt="Mapa da campanha">${pins.map((p,i)=>`<button type="button" class="pin ${p.t>mapSeen&&mapSeen?'new':''}" style="left:${+p.x}%;top:${+p.y}%" data-i="${i}" aria-label="${esc(p.ti)}">📍<span>${esc(p.ti)}</span></button>`).join('')}`;
 $('mapw').querySelectorAll('.pin').forEach(b=>b.onclick=()=>{const p=pins[+b.dataset.i];$('mapinfo').innerHTML=`<b>${esc(p.ti)}</b>${p.tx?' — '+esc(p.tx):''}`});
 const mx=Math.max(mapSeen,...pins.map(p=>p.t||0));if(mx>mapSeen){setTimeout(()=>{mapSeen=mx;try{localStorage.setItem('mesaMapSeen',mx)}catch(e){}},4000)}}
FB.stream('',v=>{D=v&&typeof v=='object'?v:{};BEY=D.bey&&typeof D.bey=='object'?D.bey:{};if(me&&!BEY[me])me=null;sheet();
 const first=REV===null;REV=D.rev&&typeof D.rev=='object'?D.rev:{};if(first&&!seen){const l=Object.values(REV).map(x=>x.t||0);seen=Math.max(1,...l)}feed();map();
 $('sync').textContent='Sincronizado';$('sync').classList.add('ok')});
setTimeout(()=>{if(D===null)$('sync').textContent='Sem conexão: confira a internet'},10000);

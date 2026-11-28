import './mesa.css';
import {FB,esc} from './fb.js';
import {AMB} from './ambiente.js';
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
 if(!x)return;$('who').textContent='👤 '+x.nome+' · trocar';
 const sp=Math.round(x.san/x.sanM*100),seq=+x.seq;
 $('sheet').innerHTML=`<h2>${esc(x.nome)}</h2><p class="sub">${esc(x.cam||'Ainda sem caminho')} · Sequência ${seq}</p>
 <div class="bars"><div class="bar san"><label><span>Sanidade</span><span>${x.san} / ${x.sanM}</span></label><div class="t"><i style="width:${sp}%"></i></div>${sp<=30?'<small>A mente está por um fio. Cuidado com o que olha.</small>':''}</div>
 <div class="bar dig"><label><span>Digestão da poção</span><span>${x.dig}%</span></label><div class="t"><i style="width:${x.dig}%"></i></div>${x.dig>=100?'<small>Poção digerida. Fale com o Mestre sobre o avanço.</small>':''}</div></div>`;
}
$('who').onclick=()=>{me=null;save('mesaMe','');sheet()};
function card(x,cls){return `<span class="k">${esc(KINDS[x.k]||x.k)}</span><h3 id="${cls?'rvt':''}">${esc(x.ti)}</h3>${x.tx?`<p>${esc(x.tx)}</p>`:''}${x.im&&String(x.im).startsWith('data:image/')?`<img src="${esc(x.im)}" alt="">`:''}`}
function feed(){
 const list=Object.values(REV||{}).sort((a,b)=>(b.t||0)-(a.t||0));$('empty').hidden=list.length>0;
 $('items').innerHTML=list.map((x,i)=>`<li class="${esc(x.k)}" style="--r:${((i*37)%5-2)*.4}deg">${card(x)}<div class="when">${new Date(x.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</div></li>`).join('');
 const nw=list.filter(x=>(x.t||0)>seen);
 if(REV!==null&&nw.length&&seen){const x=nw[0];$('paper').className='paper '+esc(x.k);$('paper').innerHTML=card(x,1);$('reveal').hidden=false;AMB.chime();$('rvclose').focus()}
 const mx=Math.max(seen,...list.map(x=>x.t||0));if(!seen)seen=mx||1;else seen=mx;save('mesaSeen',seen)
}
$('rvclose').onclick=()=>{$('reveal').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape')$('reveal').hidden=true});
$('amb').onclick=()=>{const on=AMB.toggle();$('amb').setAttribute('aria-pressed',on);$('amb').textContent=on?'🌧 Som ligado':'🌧 Som'};
let got=0;const ok=()=>{if(++got>=2){$('sync').textContent='Sincronizado';$('sync').classList.add('ok')}};
FB.stream('bey',v=>{BEY=v&&typeof v=='object'?v:{};if(me&&!BEY[me])me=null;sheet();ok()});
FB.stream('rev',v=>{const first=REV===null;REV=v&&typeof v=='object'?v:{};if(first&&!seen){const l=Object.values(REV).map(x=>x.t||0);seen=Math.max(1,...l)}feed();ok()});
setTimeout(()=>{if(got<2)$('sync').textContent='Sem conexão: confira a internet'},10000);

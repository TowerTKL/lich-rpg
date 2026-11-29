// Painel "Mesa" do Grimório: revelar coisas, cuidar de cada Beyonder (Sanidade, Digestão, atuação e
// ingredientes), o mapa com pinos e o diário que os jogadores escrevem.
import {FB,esc} from './fb.js';
import {AMB} from './ambiente.js';
import {actOf,ingredientsOf,nextSeqOf} from './beyonder.js';

const SITE='https://towertkl.github.io/lich-rpg/grimorio/mesa.html';
const KINDS={pista:'Pista',jornal:'Recorte de jornal',carta:'Carta de presságio',imagem:'Imagem ou retrato'};
const TABS=[['rev','Revelar'],['bey','Beyonders'],['map','Mapa'],['dia','Diário dos jogadores']];
export function installMestre(CAMINHOS){
 const $=id=>document.getElementById(id);
 let own=false,D={},lastCard=null,tab='rev',mapAdd=null;
 const REV=()=>D.rev||{},BEY=()=>D.bey||{},MAP=()=>D.mapa||{},NOT=()=>D.notas||{};
 const playerLink=()=>location.protocol.startsWith('http')?new URL('mesa.html',location.href).href:SITE;

 const bt=document.createElement('button');bt.type='button';bt.className='mesabtn';bt.textContent='🎭 Mesa';bt.setAttribute('aria-haspopup','dialog');document.body.appendChild(bt);
 const md=document.createElement('div');md.className='mesamd';md.hidden=true;md.setAttribute('role','dialog');md.setAttribute('aria-modal','true');md.setAttribute('aria-labelledby','mesat');
 md.innerHTML=`<div class="mbox"><div class="mhead"><h2 id="mesat">Mesa dos jogadores</h2><button type="button" class="mx" aria-label="Fechar">×</button></div><div class="mbody" id="mesab"></div></div>`;
 document.body.appendChild(md);
 md.querySelector('.mx').onclick=()=>{md.hidden=true};md.addEventListener('click',e=>{if(e.target===md)md.hidden=true});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!md.hidden)md.hidden=true});
 bt.onclick=()=>{md.hidden=false;draw()};
 const toast=t=>{let el=document.querySelector('.mtoast');if(!el){el=document.createElement('div');el.className='mtoast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},3500)};
 const save=async(path,v,ok)=>{try{await FB.write(path,v);if(ok)toast(ok)}catch(e){toast(own?'Não deu para salvar. Confira a internet.':'Entre na conta de Mestre (🎭 Mesa) primeiro.')}};

 function draw(){
  const b=$('mesab');if(!b)return;
  if(!own){b.innerHTML=`<p>Para revelar coisas e mexer nas fichas, entre com a conta de Mestre do Firebase (a mesma da Pokédex).</p>
   <form id="mlog" class="mform"><label for="me">E-mail</label><input id="me" type="email" autocomplete="username" required><label for="mp">Senha</label><input id="mp" type="password" autocomplete="current-password" required><button type="submit">Conectar</button><p class="merr" id="merr" role="alert"></p></form>
   <p class="mnote">Link para os jogadores: <a href="${esc(playerLink())}" target="_blank" rel="noopener">${esc(playerLink())}</a></p>`;
   $('mlog').onsubmit=async e=>{e.preventDefault();$('merr').textContent='Conectando…';try{await FB.signIn($('me').value.trim(),$('mp').value);own=true;draw();toast('Conectado.')}catch(err){$('merr').textContent=/INVALID|PASSWORD|EMAIL|USER/.test(err.message)?'E-mail ou senha errados.':'Não deu para conectar.'}};return}
  const nNotes=Object.values(NOT()).reduce((a,x)=>a+Object.keys(x||{}).length,0);
  b.innerHTML=`<div class="mrow" style="margin-bottom:6px"><input readonly value="${esc(playerLink())}" aria-label="Link para os jogadores" id="mlink"><button type="button" id="mcopy">Copiar link</button><button type="button" id="mout">Sair</button></div>
   <div class="mtabs" role="tablist">${TABS.map(([k,l])=>`<button type="button" role="tab" aria-selected="${tab===k}" data-tab="${k}">${l}${k==='dia'&&nNotes?` <small>${nNotes}</small>`:''}</button>`).join('')}</div><div id="mtab"></div>`;
  $('mcopy').onclick=async()=>{try{await navigator.clipboard.writeText(playerLink());toast('Link copiado.')}catch(e){$('mlink').select()}};
  $('mout').onclick=()=>{FB.signOut();own=false;draw()};
  b.querySelectorAll('[data-tab]').forEach(x=>x.onclick=()=>{tab=x.dataset.tab;draw()});
  ({rev:drawRev,bey:drawBey,map:drawMap,dia:drawDia})[tab]($('mtab'));
 }
 function drawRev(el){
  const revs=Object.entries(REV()).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
  el.innerHTML=`<section><form id="mrev" class="mform"><label for="mk">Tipo</label><select id="mk">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
   <label for="mti">Título</label><input id="mti" maxlength="80" required placeholder="Ex.: Diário de Tingen, 28 de junho">
   <label for="mtx">Texto</label><textarea id="mtx" rows="4" maxlength="2000" placeholder="O que os jogadores leem."></textarea>
   <label for="mim">Imagem (opcional)</label><input id="mim" type="file" accept="image/*"><button type="submit">Revelar agora</button></form></section>
  <section><h3>Já revelado</h3>${revs.length?`<ul class="mlist">${revs.map(([k,x])=>`<li><span><b>${esc(x.ti)}</b><small> · ${esc(KINDS[x.k]||x.k)} · ${new Date(x.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></span><button type="button" data-hide="${esc(k)}">Esconder</button></li>`).join('')}</ul>`:'<p class="mnote">Nada revelado ainda.</p>'}</section>`;
  $('mrev').onsubmit=async e=>{e.preventDefault();const f=$('mim').files[0];let im='';if(f){try{im=await shrink(f,900,.82)}catch(err){toast('Não deu para ler a imagem.');return}}
   const v={k:$('mk').value,ti:$('mti').value.trim(),tx:$('mtx').value.trim(),t:Date.now()};if(im)v.im=im;await reveal(v)};
  el.querySelectorAll('[data-hide]').forEach(x=>x.onclick=()=>save('rev/'+x.dataset.hide,null,'Escondido dos jogadores.'));
 }
 function drawBey(el){
  const beys=Object.entries(BEY()).sort((a,b)=>String(a[1].nome).localeCompare(String(b[1].nome)));
  el.innerHTML=`<section>${beys.length?`<ul class="mbey">${beys.map(([k,x])=>{const act=actOf(CAMINHOS,x),nx=nextSeqOf(CAMINHOS,x),ing=x.ing||[];return`<li><div class="bn"><b>${esc(x.nome)}</b><small>${esc(x.cam||'Sem caminho')} · Seq. ${esc(x.seq)}${act?' '+esc(act.t):''}</small></div>
   <div class="bc"><span>Sanidade</span><button type="button" data-b="${esc(k)}" data-f="san" data-d="-1" aria-label="Tirar Sanidade de ${esc(x.nome)}">−</button><b>${x.san}/${x.sanM}</b><button type="button" data-b="${esc(k)}" data-f="san" data-d="1" aria-label="Dar Sanidade a ${esc(x.nome)}">+</button></div>
   <div class="bc"><span>Digestão</span><button type="button" data-b="${esc(k)}" data-f="dig" data-d="-5" aria-label="Tirar Digestão de ${esc(x.nome)}">−</button><b>${x.dig}%</b><button type="button" data-b="${esc(k)}" data-f="dig" data-d="5" aria-label="Dar Digestão a ${esc(x.nome)}">+</button></div>
   <div class="bc"><span>Sequência</span><button type="button" data-b="${esc(k)}" data-f="seq" data-d="1" aria-label="Voltar Sequência">−</button><b>${x.seq}</b><button type="button" data-b="${esc(k)}" data-f="seq" data-d="-1" aria-label="Avançar Sequência">+</button></div>
   ${act?`<div class="bact"><p><b>Método de atuação:</b> ${esc(act.act)}</p><div class="mrow"><button type="button" data-act="${esc(k)}" data-d="5" data-l="Atuou bem">🎭 Atuou bem +5</button><button type="button" data-act="${esc(k)}" data-d="10" data-l="Atuação marcante">✨ Marcante +10</button><button type="button" data-act="${esc(k)}" data-d="-5" data-l="Saiu do papel">⚠️ Fora do papel −5</button></div>
     ${(x.log||[]).length?`<small class="blog">${(x.log||[]).slice(-3).reverse().map(l=>`${esc(l.l)} (${l.d>0?'+':''}${l.d}%)`).join(' · ')}</small>`:''}${x.dig>=100?'<p class="bready">Poção digerida. Pode avançar para a próxima Sequência.</p>':''}</div>`:''}
   ${nx?`<div class="bing"><p><b>Próxima poção:</b> Seq. ${esc(nx.n)} ${esc(nx.t)}${ing.length?` · ${ing.filter(i=>i.ok).length}/${ing.length} ingredientes`:''}</p>${ing.length?`<ul>${ing.map((i,j)=>`<li><label><input type="checkbox" data-ing="${esc(k)}" data-j="${j}" ${i.ok?'checked':''}> ${esc(i.n)}</label></li>`).join('')}</ul>`:`<button type="button" data-ingset="${esc(k)}">Listar os ingredientes da fórmula</button>`}</div>`:''}
   <button type="button" class="bdel" data-del="${esc(k)}">Remover</button></li>`}).join('')}</ul>`:'<p class="mnote">Nenhum Beyonder cadastrado.</p>'}
   <form id="mbey" class="mform mbf"><label for="bn">Nome</label><input id="bn" maxlength="30" required><label for="bc">Caminho</label><select id="bc"><option value="">Sem caminho</option>${(CAMINHOS||[]).map(c=>`<option>${esc(c.n||'')}</option>`).join('')}</select><label for="bs">Sanidade máxima</label><input id="bs" type="number" min="1" max="200" value="10"><button type="submit">Cadastrar Beyonder</button></form></section>`;
  const upd=async(k,fn,ok)=>{const c=JSON.parse(JSON.stringify(BEY()[k]));fn(c);D.bey={...BEY(),[k]:c};draw();await save('bey/'+k,c,ok)};
  el.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>upd(x.dataset.b,c=>{const f=x.dataset.f,d=+x.dataset.d;
   if(f==='san')c.san=Math.max(0,Math.min(c.sanM,c.san+d));else if(f==='dig')c.dig=Math.max(0,Math.min(100,c.dig+d));else{c.seq=Math.max(0,Math.min(9,c.seq+d));if(d<0){c.dig=0;delete c.ing;c.log=[]}}}));
  el.querySelectorAll('[data-act]').forEach(x=>x.onclick=()=>upd(x.dataset.act,c=>{const d=+x.dataset.d;c.dig=Math.max(0,Math.min(100,c.dig+d));c.log=[...(c.log||[]),{t:Date.now(),d,l:x.dataset.l}].slice(-8)}));
  el.querySelectorAll('[data-ingset]').forEach(x=>x.onclick=()=>upd(x.dataset.ingset,c=>{c.ing=ingredientsOf(nextSeqOf(CAMINHOS,c)).map(n=>({n,ok:false}))}));
  el.querySelectorAll('[data-ing]').forEach(x=>x.onchange=()=>upd(x.dataset.ing,c=>{c.ing[+x.dataset.j].ok=x.checked}));
  el.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{const k=x.dataset.del;if(x.dataset.sure!=='1'){x.dataset.sure='1';x.textContent='Confirmar remoção';return}save('bey/'+k,null,'Beyonder removido.')});
  $('mbey').onsubmit=e=>{e.preventDefault();const m=Math.max(1,+$('bs').value||10);const v={nome:$('bn').value.trim(),cam:$('bc').value,seq:9,san:m,sanM:m,dig:0};if(!v.nome)return;save('bey/b'+Date.now().toString(36),v,'Beyonder cadastrado.')};
 }
 function drawMap(el){
  const M=MAP(),pins=Object.entries(M.pins||{});
  el.innerHTML=`<section><p class="mnote">Suba a imagem do mapa (de Tingen, de Backlund, do navio…). Clique no mapa para pôr um pino. Os jogadores só veem os pinos marcados como visíveis.</p>
   <div class="mrow"><label class="mfile">🗺️ ${M.img?'Trocar o mapa':'Subir o mapa'}<input type="file" id="mapf" accept="image/*" hidden></label>${M.img?'<button type="button" id="mapdel">Tirar o mapa</button>':''}</div>
   ${M.img?`<div class="mmap" id="mmap"><img src="${esc(M.img)}" alt="Mapa da campanha">${pins.map(([k,p])=>`<button type="button" class="pin ${p.vis?'vis':''}" style="left:${p.x}%;top:${p.y}%" data-pin="${esc(k)}" title="${esc(p.ti)}">📍</button>`).join('')}</div>`:''}
   ${mapAdd?`<form id="pinf" class="mform"><p class="mnote">Novo pino em ${mapAdd.x.toFixed(0)}%, ${mapAdd.y.toFixed(0)}%</p><label for="pt">Nome do lugar</label><input id="pt" maxlength="60" required><label for="px">O que os jogadores sabem</label><textarea id="px" rows="2" maxlength="600"></textarea><label class="mchk"><input type="checkbox" id="pv"> Visível aos jogadores agora</label><div class="mrow"><button type="submit">Pôr o pino</button><button type="button" id="pcan">Cancelar</button></div></form>`:''}
   ${pins.length?`<ul class="mlist">${pins.map(([k,p])=>`<li><span><b>${esc(p.ti)}</b><small> · ${p.vis?'visível':'só você vê'}</small></span><span class="mrow"><button type="button" data-pv="${esc(k)}">${p.vis?'Esconder':'Mostrar'}</button><button type="button" data-pd="${esc(k)}">Apagar</button></span></li>`).join('')}</ul>`:''}</section>`;
  $('mapf').onchange=async e=>{const f=e.target.files[0];if(!f)return;toast('Preparando o mapa…');try{const im=await shrink(f,1600,.72);await save('mapa/img',im,'Mapa enviado.')}catch(err){toast('Não deu para ler a imagem.')}};
  if($('mapdel'))$('mapdel').onclick=()=>{const x=$('mapdel');if(x.dataset.sure!=='1'){x.dataset.sure='1';x.textContent='Confirmar: tirar mapa e pinos';return}save('mapa',null,'Mapa retirado.')};
  if($('mmap'))$('mmap').addEventListener('click',e=>{if(e.target.closest('.pin'))return;const r=e.currentTarget.getBoundingClientRect();mapAdd={x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100};draw();setTimeout(()=>$('pt')&&$('pt').focus(),30)});
  if($('pinf')){$('pinf').onsubmit=e=>{e.preventDefault();const p={x:+mapAdd.x.toFixed(2),y:+mapAdd.y.toFixed(2),ti:$('pt').value.trim(),tx:$('px').value.trim(),vis:$('pv').checked,t:Date.now()};mapAdd=null;save('mapa/pins/p'+Date.now().toString(36),p,p.vis?'Pino revelado.':'Pino guardado (só você vê).')};$('pcan').onclick=()=>{mapAdd=null;draw()}}
  el.querySelectorAll('[data-pv]').forEach(x=>x.onclick=()=>{const k=x.dataset.pv,p={...(MAP().pins||{})[k]};p.vis=!p.vis;if(p.vis)p.t=Date.now();save('mapa/pins/'+k,p,p.vis?'Pino revelado.':'Pino escondido.')});
  el.querySelectorAll('[data-pd]').forEach(x=>x.onclick=()=>save('mapa/pins/'+x.dataset.pd,null,'Pino apagado.'));
  el.querySelectorAll('[data-pin]').forEach(x=>x.onclick=()=>{const p=(MAP().pins||{})[x.dataset.pin];if(p)toast(p.ti+(p.tx?': '+p.tx:''))});
 }
 function drawDia(el){
  const B=BEY(),N=NOT();const rows=Object.entries(N).flatMap(([b,ns])=>Object.entries(ns||{}).map(([k,n])=>({b,k,...n}))).sort((a,b)=>(b.t||0)-(a.t||0));
  el.innerHTML=`<section><p class="mnote">O que os jogadores anotam na Mesa. Bom para ver o que eles já entenderam (e o que entenderam errado).</p>
   ${rows.length?`<ul class="mlist mnotes">${rows.map(n=>`<li><span><b>${esc(B[n.b]?.nome||'?')}</b><small> · ${new Date(n.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small><br>${esc(n.tx)}</span><button type="button" data-nd="${esc(n.b+'/'+n.k)}">Apagar</button></li>`).join('')}</ul>`:'<p class="mnote">Nenhuma anotação ainda.</p>'}</section>`;
  el.querySelectorAll('[data-nd]').forEach(x=>x.onclick=()=>save('notas/'+x.dataset.nd,null,'Anotação apagada.'));
 }
 async function reveal(v){try{await FB.write('rev/r'+Date.now().toString(36),v);AMB.unfold();toast('Revelado aos jogadores.');const f=$('mrev');if(f)f.reset()}catch(e){toast(own?'Não deu para revelar. Confira a internet.':'Entre na conta de Mestre (botão 🎭 Mesa) para revelar.')}}
 function shrink(file,max,q){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let u=c.toDataURL('image/webp',q);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',q);res(u)};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(file)})}

 // Presságios: mostrar a carta tirada aos jogadores.
 addEventListener('grim:card',e=>{lastCard=e.detail;const o=$('omen');if(!o)return;const w=document.createElement('p');w.className='mshow';w.innerHTML=`<button type="button">🎭 Mostrar esta carta aos jogadores</button>`;o.appendChild(w);
  w.querySelector('button').onclick=()=>{const c=lastCard;reveal({k:'carta',ti:`${c.rn} · ${c.nome}${c.inv?' (invertida)':''}`,tx:`${c.tipo}. ${c.texto}`,t:Date.now()})}});
 // Tabelas: perda de Sanidade aplicada direto na ficha do Beyonder.
 addEventListener('grim:tab',e=>{const {t,k}=e.detail;if(!t.san)return;const loss=+t.rows[k-1][1]||1;const res=$('tb-res');if(!res)return;const beys=Object.entries(BEY());
  const w=document.createElement('div');w.className='mshow';
  w.innerHTML=beys.length?`<label>Aplicar −${loss} de Sanidade em <select id="sanwho">${beys.map(([id,b])=>`<option value="${esc(id)}">${esc(b.nome)} (${b.san}/${b.sanM})</option>`).join('')}</select></label> <button type="button" id="sango">Aplicar</button>`:'<small>Cadastre os Beyonders na 🎭 Mesa para aplicar a perda direto na ficha.</small>';
  res.appendChild(w);const go=w.querySelector('#sango');if(go)go.onclick=async()=>{const id=w.querySelector('#sanwho').value,c={...BEY()[id]};c.san=Math.max(0,c.san-loss);await save('bey/'+id,c,`${c.nome}: Sanidade ${c.san}/${c.sanM}.`);go.disabled=true}});

 FB.token().then(t=>{own=!!t});
 // uma conexão só para tudo da campanha (o navegador limita as conexões por site)
 FB.stream('',v=>{D=v&&typeof v=='object'?v:{};if(md.hidden)return;const a=document.activeElement;if(md.contains(a)&&a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!=='checkbox')return;draw()});
}

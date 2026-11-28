// Painel "Mesa" do Grimório: revelar coisas aos jogadores e cuidar da ficha de cada Beyonder.
import {FB,esc} from './fb.js';
import {AMB} from './ambiente.js';

const SITE='https://towertkl.github.io/lich-rpg/grimorio/mesa.html';
const KINDS={pista:'Pista',jornal:'Recorte de jornal',carta:'Carta de presságio',imagem:'Imagem ou retrato'};
export function installMestre(CAMINHOS){
 const $=id=>document.getElementById(id);
 let own=false,REV={},BEY={},lastCard=null;
 const playerLink=()=>location.protocol.startsWith('http')?new URL('mesa.html',location.href).href:SITE;

 const bt=document.createElement('button');bt.type='button';bt.className='mesabtn';bt.textContent='🎭 Mesa';bt.setAttribute('aria-haspopup','dialog');document.body.appendChild(bt);
 const sb=document.createElement('button');sb.type='button';sb.className='ambbtn';const lbl=()=>{sb.textContent=AMB.on?'🌧 Som ligado':'🌧 Som';sb.setAttribute('aria-pressed',AMB.on)};lbl();sb.onclick=()=>{AMB.toggle();lbl()};document.body.appendChild(sb);

 const md=document.createElement('div');md.className='mesamd';md.hidden=true;md.setAttribute('role','dialog');md.setAttribute('aria-modal','true');md.setAttribute('aria-labelledby','mesat');
 md.innerHTML=`<div class="mbox"><div class="mhead"><h2 id="mesat">Mesa dos jogadores</h2><button type="button" class="mx" aria-label="Fechar">×</button></div><div class="mbody" id="mesab"></div></div>`;
 document.body.appendChild(md);
 md.querySelector('.mx').onclick=()=>{md.hidden=true};md.addEventListener('click',e=>{if(e.target===md)md.hidden=true});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!md.hidden)md.hidden=true});
 bt.onclick=()=>{md.hidden=false;draw()};

 const toast=t=>{let el=document.querySelector('.mtoast');if(!el){el=document.createElement('div');el.className='mtoast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},3500)};

 function draw(){
  const b=$('mesab');if(!b)return;
  if(!own){b.innerHTML=`<p>Para revelar coisas e mexer nas fichas, entre com a conta de Mestre do Firebase (a mesma da Pokédex).</p>
   <form id="mlog" class="mform"><label for="me">E-mail</label><input id="me" type="email" autocomplete="username" required><label for="mp">Senha</label><input id="mp" type="password" autocomplete="current-password" required><button type="submit">Conectar</button><p class="merr" id="merr" role="alert"></p></form>
   <p class="mnote">Link para os jogadores: <a href="${esc(playerLink())}" target="_blank" rel="noopener">${esc(playerLink())}</a></p>`;
   $('mlog').onsubmit=async e=>{e.preventDefault();$('merr').textContent='Conectando…';try{await FB.signIn($('me').value.trim(),$('mp').value);own=true;draw();toast('Conectado.')}catch(err){$('merr').textContent=/INVALID|PASSWORD|EMAIL|USER/.test(err.message)?'E-mail ou senha errados.':'Não deu para conectar.'}};return}
  const revs=Object.entries(REV).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
  const beys=Object.entries(BEY).sort((a,b)=>String(a[1].nome).localeCompare(String(b[1].nome)));
  b.innerHTML=`<section><h3>Link para os jogadores</h3><p class="mnote">Mande este link. Cada um escolhe o seu Beyonder e vê o que você revelar, na hora.</p><div class="mrow"><input readonly value="${esc(playerLink())}" aria-label="Link para os jogadores" id="mlink"><button type="button" id="mcopy">Copiar</button></div></section>
  <section><h3>Revelar aos jogadores</h3><form id="mrev" class="mform"><label for="mk">Tipo</label><select id="mk">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
   <label for="mti">Título</label><input id="mti" maxlength="80" required placeholder="Ex.: Diário de Tingen, 28 de junho">
   <label for="mtx">Texto</label><textarea id="mtx" rows="4" maxlength="2000" placeholder="O que os jogadores leem."></textarea>
   <label for="mim">Imagem (opcional)</label><input id="mim" type="file" accept="image/*">
   <button type="submit">Revelar agora</button></form></section>
  <section><h3>Já revelado</h3>${revs.length?`<ul class="mlist">${revs.map(([k,x])=>`<li><span><b>${esc(x.ti)}</b><small> · ${esc(KINDS[x.k]||x.k)} · ${new Date(x.t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></span><button type="button" data-hide="${esc(k)}">Esconder</button></li>`).join('')}</ul>`:'<p class="mnote">Nada revelado ainda.</p>'}</section>
  <section><h3>Beyonders</h3>${beys.length?`<ul class="mbey">${beys.map(([k,x])=>`<li><div class="bn"><b>${esc(x.nome)}</b><small>${esc(x.cam||'Sem caminho')} · Seq. ${esc(x.seq)}</small></div>
   <div class="bc"><span>Sanidade</span><button type="button" data-b="${esc(k)}" data-f="san" data-d="-1" aria-label="Tirar Sanidade de ${esc(x.nome)}">−</button><b>${x.san}/${x.sanM}</b><button type="button" data-b="${esc(k)}" data-f="san" data-d="1" aria-label="Dar Sanidade a ${esc(x.nome)}">+</button></div>
   <div class="bc"><span>Digestão</span><button type="button" data-b="${esc(k)}" data-f="dig" data-d="-5" aria-label="Tirar Digestão de ${esc(x.nome)}">−</button><b>${x.dig}%</b><button type="button" data-b="${esc(k)}" data-f="dig" data-d="5" aria-label="Dar Digestão a ${esc(x.nome)}">+</button></div>
   <div class="bc"><span>Sequência</span><button type="button" data-b="${esc(k)}" data-f="seq" data-d="1" aria-label="Voltar Sequência">−</button><b>${x.seq}</b><button type="button" data-b="${esc(k)}" data-f="seq" data-d="-1" aria-label="Avançar Sequência">+</button></div>
   <button type="button" class="bdel" data-del="${esc(k)}">Remover</button></li>`).join('')}</ul>`:'<p class="mnote">Nenhum Beyonder cadastrado.</p>'}
   <form id="mbey" class="mform mbf"><label for="bn">Nome</label><input id="bn" maxlength="30" required><label for="bc">Caminho</label><select id="bc"><option value="">Sem caminho</option>${(CAMINHOS||[]).map(c=>`<option>${esc(c.n||c.nome||c.name||'')}</option>`).join('')}</select><label for="bs">Sanidade máxima</label><input id="bs" type="number" min="1" max="200" value="10"><button type="submit">Cadastrar Beyonder</button></form></section>
  <p class="mnote"><button type="button" id="mout">Desconectar</button></p>`;
  $('mcopy').onclick=async()=>{try{await navigator.clipboard.writeText(playerLink());toast('Link copiado.')}catch(e){$('mlink').select()}};
  $('mout').onclick=()=>{FB.signOut();own=false;draw()};
  $('mrev').onsubmit=async e=>{e.preventDefault();const f=$('mim').files[0];let im='';if(f){try{im=await shrink(f)}catch(err){toast('Não deu para ler a imagem.');return}}
   const v={k:$('mk').value,ti:$('mti').value.trim(),tx:$('mtx').value.trim(),t:Date.now()};if(im)v.im=im;await reveal(v)};
  b.querySelectorAll('[data-hide]').forEach(x=>x.onclick=async()=>{try{await FB.write('rev/'+x.dataset.hide,null);toast('Escondido dos jogadores.')}catch(e){toast('Não deu para esconder.')}});
  b.querySelectorAll('[data-b]').forEach(x=>x.onclick=async()=>{const k=x.dataset.b,c={...BEY[k]},f=x.dataset.f,d=+x.dataset.d;
   if(f==='san')c.san=Math.max(0,Math.min(c.sanM,c.san+d));else if(f==='dig')c.dig=Math.max(0,Math.min(100,c.dig+d));else c.seq=Math.max(0,Math.min(9,c.seq+d));
   BEY[k]=c;draw();try{await FB.write('bey/'+k,c)}catch(e){toast('Não deu para salvar.')}});
  b.querySelectorAll('[data-del]').forEach(x=>x.onclick=async()=>{const k=x.dataset.del;if(x.dataset.sure!=='1'){x.dataset.sure='1';x.textContent='Confirmar remoção';return}try{await FB.write('bey/'+k,null)}catch(e){toast('Não deu para remover.')}});
  $('mbey').onsubmit=async e=>{e.preventDefault();const m=Math.max(1,+$('bs').value||10);const v={nome:$('bn').value.trim(),cam:$('bc').value,seq:9,san:m,sanM:m,dig:0};if(!v.nome)return;
   try{await FB.write('bey/b'+Date.now().toString(36),v);toast('Beyonder cadastrado.')}catch(err){toast('Não deu para cadastrar.')}};
 }
 async function reveal(v){try{await FB.write('rev/r'+Date.now().toString(36),v);AMB.chime();toast('Revelado aos jogadores.');const f=$('mrev');if(f)f.reset()}catch(e){toast(own?'Não deu para revelar. Confira a internet.':'Entre na conta de Mestre (botão 🎭 Mesa) para revelar.')}}
 function shrink(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let u=c.toDataURL('image/webp',.82);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',.82);res(u)};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(file)})}

 // Presságios: mostrar a carta tirada aos jogadores.
 addEventListener('grim:card',e=>{lastCard=e.detail;const o=$('omen');if(!o)return;const w=document.createElement('p');w.className='mshow';w.innerHTML=`<button type="button">🎭 Mostrar esta carta aos jogadores</button>`;o.appendChild(w);
  w.querySelector('button').onclick=()=>{const c=lastCard;reveal({k:'carta',ti:`${c.rn} · ${c.nome}${c.inv?' (invertida)':''}`,tx:`${c.tipo}. ${c.texto}`,t:Date.now()})}});

 FB.token().then(t=>{own=!!t});
 FB.stream('rev',v=>{REV=v&&typeof v=='object'?v:{};if(!md.hidden)draw()});
 FB.stream('bey',v=>{BEY=v&&typeof v=='object'?v:{};if(!md.hidden&&!md.contains(document.activeElement)||!md.hidden&&document.activeElement?.tagName==='BUTTON')draw()});
}

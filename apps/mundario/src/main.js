import './styles.css';
import { registerSW } from 'virtual:pwa-register';
if(location.protocol.startsWith('http'))registerSW({immediate:true});
import { boot } from './app/boot.js';
import { openDB } from './db.js';
import { maybeSnapshot } from './manuscritos/versoes.js';
import { S, entById } from './state.js';
import { $, closeModal, esc, toast } from './util.js';
import { maybeEntSnap } from './views/fichas-historico.js';
import { ingestImages, moodById } from './views/moodboard.js';

$('#modalbg').addEventListener('click',e=>{if(e.target.id==='modalbg')closeModal();});
document.addEventListener('keydown',e=>{
  const mod=e.ctrlKey||e.metaKey;if(!mod)return;const k=e.key.toLowerCase();
  if(k==='s'){e.preventDefault();toast('Tudo é salvo sozinho ✓');}
  else if(k==='k'){e.preventDefault();const s=$('#search');if(s){s.focus();s.select();}}
});
document.addEventListener('paste',e=>{
  if(S.view!=='mood'||!S.moodId||$('#modalbg').classList.contains('open'))return;
  if(e.target.closest&&e.target.closest('input,textarea'))return;
  const files=[...(e.clipboardData?.items||[])].filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean);
  const b=moodById(S.moodId);if(b&&files.length){e.preventDefault();ingestImages(b,files);}
});
setInterval(()=>{
  if(S.view==='manuscripts'&&S.selNode){const s=S.docnodes.find(n=>n.id===S.selNode&&n.kind==='scene');if(s)maybeSnapshot(s,false);}
  if(S.view.startsWith('type:')&&S.sel){const e=entById(S.sel);if(e)maybeEntSnap(e,false);}
},60000);
openDB().then(()=>boot(false)).catch(err=>{document.getElementById('app').innerHTML='<div class="empty"><div class="big">⚠️</div>Não consegui abrir o banco local.<br><small class="muted">'+esc(err?.message||err)+'</small></div>';});

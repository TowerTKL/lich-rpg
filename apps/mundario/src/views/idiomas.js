import { del, put } from '../db.js';
import { downloadText } from '../manuscritos/compilar.js';
import { san } from '../manuscritos/manuscritos.js';
import { S } from '../state.js';
import { renderNav } from '../ui/shell.js';
import { $, closeModal, debounce, esc, fmtDate, modal, now, toast, uid } from '../util.js';


/* ============ idiomas inventados: léxico + gerador de palavras pela fonologia ============ */
export const POS={'substantivo':'s.','verbo':'v.','adjetivo':'adj.','advérbio':'adv.','pronome':'pron.','preposição':'prep.','conjunção':'conj.','interjeição':'interj.','numeral':'num.','partícula':'part.','afixo':'afx.','nome próprio':'n.p.'};
export const DEFAULT_PHON={C:'p t k b d g m n s z l r v th',V:'a e i o u ae',P:'CV CVC V CVV',min:1,max:3};
export const langById=id=>S.langs.find(l=>l.id===id);
export const lexOf=lid=>S.lexicon.filter(w=>w.langId===lid);
export const normKey=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
export function phonParse(ph){const sp=s=>String(s||'').split(/[\s,]+/).filter(Boolean),mn=Math.max(1,parseInt(ph.min)||1);return{C:sp(ph.C),V:sp(ph.V),P:sp(ph.P),min:mn,max:Math.max(mn,parseInt(ph.max)||mn)};}
export function genWord(ph,rnd=Math.random){
  const p=phonParse(ph);if(!p.P.length||(!p.C.length&&!p.V.length))return'';
  const pick=a=>a[Math.floor(rnd()*a.length)],n=p.min+Math.floor(rnd()*(p.max-p.min+1));let w='';
  for(let i=0;i<n;i++)for(const ch of pick(p.P)){if(ch==='C'){if(p.C.length)w+=pick(p.C);}else if(ch==='V'){if(p.V.length)w+=pick(p.V);}else w+=ch;}
  return w;
}
export function genBatch(L,k){const have=new Set(lexOf(L.id).map(w=>normKey(w.word))),out=new Set();
  for(let i=0;i<k*40&&out.size<k;i++){const w=genWord(L.phon||DEFAULT_PHON);if(w&&!have.has(normKey(w)))out.add(w);}return[...out];}
export const saveLexDeb=debounce(w=>put('lexicon',w),400);
export function renderLang(m){
  if(!S.langs.length){
    m.innerHTML=`<div class="viewhead"><h1>🗣️ Idiomas inventados</h1></div><div class="empty"><div class="big">🗣️</div>Crie a língua dos elfos, o jargão de uma guilda, o idioma morto de um império.<br>Dicionário, pronúncia, significados — e um gerador de palavras que segue as regras de som que você definir.<br><br><button class="btn primary" id="newlang">+ Criar idioma</button></div>`;
    $('#newlang').addEventListener('click',()=>langModal(null));return;}
  if(!langById(S.langId))S.langId=S.langs[0].id;
  const L=langById(S.langId),all=lexOf(L.id),q=normKey(S.lexQuery.trim());
  let list=all;
  if(q)list=all.filter(w=>S.lexDir==='word'?normKey(w.word).includes(q)||normKey(w.ipa).includes(q):(w.senses||[]).some(s=>normKey(s.def).includes(q)||normKey(s.ex).includes(q)));
  list=[...list].sort((a,b)=>normKey(a.word).localeCompare(normKey(b.word)));
  let lastL='',listHTML='';
  list.forEach(w=>{const l=(normKey(w.word)[0]||'#').toUpperCase();if(l!==lastL){listHTML+=`<div class="lhead">${esc(l)}</div>`;lastL=l;}
    listHTML+=`<div class="litem ${w.id===S.lexSel?'active':''}" data-lex="${w.id}"><div class="t">${esc(w.word||'(vazia)')} <span class="muted" style="font-weight:400;font-size:12px">${esc(POS[w.pos]||'')}</span></div><div class="s">${esc((w.senses&&w.senses[0]&&w.senses[0].def)||'—')}</div></div>`;});
  const ph=phonParse(L.phon||DEFAULT_PHON);
  m.innerHTML=`<div class="viewhead"><h1>🗣️ Idiomas</h1>
     <select id="lsel" style="width:auto">${S.langs.map(x=>`<option value="${x.id}" ${x.id===L.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
     <button class="btn sm ghost" id="ledit" title="nome, fonologia, notas">⚙️ Idioma</button><button class="btn sm ghost" id="lnew">+ Idioma</button>
     <span class="grow"></span><button class="btn" id="lgen">🎲 Gerar palavras</button><button class="btn" id="lexp" title="exportar dicionário">⬇ Exportar</button><button class="btn primary" id="lwadd">+ Palavra</button></div>
   <p class="muted" style="font-size:12px;margin:-4px 0 12px">${all.length} palavra(s) · sons: consoantes <code>${esc(ph.C.join(' ')||'—')}</code> · vogais <code>${esc(ph.V.join(' ')||'—')}</code> · sílabas <code>${esc(ph.P.join(' ')||'—')}</code></p>
   <div class="split">
     <div><div class="inline" style="margin-bottom:8px"><input id="lq" placeholder="${S.lexDir==='word'?'buscar palavra…':'buscar pelo significado…'}" value="${esc(S.lexQuery)}" autocomplete="off"></div>
       <div class="seg" style="margin-bottom:8px;width:100%"><button class="${S.lexDir==='word'?'on':''}" data-ld="word" style="flex:1">${esc(L.name)} → pt</button><button class="${S.lexDir==='meaning'?'on':''}" data-ld="meaning" style="flex:1">pt → ${esc(L.name)}</button></div>
       <div class="list" id="lexlist">${listHTML||`<div class="empty" style="padding:24px">${q?'Nada encontrado.':'Dicionário vazio. Use + Palavra ou 🎲 Gerar palavras.'}</div>`}</div></div>
     <div class="editor" id="lexed"></div>
   </div>`;
  $('#lsel').addEventListener('change',()=>{S.langId=$('#lsel').value;S.lexSel=null;renderLang(m);});
  $('#ledit').addEventListener('click',()=>langModal(L));$('#lnew').addEventListener('click',()=>langModal(null));
  $('#lgen').addEventListener('click',()=>genModal(L));$('#lexp').addEventListener('click',()=>exportLexicon(L));
  $('#lwadd').addEventListener('click',()=>addWord(L,''));
  $('#lq').addEventListener('input',debounce(()=>{S.lexQuery=$('#lq').value;const pos=$('#lq').selectionStart;renderLang(m);const i=$('#lq');i.focus();i.setSelectionRange(pos,pos);},200));
  m.querySelectorAll('[data-ld]').forEach(b=>b.addEventListener('click',()=>{S.lexDir=b.dataset.ld;renderLang(m);}));
  $('#lexlist').addEventListener('click',e=>{const it=e.target.closest('[data-lex]');if(!it)return;S.lexSel=it.dataset.lex;renderLang(m);});
  openLexEditor(L);
}
export async function addWord(L,word){const w={id:uid(),projectId:S.projectId,langId:L.id,word,ipa:'',pos:'substantivo',senses:[{id:uid(),def:'',ex:''}],etym:'',notes:'',createdAt:now(),updatedAt:now()};
  S.lexicon.push(w);await put('lexicon',w);S.lexSel=w.id;S.lexQuery='';renderNav();renderLang($('#main'));
  setTimeout(()=>{const i=$(word?'[data-sdef]':'#lx_w');if(i)i.focus();},40);}
export function openLexEditor(L){
  const box=$('#lexed'),w=S.lexicon.find(x=>x.id===S.lexSel&&x.langId===L.id);
  if(!w){box.innerHTML=`<div class="empty"><div class="big">📖</div>Escolha uma palavra à esquerda.</div>`;return;}
  if(!w.senses||!w.senses.length)w.senses=[{id:uid(),def:'',ex:''}];
  box.innerHTML=`
   <input id="lx_w" class="dtitle" value="${esc(w.word)}" placeholder="palavra">
   <div class="two"><div class="field"><label>Pronúncia</label><input id="lx_ipa" value="${esc(w.ipa)}" placeholder="ex.: /ˈvae.lin/ ou VAI-lin"></div>
     <div class="field"><label>Classe</label><select id="lx_pos">${Object.keys(POS).map(p=>`<option ${w.pos===p?'selected':''}>${p}</option>`).join('')}</select></div></div>
   <div class="field"><label>Significados</label><div id="lx_senses">${w.senses.map((s,i)=>`<div class="sense" data-sid="${s.id}"><span class="sn">${i+1}.</span><div style="flex:1"><input data-sdef value="${esc(s.def)}" placeholder="significado"><input data-sex value="${esc(s.ex)}" placeholder="exemplo de uso (opcional)" style="margin-top:4px;font-size:12px"></div>${w.senses.length>1?`<button class="btn sm ghost" data-sdel title="remover">✕</button>`:''}</div>`).join('')}</div>
     <button class="btn sm" id="lx_sadd" style="margin-top:6px">+ significado</button></div>
   <div class="field"><label>Etimologia / origem</label><input id="lx_et" value="${esc(w.etym)}" placeholder="ex.: de vael (luz) + -in (pequeno)"></div>
   <div class="field"><label>Notas</label><textarea id="lx_n" style="min-height:70px">${esc(w.notes)}</textarea></div>
   <div class="rowend"><span class="muted grow" style="font-size:12px">${esc(L.name)} · atualizada ${fmtDate(w.updatedAt)}</span><button class="btn danger" id="lx_del">🗑️ Excluir</button></div>`;
  const touch=()=>{w.updatedAt=now();saveLexDeb(w);};
  const relist=()=>{const it=document.querySelector(`[data-lex="${w.id}"]`);if(it){it.querySelector('.t').firstChild.textContent=(w.word||'(vazia)')+' ';it.querySelector('.s').textContent=(w.senses[0]&&w.senses[0].def)||'—';}};
  $('#lx_w').addEventListener('input',()=>{w.word=$('#lx_w').value.trim();touch();relist();});
  $('#lx_w').addEventListener('change',()=>renderLang($('#main')));
  $('#lx_ipa').addEventListener('input',()=>{w.ipa=$('#lx_ipa').value;touch();});
  $('#lx_pos').addEventListener('change',()=>{w.pos=$('#lx_pos').value;touch();renderLang($('#main'));});
  $('#lx_et').addEventListener('input',()=>{w.etym=$('#lx_et').value;touch();});
  $('#lx_n').addEventListener('input',()=>{w.notes=$('#lx_n').value;touch();});
  $('#lx_senses').addEventListener('input',e=>{const row=e.target.closest('[data-sid]');if(!row)return;const s=w.senses.find(x=>x.id===row.dataset.sid);
    if('sdef' in e.target.dataset)s.def=e.target.value;else s.ex=e.target.value;touch();relist();});
  $('#lx_senses').addEventListener('click',e=>{if(!('sdel' in (e.target.dataset||{})))return;const row=e.target.closest('[data-sid]');w.senses=w.senses.filter(x=>x.id!==row.dataset.sid);touch();openLexEditor(L);relist();});
  $('#lx_sadd').addEventListener('click',()=>{w.senses.push({id:uid(),def:'',ex:''});touch();openLexEditor(L);const ins=document.querySelectorAll('[data-sdef]');ins[ins.length-1].focus();});
  $('#lx_del').addEventListener('click',async()=>{S.lexicon=S.lexicon.filter(x=>x.id!==w.id);await del('lexicon',w.id);S.lexSel=null;renderNav();renderLang($('#main'));toast('Palavra excluída.');});
}
export function langModal(L){
  const ph=L?(L.phon||DEFAULT_PHON):DEFAULT_PHON;
  modal(`<h3>${L?'⚙️ '+esc(L.name):'+ Novo idioma'}</h3>
   <div class="field"><label>Nome</label><input id="lg_n" value="${esc(L?L.name:'')}" placeholder="ex.: Alto Élfico, Língua das Cinzas"></div>
   <div class="field"><label>Consoantes (separadas por espaço — vale dígrafo: th, sh, kh)</label><input id="lg_c" value="${esc(ph.C)}"></div>
   <div class="field"><label>Vogais</label><input id="lg_v" value="${esc(ph.V)}"></div>
   <div class="two"><div class="field"><label>Formatos de sílaba (C = consoante, V = vogal)</label><input id="lg_p" value="${esc(ph.P)}"></div>
     <div class="field"><label>Sílabas por palavra (mín – máx)</label><div class="inline"><input id="lg_min" type="number" min="1" max="6" value="${ph.min}"><input id="lg_max" type="number" min="1" max="6" value="${ph.max}"></div></div></div>
   <div class="field"><label>Teste</label><div class="chips" id="lg_try"></div></div>
   <div class="field"><label>Notas (gramática, origem, quem fala)</label><textarea id="lg_no" style="min-height:60px">${esc(L?L.notes||'':'')}</textarea></div>
   <div class="rowend">${L?'<button class="btn danger" id="lg_del">Apagar idioma</button><span class="grow"></span>':''}<button class="btn ghost" id="mc">Cancelar</button><button class="btn primary" id="mo">${L?'Salvar':'Criar'}</button></div>`);
  const read=()=>({C:$('#lg_c').value,V:$('#lg_v').value,P:$('#lg_p').value,min:$('#lg_min').value,max:$('#lg_max').value});
  const tryIt=()=>{const p=read();$('#lg_try').innerHTML=Array.from({length:8},()=>genWord(p)).filter(Boolean).map(w=>`<span class="chip">${esc(w)}</span>`).join('')||'<span class="muted" style="font-size:12px">Defina vogais/consoantes e formatos.</span>';};
  tryIt();['#lg_c','#lg_v','#lg_p','#lg_min','#lg_max'].forEach(s=>$(s).addEventListener('input',debounce(tryIt,250)));
  $('#lg_n').focus();$('#mc').addEventListener('click',closeModal);
  $('#mo').addEventListener('click',async()=>{const name=$('#lg_n').value.trim();if(!name)return toast('Dê um nome ao idioma.');
    const x=L||{id:uid(),projectId:S.projectId,createdAt:now()};x.name=name;x.phon=read();x.notes=$('#lg_no').value;x.updatedAt=now();
    if(!L)S.langs.push(x);await put('langs',x);S.langId=x.id;closeModal();renderNav();renderLang($('#main'));});
  if($('#lg_del'))$('#lg_del').addEventListener('click',()=>{const n=lexOf(L.id).length;
    modal(`<h3>Apagar “${esc(L.name)}”?</h3><p class="muted">Remove o idioma e as ${n} palavra(s) do dicionário. Não dá pra desfazer — exporte antes se quiser guardar.</p><div class="rowend"><button class="btn ghost" id="mc">Cancelar</button><button class="btn danger" id="mo">Apagar</button></div>`);
    $('#mc').addEventListener('click',closeModal);
    $('#mo').addEventListener('click',async()=>{for(const w of lexOf(L.id))await del('lexicon',w.id);S.lexicon=S.lexicon.filter(w=>w.langId!==L.id);S.langs=S.langs.filter(x=>x.id!==L.id);await del('langs',L.id);S.langId=null;S.lexSel=null;closeModal();renderNav();renderLang($('#main'));});});
}
export function genModal(L){
  const draw=()=>{const words=genBatch(L,15);
    modal(`<h3>🎲 Palavras em ${esc(L.name)}</h3><p class="muted" style="font-size:12px">Seguem os sons e sílabas do idioma (⚙️ Idioma para mudar) e evitam o que já está no dicionário. Clique numa para criar o verbete.</p>
     <div class="chips" style="gap:8px">${words.map(w=>`<span class="chip mlink" data-gw="${esc(w)}" style="font-size:14px;padding:5px 12px">${esc(w)}</span>`).join('')||'<span class="muted">Não consegui gerar — revise a fonologia.</span>'}</div>
     <div class="rowend"><button class="btn ghost" id="mc">Fechar</button><button class="btn primary" id="mo">🎲 Outras</button></div>`);
    $('#mc').addEventListener('click',closeModal);$('#mo').addEventListener('click',draw);
    $('#modal').querySelectorAll('[data-gw]').forEach(c=>c.addEventListener('click',()=>{closeModal();addWord(L,c.dataset.gw);}));};
  draw();
}
export function exportLexicon(L){
  const words=[...lexOf(L.id)].sort((a,b)=>normKey(a.word).localeCompare(normKey(b.word)));
  let out=`# Dicionário — ${L.name}\n\n${L.notes?L.notes+'\n\n':''}`;let last='';
  words.forEach(w=>{const l=(normKey(w.word)[0]||'#').toUpperCase();if(l!==last){out+=`\n## ${l}\n\n`;last=l;}
    const senses=(w.senses||[]).filter(s=>s.def).map((s,i)=>`${(w.senses.length>1?(i+1)+'. ':'')}${s.def}${s.ex?` — _${s.ex}_`:''}`).join(' ');
    out+=`**${w.word}**${w.ipa?` ${w.ipa}`:''} *${POS[w.pos]||''}* ${senses}${w.etym?` [${w.etym}]`:''}\n\n`;});
  downloadText(out,san('Dicionario - '+L.name)+'.md','text/markdown');toast(`Dicionário exportado (${words.length} palavras).`);
}

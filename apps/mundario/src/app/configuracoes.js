import { backupBanner, exportBackup } from './backup.js';
import { applyTheme, saveSettings } from './boot.js';
import { APP_NAME } from '../config.js';
import { DB_VER, put } from '../db.js';
import { S } from '../state.js';
import { $, esc, fmtDate, toast } from '../util.js';


/* ============ configurações ============ */
export function renderSettings(m){
  const st=S.settings,lb=S.lastBackup?fmtDate(S.lastBackup):'nunca';
  m.innerHTML=`<div class="viewhead"><h1>⚙️ Configurações</h1></div>${backupBanner()}
   <div class="setgrid">
    <section class="setcard"><h3>✍️ Escrita</h3>
      <div class="field"><label>Seu nome (folha de rosto dos livros exportados)</label><input id="st_a" value="${esc(st.author)}" placeholder="ex.: Ana Souza"></div>
      <div class="two"><div class="field"><label>Fonte do editor</label><select id="st_f">${[['serif','Serifada (livro)'],['sans','Sem serifa (tela)'],['mono','Máquina de escrever']].map(([k,l])=>`<option value="${k}" ${st.edFont===k?'selected':''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>Tamanho · <b id="st_sv">${st.edSize}px</b></label><input type="range" id="st_s" min="13" max="24" value="${st.edSize}" style="padding:0"></div></div>
      <div class="stprev" id="st_prev">Era uma vez, num vale de brumas, uma fortaleza que ninguém ousava nomear.</div>
      <label class="chk"><input type="checkbox" id="st_sp" ${st.spell!==false?'checked':''}> corretor ortográfico no editor</label>
      <div class="two" style="margin-top:10px"><div class="field"><label>Tema</label><select id="st_t"><option value="dark" ${S.theme==='dark'?'selected':''}>🌙 Escuro</option><option value="light" ${S.theme==='light'?'selected':''}>☀️ Claro</option></select></div>
        <div class="field"><label>Meta diária de palavras</label><input type="number" id="st_g" min="0" value="${S.dailyGoal||0}"></div></div>
    </section>
    <section class="setcard"><h3>💾 Seus dados</h3>
      <p class="muted" style="font-size:13px;margin-top:0">Tudo fica guardado <b>neste navegador</b>. Sem entrar na conta do Mestre (☁ no topo), outro navegador, outro computador ou a janela anônima <b>não</b> enxergam estes dados; com a conta, tudo sincroniza sozinho.</p>
      <div class="kvline"><span>Último backup</span><b>${lb}</b></div>
      <div class="kvline"><span>Espaço usado</span><b id="st_use">calculando…</b></div>
      <div class="kvline"><span>Proteção contra limpeza automática</span><b id="st_per">verificando…</b></div>
      <div class="toolbar" style="margin-top:10px"><button class="btn primary sm" id="st_bk">⬇ Exportar backup</button><button class="btn sm" id="st_im">⬆ Importar backup</button><button class="btn sm" id="st_pp">🔒 Proteger meus dados</button></div>
      <div class="field" style="margin-top:8px"><label>Lembrar de fazer backup a cada</label><select id="st_bd">${[[3,'3 dias'],[7,'7 dias'],[14,'14 dias'],[30,'30 dias'],[0,'nunca lembrar']].map(([v,l])=>`<option value="${v}" ${+st.backupDays===v?'selected':''}>${l}</option>`).join('')}</select></div>
    </section>
    <section class="setcard"><h3>ℹ️ Sobre</h3>
      <p class="muted" style="font-size:13px;margin-top:0">${esc(APP_NAME)} — app de construção de mundos e escrita, num único arquivo que funciona offline.</p>
      <div class="kvline"><span>Projetos</span><b>${S.projects.length}</b></div>
      <div class="kvline"><span>Banco de dados</span><b>v${DB_VER}</b></div>
      <div class="kvline"><span>Atalhos</span><b>Ctrl+K busca · Esc sai do foco</b></div>
    </section>
   </div>`;
  const set=async(k,v)=>{st[k]=v;await saveSettings();};
  $('#st_a').addEventListener('change',()=>set('author',$('#st_a').value.trim()));
  $('#st_f').addEventListener('change',()=>set('edFont',$('#st_f').value));
  $('#st_s').addEventListener('input',()=>{$('#st_sv').textContent=$('#st_s').value+'px';set('edSize',+$('#st_s').value);});
  $('#st_sp').addEventListener('change',()=>set('spell',$('#st_sp').checked));
  $('#st_t').addEventListener('change',async()=>{applyTheme($('#st_t').value);await put('meta',{key:'theme',value:S.theme});});
  $('#st_g').addEventListener('change',async()=>{S.dailyGoal=Math.max(0,+$('#st_g').value||0);await put('meta',{key:'dailyGoal',value:S.dailyGoal});});
  $('#st_bd').addEventListener('change',async()=>{await set('backupDays',+$('#st_bd').value);renderSettings(m);});
  $('#st_bk').addEventListener('click',exportBackup);$('#st_im').addEventListener('click',()=>$('#importfile').click());
  if($('#bk_now'))$('#bk_now').addEventListener('click',exportBackup);
  const sto=navigator.storage;
  if(sto&&sto.estimate)sto.estimate().then(e=>{const mb=x=>(x/1048576).toFixed(1).replace('.',',')+' MB';$('#st_use')&&($('#st_use').textContent=`${mb(e.usage||0)} de ~${mb(e.quota||0)}`);}).catch(()=>{});
  else $('#st_use').textContent='não informado pelo navegador';
  const per=async()=>{if(!sto||!sto.persisted){$('#st_per').textContent='não suportado';return;}const p=await sto.persisted();if($('#st_per')){$('#st_per').textContent=p?'✅ ativa':'⚠️ não ativa';$('#st_pp').disabled=p;}};per();
  $('#st_pp').addEventListener('click',async()=>{if(!sto||!sto.persist)return toast('Este navegador não oferece essa proteção.');const ok=await sto.persist();per();
    toast(ok?'Protegido: o navegador não vai apagar estes dados sozinho.':'O navegador recusou agora. Adicionar o app aos favoritos e usá-lo com frequência costuma liberar.');});
}

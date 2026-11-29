import { showWelcome } from './boas-vindas.js';
import { shareModal } from './compartilhar.js';
import { $ } from '../util.js';


/* ============ ajuda ============ */
export function renderHelp(m){
  const sec=(t,b)=>`<section class="setcard"><h3>${t}</h3>${b}</section>`;
  m.innerHTML=`<div class="viewhead"><h1>❓ Ajuda</h1><span class="grow"></span><button class="btn" id="hp_w">👋 Rever boas-vindas</button></div>
   <div class="setgrid">
   ${sec('🚀 Primeiros passos',`<ol class="hlist"><li>Dê nome ao mundo na <b>Visão geral</b> e escreva uma descrição.</li><li>Crie fichas: personagens, locais, facções, itens, lore. Use <b>📋 Aplicar modelo</b> pra ganhar campos prontos.</li><li>Ligue fichas: escreva <code>[[Nome]]</code> numa descrição, ou use <b>Conexões</b>.</li><li>Abra <b>Manuscritos</b>, crie capítulos e cenas, e escreva. A meta diária fica na Visão geral.</li><li>Faça <b>backup</b> de vez em quando (menu ⋯).</li></ol>`)}
   ${sec('⌨️ Atalhos e truques',`<ul class="hlist"><li><b>Ctrl+K</b> — busca em todo o projeto</li><li><b>Ctrl+S</b> — não precisa: tudo salva sozinho</li><li><b>Esc</b> — sai do modo foco</li><li><b>Enter</b> — adiciona tarefa, nota de revisão, objetivo</li><li><code>[[Nome]]</code> ou <code>[[Nome|apelido]]</code> — link entre fichas</li><li><b>Ctrl+V</b> no moodboard cola uma imagem copiada</li><li>Arraste cenas, capítulos, cartões de trama e itens do moodboard pra reordenar</li></ul>`)}
   ${sec('💾 Onde ficam meus dados?',`<p class="muted" style="font-size:13px">Neste navegador, neste computador. Nada vai pra internet. Por isso:</p><ul class="hlist"><li>Abrir o arquivo em <b>outro navegador</b> mostra um Mundário vazio — é outro “armário”.</li><li><b>Limpar dados de navegação</b> pode apagar tudo. Exporte backups e ative a proteção em ⚙️ Configurações.</li><li>Pra levar pra outro computador: <b>Exportar backup</b> lá, <b>Importar backup</b> aqui.</li></ul>`)}
   ${sec('📤 Compartilhar',`<ul class="hlist"><li><b>Exportar projeto</b> — manda só um mundo pra alguém, que importa como projeto novo (sem apagar os dele).</li><li><b>Wiki do mundo (HTML)</b> — uma página pronta, só leitura, com fichas, linha do tempo e famílias. Ótima pra jogadores. Não inclui manuscritos, campanhas nem tarefas.</li></ul><button class="btn sm" id="hp_sh">📤 Abrir Compartilhar</button>`)}
   </div>`;
  $('#hp_w').addEventListener('click',showWelcome);$('#hp_sh').addEventListener('click',shareModal);
}

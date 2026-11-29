import { entByTitle } from './state.js';
import { esc } from './util.js';


/* ============ markdown mini (com [[wikilinks]]) ============ */
export function mdInline(s,opt={}){
  s=esc(s);
  s=s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,name,alias)=>{
    const e=entByTitle(name);const label=esc((alias||name).trim());
    if(opt.link)return opt.link(e,label);
    return `<span class="wikilink${e?'':' missing'}" data-wiki="${esc(name.trim())}">${label}</span>`;});
  s=s.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  s=s.replace(/(^|[^*])\*([^*]+)\*/g,'$1<i>$2</i>');
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>');
  return s;
}
/* segredo do Mestre: %%assim%% (pode ocupar várias linhas). O Mestre vê marcado; os jogadores não veem. */
export const stripSecrets=t=>String(t||'').replace(/%%[\s\S]*?(%%|$)/g,'');
export function md(text,opt={}){
  if(!text||(opt.player&&!stripSecrets(text).trim()))return opt.player?'':'<span class="muted">Sem conteúdo ainda.</span>';
  let src=String(text);if(opt.player)src=stripSecrets(src);
  const lines=src.split(/\r?\n/);let out=[],inList=false,sec=false;
  const closeL=()=>{if(inList){out.push('</ul>');inList=false;}};
  for(let raw of lines){
    // divide a linha em pedaços dentro/fora do segredo
    const parts=raw.split('%%');let html='',lineSecret=sec;
    const one=(ln,secret)=>{if(!ln)return'';const h=mdInline(ln,opt);return secret?`<span class="secret" title="só o Mestre vê">${h}</span>`:h;};
    let pieces=[];parts.forEach((p,i)=>{if(i>0)sec=!sec;pieces.push([p,sec]);});
    const whole=pieces.map(([p])=>p).join('');
    const mk=(strip)=>{let done=false;return pieces.map(([p,s2])=>{let q=p;if(!done&&q.trim()){q=q.replace(strip,'');done=true;}return one(q,s2);}).join('');};
    let ln=whole;
    if(/^\s*[-*]\s+/.test(ln)){if(!inList){out.push('<ul>');inList=true;}out.push('<li>'+mk(/^\s*[-*]\s+/)+'</li>');continue;}
    closeL();
    if(/^###\s+/.test(ln))out.push('<h3>'+mk(/^###\s+/)+'</h3>');
    else if(/^##\s+/.test(ln))out.push('<h2>'+mk(/^##\s+/)+'</h2>');
    else if(/^#\s+/.test(ln))out.push('<h1>'+mk(/^#\s+/)+'</h1>');
    else if(ln.trim()==='')out.push(lineSecret&&sec?'':'<br>');
    else out.push('<p>'+mk(/^/)+'</p>');
  }
  closeL();return out.join('');
}

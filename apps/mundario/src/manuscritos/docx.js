import { downloadBlob, exportPlan } from './compilar.js';
import { toast } from '../util.js';

/* ---- .docx: OOXML dentro de um ZIP (store) escrito à mão, sem dependências ---- */
export function crc32(bytes){let t=crc32.t;if(!t){t=crc32.t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}}let crc=-1;for(let i=0;i<bytes.length;i++)crc=(crc>>>8)^t[(crc^bytes[i])&0xFF];return(crc^-1)>>>0;}
export function zipStore(files){
  const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255];
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  for(const f of files){
    const name=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
    const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(sz),...u32(sz),...u16(name.length),...u16(0)]);
    parts.push(lh,name,f.data);
    central.push({name,crc,sz,off});off+=lh.length+name.length+sz;
  }
  const cdStart=off,cd=[];let cdSize=0;
  for(const c of central){
    const h=new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(c.crc),...u32(c.sz),...u32(c.sz),...u16(c.name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(c.off)]);
    cd.push(h,c.name);cdSize+=h.length+c.name.length;
  }
  const eocd=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(central.length),...u16(central.length),...u32(cdSize),...u32(cdStart),...u16(0)]);
  return new Blob([...parts,...cd,eocd]);
}
export const xmlEsc=s=>(s||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export function docxPara(text,o){o=o||{};
  const pPr=(o.center||o.breakBefore)?`<w:pPr>${o.breakBefore?'<w:pageBreakBefore/>':''}${o.center?'<w:jc w:val="center"/>':''}</w:pPr>`:'';
  const rPr=(o.bold||o.size)?`<w:rPr>${o.bold?'<w:b/>':''}${o.size?`<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/>`:''}</w:rPr>`:'';
  return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${xmlEsc(text)}</w:t></w:r></w:p>`;
}
export function exportDocx(ms,only){
  const p=exportPlan(ms,only);
  let body=docxPara(p.title,{bold:true,size:40,center:true});
  if(p.titlePage&&p.author)body+=docxPara('por '+p.author,{center:true,size:26});
  p.sections.forEach((x,i)=>{
    if(x.h)body+=docxPara(x.h,{bold:true,size:30,breakBefore:i>0||p.titlePage});
    x.scenes.filter(s=>(s.body||'').trim()).forEach((s,j)=>{
      if(j>0&&p.sep){body+=docxPara(p.sep,{center:true});body+=docxPara('');}
      (s.body||'').trim().split(/\r?\n/).forEach(l=>body+=docxPara(l));body+=docxPara('');});
  });
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`;
  const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const enc=new TextEncoder();
  const zip=zipStore([{name:'[Content_Types].xml',data:enc.encode(ct)},{name:'_rels/.rels',data:enc.encode(rels)},{name:'word/document.xml',data:enc.encode(doc)}]);
  downloadBlob(new Blob([zip],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),p.file+'.docx');toast('Exportado (.docx).');
}

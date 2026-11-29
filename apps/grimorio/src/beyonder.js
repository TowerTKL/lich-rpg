// Ajudantes da ficha do Beyonder: método de atuação da Sequência atual e a próxima poção.
const camOf=(C,b)=>(C||[]).find(c=>c.n===b.cam);
export const actOf=(C,b)=>{const c=camOf(C,b);return c?c.s.find(s=>String(s.n)===String(b.seq))||null:null;};
export const nextSeqOf=(C,b)=>{const c=camOf(C,b);return c&&b.seq>0?c.s.find(s=>String(s.n)===String(b.seq-1))||null:null;};
/* "Principais: a, b. Suplementares: c, d." → ['a','b','c','d'] */
export function ingredientsOf(seq){
  if(!seq||!seq.f)return[];
  return seq.f.replace(/\(.*?\)\s*$/,'').split(/(?:Principais|Principal|Suplementares|Suplementar|Auxiliares)\s*:/i).flatMap(p=>p.split(/[,;]|\s+e\s+(?=[a-záéíóúâêôãõç0-9])/i)).map(x=>x.replace(/^[\s.]+|[\s.]+$/g,'')).filter(x=>x.length>2);
}

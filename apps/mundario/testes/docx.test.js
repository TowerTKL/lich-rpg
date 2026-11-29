// O .docx é um ZIP escrito à mão. Aqui o ZIP é lido de volta, byte a byte, como o Word leria.
import { describe, it, expect } from 'vitest';
import { crc32, zipStore, docxPara, xmlEsc } from '../src/manuscritos/docx.js';

const enc = new TextEncoder(), dec = new TextDecoder();

// lê um ZIP "store" (sem compressão) pelo diretório central
function lerZip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const fim = buf.byteLength - 22;
  expect(v.getUint32(fim, true)).toBe(0x06054b50);
  const total = v.getUint16(fim + 10, true), inicioCD = v.getUint32(fim + 16, true);
  const arquivos = {};
  let p = inicioCD;
  for (let i = 0; i < total; i++) {
    expect(v.getUint32(p, true)).toBe(0x02014b50);
    const crc = v.getUint32(p + 16, true), tam = v.getUint32(p + 20, true);
    const nLen = v.getUint16(p + 28, true), off = v.getUint32(p + 42, true);
    const nome = dec.decode(buf.subarray(p + 46, p + 46 + nLen));
    expect(v.getUint32(off, true)).toBe(0x04034b50);
    const ini = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const dados = buf.subarray(ini, ini + tam);
    expect(crc32(dados)).toBe(crc);
    arquivos[nome] = dec.decode(dados);
    p += 46 + nLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return arquivos;
}

describe('.docx', () => {
  it('CRC32 confere com o valor de referência', () => expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926));
  it('ZIP volta com os mesmos arquivos e o mesmo conteúdo, acentos inclusos', async () => {
    const files = { '[Content_Types].xml': '<Types/>', '_rels/.rels': '<Relationships/>', 'word/document.xml': '<w:document>Véu, ação</w:document>' };
    const blob = zipStore(Object.entries(files).map(([name, s]) => ({ name, data: enc.encode(s) })));
    expect(lerZip(new Uint8Array(await blob.arrayBuffer()))).toEqual(files);
  });
  it('parágrafo escapa < > & e liga negrito, tamanho, centro e quebra de página', () => {
    expect(xmlEsc('5 < 7 & 8 > 2')).toBe('5 &lt; 7 &amp; 8 &gt; 2');
    const p = docxPara('Capítulo 2', { bold: true, size: 30, center: true, breakBefore: true });
    expect(p).toContain('<w:pageBreakBefore/>');
    expect(p).toContain('<w:jc w:val="center"/>');
    expect(p).toContain('<w:b/>');
    expect(p).toContain('<w:sz w:val="30"/>');
    expect(p).toContain('>Capítulo 2</w:t>');
  });
});

// ZIP mínimo, sem compressão (STORE), para os arquivos que o app gera (MVR). Só contas: roda no navegador e no Node.
// Formato PKWARE (APPNOTE 6.3.3): cabeçalho local + dados de cada arquivo, diretório central e o fim do diretório.
// Nomes em UTF-8 (bit 11 do flag). O leitor abre só o que este escritor grava (STORE, sem ZIP64) e confere o CRC.

var TABELA = null;
function tabela() {
  if (TABELA) return TABELA;
  TABELA = new Uint32Array(256);
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    TABELA[n] = c >>> 0;
  }
  return TABELA;
}

export function crc32(bytes) {
  var t = tabela(), c = 0xFFFFFFFF;
  for (var i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function bytesDe(d) { return typeof d === "string" ? new TextEncoder().encode(d) : d instanceof Uint8Array ? d : new Uint8Array(d); }

// data e hora no formato do DOS (resolução de 2 s, a partir de 1980)
function dos(data) {
  var d = data instanceof Date && !isNaN(data) ? data : new Date(1980, 0, 1);
  var ano = Math.min(2107, Math.max(1980, d.getFullYear()));
  return {
    hora: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    dia: ((ano - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  };
}

// arquivos = [{ nome, dados: string | Uint8Array }] → Uint8Array do .zip
export function criarZip(arquivos, data) {
  var t = dos(data), enc = new TextEncoder(), partes = [], central = [], pos = 0;
  arquivos.forEach(function (a) {
    var nome = enc.encode(a.nome), dados = bytesDe(a.dados), crc = crc32(dados);
    var h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, t.hora, true); h.setUint16(12, t.dia, true); h.setUint32(14, crc, true);
    h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true); h.setUint16(26, nome.length, true); h.setUint16(28, 0, true);
    var c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, t.hora, true); c.setUint16(14, t.dia, true); c.setUint32(16, crc, true);
    c.setUint32(20, dados.length, true); c.setUint32(24, dados.length, true); c.setUint16(28, nome.length, true);
    c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true); c.setUint32(38, 0, true);
    c.setUint32(42, pos, true);
    partes.push(new Uint8Array(h.buffer), nome, dados);
    central.push(new Uint8Array(c.buffer), nome);
    pos += 30 + nome.length + dados.length;
  });
  var tamCentral = central.reduce(function (s, p) { return s + p.length; }, 0);
  var fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true);
  var todas = partes.concat(central, [new Uint8Array(fim.buffer)]);
  var out = new Uint8Array(pos + tamCentral + 22), o = 0;
  todas.forEach(function (p) { out.set(p, o); o += p.length; });
  return out;
}

// lê o .zip pelo diretório central → [{ nome, dados: Uint8Array, crcOk }] (só STORE)
export function lerZip(bytes) {
  bytes = bytesDe(bytes);
  var v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), dec = new TextDecoder(), e = -1;
  for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("não é um arquivo ZIP");
  var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), out = [];
  for (var k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("diretório central quebrado");
    var metodo = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), tam = v.getUint32(p + 20, true);
    var ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
    var nome = dec.decode(bytes.subarray(p + 46, p + 46 + ln));
    if (metodo !== 0) throw new Error("compressão não suportada em " + nome);
    var ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), dados = bytes.subarray(ini, ini + tam);
    out.push({ nome: nome, dados: dados, crcOk: crc32(dados) === crc });
    p += 46 + ln + lx + lc;
  }
  return out;
}

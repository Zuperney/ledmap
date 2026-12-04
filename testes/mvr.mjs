// Exportar MVR (node testes/mvr.mjs): ZIP, geometria 3DS, eixos e matriz de cada painel, e a cena.
import { crc32, criarZip, lerZip } from "../src/modules/zip.js";
import { paraMvr, uuidDe, painelMvr, caixasDoPainel, criar3ds, cenaMvr, arquivoMvr, MAX_CAIXAS_OBJ } from "../src/modules/mvr.js";
import { noMundo, PROF } from "../src/modules/espaco.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("MVR");
const perto = (a, c, e = 1e-6) => a.length === c.length && a.every((v, i) => Math.abs(v - c[i]) < e);

// ZIP
b.igual(crc32(new TextEncoder().encode("123456789")), 0xCBF43926, "CRC-32 do valor de conferência");
const z = lerZip(criarZip([{ nome: "a.txt", dados: "olá" }, { nome: "b.bin", dados: new Uint8Array([0, 1, 2, 255]) }], new Date(2026, 11, 3, 10, 20, 30)));
b.igual(z.map(f => [f.nome, f.crcOk, f.dados.length]), [["a.txt", true, 4], ["b.bin", true, 4]], "ZIP sem compressão: grava e lê de volta, CRC certo");
b.igual(new TextDecoder().decode(z[0].dados), "olá", "conteúdo em UTF-8");

// UUID estável
const u1 = uuidDe("proj|s1|painel|1");
b.ok(/^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/.test(u1), "UUID no formato 8-4-4-4-12, versão 4");
b.igual([uuidDe("proj|s1|painel|1") === u1, uuidDe("proj|s1|painel|2") === u1], [true, false], "o mesmo texto dá o mesmo UUID; outro texto, outro");

// eixos: X direita, Y para o fundo (o público em −Y), Z para cima
b.igual(paraMvr([1, 2, 3]), [1, -3, 2], "do palco do app para o MVR");

// painel sem giro, recuado 0,5 m, a 1 m do chão
const q = { cols: 8, rows: 4, mw: 0.5, mh: 0.5, fora: {} };
const t0 = { id: "1", name: "LED central", mx: -2, my: 1, w: 4, h: 2, z: 0.5, rx: 0, ry: 0, rz: 0, pv: "b" };
const p0 = painelMvr(t0, q);
b.igual([p0.u, p0.v, p0.w, p0.o], [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-2000, 500, 1000]], "sem giro: matriz identidade, origem no canto de baixo à esquerda da face, em mm");

// com giro: a matriz leva qualquer ponto do painel ao mesmo lugar que o app calcula
function confere(t, msg) {
  const p = painelMvr(t, q);
  const det = p.u[0] * (p.v[1] * p.w[2] - p.v[2] * p.w[1]) - p.u[1] * (p.v[0] * p.w[2] - p.v[2] * p.w[0]) + p.u[2] * (p.v[0] * p.w[1] - p.v[1] * p.w[0]);
  b.ok(Math.abs(det - 1) < 1e-5, msg + ": giro sem espelho (determinante 1)");
  const pts = [[0, 0, 0], [4000, 0, 2000], [1500, PROF * 1000, 500]];
  b.ok(pts.every(([x, y, zz]) => {
    const mvr = [0, 1, 2].map(k => p.o[k] + x * p.u[k] + y * p.v[k] + zz * p.w[k]);
    const app = paraMvr(noMundo(t, [t.mx + x / 1000, t.my + zz / 1000, -(t.z || 0) - y / 1000])).map(v => v * 1000);
    return perto(mvr, app, 0.01);
  }), msg + ": cantos e um ponto de trás no mesmo lugar");
}
confere(Object.assign({}, t0, { ry: 90 }), "lateral aberta 90°");
confere(Object.assign({}, t0, { rx: 15, ry: -30, rz: 10, pv: "c" }), "giro nos três eixos, pivô no centro");
const lat = painelMvr(Object.assign({}, t0, { ry: 90 }), q);
b.igual([lat.u, lat.v], [[0, 1, 0], [-1, 0, 0]], "aberta 90°: a largura corre para o fundo, a face olha para +X");

// gabinetes: uma caixa por gabinete que existe, a linha 0 em cima
const cx = caixasDoPainel(Object.assign({}, p0, { fora: { "0:0": 1, "7:3": 1 } }));
b.igual(cx.length, 30, "8 × 4 menos 2 recortes");
b.igual(cx[0], [500, 0, 1500, 1000, PROF * 1000, 2000], "primeira caixa: coluna 1 da linha de cima (a 0 está recortada)");

// 3DS
function blocos(buf, ini, fim, out) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (let p = ini; p < fim;) {
    const id = v.getUint16(p, true), len = v.getUint32(p + 2, true);
    out.push({ id, p, len });
    let filho = p + 6;
    if (id === 0x4000) { while (buf[filho]) filho++; filho++; }
    if ([0x4D4D, 0x3D3D, 0x4000, 0x4100].includes(id)) blocos(buf, filho, p + len, out);
    p += len;
  }
  return out;
}
const d3 = criar3ds("p1", cx);
const bl = blocos(d3, 0, d3.length, []);
b.igual([bl[0].id, bl[0].len], [0x4D4D, d3.length], "3DS: bloco principal com o tamanho do arquivo");
const vt = bl.find(x => x.id === 0x4110), fc = bl.find(x => x.id === 0x4120), dv = new DataView(d3.buffer);
b.igual([dv.getUint16(vt.p + 6, true), dv.getUint16(fc.p + 6, true)], [240, 360], "8 vértices e 12 faces por caixa");
b.igual([dv.getFloat32(vt.p + 8 + 12, true), dv.getFloat32(vt.p + 8 + 20, true)], [1000, 1500], "vértices em mm");
const grande = criar3ds("p9", Array.from({ length: MAX_CAIXAS_OBJ + 3 }, (_, i) => [i * 500, 0, 0, i * 500 + 500, 90, 500]));
b.igual(blocos(grande, 0, grande.length, []).filter(x => x.id === 0x4000).length, 2, "acima de 5000 caixas: dois objetos (limite de 65535 faces do 3DS)");

// cena
const cena = cenaMvr({ projeto: "Festival", palcoId: "s1", palco: "Palco <Principal> & Co", versao: "0.9.0", paineis: [p0, painelMvr(Object.assign({}, t0, { id: "2", name: "", ry: 90 }), q)] });
b.ok(cena.xml.includes('<GeneralSceneDescription verMajor="1" verMinor="6" provider="Led Map" providerVersion="0.9.0">'), "cabeçalho MVR 1.6");
b.ok(cena.xml.includes('name="Palco &lt;Principal&gt; &amp; Co"'), "nome do palco escapado no XML");
b.igual((cena.xml.match(/<VideoScreen /g) || []).length, 2, "um VideoScreen por painel");
b.ok(cena.xml.includes("<Matrix>{1.000000,0.000000,0.000000}{0.000000,1.000000,0.000000}{0.000000,0.000000,1.000000}{-2000.000,500.000,1000.000}</Matrix>"), "matriz no formato {u}{v}{w}{o}");
b.ok(/<Geometries><Geometry3D fileName="painel-1\.3ds"\/><\/Geometries>\s*<FixtureID>1<\/FixtureID>\s*<FixtureIDNumeric>1<\/FixtureIDNumeric>/.test(cena.xml), "Geometries, FixtureID e FixtureIDNumeric na ordem da especificação");
b.ok(cena.xml.includes('name="Painel 2"'), "painel sem nome: Painel <id>");
const ids = cenaMvr({ paineis: [Object.assign({}, p0, { id: "a" }), Object.assign({}, p0, { id: "A" })] });
b.igual(ids.arquivos.map(f => f.nome), ["GeneralSceneDescription.xml", "painel-a.3ds", "painel-A-2.3ds"], "nomes de arquivo que não diferem só nas maiúsculas");
b.ok(ids.xml.includes("<FixtureIDNumeric>2</FixtureIDNumeric>"), "id que não é número: FixtureIDNumeric pela ordem");

const mvr = lerZip(arquivoMvr({ projeto: "Festival", palcoId: "s1", palco: "Igloo", versao: "0.9.0", paineis: [p0] }));
b.igual([mvr.map(f => f.nome), mvr.every(f => f.crcOk)], [["GeneralSceneDescription.xml", "painel-1.3ds"], true], ".mvr: a cena e a geometria na raiz do ZIP");

b.fim();

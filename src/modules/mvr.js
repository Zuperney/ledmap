// Exportar a cena em MVR (My Virtual Rig, DIN SPEC 15801, versão 1.6), o formato aberto que o Vectorworks, o grandMA3
// e outros programas de luz e vídeo abrem. Só contas, sem DOM: roda no navegador e no Node.
//
// O .mvr é um ZIP com GeneralSceneDescription.xml na raiz e os arquivos de geometria ao lado (sem pastas). Cada painel
// vira um VideoScreen com a própria geometria em 3DS, o único formato que o MVR define com unidade (1 unidade = 1 mm;
// para glTF a especificação não diz unidade nem eixo). A geometria é uma caixa por gabinete que existe (os recortes
// ficam de fora), com a espessura desenhada do 3D (PROF), e não a do gabinete real.
//
// Eixos: no app, X para a direita, Y para cima e Z para o público, em metros (espaco.js). No MVR, destro com Z para cima
// e 1 unidade = 1 mm: X para a direita, Y para o fundo do palco (o público fica em −Y) e Z para cima.
// Matriz {u}{v}{w}{o}: u, v e w são os eixos X, Y e Z da peça escritos no espaço da cena, e o é a origem dela em mm.
import { PROF, matriz, aplicar, noMundo } from "./espaco.js";
import { criarZip } from "./zip.js";

export const VERSAO_MVR = [1, 6];
export const MAX_CAIXAS_OBJ = 5000; // 3DS: até 65535 vértices e 65535 faces por objeto; a caixa tem 8 e 12

// do palco do app para o MVR (sem a escala)
export function paraMvr(v) { return [v[0], -v[2], v[1]]; }

function limpo(v, casas) { var p = Math.pow(10, casas), r = Math.round(v * p) / p; return r === 0 ? 0 : r; }

// UUID estável (o mesmo texto dá o mesmo UUID): exportar de novo atualiza as mesmas peças no programa que importa
function fnv(s, semente) {
  var h = (0x811c9dc5 ^ semente) >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
export function uuidDe(texto) {
  var hex = [1, 2, 3, 4].map(function (k) { return ("0000000" + fnv(String(texto), k * 0x9e3779b1).toString(16)).slice(-8); }).join("");
  var v = "89ab"[parseInt(hex[16], 16) & 3];
  return (hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-4" + hex.slice(13, 16) + "-" + v + hex.slice(17, 20) + "-" + hex.slice(20, 32)).toUpperCase();
}

// um painel (tile) e a grade dele (res) → o que a cena precisa, já nos eixos do MVR
export function painelMvr(t, q) {
  var M = matriz(t), o = noMundo(t, [t.mx, t.my, -(t.z || 0)], M);
  function eixo(v) { return paraMvr(aplicar(M, v)).map(function (x) { return limpo(x, 6); }); }
  return {
    id: String(t.id), nome: t.name || "Painel " + t.id,
    cols: q.cols, rows: q.rows, mw: q.mw, mh: q.mh, fora: q.fora || {},
    u: eixo([1, 0, 0]),   // largura do painel
    v: eixo([0, 0, -1]),  // espessura, da face de LED para trás
    w: eixo([0, 1, 0]),   // altura
    o: paraMvr(o).map(function (x) { return limpo(x * 1000, 3); })
  };
}

// caixas dos gabinetes no espaço do painel, em mm: x na largura, y na espessura (0 = face de LED), z na altura
export function caixasDoPainel(p) {
  var out = [], mw = p.mw * 1000, mh = p.mh * 1000, pr = PROF * 1000;
  for (var r = 0; r < p.rows; r++) for (var c = 0; c < p.cols; c++) {
    if (p.fora[c + ":" + r]) continue;
    var z0 = (p.rows - 1 - r) * mh; // a linha 0 é a de cima
    out.push([limpo(c * mw, 3), 0, limpo(z0, 3), limpo((c + 1) * mw, 3), pr, limpo(z0 + mh, 3)]);
  }
  return out;
}

// ---- 3DS: blocos (id u16, tamanho u32 com o cabeçalho) ----
function bloco(id, partes) {
  var n = partes.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(6 + n), v = new DataView(out.buffer);
  v.setUint16(0, id, true); v.setUint32(2, 6 + n, true);
  var o = 6;
  partes.forEach(function (p) { out.set(p, o); o += p.length; });
  return out;
}
function u32(n) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; }
function texto0(s) { var b = new Uint8Array(s.length + 1); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0x7f; return b; }

// faces de uma caixa (vértices 0..7), de fora no sentido anti-horário; a diagonal de cada quadrado fica invisível
var QUADS = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [1, 2, 6, 5]];
function malha(nome, caixas) {
  var nv = caixas.length * 8, nf = caixas.length * 12;
  var vb = new Uint8Array(2 + nv * 12), vv = new DataView(vb.buffer), fb = new Uint8Array(2 + nf * 8), fv = new DataView(fb.buffer);
  vv.setUint16(0, nv, true); fv.setUint16(0, nf, true);
  var pv = 2, pf = 2;
  caixas.forEach(function (b, k) {
    var x = [b[0], b[3]], y = [b[1], b[4]], z = [b[2], b[5]];
    [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]].forEach(function (c) {
      vv.setFloat32(pv, x[c[0]], true); vv.setFloat32(pv + 4, y[c[1]], true); vv.setFloat32(pv + 8, z[c[2]], true); pv += 12;
    });
    var base = k * 8;
    QUADS.forEach(function (q) {
      [[q[0], q[1], q[2], 6], [q[0], q[2], q[3], 3]].forEach(function (f) {
        fv.setUint16(pf, base + f[0], true); fv.setUint16(pf + 2, base + f[1], true); fv.setUint16(pf + 4, base + f[2], true); fv.setUint16(pf + 6, f[3], true); pf += 8;
      });
    });
  });
  var eixos = new Uint8Array(48), ev = new DataView(eixos.buffer);
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0].forEach(function (n, i) { ev.setFloat32(i * 4, n, true); });
  return bloco(0x4000, [texto0(nome), bloco(0x4100, [bloco(0x4110, [vb]), bloco(0x4120, [fb]), bloco(0x4160, [eixos])])]);
}

// caixas (mm) → arquivo .3ds; acima do limite do formato, a malha se divide em mais de um objeto
export function criar3ds(nome, caixas) {
  var objs = [];
  for (var i = 0; i < caixas.length; i += MAX_CAIXAS_OBJ) {
    var parte = caixas.slice(i, i + MAX_CAIXAS_OBJ), n = (nome + (i ? "_" + (i / MAX_CAIXAS_OBJ + 1) : "")).slice(0, 10);
    objs.push(malha(n, parte));
  }
  return bloco(0x4D4D, [bloco(0x0002, [u32(3)]), bloco(0x3D3D, [bloco(0x3D3E, [u32(3)])].concat(objs))]);
}

// ---- cena ----
function xml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function trio(v) { return "{" + v.map(function (x) { return limpo(x, 6).toFixed(6); }).join(",") + "}"; }

// nomes de arquivo só com letras, números, - e _, sem dois iguais (nem só na caixa das letras)
function nomesDeArquivo(paineis) {
  var usados = {};
  return paineis.map(function (p, i) {
    var base = "painel-" + (p.id.replace(/[^A-Za-z0-9_-]/g, "_") || String(i + 1)), n = base, k = 2;
    while (usados[n.toLowerCase()]) n = base + "-" + k++;
    usados[n.toLowerCase()] = 1;
    return n + ".3ds";
  });
}

// d = { projeto, palcoId, palco, versao, paineis: [painelMvr] } → { xml, arquivos: [{ nome, dados }] }
export function cenaMvr(d) {
  var paineis = d.paineis || [], chave = (d.projeto || "") + "|" + (d.palcoId || d.palco || "");
  var nomes = nomesDeArquivo(paineis);
  var inteiros = paineis.every(function (p) { return /^[1-9]\d{0,8}$/.test(p.id); }) && new Set(paineis.map(function (p) { return p.id; })).size === paineis.length;
  var linhas = [
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
    '<GeneralSceneDescription verMajor="' + VERSAO_MVR[0] + '" verMinor="' + VERSAO_MVR[1] + '" provider="Led Map" providerVersion="' + xml(d.versao || "") + '">',
    "  <Scene>", "    <Layers>",
    '      <Layer uuid="' + uuidDe(chave + "|camada") + '" name="' + xml(d.palco || "Palco") + '">',
    "        <ChildList>"
  ];
  var arquivos = [];
  paineis.forEach(function (p, i) {
    linhas.push(
      '          <VideoScreen uuid="' + uuidDe(chave + "|painel|" + p.id) + '" name="' + xml(p.nome) + '">',
      "            <Matrix>" + trio(p.u) + trio(p.v) + trio(p.w) + "{" + p.o.map(function (x) { return x.toFixed(3); }).join(",") + "}</Matrix>",
      '            <Geometries><Geometry3D fileName="' + nomes[i] + '"/></Geometries>',
      "            <FixtureID>" + xml(p.id) + "</FixtureID>",
      "            <FixtureIDNumeric>" + (inteiros ? Number(p.id) : i + 1) + "</FixtureIDNumeric>",
      "          </VideoScreen>"
    );
    arquivos.push({ nome: nomes[i], dados: criar3ds("p" + p.id.replace(/[^A-Za-z0-9]/g, ""), caixasDoPainel(p)) });
  });
  linhas.push("        </ChildList>", "      </Layer>", "    </Layers>", "  </Scene>", "</GeneralSceneDescription>", "");
  var x = linhas.join("\n");
  return { xml: x, arquivos: [{ nome: "GeneralSceneDescription.xml", dados: x }].concat(arquivos) };
}

// o arquivo .mvr pronto (Uint8Array)
export function arquivoMvr(d, data) { return criarZip(cenaMvr(d).arquivos, data); }

// Painéis traseiros dos processadores, montados com as peças de equip-pecas.js. Puro (SVG como texto, sem DOM), testado
// em testes/equip.mjs.
//
// - VX2000 Pro e VX400 Pro: transcritos da foto do painel traseiro (o modelo de interface enviado em 07/12/2026 e a foto da
//   ficha), conector por conector, nas coordenadas da foto.
// - Os outros VX: gerados dos números da ficha (processadores.js: portas, conectores de entrada, OPT). As posições são
//   ilustrativas, não as do aparelho; só entra o que a ficha conta (sem os conectores de controle).
// - Série H: o chassi com os slots do Montador (serie-h.js) e a frente de cada cartão (faceCartao, a mesma do Montador).
//
// Estado (opcional): { portas: { usadas, backup, reserva, total }, entradas: [{ conector, titulo }] }. As portas acendem
// por número (em uso, depois backup; a reserva fica no fim, como o app conta); cada entrada acende o primeiro conector livre
// de mesmo nome (o que fluxo.js escolheu para ela). Sem estado, tudo fica como na foto.

import { conector, grade, rotulo, faixa, contorno, colchete, baia, placa, chassi, tipoDaPeca, TAMANHO, COR } from "./equip-pecas.js";
import { layout, extensoes, cartaoH, conectorDeEntrada } from "./serie-h.js";
import { cartaoPorId } from "./processadores.js";
import { nomeEntrada } from "./entradas.js";

function C(tipo, x, y, o) { return Object.assign({ k: "c", tipo: tipo, x: x, y: y }, o || {}); }
function T(s, x, y, tam) { return { k: "t", s: s, x: x, y: y, tam: tam }; }
function G(x, y, w, h) { return { k: "g", x: x, y: y, w: w, h: h }; }
function F(s, x, y, w, h) { return { k: "f", s: s, x: x, y: y, w: w, h: h }; }
function P(d) { return { k: "p", d: d }; }
function B(x1, x2, y) { return { k: "b", x1: x1, x2: x2, y: y }; }

// ---- VX transcritos da foto ----
function vx2000pro() {
  var it = [F("OUTPUT", 65, 60, 22, 115), G(93, 63, 838, 50), G(933, 63, 19, 145), P("M65,177H802Q810,177 810,185V285"), F("CONTROL", 65, 179, 22, 106), F("INPUT", 272, 179, 20, 106)];
  for (var i = 0; i < 10; i++) {
    var x = 96 + 84 * i;
    it.push(C("rj45", x, 136, { saida: 2 * i + 1 }), T(String(2 * i + 1), x + 16, 131), C("rj45", x + 36, 136, { saida: 2 * i + 2 }), T(String(2 * i + 2), x + 52, 131));
  }
  it.push(
    C("rj45", 93, 200, { rot: "Ethernet 1 (controle e cascata)" }), T("1", 134, 216), C("rj45", 93, 235, { rot: "Ethernet 2 (controle e cascata)" }), T("2", 134, 251), T("ETHERNET", 110, 280),
    T("AUDIO", 176, 194), C("jack", 147, 200, { rot: "Áudio IN" }), T("IN", 156, 232), C("jack", 186, 200, { rot: "Áudio OUT" }), T("OUT", 195, 232),
    C("din3d", 225, 186, { rot: "3D" }), T("3D", 239, 232),
    C("usb", 160, 255, { rot: "USB (controle)" }), T("USB", 175, 281),
    T("RX G TX", 227, 250, 7), C("phoenix", 215, 254, { rot: "RS232" }), T("RS232", 227, 281),
    C("bnc", 313, 187, { rot: "Genlock IN" }), C("bnc", 371, 187, { loop: true, rot: "Genlock LOOP" }), B(337, 367, 185), T("IN- GENLOCK -LOOP", 352, 224),
    C("bnc", 420, 187, { ent: "12G-SDI" }), C("bnc", 481, 187, { loop: true, rot: "12G-SDI LOOP" }), B(444, 477, 185), T("IN- 12G-SDI -LOOP", 461, 224),
    G(510, 186, 38, 24), C("sensor", 557, 185, { rot: "Sensor de luz" }), T("LIGHT", 569, 223, 7), T("SENSOR", 569, 231, 7), G(592, 186, 198, 24), G(300, 237, 78, 22),
    C("dp", 387, 251, { ent: "DP 1.2" }), T("DP 1.2", 404, 278),
    C("hdmi", 453, 251, { ent: "HDMI 2.0" }), T("1", 471, 244), T("HDMI 2.0", 471, 278),
    C("hdmi", 512, 251, { ent: "HDMI 2.0" }), T("2", 530, 244), T("HDMI 2.0", 530, 278)
  );
  [583, 646, 700, 754].forEach(function (x, j) { it.push(C("hdmi", x, 251, { ent: "HDMI 1.3" }), T(String(j + 3), x + 18, 244), T("HDMI 1.3", x + 18, 278)); });
  it.push(
    T("OPT 1", 851, 211), T("OPT 3", 892, 211),
    C("sfp", 837, 217, { opt: 1, ent: "OPT 1/2", rot: "OPT 1: entrada, ou saída das portas 1–10" }), C("sfp", 878, 217, { opt: 3, laranja: true, rot: "OPT 3: cópia ou backup das portas 1–10" }),
    C("sfp", 837, 240, { opt: 2, ent: "OPT 1/2", rot: "OPT 2: entrada, ou saída das portas 11–20" }), C("sfp", 878, 240, { opt: 4, laranja: true, rot: "OPT 4: cópia ou backup das portas 11–20" }),
    T("OPT 2", 851, 274), T("OPT 4", 892, 274),
    C("iec", 963, 186, { rot: "Energia (IEC)" }),
    C("hdmi", 969, 249, { rot: "MONITOR (HDMI, monitoração)" }), T("MONITOR", 987, 275, 7)
  );
  return { corpo: { x: 63, y: 58, w: 965, h: 229 }, itens: it, foto: true };
}

function vx400pro() {
  var it = [
    F("CONTROL", 42, 80, 21, 108), F("INPUT", 162, 80, 22, 51), F("OUTPUT", 395, 80, 20, 53),
    P("M162,131H297V188"), P("M395,133H755Q763,133 763,141V188"),
    G(205, 86, 70, 22), G(124, 140, 38, 23), G(205, 140, 38, 23), G(583, 140, 38, 23), G(671, 140, 38, 23), G(600, 86, 310, 22), G(921, 84, 19, 56),
    C("rj45", 73, 100, { rot: "Ethernet 1 (controle e cascata)" }), T("1", 113, 117), C("rj45", 73, 135, { rot: "Ethernet 2 (controle e cascata)" }), T("2", 113, 152), T("ETHERNET", 95, 183),
    C("sensor", 133, 92, { rot: "Sensor de luz" }), T("LIGHT", 145, 126, 7), T("SENSOR", 145, 134, 7),
    C("usb", 170, 158, { rot: "USB 2.0 (firmware, logs e EDID)" }), T("USB", 185, 183),
    T("RX G TX", 262, 150, 7), C("phoenix", 250, 154, { rot: "RS232" }), T("RS232", 263, 183),
    C("bnc", 303, 92, { ent: "3G-SDI" }), C("bnc", 365, 92, { loop: true, rot: "3G-SDI LOOP" }), B(327, 361, 90), T("IN- 3G-SDI -LOOP", 344, 127),
    T("AUDIO", 343, 143), C("jack", 314, 149, { rot: "Áudio IN (3,5 mm)" }), T("IN", 323, 182), C("jack", 353, 149, { rot: "Áudio OUT (3,5 mm)" }), T("OUT", 362, 182),
    C("din3d", 431, 134, { rot: "3D (emissor de terceiros)" }), T("3D", 445, 180),
    C("hdmi", 480, 155, { ent: "HDMI 2.0" }), T("1", 498, 147), C("hdmi", 546, 155, { rot: "HDMI 2.0 LOOP" }), B(516, 546, 147), T("IN — HDMI 2.0 — LOOP", 531, 180, 7.5),
    C("hdmi", 627, 153, { ent: "HDMI 1.3" }), T("2", 645, 146), T("HDMI 1.3", 645, 180),
    C("hdmi", 715, 153, { ent: "HDMI 1.3" }), T("3", 733, 146), T("HDMI 1.3", 733, 180),
    C("sfp", 782, 148, { opt: 1, ent: "OPT 1", rot: "OPT 1: entrada, ou saída das portas 1–4" }), T("OPT 1", 795, 180),
    C("sfp", 819, 148, { opt: 2, laranja: true, rot: "OPT 2: cópia ou backup das portas 1–4 (ou loop da OPT 1)" }), T("OPT 2", 832, 180),
    C("hdmi", 861, 153, { rot: "MONITOR (HDMI 1.3, 1920×1080@60)" }), T("MONITOR", 879, 179, 7),
    C("iec", 937, 148, { rot: "Energia (100–240 V)" })
  ];
  [428, 464, 513, 549].forEach(function (x, j) { it.push(C("rj45", x, 85, { saida: j + 1 }), T(String(j + 1), x + 16, 124)); });
  return { corpo: { x: 40, y: 78, w: 965, h: 112 }, itens: it, foto: true };
}
var DA_FOTO = { vx2000pro: vx2000pro, vx400pro: vx400pro };

// ---- VX gerados da ficha ----
// peça de cada tipo de entrada (entradas.js); OPT fica na seção de fibra e o USB de mídia não entra (fica na frente em
// alguns modelos, e a ficha não diz onde)
var PECA_DO_TIPO = { hdmi: "hdmi", dp: "dp", dvi: "dvi", sdi: "bnc", vga: "vga", cvbs: "bnc", hdbaset: "rj45", ip: "rj45" };
function gerado(m) {
  var W = 965, H = 112, it = [F("OUTPUT", 2, 2, 20, 54)], i, x;
  for (i = 0; i < m.portas; i++) {
    x = 34 + Math.floor(i / 2) * 84 + (i % 2) * 36;
    it.push(C("rj45", x, 9, { saida: i + 1 }), T(String(i + 1), x + 16, 48));
  }
  var fim = 34 + (Math.ceil(m.portas / 2) - 1) * 84 + 68 + 16;
  it.push(G(fim, 9, W - 104 - fim, 27), G(W - 96, 9, 19, 60), P("M2,58H" + (W - 104)), F("INPUT", 2, 60, 20, 50));
  x = 34;
  (m.portasEntrada || []).forEach(function (c) {
    var f = PECA_DO_TIPO[c.tipo];
    if (!f) return;
    var z = TAMANHO[f], nome = c.nome.replace(/\s*\(.*\)$/, ""), lw = Math.max(z[0], nome.length * 4.6);
    for (var k = 0; k < c.qtd; k++) {
      it.push(C(f, x + (lw - z[0]) / 2, 85 - z[1] / 2, { ent: c.nome }), T(nome, x + lw / 2, 105, 7.5));
      x += lw + 18;
    }
  });
  var nopt = Number(((m.fibra || "").match(/(\d+) OPT/) || [])[1]) || 0, oe = (m.portasEntrada || []).filter(function (c) { return c.tipo === "opt"; })[0];
  x += 8;
  for (i = 1; i <= nopt; i++) {
    it.push(C("sfp", x, 76, { opt: i, ent: oe && i <= oe.qtd ? oe.nome : null, laranja: i > (oe ? oe.qtd : 1), rot: "OPT " + i + " · " + m.fibra }), T("OPT " + i, x + 13.5, 105, 7.5));
    x += 40;
  }
  it.push(C("iec", W - 66, 64, { rot: "Energia" }));
  return { corpo: { x: 0, y: 0, w: W, h: H }, itens: it, foto: false };
}

var cacheVX = {};
// Desenho de um VX do catálogo: { corpo, itens, foto (true = transcrito da foto; false = gerado da ficha) }
export function painelVX(m) {
  if (!m || m.grupo !== "vx") return null;
  return cacheVX[m.id] || (cacheVX[m.id] = (DA_FOTO[m.id] || gerado)(m));
}

// ---- estado ----
// "uso", "backup", "reserva", "livre" ou "" (sem como saber) para a porta de saída n
export function estadoPorta(portas, n) {
  if (!portas) return "";
  var u = Math.max(0, portas.usadas || 0), b = Math.max(0, portas.backup || 0), r = Math.max(0, portas.reserva || 0), tot = portas.total || 0;
  if (n <= u - b) return "uso";
  if (n <= u) return "backup";
  if (r && n > tot - r) return "reserva";
  return u > 0 ? "livre" : "";
}
var NOME_ESTADO = { uso: " · em uso", backup: " · backup", reserva: " · reserva", livre: " · livre" };
function filaDeEntradas(l) {
  var f = {};
  (l || []).forEach(function (e) { if (e && e.conector) (f[e.conector] = f[e.conector] || []).push(e.titulo || e.conector); });
  return f;
}

// Estado de um processador resolvido: uso = a linha dele em usoDosProcessadores (ou nada); fx = fluxoDasEntradas(r).
export function estadoDoProcessador(r, uso, fx) {
  if (!r) return {};
  var est = { portas: { usadas: uso ? uso.usadas : 0, backup: uso ? uso.backup : 0, reserva: r.reserva || 0, total: r.portas }, entradas: [] };
  (r.entradas || []).forEach(function (e) {
    var x = fx && fx.porEntrada && fx.porEntrada[e.id];
    if (x && x.conector) est.entradas.push({ conector: x.conector, titulo: nomeEntrada(e) });
  });
  return est;
}

// SVG de um painel (painelVX), com o estado
export function desenharPainel(def, estado, nome) {
  estado = estado || {};
  var fila = filaDeEntradas(estado.entradas), s = "";
  def.itens.forEach(function (it) {
    if (it.k === "c") {
      var o = { loop: it.loop, laranja: it.laranja, titulo: it.rot || it.ent || "" };
      if (it.saida) { o.estado = estadoPorta(estado.portas, it.saida); o.titulo = "Porta " + it.saida + (NOME_ESTADO[o.estado] || ""); }
      else if (it.ent && fila[it.ent] && fila[it.ent].length) { o.estado = "ligado"; o.titulo = it.ent + ": " + fila[it.ent].shift(); }
      s += conector(it.tipo, it.x, it.y, o);
    } else if (it.k === "t") s += rotulo(it.s, it.x, it.y, { tam: it.tam });
    else if (it.k === "g") s += grade(it.x, it.y, it.w, it.h);
    else if (it.k === "f") s += faixa(it.s, it.x, it.y, it.w, it.h);
    else if (it.k === "p") s += contorno(it.d);
    else if (it.k === "b") s += colchete(it.x1, it.x2, it.y);
  });
  return chassi(s, def.corpo, { rotulo: nome ? "Painel traseiro do " + nome : "Painel traseiro" });
}

// ---- cartões da série H ----
var COR_TIPO = { entrada: "#378add", audio: "#7f77dd", io_auxiliar: "#888780", saida_led: "#1d9e75", saida_video: "#d85a30", preview: "#ba7517" };
var DIRECAO = { copia: "cópia", backup: "backup", loop: "loop", bidirecional: "bidirecional", saida: "saída" };
export function alturaFace(d) { return d && d.u === 2 ? 102 : 48; }

// Frente de um cartão (d = CARTOES_H), 260 de largura × alturaFace(d), sem o <svg> em volta. O alto (14) fica livre para
// o nome. op = { estado(p, i) → { estado, titulo } do i-ésimo conector do grupo p; semFundo }
export function faceCartao(d, op) {
  op = op || {};
  var est = op.estado || function (p) { return { titulo: p.r }; }, W = 260, s = placa(W, alturaFace(d), COR_TIPO[d.t], op.semFundo);
  if (d.u === 2) {
    var rj = d.p.filter(function (p) { return p.f === "rj45"; })[0], ops = d.p.filter(function (p) { return tipoDaPeca(p.f) === "sfp"; });
    var porLinha = Math.ceil(rj.q / 2), livre = W - 22 - (ops.length ? 52 : 0), k = Math.min(0.75, (livre - 6) / (porLinha * 36 - 4)), x0 = 14, meio = 6;
    for (var r = 0; r < 2; r++) for (var i = 0; i < porLinha && r * porLinha + i < rj.q; i++) {
      var n = r * porLinha + i;
      s += conector("rj45", x0 + i * 36 * k + (i >= porLinha / 2 ? meio : 0), 22 + r * (27 * k + 8), Object.assign({ escala: k }, est(rj, n)));
    }
    s += rotulo(rj.r, x0 + (porLinha * 36 * k + meio) / 2, 84, { tam: 9 });
    ops.forEach(function (p, j) { s += conector("sfp", W - 44, 20 + j * 36, est(p, 0)) + rotulo(p.r, W - 30.5, 20 + j * 36 + 30, { tam: 8 }); });
    return s;
  }
  var gs = d.p.map(function (p) {
    var t = tipoDaPeca(p.f), z = TAMANHO[t], qn = Math.min(p.q, 8), cw = qn * (z[0] + 5) - 5, lb = p.r.replace(/^(\D+?)\s*1[–-]\d+$/, "$1");
    return { p: p, t: t, z: z, qn: qn, cw: cw, lb: lb, gw: Math.max(cw, lb.length * 4.6) };
  });
  var tot = gs.reduce(function (a, g) { return a + g.gw; }, 0) + (gs.length - 1) * 14, kk = Math.min(0.8, (W - 24) / tot), x = 14;
  gs.forEach(function (g) {
    var sx = (g.gw - g.cw) / 2, inner = "";
    for (var i = 0; i < g.qn; i++) inner += conector(g.t, sx + i * (g.z[0] + 5), 22 - g.z[1] / 2, est(g.p, i));
    inner += rotulo(g.lb, g.gw / 2, 43, { tam: 9.5 });
    s += '<g transform="translate(' + Math.round(x * 100) / 100 + "," + Math.round((27 - 22 * kk) * 100) / 100 + ") scale(" + Math.round(kk * 1000) / 1000 + ')">' + inner + "</g>";
    x += (g.gw + 14) * kk;
  });
  return s;
}
// A frente num <svg> próprio (Montador: biblioteca, slots e o cartão arrastado)
export function faceCartaoSVG(d, op) {
  var a = alturaFace(d), pe = op && op.vertical, face = faceCartao(d, Object.assign({ semFundo: true }, op));
  return '<svg class="mh-fp" viewBox="0 0 ' + (pe ? a + " 260" : "260 " + a) + '" preserveAspectRatio="' + (pe ? "none" : "xMidYMid meet") + '" role="img" aria-label="' + String(d.n).replace(/"/g, "&quot;") + '">' +
    (pe ? '<g transform="translate(' + a + ',0) rotate(90)">' + face + "</g>" : face) + "</svg>";
}

// estado de cada conector de um cartão no chassi: portas de saída LED numeradas pela ordem dos cartões (base = portas dos
// cartões de antes), entradas acesas pela fila do fluxo (nome "HDMI 2.0 · I-1")
function estadoNoChassi(d, rot, base, estado, fila) {
  return function (p, i) {
    if (p.s === "led_saida" && p.d === "saida") {
      var por = d.led === "H_4xfiber" ? 8 : 1, n = base + i * por + 1, e = estadoPorta(estado.portas, n);
      return { estado: e, titulo: (por > 1 ? "OPT " + (i + 1) + " · portas " + n + "–" + (n + por - 1) : "Porta " + n) + (NOME_ESTADO[e] || "") };
    }
    var c = p.d === "entrada" && conectorDeEntrada(d, p, rot);
    if (c) {
      var f = fila[c.nome];
      return f && f.length ? { estado: "ligado", titulo: c.nome + ": " + f.shift() } : { titulo: c.nome };
    }
    return { titulo: p.r + (DIRECAO[p.d] && p.d !== "saida" ? " · " + DIRECAO[p.d] : "") };
  };
}

// LINHA: altura de um slot com cartão de 1 slot; VAZIA: slot vazio, mais baixo para o chassi caber na janela
var FW = 232, KF = FW / 260, FAIXA_W = 18, ROT_W = 36, COL_W = FAIXA_W + 6 + ROT_W + 4 + FW + 8, LINHA = 48 * KF + 5, VAZIA = 22, COL_MIN = 64;
// slots mostrados de um grupo sem desenho físico: até o último ocupado (pelo menos um)
function visiveis(lista, slots) {
  var ult = 0;
  lista.forEach(function (s, i) { if (slots[s.id]) ult = i + 1; });
  return lista.slice(0, Math.max(1, ult));
}

// chassi de slots em pé (H9): a frente de cada cartão girada 90°; a RJ45 toma a largura de dois slots
var VK = 0.8, VS = 48 * VK + 2;
function painelVertical(m, L, slots, estado, ext, fila, base) {
  var s = "", x = 10, y = 24, alt = 260 * VK, larg = 0;
  L.grupos.forEach(function (g, fila_) {
  if (fila_) y += alt + 24;
  x = 10;
  g[1].forEach(function (sl) {
    if (ext[sl.id]) return;
    var d = cartaoH(slots[sl.id]), w = (d && d.u === 2 ? 2 : 1) * VS - 2;
    s += rotulo(sl.rot, x + w / 2, y - 6, { tam: 9, peso: 600 }) + baia(x, y, w, alt, !d);
    if (d) s += '<g transform="translate(' + Math.round((x + w) * 100) / 100 + "," + y + ") rotate(90) scale(" + VK + "," + Math.round(w / alturaFace(d) * 1000) / 1000 + ')">' +
      faceCartao(d, { semFundo: true, estado: estadoNoChassi(d, sl.rot, base[sl.id] || 0, estado, fila) }) + "</g>";
    x += w + 2;
  });
  larg = Math.max(larg, x);
  });
  return chassi(s, { x: 0, y: 0, w: larg + 8, h: y + alt + 10 }, { rotulo: "Painel traseiro do " + m.modelo, classe: "eq-svg eq-h" });
}

// SVG do chassi da série H com os cartões (slots = { "I-1": id do cartão, ... }) e o estado
export function painelH(m, slots, estado) {
  var L = layout(m);
  if (!L) return "";
  slots = slots || {}; estado = estado || {};
  var ext = extensoes(m, slots), fila = filaDeEntradas(estado.entradas), base = {}, acc = 0;
  L.slots.forEach(function (s) { var d = cartaoH(slots[s.id]), c = d && d.led && cartaoPorId(d.led); if (c) { base[s.id] = acc; acc += c.portas; } });
  if (L.vertical) return painelVertical(m, L, slots, estado, ext, fila, base);
  var s = "", y0 = 10, colX = 10, alt = 0;
  L.grupos.forEach(function (g) {
    var vis = L.fisico ? g[1] : visiveis(g[1], slots), y = y0, col = "", lx = colX + FAIXA_W + 6, bx = lx + ROT_W + 4;
    vis.forEach(function (sl) {
      var d = cartaoH(slots[sl.id]), alto = !L.fisico && d && d.u === 2, h = alto ? 102 * KF + 5 : d || ext[sl.id] ? LINHA : VAZIA, meio = y + h / 2 + 3;
      if (ext[sl.id]) { y += h; return; } // a RJ45 do slot de baixo cobre este
      col += rotulo(sl.rot, lx + ROT_W, meio, { ancora: "end", tam: 9, peso: 600 });
      if (!d) col += baia(bx, y + 1, FW, h - 4, true) + rotulo(sl.k === "ext" ? "extensão" : sl.k === "pv" ? "preview" : "vazio", bx + FW / 2, meio, { cor: COR.fraco, tam: 8 });
      else {
        var cobre = L.fisico && d.u === 2 && sl.par, fy = cobre ? y - LINHA + 1 : y + 1, fh = cobre ? 2 * LINHA - 4 : h - 4;
        col += baia(bx, fy, FW, fh, false) + '<g transform="translate(' + Math.round(bx * 100) / 100 + "," + Math.round(fy * 100) / 100 + ") scale(" + Math.round(KF * 1000) / 1000 + ')">' +
          faceCartao(d, { semFundo: true, estado: estadoNoChassi(d, sl.rot, base[sl.id] || 0, estado, fila) }) + "</g>" + rotulo(d.n, bx + 10, fy + 10, { ancora: "start", tam: 8, cor: COR.fraco });
      }
      y += h;
    });
    var livres = g[1].length - vis.length;
    if (livres > 0) { col += rotulo("+ " + livres + (livres === 1 ? " slot livre" : " slots livres"), bx, y + 10, { ancora: "start", cor: COR.fraco, tam: 8 }); y += 14; }
    y = Math.max(y, y0 + COL_MIN); // a faixa precisa caber o nome da seção
    s += faixa(g[0].toUpperCase(), colX, y0, FAIXA_W, y - y0) + col;
    alt = Math.max(alt, y - y0);
    colX += COL_W + 10;
  });
  return chassi(s, { x: 0, y: 0, w: colX, h: alt + 2 * y0 }, { rotulo: "Painel traseiro do " + m.modelo, classe: "eq-svg eq-h" });
}

// O painel de um modelo do catálogo (slots: os cartões, na série H): { svg, tipo: "foto" | "gerado" | "h" }; null fora do
// catálogo
export function painelDoModelo(m, slots, estado) {
  if (!m) return null;
  if (m.grupo === "h") return { svg: painelH(m, slots || {}, estado), tipo: "h" };
  var def = painelVX(m);
  return def ? { svg: desenharPainel(def, estado, m.modelo), tipo: def.foto ? "foto" : "gerado" } : null;
}
// O painel de um processador resolvido (processadores.js resolver)
export function painelDoProcessador(r, estado) { return r && r.modelo ? painelDoModelo(r.modelo, r.slots, estado) : null; }

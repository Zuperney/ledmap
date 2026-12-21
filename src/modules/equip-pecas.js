// Peças do painel traseiro dos equipamentos, em SVG como texto (sem DOM): conectores, grade de ventilação, faixas de
// seção com o nome na vertical, rótulos, contornos e o chassi com as orelhas de rack. Cada equipamento se monta juntando
// peças (equip-paineis.js); as frentes dos cartões da série H no Montador usam os mesmos conectores. Testado em
// testes/equip.mjs.
//
// Coordenadas: x, y = canto de cima à esquerda da peça, na unidade do desenho (o viewBox do chassi). Cada conector tem um
// tamanho padrão (TAMANHO) e aceita escala. Estado do conector (op.estado): "" (neutro, como na foto), "uso", "backup",
// "reserva", "livre" (apagado) ou "ligado" (entrada com fonte: contorno branco). op.titulo vira <title> (dica do mouse).

export const COR = {
  painel: "#2b3139", contorno: "#8f99a4", secao: "#b4bcc5", faixa: "#3a424c", texto: "#d3d9df", fraco: "#9aa3ad",
  grade: "#1a1f25", gradeFundo: "#363e47", orelha: "#1f242a", baia: "#1d2228"
};
var PALETA = {
  verde: { corpo: "#3fc46e", borda: "#23914d", fundo: "#155a2e" },
  backup: { corpo: "#f0b440", borda: "#ad7714", fundo: "#68470b" },
  reserva: { corpo: "#8d98a6", borda: "#5b6571", fundo: "#363d46" }
};
export const ESTADOS = ["", "uso", "backup", "reserva", "livre", "ligado"];

// largura × altura de cada peça
export const TAMANHO = {
  rj45: [32, 27], bnc: [20, 20], hdmi: [36, 11], dp: [34, 11], dvi: [40, 13], vga: [34, 13], usb: [30, 12], jack: [18, 18],
  din3d: [28, 28], phoenix: [25, 15], sfp: [27, 19], iec: [48, 33], sensor: [24, 24], outro: [24, 12]
};
// conectores físicos do catálogo do Montador que se desenham com outra peça
var APELIDO = { "sfp+": "sfp", sfp28: "sfp", lc: "sfp", sc: "sfp", cvbs: "bnc", minidp: "dp" };
export function tipoDaPeca(f) { f = APELIDO[f] || f; return TAMANHO.hasOwnProperty(f) ? f : "outro"; }

var FONTE = "system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
function q(v) { return Math.round(v * 100) / 100; }
export function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function rect(x, y, w, h, rx, fill, stroke, sw) {
  return '<rect x="' + q(x) + '" y="' + q(y) + '" width="' + q(w) + '" height="' + q(h) + '"' + (rx ? ' rx="' + q(rx) + '"' : "") + ' fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '"' : "") + "/>";
}
function circ(cx, cy, r, fill, stroke, sw) {
  return '<circle cx="' + q(cx) + '" cy="' + q(cy) + '" r="' + q(r) + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '"' : "") + "/>";
}
function path(d, fill, stroke, sw) { return '<path d="' + d + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '" stroke-linejoin="round"' : "") + "/>"; }

// cada peça desenhada a partir de (0, 0); p = paleta (verde, backup ou reserva), op = opções do conector
var DESENHO = {
  rj45: function (p) { return rect(0, 0, 32, 27, 2, p.corpo, p.borda) + path("M6,5h20v13h-5v4h-10v-4h-5z", p.fundo); },
  bnc: function (p, op) {
    if (op.loop) return circ(10, 10, 10, "#efe5cc", "#b3a173") + circ(10, 10, 6.2, "#fbf7ec", "#c9b98f", 0.8) + circ(10, 10, 2.6, "#e2892b");
    return circ(10, 10, 10, p.corpo, p.borda) + circ(10, 10, 6.2, "#eef3ee", "#9fb5a5", 0.8) + circ(10, 10, 2.6, p.borda);
  },
  hdmi: function (p) { return path("M0,0h36v6l-4,5h-28l-4,-5z", p.corpo, p.borda) + path("M4,2.5h28v3l-2.5,3h-23l-2.5,-3z", p.fundo); },
  dp: function (p) { return path("M0,0h34v11h-30l-4,-4z", p.corpo, p.borda) + path("M3.5,2.5h27v6h-24l-3,-3z", p.fundo); },
  dvi: function (p) { return rect(0, 0, 40, 13, 2, p.corpo, p.borda) + rect(3, 3, 26, 7, 1, p.fundo) + rect(32, 3.5, 5, 6, 0.8, p.fundo); },
  vga: function (p) { return path("M0,0h34l-3,13h-28z", p.corpo, p.borda) + path("M4,3h26l-1.6,7h-22.8z", p.fundo); },
  usb: function (p) { return rect(0, 0, 30, 12, 1.5, p.corpo, p.borda) + rect(4, 3, 22, 6, 1, p.fundo) + rect(6, 3, 18, 2.4, 0, p.corpo); },
  jack: function () { return circ(9, 9, 9, "#d6dbe0", "#8e979f") + circ(9, 9, 5.2, "#1b1f24") + circ(9, 9, 2, "#4b525a"); },
  din3d: function () {
    return rect(0, 0, 28, 28, 2, "#f4f6f8", "#aab2ba") + circ(14, 14, 10, "#15181c") + rect(12.5, 4, 3, 3, 0.5, "#f4f6f8") +
      [[9, 12], [19, 12], [10, 19], [18, 19], [14, 15.5]].map(function (c) { return circ(c[0], c[1], 1.6, "#e8ebee"); }).join("");
  },
  phoenix: function (p) { var s = rect(0, 0, 25, 15, 1.5, p.corpo, p.borda); for (var i = 0; i < 3; i++) s += rect(2.5 + i * 7.5, 5, 5, 7.5, 0.8, p.fundo) + circ(5 + i * 7.5, 2.6, 1.2, p.fundo); return s; },
  sfp: function (p, op, e) {
    var borda = e === "uso" || e === "backup" || e === "reserva" ? p.corpo : "#c9ced4";
    var s = rect(0, 0, 27, 19, 2, "#14181d", borda, 1.1) + rect(3, 4, 21, 8, 1, "#262c33") + rect(6, 14, 15, 2, 0.5, "#262c33");
    if (op.laranja) s += rect(3, 4, 21, 2, 0, "#f08a24") + path("M27,11v6a2,2 0 0 1 -2,2h-6z", "#f08a24");
    return s;
  },
  iec: function (p) { return path("M4,0h40l4,4v17l-10,12h-28l-10,-12v-17z", p.corpo, p.borda) + rect(12, 8, 6, 10, 1, p.fundo) + rect(30, 8, 6, 10, 1, p.fundo) + rect(21.5, 20, 5, 8, 1, p.fundo); },
  sensor: function () {
    return circ(12, 12, 12, "#5b8fd6", "#c4d6ee", 1.2) + circ(12, 12, 8, "#2d5fa6") +
      [[12, 7.5], [7.5, 12], [16.5, 12], [12, 16.5], [12, 12]].map(function (c) { return circ(c[0], c[1], 1.5, "#cfe0f5"); }).join("");
  },
  outro: function (p) { return rect(0, 0, 24, 12, 1.5, p.corpo, p.borda) + rect(3, 3, 18, 6, 1, p.fundo); }
};

// Um conector. op = { estado, titulo, escala, id, loop (BNC de loop, creme), laranja (OPT com marca laranja) }
export function conector(tipo, x, y, op) {
  op = op || {};
  var t = tipoDaPeca(tipo), z = TAMANHO[t], k = op.escala || 1, e = ESTADOS.indexOf(op.estado) >= 0 ? op.estado || "" : "";
  var pal = e === "backup" ? PALETA.backup : e === "reserva" ? PALETA.reserva : PALETA.verde;
  var s = '<g class="eq-c' + (e ? " eq-" + e : "") + '"' + (op.id ? ' data-id="' + esc(op.id) + '"' : "") + ' transform="translate(' + q(x) + "," + q(y) + ")" + (k !== 1 ? " scale(" + q(k) + ")" : "") + '"' + (e === "livre" ? ' opacity="0.32"' : "") + ">";
  if (op.titulo) s += "<title>" + esc(op.titulo) + "</title>";
  s += DESENHO[t](pal, op, e);
  if (e === "ligado") s += rect(-2.5, -2.5, z[0] + 5, z[1] + 5, 3, "none", "#ffffff", 1.4);
  return s + "</g>";
}

// Grade de ventilação: quadradinhos escuros em fileiras.
export function grade(x, y, w, h) {
  var passo = 5, lado = 3.6, linhas = Math.max(1, Math.floor((h - 1) / passo)), dy = (h - linhas * passo) / 2, d = "";
  for (var i = 0; i < linhas; i++) d += "M" + q(x + 1) + "," + q(y + dy + i * passo + passo / 2) + "H" + q(x + w - 0.5);
  return rect(x, y, w, h, 0, COR.gradeFundo) + '<path d="' + d + '" fill="none" stroke="' + COR.grade + '" stroke-width="' + lado + '" stroke-dasharray="' + lado + " " + q(passo - lado) + '"/>';
}

// Texto do painel. op = { tam, ancora ("middle", "start", "end"), cor, peso }
export function rotulo(t, x, y, op) {
  op = op || {};
  return '<text x="' + q(x) + '" y="' + q(y) + '" text-anchor="' + (op.ancora || "middle") + '" font-size="' + (op.tam || 8.5) + '" fill="' + (op.cor || COR.texto) + '"' + (op.peso ? ' font-weight="' + op.peso + '"' : "") + ' font-family="' + FONTE + '">' + esc(t) + "</text>";
}

// Faixa de seção (OUTPUT, CONTROL, INPUT) com o nome na vertical, de baixo para cima.
export function faixa(texto, x, y, w, h) {
  var cx = x + w / 2, cy = y + h / 2;
  return rect(x, y, w, h, 2, COR.faixa, COR.secao) + '<text x="' + q(cx) + '" y="' + q(cy) + '" transform="rotate(-90 ' + q(cx) + " " + q(cy) + ')" text-anchor="middle" dominant-baseline="central" font-size="' + q(Math.min(10, w * 0.5)) + '" letter-spacing="0.6" fill="#e6eaee" font-family="' + FONTE + '">' + esc(texto) + "</text>";
}

// Linha das seções (um path SVG: "M65,177 H802 Q810,177 810,185 V285").
export function contorno(d) { return path(d, "none", COR.secao, 1.1); }

// Colchete entre um IN e o LOOP dele (de x1 a x2, na altura y, com as pontas para baixo).
export function colchete(x1, x2, y) { return path("M" + q(x1) + "," + q(y + 4) + "V" + q(y) + "H" + q(x2) + "V" + q(y + 4), "none", COR.secao, 0.9); }

// Baia vazia de um slot (cartão da série H): retângulo escuro, tracejado quando vazio.
export function baia(x, y, w, h, vazia) {
  return '<rect x="' + q(x) + '" y="' + q(y) + '" width="' + q(w) + '" height="' + q(h) + '" rx="3" fill="' + COR.baia + '" stroke="' + (vazia ? "#4b545e" : "#5d6773") + '" stroke-width="1"' + (vazia ? ' stroke-dasharray="4 3"' : "") + "/>";
}

// Fundo da frente de um cartão (w × h) com a faixa da cor do tipo à esquerda; sem fundo, só a faixa.
export function placa(w, h, cor, semFundo) { return (semFundo ? "" : rect(0, 0, w, h, 3, "#262c34", "#59626d")) + rect(0.5, 0.5, 5, h - 1, 0, cor || "#888"); }

// O chassi inteiro: corpo = { x, y, w, h } (o painel), com as orelhas de rack dos dois lados; conteudo = as peças.
// op = { rotulo (nome para leitores de tela), classe }
export function chassi(conteudo, corpo, op) {
  op = op || {};
  var o = 13, vb = [corpo.x - o - 2, corpo.y - 4, corpo.w + 2 * o + 4, corpo.h + 8];
  var s = '<svg class="' + (op.classe || "eq-svg") + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(q).join(" ") + '" role="img"' + (op.rotulo ? ' aria-label="' + esc(op.rotulo) + '"' : "") + ">";
  [corpo.x - o, corpo.x + corpo.w].forEach(function (ox) {
    s += rect(ox, corpo.y + 1, o, corpo.h - 2, 2, COR.orelha, "#4a525c") + rect(ox + 3.5, corpo.y + 8, 6, 12, 3, "#0f1215") + rect(ox + 3.5, corpo.y + corpo.h - 20, 6, 12, 3, "#0f1215");
  });
  s += rect(corpo.x, corpo.y, corpo.w, corpo.h, 6, COR.painel, COR.contorno, 1.4);
  return s + conteudo + "</svg>";
}

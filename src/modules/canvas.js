import { el, svgC, CW, CH, text, tiles, res, cabPath, fmt, gC, blocosDe } from "./core.js";
import { onDown } from "./canvas-edicao.js";
import { corCab } from "./gabinetes.js";
let i;

let gridC, occupied, layerC, boxes, guideV, guideH;

// escreve a primeira opção de texto que cabe na largura sem ficar pequena demais; a última encolhe o que for preciso
function linha(g, x, y, corpo, larg, opcoes) {
  for (var k = 0; k < opcoes.length; k++) {
    var t = opcoes[k], f = Math.min(corpo, larg * 0.92 / (t.length * 0.6));
    if (f >= corpo * 0.75 || k === opcoes.length - 1) { if (f >= 24) text(g, "dim-t", x, y, Math.round(f), t); return; }
  }
}

export function init() {
  gridC = el("g", { "class": "grid", id: "grid-c" }, svgC);
  for (i = 0; i <= CW; i += 256) el("line", { x1: i, y1: 0, x2: i, y2: CH }, gridC);
  for (i = 0; i <= CH; i += 256) el("line", { x1: 0, y1: i, x2: CW, y2: i }, gridC);
  el("rect", { "class": "frame", x: 0, y: 0, width: CW, height: CH }, svgC);
  // a régua acompanha o tamanho do canvas e fica acima do nome das Screens
  var ek = Math.max(0.3, Math.min(1, Math.max(CW, CH) / 5120));
  for (i = 0; i <= CW; i += 1024) text(svgC, "tick", i, -92 * ek, Math.round(56 * ek), i === 0 ? "0" : String(i)).setAttribute("text-anchor", i === 0 ? "start" : i === CW ? "end" : "middle");
  occupied = el("rect", { "class": "occupied", x: 0, y: 0, width: 0, height: 0 }, svgC);
  layerC = el("g", {}, svgC);
  tiles.forEach(function (s) {
      var g0 = el("g", { "class": "scr edit", "data-id": s.id, style: "--cor:" + corCab(s) }, layerC);
      var rs0 = res(s), bls = blocosDe(s);
      gC[s.id] = g0;
      g0.addEventListener("pointerdown", function (e) { onDown(e, s); });
      // um desenho por bloco do mapa de pixels (sem divisão, o painel inteiro), no lugar dele em relação ao painel
      bls.forEach(function (b, bi) {
      var g = el("g", { transform: "translate(" + (b.x - s.cx) + " " + (b.y - s.cy) + ")" }, g0), bc = b.c1 - b.c0, br = b.r1 - b.r0;
      var rs = { w: b.w, h: b.h, cols: bc, rows: br, cw: rs0.cw, ch: rs0.ch, n: 0 };
      el("rect", { "class": "body", x: 0, y: 0, width: rs.w, height: rs.h }, g);
      el("path", { "class": "cab", d: cabPath(bc, br, rs.cw, rs.ch) }, g);
      Object.keys(rs0.fora).forEach(function (k) { var p = k.split(":"), c = Number(p[0]), r = Number(p[1]); if (c >= b.c0 && c < b.c1 && r >= b.r0 && r < b.r1) el("rect", { "class": "furo", x: (c - b.c0) * rs.cw, y: (r - b.r0) * rs.ch, width: rs.cw, height: rs.ch }, g); });
      for (var rr = b.r0; rr < b.r1; rr++) for (var cc = b.c0; cc < b.c1; cc++) if (!rs0.fora[cc + ":" + rr]) rs.n++;
      var gab = rs.n < bc * br ? rs.n + " gab." : bc + " × " + br + " gab.";
      var num = bls.length > 1 ? s.id + "·" + (bi + 1) : s.id;
      if (bls.length > 1) gab = "bloco " + (bi + 1) + "/" + bls.length + " · " + gab;
      var curto = (rs.n < rs.cols * rs.rows ? rs.n : rs.cols + "×" + rs.rows) + " gab";
      if (rs.h >= 600 && rs.w >= 600) {
        el("circle", { "class": "badge", cx: rs.w / 2, cy: rs.h / 2 - 170, r: 125 }, g);
        text(g, "num", rs.w / 2, rs.h / 2 - 166, 170, num);
        linha(g, rs.w / 2, rs.h / 2 + 55, 80, rs.w, [rs.w + " × " + rs.h + " px"]);
        linha(g, rs.w / 2, rs.h / 2 + 165, 74, rs.w, [fmt(s.w) + " × " + fmt(s.h) + " m"]);
        linha(g, rs.w / 2, rs.h / 2 + 265, 70, rs.w, [gab, curto]);
      } else if (rs.h >= 600) {
        // painel estreito: cada texto encolhe até caber na largura, para não invadir o vizinho
        var rb = Math.min(110, rs.w * 0.42);
        el("circle", { "class": "badge", cx: rs.w / 2, cy: rs.h / 2 - 160, r: rb }, g);
        text(g, "num", rs.w / 2, rs.h / 2 - 156, rb * 1.27, num);
        linha(g, rs.w / 2, rs.h / 2 + 50, 70, rs.w, [rs.w + "×" + rs.h]);
        linha(g, rs.w / 2, rs.h / 2 + 140, 60, rs.w, [curto]);
      } else {
        // painel baixo: o número à esquerda; o texto usa o que sobra e, se preciso, fica mais curto
        var r0 = Math.min(90, rs.h * 0.3, rs.w * 0.2), esq = r0 + 30, vao = rs.w - esq - r0 - 20;
        el("circle", { "class": "badge", cx: esq, cy: rs.h / 2, r: r0 }, g);
        text(g, "num", esq, rs.h / 2 + 4, num.length > 3 ? r0 : r0 * 1.33, num);
        linha(g, esq + r0 + vao / 2, rs.h / 2, 70, vao, [rs.w + " × " + rs.h + " px · " + (bls.length > 1 ? gab : fmt(s.w) + " × " + fmt(s.h) + " m · " + curto), rs.w + "×" + rs.h + " · " + curto, rs.w + "×" + rs.h]);
      }
      });
    });
  boxes = el("g", {}, svgC);
  guideV = el("line", { "class": "guide off", x1: 0, y1: 0, x2: 0, y2: CH }, svgC);
  guideH = el("line", { "class": "guide off", x1: 0, y1: 0, x2: CW, y2: 0 }, svgC);
}

export { boxes, occupied, guideV, guideH };

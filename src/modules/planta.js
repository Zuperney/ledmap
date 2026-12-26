// Planta em escala para o PDF (Fase 5 do roadmap): a vista de frente ou de trás do palco, com a grade de gabinetes de
// cada painel, as cotas do conjunto, o chão e a barra de escala. O SVG sai com largura e altura em milímetros de papel
// (metros × 1000 ÷ escala), então a impressão em 100% respeita a escala. As vistas e o giro vêm de espaco.js, as mesmas
// do Rig; os textos ficam fora da transformação de cada painel, então a vista de trás não espelha as letras.
import { afim, casco, caixaDe, encara, profundidadeNaVista } from "./espaco.js";
import { res, fmt } from "./core.js";

var NS = "http://www.w3.org/2000/svg";

// margens do desenho em mm de papel (cotas à esquerda e em cima, barra de escala embaixo): não mudam com a escala
export const MARGENS_MM = { esq: 16, cima: 13, dir: 6, baixo: 14, w: 22, h: 27 };

function s(tag, attrs, pai, txt) {
  var e = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  if (txt != null) e.textContent = txt;
  if (pai) pai.appendChild(e);
  return e;
}

function m2(v) { return fmt(Math.round(v * 100) / 100) + " m"; }

// barra de escala: 1, 2 ou 5 × 10^n metros, perto de 25 mm de papel
function passoBarra(k) {
  var alvo = 25 * k, p = Math.pow(10, Math.floor(Math.log10(alvo))), n = alvo / p;
  return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * p;
}

// medida do conjunto na vista (metros), com o chão quando os painéis estão acima dele
export function medidaPlanta(lista, vista) {
  if (!lista.length) return null;
  var b = caixaDe(lista, vista), v0 = Math.min(b.v0, 0);
  return { u0: b.u0, u1: b.u1, v0: v0, v1: b.v1, base: b.v0, w: b.u1 - b.u0, h: b.v1 - v0 };
}

function desenharRotas(svg, rotas, vista, k) {
  var centro = function (x) { var q = res(x.t), m = afim(x.t, vista, 0), px = (x.c + 0.5) * q.mw, py = (x.r + 0.5) * q.mh; return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]]; };
  var rotulos = [];
  rotas.forEach(function (rt) {
    var pts = rt.cels.map(centro);
    if (!pts.length) return;
    s("polyline", { points: pts.map(function (p) { return p.join(","); }).join(" "), style: "fill:none;stroke:#1e40af;stroke-width:" + 0.6 * k + ";stroke-linejoin:round" }, svg);
    // setas no meio de cada trecho, no sentido do sinal; entrada em verde, fim em vermelho
    for (var i = 1; i < pts.length; i++) {
      var ax = pts[i - 1][0], ay = pts[i - 1][1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, n = Math.hypot(dx, dy);
      if (!n) continue;
      var ux = dx / n, uy = dy / n, mx = ax + dx / 2 + ux * 0.8 * k, my = ay + dy / 2 + uy * 0.8 * k;
      s("polygon", { points: [mx, my, mx - ux * 1.8 * k - uy * k, my - uy * 1.8 * k + ux * k, mx - ux * 1.8 * k + uy * k, my - uy * 1.8 * k - ux * k].join(" "), style: "fill:#1e40af" }, svg);
    }
    var fim = pts[pts.length - 1];
    if (pts.length > 1) s("circle", { cx: fim[0], cy: fim[1], r: 1.1 * k, style: "fill:#dc2626" }, svg);
    s("circle", { cx: pts[0][0], cy: pts[0][1], r: 1.4 * k, style: "fill:#16a34a" }, svg);
    rotulos.push({ p: pts[0], rt: rt });
  });
  // os rótulos por cima de todas as linhas
  rotulos.forEach(function (x) {
    // rótulo de uma ou duas linhas (nome e corrente), para não encostar no do cabo vizinho
    var linhas = String(x.rt.rotulo).split("\n"), w = (Math.max.apply(null, linhas.map(function (l) { return l.length; })) * 1.6 + 1.6) * k, h = (linhas.length * 3 + 0.6) * k;
    s("rect", { x: x.p[0] - w / 2, y: x.p[1] + 1.4 * k, width: w, height: h, style: "fill:" + x.rt.cor + ";stroke:#111;stroke-width:" + 0.2 * k }, svg);
    linhas.forEach(function (l, i) { s("text", { x: x.p[0], y: x.p[1] + 1.4 * k + (2.7 + i * 3) * k, "text-anchor": "middle", style: "font-size:" + (i ? 2.2 : 2.6) * k + "px;font-weight:" + (i ? 500 : 700) + ";fill:#111" }, svg, l); });
  });
}

// lista = painéis (tiles), vista = "frente" ou "tras", escala = n de 1:n. Devolve o <svg> (ou null sem painéis).
// opts (pranchas de verso): cor(t, c, r) pinta o gabinete; rotas = [{rotulo, cor, cels:[{t, c, r}]}] desenha os cabos
export function desenharPlanta(lista, vista, escala, opts) {
  var md = medidaPlanta(lista, vista);
  if (!md) return null;
  var k = escala / 1000; // metros por milímetro de papel
  var ml = MARGENS_MM.esq * k, mt = MARGENS_MM.cima * k, mr = MARGENS_MM.dir * k, mb = MARGENS_MM.baixo * k;
  var x0 = md.u0 - ml, y0 = -md.v1 - mt, W = md.w + ml + mr, H = md.h + mt + mb;
  var svg = s("svg", { xmlns: NS, viewBox: [x0, y0, W, H].join(" "), width: (W / k).toFixed(1) + "mm", height: (H / k).toFixed(1) + "mm", "class": "pl-svg", role: "img" });
  s("title", {}, svg, "Planta " + (vista === "tras" ? "de trás" : "da frente") + " em escala 1:" + escala);
  var fs = 2.6 * k, fsP = 2.1 * k;
  // chão
  if (md.v0 <= 0) s("line", { x1: md.u0 - 4 * k, y1: 0, x2: md.u1 + 4 * k, y2: 0, "class": "pl-chao" }, svg);
  // painéis, do mais longe para o mais perto
  var ordem = lista.slice().sort(function (a, b) { return profundidadeNaVista(a, vista) - profundidadeNaVista(b, vista); });
  var rotulos = s("g", { "class": "pl-rot" });
  ordem.forEach(function (t) {
    var pts = casco(t, vista), e = encara(t, vista);
    s("polygon", { points: pts.map(function (p) { return p[0] + "," + -p[1]; }).join(" "), "class": "pl-casco" }, svg);
    if (Math.abs(e) >= 0.08) {
      var g = s("g", { transform: "matrix(" + afim(t, vista, 0).join(" ") + ")", "class": "pl-gab" }, svg), q = res(t);
      for (var r = 0; r < q.rows; r++) for (var c = 0; c < q.cols; c++) {
        if (q.fora && q.fora[c + ":" + r]) continue;
        var gab = s("rect", { x: c * q.mw, y: r * q.mh, width: q.mw, height: q.mh, "vector-effect": "non-scaling-stroke" }, g);
        var tom = opts && opts.cor && opts.cor(t, c, r);
        if (tom) gab.setAttribute("style", "fill:" + tom + ";fill-opacity:.4");
      }
    }
    var cx = 0, cy = 0;
    pts.forEach(function (p) { cx += p[0]; cy += -p[1]; });
    cx /= pts.length; cy /= pts.length;
    s("text", { x: cx, y: cy - fsP * 0.2, "font-size": fs, "text-anchor": "middle", "class": "pl-nome" }, rotulos, t.id + (t.name && t.name !== "Painel " + t.id ? " · " + t.name : ""));
    var q2 = res(t);
    s("text", { x: cx, y: cy + fsP * 1.1, "font-size": fsP, "text-anchor": "middle", "class": "pl-med" }, rotulos, q2.cols + " × " + q2.rows + " gab. · " + m2(t.w).replace(" m", "") + " × " + m2(t.h));
  });
  if (opts && opts.rotas) desenharRotas(svg, opts.rotas, vista, k);
  else svg.appendChild(rotulos);
  // cotas: largura em cima, altura à esquerda e, se o conjunto não chega ao chão, a altura da base
  var cota = s("g", { "class": "pl-cota" }, svg), yc = -md.v1 - 6 * k, xc = md.u0 - 9 * k, tk = 1.2 * k;
  s("line", { x1: md.u0, y1: yc, x2: md.u1, y2: yc, "vector-effect": "non-scaling-stroke" }, cota);
  [md.u0, md.u1].forEach(function (x) { s("line", { x1: x, y1: yc - tk, x2: x, y2: yc + tk, "vector-effect": "non-scaling-stroke" }, cota); });
  s("text", { x: (md.u0 + md.u1) / 2, y: yc - 1.4 * k, "font-size": fs, "text-anchor": "middle" }, cota, m2(md.w));
  var topo = -md.v1, baseY = -md.base;
  s("line", { x1: xc, y1: topo, x2: xc, y2: baseY, "vector-effect": "non-scaling-stroke" }, cota);
  [topo, baseY].forEach(function (y) { s("line", { x1: xc - tk, y1: y, x2: xc + tk, y2: y, "vector-effect": "non-scaling-stroke" }, cota); });
  s("text", { x: xc - 1.6 * k, y: (topo + baseY) / 2, "font-size": fs, "text-anchor": "middle", transform: "rotate(-90 " + (xc - 1.6 * k) + " " + (topo + baseY) / 2 + ")" }, cota, m2(md.v1 - md.base));
  if (md.base > 0.05 && md.v0 <= 0) {
    s("line", { x1: xc, y1: baseY, x2: xc, y2: 0, "vector-effect": "non-scaling-stroke", "class": "pl-cota-base" }, cota);
    s("line", { x1: xc - tk, y1: 0, x2: xc + tk, y2: 0, "vector-effect": "non-scaling-stroke" }, cota);
    s("text", { x: xc - 1.6 * k, y: baseY / 2, "font-size": fsP, "text-anchor": "middle", transform: "rotate(-90 " + (xc - 1.6 * k) + " " + baseY / 2 + ")" }, cota, "base " + m2(md.base));
  }
  // barra de escala (os mapas sem escala ocupam a folha toda e não a levam)
  if (opts && opts.semEscala) { svg.setAttribute("viewBox", [x0, y0, W, md.h + mt + 2 * k].join(" ")); svg.querySelector("title").textContent = "Mapa " + (vista === "tras" ? "visto de trás" : "visto de frente"); return svg; }
  var passo = passoBarra(k), yb = (md.v0 <= 0 ? 0 : -md.v0) + 8 * k, hb = 1.4 * k, bar = s("g", { "class": "pl-barra" }, svg);
  for (var i = 0; i < 2; i++) s("rect", { x: md.u0 + i * passo, y: yb, width: passo, height: hb, "class": i ? "b" : "a", "vector-effect": "non-scaling-stroke" }, bar);
  s("text", { x: md.u0, y: yb + hb + 2.8 * k, "font-size": fsP }, bar, "0");
  s("text", { x: md.u0 + 2 * passo, y: yb + hb + 2.8 * k, "font-size": fsP, "text-anchor": "middle" }, bar, m2(2 * passo));
  s("text", { x: md.u0 + 2 * passo + 4 * k, y: yb + hb, "font-size": fs }, bar, "Escala 1:" + escala + (vista === "tras" ? " · vista de trás" : " · vista da frente"));
  return svg;
}

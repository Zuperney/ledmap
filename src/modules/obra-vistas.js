// Desenhos das pranchas de montagem: o palco em três vistas alinhadas (cima, frente e lateral, na mesma escala) e uma
// "câmera" de frente para cada tela, com ela no centro e o resto do palco apagado em volta. Só ortográfico, em mm de papel.
import { res, nf, fmt } from "./core.js";
import { casco, caixaDe, matriz, noMundo, aplicar, profundidadeNaVista, encara, afim } from "./espaco.js";
import { escalaQueCabe, ESCALAS_OBRA } from "./obra-dados.js";

var NS = "http://www.w3.org/2000/svg";
function s(tag, attrs, pai, txt) {
  var e = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  if (txt != null) e.textContent = txt;
  if (pai) pai.appendChild(e);
  return e;
}
function m(v) { return fmt(Math.round(v * 100) / 100 || 0) + " m"; }
function pts(l) { return l.map(function (p) { return p[0] + "," + p[1]; }).join(" "); }
export function nomeTela(t) { return t.name && t.name !== "Painel " + t.id ? t.name : "Painel " + t.id; }

function texto(pai, x, y, txt, mm, extra) {
  var a = { x: x, y: y, "text-anchor": "middle", style: "font-size:" + mm + "px;fill:#111;font-family:inherit;" + (extra || "") };
  return s("text", a, pai, txt);
}
// cota entre dois pontos (horizontal ou vertical), com o valor no meio
function cota(pai, x1, y1, x2, y2, txt) {
  var g = s("g", { style: "stroke:#555;stroke-width:.2" }, pai), vert = Math.abs(x2 - x1) < 1e-6;
  s("line", { x1: x1, y1: y1, x2: x2, y2: y2 }, g);
  [[x1, y1], [x2, y2]].forEach(function (p) { s("line", vert ? { x1: p[0] - 1.2, y1: p[1], x2: p[0] + 1.2, y2: p[1] } : { x1: p[0], y1: p[1] - 1.2, x2: p[0], y2: p[1] + 1.2 }, g); });
  var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  var t = vert ? texto(pai, cx - 1.6, cy, txt, 2.8) : texto(pai, cx, cy - 1.4, txt, 2.8);
  if (vert) t.setAttribute("transform", "rotate(-90 " + (cx - 1.6) + " " + cy + ")");
}

// balões com o número de cada tela; quando dois se encostam, o segundo sai para o lado com um fio, sem sair da área lim
function baloes(pai, itens, lim) {
  var postos = [];
  var livre = function (x, y) { return postos.every(function (p) { return Math.hypot(p[0] - x, p[1] - y) > 7; }); };
  var fios = s("g", {}, pai); // os fios vão por baixo de todos os balões
  itens.forEach(function (it) {
    var x = it.x, y = it.y, tent = [[0, 0], [0, -8], [0, 8], [-9, 0], [9, 0], [-9, -8], [9, -8], [-9, 8], [9, 8], [0, -16], [0, 16], [-18, 0], [18, 0],
      [-18, -8], [18, -8], [-18, 8], [18, 8], [-27, 0], [27, 0], [-9, 16], [9, 16]];
    var cabe = function (a, b) { return !lim || (a >= lim.x0 && a <= lim.x1 && b >= lim.y0 && b <= lim.y1); };
    for (var i = 0; i < tent.length; i++) {
      var a = it.x + tent[i][0], b = it.y + tent[i][1];
      if (cabe(a, b) && livre(a, b)) { x = a; y = b; break; }
    }
    postos.push([x, y]);
    if (x !== it.x || y !== it.y) { s("line", { x1: it.x, y1: it.y, x2: x, y2: y, style: "stroke:#111;stroke-width:.2" }, fios); s("circle", { cx: it.x, cy: it.y, r: 0.6, style: "fill:#111" }, fios); }
    s("circle", { cx: x, cy: y, r: 3.3, style: "fill:" + (it.destaque ? "#ebf51e" : "#fff") + ";stroke:#111;stroke-width:.3" }, pai);
    texto(pai, x, y + 1.2, it.txt, 3.3, "font-weight:700");
  });
}

// uma vista do palco dentro do svg: (X, Y) é onde fica o canto (u0, v1) no papel; f = mm de papel por metro
function vista(svg, lista, nome, b, X, Y, f, opts) {
  var P = function (u, v) { return [X + (u - b.u0) * f, Y + (b.v1 - v) * f]; }, marcas = [];
  lista.slice().sort(function (a, c) { return profundidadeNaVista(a, nome) - profundidadeNaVista(c, nome); }).forEach(function (t) {
    var c = casco(t, nome).map(function (p) { return P(p[0], p[1]); }), alvo = opts.destaque === t.id;
    var q = res(t), deFrente = Math.abs(encara(t, nome)) >= 0.3, recortada = deFrente && q.fora && Object.keys(q.fora).length > 0;
    var cor = alvo ? "#ebf51e" : "#eef2f6";
    // tela com recortes: o contorno cheio vira só uma guia, e a forma aparece pelos gabinetes que existem
    s("polygon", { points: pts(c), style: recortada ? "fill:none;stroke:#99a;stroke-width:.2;stroke-dasharray:1.2 1" : "fill:" + cor + ";fill-opacity:.85;stroke:#111;stroke-width:" + (alvo ? 0.6 : 0.35) + ";stroke-linejoin:round" }, svg);
    // a grade só aparece quando a tela está de frente o bastante para os gabinetes se lerem
    if (deFrente && (!opts.mini || recortada)) {
      var a = afim(t, nome, 0);
      // afim devolve (U, −V) do palco: passa para o papel
      var g = s("g", { transform: "matrix(" + [a[0] * f, a[1] * f, a[2] * f, a[3] * f, X + (a[4] - b.u0) * f, Y + (b.v1 + a[5]) * f].join(" ") + ")" }, svg);
      for (var r = 0; r < q.rows; r++) for (var k = 0; k < q.cols; k++) {
        if (q.fora && q.fora[k + ":" + r]) continue;
        s("rect", { x: k * q.mw, y: r * q.mh, width: q.mw, height: q.mh, "vector-effect": "non-scaling-stroke", style: recortada ? "fill:" + (alvo ? cor : "#d5dde6") + ";stroke:" + (opts.mini ? "none" : "#111") + ";stroke-width:.25" : "fill:none;stroke:#667;stroke-width:.15" }, g);
      }
    }
    var cx = 0, cy = 0;
    c.forEach(function (p) { cx += p[0] / c.length; cy += p[1] / c.length; });
    marcas.push({ x: cx, y: cy, txt: String(t.id), destaque: alvo });
  });
  if (!opts.mini) baloes(svg, marcas, opts.lim);
  return P;
}

// cima em cima da frente, lateral (vista da direita) ao lado: as cotas se alinham entre as vistas
export function desenharVistas(lista) {
  var F = caixaDe(lista, "frente"), T = caixaDe(lista, "topo"), D = caixaDe(lista, "dir");
  var chaoF = Math.min(F.v0, 0), alt = F.v1 - chaoF;
  F = { u0: Math.min(F.u0, T.u0), u1: Math.max(F.u1, T.u1), v0: chaoF, v1: F.v1 };
  T = { u0: F.u0, u1: F.u1, v0: T.v0, v1: T.v1 };
  D = { u0: D.u0, u1: D.u1, v0: chaoF, v1: F.v1 };
  var larg = F.u1 - F.u0, lat = D.u1 - D.u0, prof = T.v1 - T.v0;
  // margens fixas no papel: cotas à esquerda, vão entre as vistas e títulos
  var ML = 16, VAO = 22, TIT = 9, COTA = 9;
  // a lateral precisa de largura para o título e os balões mesmo quando o palco é raso
  var LATMIN = 40, FOLGA = 8;
  var escalas = ESCALAS_OBRA.concat(125).sort(function (a, b) { return a - b; });
  var i = escalas.indexOf(escalaQueCabe(larg + lat, prof + alt, 312, 195, ML + VAO + FOLGA, 2 * TIT + 2 * COTA, escalas));
  var largura = function (e) { return ML + larg * 1000 / e + VAO + Math.max(lat * 1000 / e, LATMIN) + FOLGA; };
  while (i >= 0 && i < escalas.length - 1 && largura(escalas[i]) > 312) i++;
  var n = i >= 0 ? escalas[i] : escalaQueCabe(larg + lat, prof + alt, 312, 195, ML + VAO + FOLGA, 2 * TIT + 2 * COTA, escalas), f = 1000 / n;
  var W = largura(n), H = TIT + prof * f + COTA + TIT + alt * f + COTA;
  var svg = s("svg", { xmlns: NS, viewBox: "0 0 " + W + " " + H, width: W + "mm", height: H + "mm", "class": "obra-vistas", role: "img" });
  var yT = TIT, yF = TIT + prof * f + COTA + TIT, xD = ML + larg * f + VAO;
  var titulo = function (x, y, t) { texto(svg, x, y, t, 3.6, "font-weight:700;text-anchor:start"); };

  titulo(ML, yT - 4, "VISTA DE CIMA");
  s("text", { x: ML + larg * f, y: yT - 4, "text-anchor": "end", style: "font-size:2.6px;fill:#555" }, svg, "público embaixo");
  var area = function (x0, x1, y0, y1) { return { x0: x0 + 4, x1: x1 - 4, y0: y0, y1: y1 }; };
  vista(svg, lista, "topo", T, ML, yT, f, { lim: area(ML - 3, xD - 4, yT - 1, yF - 9) });
  cota(svg, ML - 7, yT, ML - 7, yT + prof * f, m(prof));

  titulo(ML, yF - 4, "VISTA DE FRENTE");
  var PF = vista(svg, lista, "frente", F, ML, yF, f, { lim: area(ML - 3, xD - 4, yF - 1, H - 4) });
  var chao = PF(F.u0, 0)[1];
  if (chaoF <= 0) s("line", { x1: ML - 3, y1: chao, x2: ML + larg * f + 3, y2: chao, style: "stroke:#111;stroke-width:.5;stroke-dasharray:3 1.5" }, svg);
  cota(svg, ML - 7, yF, ML - 7, yF + alt * f, m(alt));
  cota(svg, ML, yF + alt * f + 7, ML + larg * f, yF + alt * f + 7, m(larg));

  titulo(xD, yF - 4, "LATERAL (direita)");
  vista(svg, lista, "dir", D, xD, yF, f, { lim: area(xD - 12, W, yF - 1, H - 4) });
  if (chaoF <= 0) s("line", { x1: xD - 3, y1: chao, x2: xD + lat * f + 3, y2: chao, style: "stroke:#111;stroke-width:.5;stroke-dasharray:3 1.5" }, svg);
  s("text", { x: xD, y: yF + alt * f + 4, style: "font-size:2.6px;fill:#555" }, svg, "público");
  cota(svg, xD, yF + alt * f + 7, xD + lat * f, yF + alt * f + 7, m(lat));
  return { svg: svg, escala: n };
}

// mapa pequeno do palco (frente e cima) com a tela da folha em destaque
export function desenharLocalizador(lista, id) {
  var F = caixaDe(lista, "frente"), T = caixaDe(lista, "topo"), u0 = Math.min(F.u0, T.u0), u1 = Math.max(F.u1, T.u1);
  F = { u0: u0, u1: u1, v0: Math.min(F.v0, 0), v1: F.v1 };
  T = { u0: u0, u1: u1, v0: T.v0, v1: T.v1 };
  var alt = F.v1 - F.v0, prof = T.v1 - T.v0, f = Math.min(132 / (u1 - u0), 46 / (alt + prof));
  var W = (u1 - u0) * f + 2, H = (alt + prof) * f + 14;
  var svg = s("svg", { xmlns: NS, viewBox: "0 0 " + W + " " + H, width: W + "mm", height: H + "mm", role: "img" });
  texto(svg, 1, 3, "Onde fica: cima", 2.8, "text-anchor:start");
  vista(svg, lista, "topo", T, 1, 4, f, { mini: true, destaque: id });
  var y = 4 + prof * f + 6;
  texto(svg, 1, y - 1.5, "frente", 2.8, "text-anchor:start");
  vista(svg, lista, "frente", F, 1, y, f, { mini: true, destaque: id });
  return svg;
}

// câmera de frente para a tela t, com ela no centro; as outras aparecem apagadas, do jeito que são vistas dali
export function desenharCamera(lista, t) {
  var M = matriz(t), ex = aplicar(M, [1, 0, 0]), ey = aplicar(M, [0, 1, 0]), n = aplicar(M, [0, 0, 1]);
  var z = function (x) { return -(x.z || 0); };
  var C = noMundo(t, [t.mx + t.w / 2, t.my + t.h / 2, z(t)], M);
  var esc = escalaQueCabe(t.w, t.h, 230, 150, 30, 26), f = 1000 / esc, W = 318, H = 176;
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var P = function (p) { var d = sub(p, C); return [W / 2 + dot(d, ex) * f, H / 2 - dot(d, ey) * f]; };
  var quad = function (o) {
    var Mo = matriz(o);
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (c) { return noMundo(o, [o.mx + o.w * c[0], o.my + o.h * c[1], z(o)], Mo); });
  };
  var svg = s("svg", { xmlns: NS, viewBox: "0 0 " + W + " " + H, width: W + "mm", height: H + "mm", "class": "obra-camera", role: "img" });
  var outras = lista.filter(function (o) { return o !== t; }).map(function (o) {
    var q = quad(o), d = q.reduce(function (a, p) { return a + dot(sub(p, C), n) / 4; }, 0);
    return { o: o, q: q.map(P), d: d };
  }).sort(function (a, b) { return a.d - b.d; });
  outras.forEach(function (x) { s("polygon", { points: pts(x.q), style: "fill:#f1f3f5;stroke:#aab;stroke-width:.25" }, svg); });

  var x0 = W / 2 - t.w * f / 2, y0 = H / 2 - t.h * f / 2, q = res(t), cw = q.mw * f, ch = q.mh * f;
  for (var r = 0; r < q.rows; r++) for (var k = 0; k < q.cols; k++) {
    if (q.fora && q.fora[k + ":" + r]) continue;
    s("rect", { x: x0 + k * cw, y: y0 + r * ch, width: cw, height: ch, style: "fill:#dbeafe;stroke:#1e3a8a;stroke-width:.3" }, svg);
  }
  // números de coluna e de linha, os mesmos das listas de cabos
  var passoC = Math.max(1, Math.ceil(4.5 / cw)), passoL = Math.max(1, Math.ceil(3.5 / ch));
  for (var c = 0; c < q.cols; c += passoC) texto(svg, x0 + (c + 0.5) * cw, y0 - 1.5, String(c + 1), 2.7);
  for (var l = 0; l < q.rows; l += passoL) texto(svg, x0 - 3, y0 + (l + 0.5) * ch + 1, String(l + 1), 2.7);
  // o que fica na frente desta tela entra só como contorno tracejado, sem esconder os gabinetes
  outras.filter(function (x) { return x.d > 0.05; }).forEach(function (x) { s("polygon", { points: pts(x.q), style: "fill:none;stroke:#667;stroke-width:.3;stroke-dasharray:2 1.2" }, svg); });
  outras.forEach(function (x) {
    var cx = 0, cy = 0;
    x.q.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; });
    var dentroTela = cx > x0 - 6 && cx < x0 + t.w * f + 6 && cy > y0 - 6 && cy < y0 + t.h * f + 6;
    if (!dentroTela && cx > 12 && cx < W - 12 && cy > 4 && cy < H - 4) texto(svg, cx, cy, nomeTela(x.o), 2.8, "fill:#778");
  });
  cota(svg, x0, y0 - 8, x0 + t.w * f, y0 - 8, m(t.w));
  cota(svg, x0 - 10, y0, x0 - 10, y0 + t.h * f, m(t.h));
  texto(svg, W / 2, y0 + t.h * f + 6, nf(q.cols) + " colunas × " + nf(q.rows) + " linhas", 3.2, "font-weight:700");
  return { svg: svg, escala: esc };
}

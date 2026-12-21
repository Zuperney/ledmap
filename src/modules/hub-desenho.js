// Desenho do HUB (hub.js) em SVG: o mesmo para o editor (hub-ui.js) e para o Caderno. Nós em caixas, com o rótulo em
// duas linhas (o que vem antes e depois de " · "); ligações em curva da direita do nó de origem para a esquerda do
// destino, com a cor do sinal, tracejadas quando são backup e com o meio e o comprimento no meio da curva.
import { NO_W, NO_H, MARGEM, sinalPorId, tipoNoPorId, nomeNo } from "./hub.js";

var NS = "http://www.w3.org/2000/svg";
var MONO = "IBM Plex Mono, ui-monospace, Menlo, Consolas, monospace";

function s(tag, attrs, pai) {
  var e = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  if (pai) pai.appendChild(e);
  return e;
}
function txt(pai, x, y, str, tam, cor, peso, ancora) {
  var t = s("text", { x: x, y: y, "font-size": tam, fill: cor, "font-weight": peso || 400 }, pai);
  if (ancora) t.setAttribute("text-anchor", ancora);
  t.textContent = str;
  return t;
}
// paleta dos diagramas (Caderno e HUB): claro = papel (impressão); escuro = as cores do app
export function paleta(claro) {
  if (claro) return { fundo: "#ffffff", caixa: "#f3f6f9", linha: "#9aa8b5", texto: "#14202b", mudo: "#566877", ok: "#1e8f5e", aviso: "#b86e00", ruim: "#d12f2f", acento: "#1b84c4" };
  var cs = getComputedStyle(document.documentElement);
  function v(n, d) { return (cs.getPropertyValue(n) || "").trim() || d; }
  return { fundo: v("--bg", "#0e161d"), caixa: v("--panel", "#16212a"), linha: v("--line", "#2a3945"), texto: v("--fg", "#e6edf2"), mudo: v("--muted", "#8da0af"), ok: "#3fb27f", aviso: v("--cpiece", "#f2ab35"), ruim: v("--bad", "#ff6b6b"), acento: v("--imag", "#3aa9f2") };
}

function corta(t, n) { return t.length > n ? t.slice(0, n - 1) + "…" : t; }

// cor de cada sinal: vídeo no acento, rede em verde, fibra monomodo amarela e multimodo água (as capas usuais), sync apagado
export function corSinal(sinal, C) {
  if (sinal === "cat6") return C.ok;
  if (sinal === "sm") return "#d4a017";
  if (sinal === "mm") return "#18a7b5";
  if (sinal === "sync") return C.mudo;
  return C.acento;
}
function corNo(tipo, C) {
  if (tipo === "processador") return C.acento;
  if (tipo === "screen") return C.ok;
  if (tipo === "conversor") return "#d4a017";
  if (tipo === "nota") return C.linha;
  return C.mudo;
}

// tamanho do desenho: o retângulo dos nós, com margem; nunca menor que min
export function tamanhoHub(hub, min) {
  min = min || { w: 0, h: 0 };
  var w = min.w, h = min.h;
  (hub ? hub.nos : []).forEach(function (n) { w = Math.max(w, n.x + NO_W + MARGEM); h = Math.max(h, n.y + NO_H + MARGEM); });
  return { w: w, h: h };
}

// o = { C (paleta), tam ({ w, h }), sel ({ no } ou { lig }), origem (id do nó de onde sai a ligação nova),
//       problemas ([{ nivel, no, lig }]), editor (áreas de clique nas ligações) }. svg: desenha dentro dele (o editor
// mantém o mesmo elemento enquanto arrasta).
export function desenharHub(hub, o, svg) {
  o = o || {};
  var C = o.C, tam = o.tam || tamanhoHub(hub, { w: 600, h: 200 });
  svg = svg || s("svg", { xmlns: NS });
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute("viewBox", "0 0 " + tam.w + " " + tam.h);
  svg.setAttribute("font-family", MONO);
  s("rect", { x: 0, y: 0, width: tam.w, height: tam.h, fill: C.fundo, "data-fundo": "1" }, svg);
  if (!hub || !hub.nos.length) {
    txt(svg, 20, 34, "Hub vazio. Escolha um modelo ou acrescente nós.", 12, C.mudo);
    return svg;
  }
  var ruimNo = {}, ruimLig = {}, byId = {};
  (o.problemas || []).forEach(function (p) { if (p.no) ruimNo[p.no] = ruimNo[p.no] === "erro" ? "erro" : p.nivel; if (p.lig) ruimLig[p.lig] = ruimLig[p.lig] === "erro" ? "erro" : p.nivel; });
  hub.nos.forEach(function (n) { byId[n.id] = n; });

  // setas: uma por cor
  var defs = s("defs", {}, svg), setas = {};
  function seta(cor) {
    if (setas[cor]) return setas[cor];
    var id = "hs" + Object.keys(setas).length + "-" + Math.random().toString(36).slice(2, 7);
    var m = s("marker", { id: id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    s("path", { d: "M0,0 L10,5 L0,10 z", fill: cor }, m);
    return (setas[cor] = id);
  }

  // ligações entre o mesmo par de nós saem lado a lado
  var pares = {};
  hub.ligacoes.forEach(function (l) { var k = [l.de, l.para].sort().join("|"); (pares[k] = pares[k] || []).push(l.id); });
  var gl = s("g", {}, svg), rotulos = s("g", {}, null);
  hub.ligacoes.forEach(function (l) {
    var a = byId[l.de], b = byId[l.para];
    if (!a || !b) return;
    var k = [l.de, l.para].sort().join("|"), lst = pares[k], off = (lst.indexOf(l.id) - (lst.length - 1) / 2) * 10;
    var x1, y1 = a.y + NO_H / 2 + off, x2, y2 = b.y + NO_H / 2 + off;
    if (b.x >= a.x + NO_W) { x1 = a.x + NO_W; x2 = b.x; }
    else if (b.x + NO_W <= a.x) { x1 = a.x; x2 = b.x + NO_W; }
    else { x1 = a.x + NO_W; x2 = b.x + NO_W; } // mesma coluna: sai e volta pela direita
    var dx = Math.abs(x2 - x1) < 2 ? 48 : Math.max(36, Math.abs(x2 - x1) / 2);
    var c1x = x1 + dx * (x1 === a.x ? -1 : 1), c2x = x2 + dx * (x2 === b.x ? -1 : 1);
    var d = "M" + x1 + "," + y1 + " C" + c1x + "," + y1 + " " + c2x + "," + y2 + " " + x2 + "," + y2;
    var sel = o.sel && o.sel.lig === l.id, ruim = ruimLig[l.id];
    var cor = ruim === "erro" ? C.ruim : corSinal(l.sinal, C);
    var p = s("path", { d: d, fill: "none", stroke: cor, "stroke-width": sel ? 3.5 : 2, "marker-end": "url(#" + seta(cor) + ")" }, gl);
    if (l.papel === "backup") p.setAttribute("stroke-dasharray", "7 5");
    if (o.editor) s("path", { d: d, fill: "none", stroke: "transparent", "stroke-width": 14, "data-lig": l.id, style: "cursor:pointer" }, gl);
    // rótulo no meio da curva (ponto t = 0,5 da Bézier)
    var mx = (x1 + 3 * c1x + 3 * c2x + x2) / 8, my = (y1 + y2) / 2;
    var si = sinalPorId(l.sinal), r = (si ? si.nome : l.sinal) + (l.comprimento ? " · " + String(l.comprimento).replace(".", ",") + " m" : "") + (l.papel === "backup" ? " · bk" : "");
    var t = txt(rotulos, mx, my - 4 + off * 0.6, r, 9.5, ruim === "erro" ? C.ruim : C.texto, sel ? 700 : 500, "middle");
    t.setAttribute("stroke", C.fundo); t.setAttribute("stroke-width", 3); t.setAttribute("paint-order", "stroke");
    if (o.editor) t.setAttribute("data-lig", l.id);
  });
  svg.appendChild(rotulos);

  hub.nos.forEach(function (n) {
    var g = s("g", { transform: "translate(" + n.x + "," + n.y + ")", "data-no": n.id, style: o.editor ? "cursor:move" : "" }, svg);
    var sel = o.sel && o.sel.no === n.id, orig = o.origem === n.id, ruim = ruimNo[n.id];
    var borda = ruim === "erro" ? C.ruim : ruim ? C.aviso : orig ? C.aviso : sel ? C.acento : corNo(n.tipo, C);
    if (n.tipo === "nota") {
      var linhas = [], resto = n.rotulo || "Nota";
      while (resto.length && linhas.length < 3) { linhas.push(resto.slice(0, 22)); resto = resto.slice(22); }
      if (resto.length) linhas[2] = corta(linhas[2] + resto, 22);
      s("rect", { x: 0, y: 0, width: NO_W, height: NO_H, rx: 3, fill: C.fundo, stroke: borda, "stroke-width": sel ? 2.5 : 1.2, "stroke-dasharray": "4 3" }, g);
      linhas.forEach(function (ln, i) { txt(g, 8, 14 + i * 12, ln, 9.5, C.mudo, 400); });
      return;
    }
    s("rect", { x: 0, y: 0, width: NO_W, height: NO_H, rx: 7, fill: C.caixa, stroke: borda, "stroke-width": sel || orig ? 2.8 : 1.5 }, g);
    var partes = String(nomeNo(n)).split(" · "), l1 = partes[0], l2 = partes.slice(1).join(" · ") || (n.rotulo ? tipoNoPorId(n.tipo).nome : "");
    txt(g, NO_W / 2, l2 ? 19 : 27, corta(l1, 19), 11.5, C.texto, 700, "middle");
    if (l2) txt(g, NO_W / 2, 34, corta(l2, 22), 9.5, C.mudo, 400, "middle");
    if (ruim) txt(g, NO_W - 8, 13, "⚠", 11, ruim === "erro" ? C.ruim : C.aviso, 700, "end");
  });
  return svg;
}

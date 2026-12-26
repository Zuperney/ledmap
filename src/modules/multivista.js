// Quadros do Palco: 1, 2 ou 4 lado a lado, todos editáveis. Cada quadro tem a sua vista (uma 2D ou o 3D) e a sua
// câmera (zoom e posição). O desenho que edita é um só: ele vai para o quadro 2D em que se clica (ou se usa a roda),
// e o gesto continua nele; os outros mostram o mesmo palco, na vista e na câmera de cada um. Só passar o ponteiro não
// troca nada, para os botões de vista da barra valerem sempre no quadro com a borda. O 3D é sempre vivo (gira,
// seleciona e move com o gizmo). A disposição e a vista de cada quadro ficam guardadas no aparelho.
import { tiles, FLOOR, res, cabPath, selected, el, text, vistaM } from "./core.js";
import { corCab } from "./gabinetes.js";
import { afim, casco, caixaDe, encara, profundidadeNaVista, eixosDaVista, VISTAS } from "./espaco.js";
import { ouvirRig, registrar3D } from "./ponte3d.js";
import { mostrarVista, irParaVista, nomeVista } from "./vistas.js";
import { viewM, cabOn, centroNaVista, setasCabo } from "./rig-cabos.js";
import { cellEl, ports, routes, pcolor, pname } from "./cabeamento.js";
import { pmsg } from "./exportar.js";

function $(id) { return document.getElementById(id); }
var CHAVE = "ledmap-multiview-v2", n = 1; // v2: passou a abrir numa vista só
var OPCOES = ["frente", "tras", "esq", "dir", "topo", "3d"];
var vistas = ["frente", "3d", "topo", "dir"]; // o que cada quadro mostra
var cams = [null, null, null, null]; // o trecho à vista em cada quadro (unidades do desenho)
var ativo = 0; // o quadro onde está o desenho que edita
var quadros = []; // { el, corpo, svg, sel, vista (a do 3D não muda sem montar; a das 2D é vistas[i]) }
var chipAtivo = null;

function guardar() { try { localStorage.setItem(CHAVE, JSON.stringify({ n: n, v: vistas })); } catch (e) {} }
function ler() {
  n = 1;
  try {
    var s = JSON.parse(localStorage.getItem(CHAVE));
    if (s === 1 || s === 2 || s === 4) n = s; // formatos antigos: só o número, ou as vistas sem a principal
    else if (s && (s.n === 1 || s.n === 2 || s.n === 4)) {
      n = s.n;
      var v = Array.isArray(s.v) ? (s.v.length === 3 ? [vistaM].concat(s.v) : s.v) : [];
      vistas = vistas.map(function (d, i) { return OPCOES.indexOf(v[i]) >= 0 ? v[i] : d; });
    }
  } catch (e) {}
}

function seletor(i) {
  var sel = document.createElement("select"); sel.setAttribute("aria-label", "Vista do quadro " + (i + 1));
  OPCOES.forEach(function (o) { var op = document.createElement("option"); op.value = o; op.textContent = nomeVista(o); sel.appendChild(op); });
  sel.value = vistas[i];
  return sel;
}
function chip(sel) { var c = document.createElement("div"); c.className = "mv-chip"; c.appendChild(sel); return c; }

// desenho de um quadro que não está editando: o mesmo palco na vista e na câmera dele
function desenhar(svg, vista, cam) {
  svg.textContent = "";
  var vis = tiles.filter(function (t) { return !t.oc; });
  var r = cam;
  if (!r) {
    if (!vis.length) r = { x: -7, y: FLOOR - 9, w: 14, h: 10 };
    else {
      var c = caixaDe(vis, vista), y0 = FLOOR - c.v1, y1 = Math.max(FLOOR - c.v0, FLOOR), m = Math.max(c.u1 - c.u0, y1 - y0) * 0.06;
      r = { x: c.u0 - m, y: y0 - m, w: c.u1 - c.u0 + 2 * m, h: y1 - y0 + 2 * m };
    }
  }
  svg.setAttribute("viewBox", [r.x, r.y, r.w, r.h].join(" "));
  // a grade cobre além do trecho à vista (a proporção do quadro pode pedir mais)
  var E = eixosDaVista(vista), g = el("g", { "class": "mv-grade" }, svg), folga = Math.max(r.w, r.h) / 2, k;
  var x0 = Math.floor(r.x - folga), x1 = Math.ceil(r.x + r.w + folga), gy0 = Math.floor(r.y - folga), gy1 = Math.ceil(r.y + r.h + folga);
  if (x1 - x0 < 400 && $("btn-grid-m").getAttribute("aria-pressed") !== "false") {
    for (k = x0; k <= x1; k++) el("line", { x1: k, y1: gy0, x2: k, y2: gy1 }, g);
    for (k = gy0; k <= gy1; k++) el("line", { x1: x0, y1: k, x2: x1, y2: k }, g);
  }
  el("line", { "class": "mv-eixo eixo-" + E.h.nome.toLowerCase(), x1: x0, y1: FLOOR, x2: x1, y2: FLOOR }, svg);
  el("line", { "class": "mv-eixo eixo-" + E.v.nome.toLowerCase(), x1: 0, y1: gy0, x2: 0, y2: gy1 }, svg);
  vis.map(function (t) { return { t: t, d: profundidadeNaVista(t, vista) }; })
    .sort(function (a, b) { return a.d - b.d; })
    .forEach(function (o) {
      var t = o.t, e = encara(t, vista), q = res(t), pts = casco(t, vista);
      var p = el("g", { "class": "mv-p" + (t.id === selected ? " sel" : ""), "data-id": t.id, style: "--cor:" + corCab(t) }, svg);
      el("polygon", { "class": "mv-c", points: pts.map(function (a) { return a[0] + "," + (FLOOR - a[1]); }).join(" ") }, p);
      if (Math.abs(e) < 0.08) return; // de lado: só o contorno
      var f = el("g", { transform: "matrix(" + afim(t, vista, FLOOR).join(" ") + ")", opacity: e < 0 ? 0.45 : 1 }, p);
      el("rect", { "class": "mv-f", x: 0, y: 0, width: t.w, height: t.h }, f);
      el("path", { "class": "mv-g", d: cabPath(q.cols, q.rows, q.mw, q.mh) }, f);
      var cx = 0, cy = 0;
      pts.forEach(function (a) { cx += a[0] / pts.length; cy += (FLOOR - a[1]) / pts.length; });
      el("circle", { "class": "badge", cx: cx, cy: cy, r: 0.5 }, p);
      text(p, "num", cx, cy + 0.03, 0.62, t.id);
    });
  if (cabOn) fluxo(svg, vista);
}
// o fluxo do cabo de sinal nos quadros (o mesmo do desenho principal, sem os números)
function fluxo(svg, vista) {
  var g = el("g", { "class": "mv-fluxo" }, svg);
  ports.forEach(function (p) {
    var pts = routes[p.id].filter(function (k) { return cellEl[k] && Math.abs(encara(cellEl[k].t, vista)) >= 0.08; }).map(function (k) { return centroNaVista(k, vista); });
    if (!pts.length) return;
    var cor = pcolor(p);
    el("polyline", { "class": "kline act", points: pts.map(function (a) { return a[0] + "," + a[1]; }).join(" "), stroke: cor }, g);
    setasCabo(g, pts, cor, 0.1);
    el("circle", { "class": "kdot", cx: pts[0][0], cy: pts[0][1], r: 0.14, fill: cor }, g);
    var tg = el("text", { "class": "ktag", x: pts[0][0] + 0.15, y: pts[0][1] - 0.15, "font-size": 0.35, "stroke-width": 0.08 }, g);
    tg.textContent = pname(p).slice(0, 8);
  });
}

// leva o desenho que edita para o quadro i: a vista e a câmera dele entram, as do quadro de antes ficam guardadas
function ativar(i) {
  if (i === ativo || i >= n || vistas[i] === "3d" || document.body.classList.contains("rig-3d")) return;
  cams[ativo] = viewM.estado();
  vistas[ativo] = vistaM;
  var antes = ativo;
  ativo = i;
  posicionar();
  mostrarVista(vistas[i]);
  viewM.restaurar(cams[i]);
  var q = quadros[antes];
  if (q && q.svg) { q.sel.value = vistas[antes]; desenhar(q.svg, vistas[antes], cams[antes]); }
  if (chipAtivo) chipAtivo.value = vistaM;
}

// clique ou roda num quadro parado: o desenho vai para ele e o mesmo gesto segue no desenho (arrastar já move o
// painel, a roda já aproxima). No toque, o primeiro toque só traz o desenho.
function entrar(i, e) {
  ativar(i);
  if (ativo !== i) return;
  e.preventDefault(); e.stopPropagation();
  var alvo = document.elementFromPoint(e.clientX, e.clientY);
  if (!alvo || e.pointerType === "touch") return;
  var d = { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, button: e.button, buttons: e.buttons, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey };
  if (e.type === "wheel") { d.deltaY = e.deltaY; alvo.dispatchEvent(new WheelEvent("wheel", d)); return; }
  d.pointerId = e.pointerId; d.pointerType = e.pointerType; d.isPrimary = e.isPrimary;
  alvo.dispatchEvent(new PointerEvent("pointerdown", d));
}

// a ordem na grade é pelo CSS (order): o desenho não sai do lugar no documento, só de célula
function posicionar() {
  var st = document.querySelector("#view-m .mwrap > .stagebox");
  if (st) st.style.order = n > 1 ? ativo : "";
  quadros.forEach(function (q, i) { if (q) { q.el.style.order = i; q.el.hidden = i === ativo; } });
}

function escolher(i, v) {
  if (i === ativo) {
    if (v !== "3d") { vistas[i] = v; cams[i] = null; guardar(); irParaVista(v); return; }
    // o quadro que edita vira 3D: o desenho passa para outro quadro 2D
    var outro = vistas.slice(0, n).findIndex(function (x, k) { return k !== i && x !== "3d"; });
    if (outro < 0) { pmsg("Deixe pelo menos um quadro em vista 2D."); if (chipAtivo) chipAtivo.value = vistaM; return; }
    ativar(outro);
  }
  vistas[i] = v; cams[i] = null;
  guardar(); montar();
}

var modulo3D = null, seq = 0;
function abrir3D(alvo, meu) {
  import("./vista3d.js").then(function (m) {
    modulo3D = m;
    if (meu !== seq || !alvo.isConnected) return;
    if (!m.abrir3DNoRig(alvo, { mini: true })) return;
    registrar3D({ atualizar: m.atualizar3D, marcarSel: m.marcarSel3D });
  }).catch(function () { pmsg("Não consegui carregar a Vista 3D. Confira a conexão e tente de novo."); });
}

// enquadra cada quadro pela mesma conta do desenho que edita (passando por cada vista), para nada pular quando o
// ponteiro entra num quadro pela primeira vez
var preparando = false;
function enquadrarTodos() {
  if (document.body.classList.contains("rig-3d")) return;
  window.dispatchEvent(new Event("resize"));
  var st = document.querySelector("#view-m .mwrap > .stagebox");
  if (!st || !st.clientWidth) return; // Palco fora da tela: enquadra quando abrir
  preparando = true;
  for (var i = 0; i < n; i++) {
    if (i === ativo || vistas[i] === "3d") continue;
    mostrarVista(vistas[i]); viewM.enquadrar(); cams[i] = viewM.estado();
  }
  mostrarVista(vistas[ativo]); viewM.enquadrar();
  preparando = false;
  redesenhar();
}

function montar() {
  var mw = document.querySelector("#view-m .mwrap"), st = mw && mw.querySelector(".stagebox");
  if (!mw || !st) return;
  seq++;
  quadros.forEach(function (q) { if (!q) return; if (q.vista === "3d" && modulo3D) modulo3D.fechar3DNoRig(q.corpo); q.el.remove(); });
  quadros = [];
  var velho = st.querySelector(":scope > .mv-chip"); if (velho) velho.remove();
  chipAtivo = null;
  mw.classList.toggle("mv-2", n === 2);
  mw.classList.toggle("mv-4", n === 4);
  if (ativo >= n) ativo = 0;
  if (n > 1) {
    // o quadro do desenho é sempre um 2D
    if (vistas[ativo] === "3d" || vistas.slice(0, n).every(function (v) { return v === "3d"; })) vistas[ativo] = vistaM;
    chipAtivo = seletor(ativo);
    chipAtivo.value = vistaM;
    chipAtivo.addEventListener("change", function () { escolher(ativo, this.value); });
    st.appendChild(chip(chipAtivo));
  }
  for (var i = 0; n > 1 && i < n; i++) (function (i) {
    var v = vistas[i];
    var box = document.createElement("div"); box.className = "mv";
    var corpo = document.createElement("div"); corpo.className = "mv-corpo";
    var sel = seletor(i);
    sel.addEventListener("change", function () { escolher(i, sel.value); });
    box.appendChild(corpo); box.appendChild(chip(sel));
    mw.appendChild(box);
    var q = { el: box, corpo: corpo, svg: null, sel: sel, vista: v };
    if (v !== "3d") {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "mv-svg"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Vista " + VISTAS[v].nome);
      corpo.appendChild(svg);
      q.svg = svg;
      box.addEventListener("pointerdown", function (e) { if (!e.target.closest(".mv-chip")) entrar(i, e); });
      box.addEventListener("wheel", function (e) { entrar(i, e); }, { passive: false });
    }
    quadros.push(q);
    if (v === "3d" && i !== ativo) abrir3D(corpo, seq);
  })(i);
  posicionar();
  redesenhar();
  // o desenho mudou de tamanho: refaz a área e enquadra os painéis nele
  // (depois do redesenho do tamanho novo, que o desenho faz com um atraso curto)
  setTimeout(enquadrarTodos, 220);
}

var quadro = 0;
function redesenhar() {
  if (quadro) return;
  quadro = requestAnimationFrame(function () { quadro = 0; quadros.forEach(function (q, i) { if (q.svg && i !== ativo) { q.sel.value = vistas[i]; desenhar(q.svg, vistas[i], cams[i]); } }); });
}
function marcar() { quadros.forEach(function (q) { if (q.svg) Array.prototype.forEach.call(q.svg.querySelectorAll(".mv-p"), function (g) { g.classList.toggle("sel", g.getAttribute("data-id") === selected); }); }); }

function atualizarBotao() {
  var b = $("m-multi");
  if (!b) return;
  b.setAttribute("aria-pressed", String(n > 1));
  b.title = "Quadros: " + (n === 1 ? "um só" : n + " lado a lado") + " · clique para " + (n === 1 ? "2" : n === 2 ? "4" : "1");
}
export function alternarMultiview() {
  n = n === 1 ? 2 : n === 2 ? 4 : 1;
  cams = [null, null, null, null];
  guardar(); atualizarBotao(); montar();
}

export function init() {
  ler();
  var nav = $("m-vistas");
  if (nav) {
    var d = document.createElement("span"); d.className = "p-div"; nav.appendChild(d);
    var b = document.createElement("button"); b.type = "button"; b.className = "vbtn"; b.id = "m-multi";
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="8" height="7" rx="1"/><rect x="13" y="13" width="8" height="7" rx="1"/></svg>';
    b.setAttribute("aria-label", "Quadros: 1, 2 ou 4");
    b.addEventListener("click", alternarMultiview);
    nav.appendChild(b);
  }
  atualizarBotao();
  ouvirRig(function (o) {
    if (preparando) return;
    if (o === "sel") { marcar(); return; }
    // a vista mudou pela barra de cima ou pelas teclas: é a do quadro que edita
    if (n > 1 && !document.body.classList.contains("rig-3d") && vistas[ativo] !== vistaM) { vistas[ativo] = vistaM; cams[ativo] = null; if (chipAtivo) chipAtivo.value = vistaM; guardar(); }
    redesenhar();
  });
  window.addEventListener("ledmap:cabos", redesenhar);
  new MutationObserver(function () {
    if (n > 1 && document.body.getAttribute("data-aba") === "m" && cams.every(function (c) { return !c; })) setTimeout(enquadrarTodos, 220);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-aba"] });
  $("btn-grid-m").addEventListener("click", redesenhar);
  // a vista de abertura do desenho é a do app (vistaM)
  // abre com as vistas guardadas de cada quadro (o desenho vai para a do primeiro)
  if (n > 1) {
    if (vistas[ativo] === "3d") vistas[ativo] = vistaM; else if (vistas[ativo] !== vistaM) mostrarVista(vistas[ativo]);
    montar();
  } else if (document.body.getAttribute("data-aba") === "m") {
    // numa vista só: ao abrir o app no Palco, o desenho já vem inteiro na tela
    setTimeout(function () { if (document.body.getAttribute("data-aba") === "m" && !document.body.classList.contains("rig-3d")) viewM.enquadrar(); }, 220);
  }
}

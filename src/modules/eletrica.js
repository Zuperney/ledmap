import { tiles, groups, gname, res, nf, fmt, gabPx } from "./core.js";
import { makeViewer } from "./visor.js";
import { plantaEntrada } from "./composicao.js";
import { nomeTela } from "./obra-vistas.js";
import { chave } from "./projetos.js";
import { cabDe, cabNome } from "./gabinetes.js";
import { cellEl, ports, routes, autoState, pname } from "./cabeamento.js";
import { snakePorTela } from "./auto-cabos.js";
import { desenharComparar } from "./eletrica-comparar.js";
import { COR_FASE, definirCores, VOLT, voltNome, phaseOf, phaseBalance, acTone, ampCab, typicalPerTile, dividirPorAmp } from "./eletrica-calc.js";
import { saveFile, csv, pmsg } from "./exportar.js";
import { histTick } from "./historico.js";
import { gravarDados } from "./gravacao.js";

var ESTORE, cfg = { vk: "220_tri", brilho: 70, conteudo: 33, margem: 80 };
var PADRAO = { vk: "220_tri", brilho: 70, conteudo: 33, margem: 80 };

function limpa(c) {
  c = c && typeof c === "object" ? c : {};
  var n = function (v, lo, hi, d) { v = Number(v); return isFinite(v) && v >= lo && v <= hi ? Math.round(v) : d; };
  return { vk: VOLT[c.vk] ? c.vk : PADRAO.vk, brilho: n(c.brilho, 0, 100, PADRAO.brilho), conteudo: n(c.conteudo, 0, 100, PADRAO.conteudo), margem: n(c.margem, 50, 100, PADRAO.margem) };
}

export function eletricaState() { return cfg; }
export function loadEletrica(c) { cfg = limpa(c); gravarDados(ESTORE, JSON.stringify(cfg)); }

function salvar() { histTick(); gravarDados(ESTORE, JSON.stringify(cfg)); }

function celula(key) { var c = cellEl[key]; return { key: key, t: c.t, c: c.c, r: c.r }; }

// cabos de energia de uma Screen: acompanham as portas de sinal; o que não tem porta segue a serpentina padrão.
// antes = quantos cabos as Screens anteriores já têm: o número (C1, C2…) e o rodízio de fases contam pelo palco todo
function cabosDaScreen(grp, antes) {
  var vc = VOLT[cfg.vk], m = cfg.margem / 100, usadas = {}, seqs = [];
  ports.forEach(function (p) {
    var ks = (routes[p.id] || []).filter(function (k) { return cellEl[k] && (cellEl[k].t.grp || "") === grp; });
    ks.forEach(function (k) { usadas[k] = 1; });
    if (ks.length) seqs.push(ks.map(celula));
  });
  var sobras = [];
  Object.keys(cellEl).forEach(function (k) { if (!usadas[k] && (cellEl[k].t.grp || "") === grp) { var c = celula(k), q = res(c.t); var pp = gabPx(c.t, c.c, c.r); c.x = pp[0]; c.y = pp[1]; sobras.push(c); } });
  if (sobras.length) {
    var por = {};
    sobras.forEach(function (c) { var id = cabDe(c.t).id; (por[id] = por[id] || []).push(c); });
    Object.keys(por).forEach(function (id) { seqs.push(snakePorTela(por[id], autoState().routing.replace("-z", ""), autoState().corner)); });
  }
  var cabos = [];
  seqs.forEach(function (seq) {
    var g0 = cabDe(seq[0].t), lim = g0.amp * m;
    seq.forEach(function (c) { c.a = ampCab(cabDe(c.t)); });
    dividirPorAmp(seq, lim).forEach(function (seg) {
      var A = seg.reduce(function (a, c) { return a + c.a; }, 0), n = (antes || 0) + cabos.length + 1;
      var rating = Math.min.apply(null, seg.map(function (c) { return cabDe(c.t).amp; }));
      cabos.push({ n: n, fase: phaseOf(n, vc), cells: seg, A: A, rating: rating, pct: A / rating * 100, conector: cabDe(seg[0].t).conector, telas: seg.map(function (c) { return c.t.id; }).filter(function (v, i, a) { return a.indexOf(v) === i; }) });
    });
  });
  return cabos;
}

// o cálculo sem engolir erro: quem mostra o resultado (Caderno, resumo) avisa quando falha, em vez de sair vazio
var ultimoErro = "";
export function erroEletrica() { return ultimoErro; }
export function calcularSeguro() {
  try { var r = calcular(); ultimoErro = ""; return r; } catch (e) { ultimoErro = String(e && e.message || e); console.error("Elétrica:", e); return null; }
}

export function calcular() {
  var vc = VOLT[cfg.vk], out = [], tot = { W: 0, S: 0, tS: 0, gab: 0 }, todos = [];
  var chaves = groups.map(function (g) { return { id: g.id, nome: gname(g) }; }).concat([{ id: "", nome: "Sem screen" }]);
  chaves.forEach(function (ch) {
    var ts = tiles.filter(function (t) { return (t.grp || "") === ch.id; });
    if (!ts.length) return;
    var W = 0, S = 0, tS = 0, gab = 0;
    ts.forEach(function (t) {
      var q = res(t), g = cabDe(t), n = q.n;
      gab += n; W += n * g.pw; S += n * g.pw / g.fp; tS += n * typicalPerTile(g.pw, g.pb, cfg.brilho / 100, cfg.conteudo / 100) / g.fp;
    });
    var cabos = cabosDaScreen(ch.id, todos.length);
    todos = todos.concat(cabos);
    out.push({ id: ch.id, nome: ch.nome, telas: ts.length, gab: gab, W: W, S: S, tS: tS, I: S / vc.div, cabos: cabos, fases: phaseBalance(cabos, vc) });
    tot.W += W; tot.S += S; tot.tS += tS; tot.gab += gab;
  });
  var ger = tot.S / 1000 * 1.25;
  return { vc: vc, screens: out, total: { gab: tot.gab, W: tot.W, kVA: tot.S / 1000, I: tot.S / vc.div, tkVA: tot.tS / 1000, tI: tot.tS / vc.div, fases: phaseBalance(todos, vc), ger: ger, gerPct: ger > 0 ? Math.round(tot.tS / 1000 / ger * 100) : 0 } };
}

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function f1(n) { return fmt(Math.round(n * 10) / 10); }

function bloco(titulo, valor, sub) {
  var d = h("div", "ek"); d.appendChild(h("span", "ek-t", titulo)); d.appendChild(h("b", "ek-v", valor)); if (sub) d.appendChild(h("span", "ek-s", sub)); return d;
}

// cor de cada fase no mapa e na lista
function corFase(f) { return COR_FASE[f] || "#99a0b0"; }

var caixaMapa = null;
var svgE, viewE, sel = "", ultimo = null, svgNS = "http://www.w3.org/2000/svg";
export { viewE };
function chaveCabo(s, k) { return s.id + "|" + k.n; }
function selecionar(c) { sel = sel === c ? "" : c; renderEletrica(); if (sel) { var b = document.querySelector('#e-cabos [data-cabo="' + sel + '"]'); if (b) { var d = b.closest("details"); if (d) d.open = true; b.scrollIntoView({ block: "nearest" }); } } }

// alertas do palco: o que o técnico precisa ver antes de ligar
function alertas(r) {
  var l = [], over = 0, warn = 0;
  r.screens.forEach(function (s) { s.cabos.forEach(function (k) { if (k.pct > 100) over++; else if (k.pct > 80) warn++; }); });
  if (over) l.push({ nivel: "erro", txt: over + (over === 1 ? " cabo passa" : " cabos passam") + " do limite do conector (acima de 100%). Veja os cabos em vermelho no mapa." });
  if (warn) l.push({ nivel: "aviso", txt: warn + (warn === 1 ? " cabo está" : " cabos estão") + " acima de 80% da corrente do conector (carga contínua)." });
  var ft = r.total.fases;
  if (ft.length > 1) {
    var fa = ft.map(function (x) { return x.A; }), fm = Math.max.apply(null, fa), fn = Math.min.apply(null, fa), dif = fm > 0 ? Math.round((fm - fn) / fm * 100) : 0;
    if (dif > 20) l.push({ nivel: "aviso", txt: "As fases estão desequilibradas: " + dif + "% de diferença entre a mais e a menos carregada (" + ft.map(function (x) { return x.fase + " " + f1(x.A) + " A"; }).join(", ") + ")." });
  }
  return l;
}

// a cor de cada cabo no mapa e na lista é a da fase
function corCabo(k) { return corFase(k.fase); }

// caminho com as curvas arredondadas, como na Entrada do Mapa de pixels
function caminho(pts) {
  var d = "M" + pts[0][0] + " " + pts[0][1];
  for (var i = 1; i < pts.length - 1; i++) {
    var a = pts[i - 1], b = pts[i], c = pts[i + 1], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    var r = Math.min(b[2] * 0.4, l1 / 2, l2 / 2);
    d += "L" + (b[0] - (b[0] - a[0]) / l1 * r) + " " + (b[1] - (b[1] - a[1]) / l1 * r) + "Q" + b[0] + " " + b[1] + " " + (b[0] + (c[0] - b[0]) / l2 * r) + " " + (b[1] + (c[1] - b[1]) / l2 * r);
  }
  if (pts.length > 1) d += "L" + pts[pts.length - 1][0] + " " + pts[pts.length - 1][1];
  return d;
}

function desenharMapa(r) {
  svgE.textContent = "";
  var pl = plantaEntrada(), bb = pl.caixa || { x: 0, y: 0, w: 2000, h: 1000 }, est = pl.estilo, folga = Math.round(bb.w * 0.01);
  caixaMapa = pl.caixa;
  svgE.setAttribute("viewBox", [bb.x - folga, bb.y - folga, bb.w + 2 * folga, bb.h + 2 * folga].join(" "));
  var mk = function (nome, at, pai) { var e = document.createElementNS(svgNS, nome); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); pai.appendChild(e); return e; };
  mk("rect", { x: bb.x, y: bb.y, width: bb.w, height: bb.h, fill: "#000" }, svgE);
  var gc = mk("g", {}, svgE), gl = mk("g", { "pointer-events": "none" }, svgE), gn = mk("g", { "pointer-events": "none" }, svgE);
  var onde = {};
  pl.paineis.forEach(function (o) { var q = res(o.t); onde[o.t.id] = { x: o.r.x, y: o.r.y, cw: o.r.w / q.cols, ch: o.r.h / q.rows }; });
  var retangulos = [];
  r.screens.forEach(function (s) {
    s.cabos.forEach(function (k) {
      var key = chaveCabo(s, k), cor = corCabo(k), apagado = sel && sel !== key, tom = acTone(k.pct);
      var pts = k.cells.map(function (c) {
        var p = onde[c.t.id], x = p.x + c.c * p.cw, y = p.y + c.r * p.ch;
        retangulos.push({ t: c.t.id, c: c.c, r: c.r, key: key, cor: cor, apagado: apagado, x: x, y: y, w: p.cw, h: p.ch });
        return [x + p.cw / 2, y + p.ch / 2, Math.min(p.cw, p.ch)];
      });
      if (!pts.length) return;
      var lado = pts[0][2] * est.etqTam, rr = lado * 0.4, aro = Math.max(2, lado * 0.055), o = pts[0];
      mk("path", { "class": "ecabo" + (apagado ? " off" : ""), d: caminho(pts), stroke: tom === "over" ? "#ffe000" : claro(corFase(k.fase)) ? "#111" : "#fff", "stroke-width": Math.max(3, pts[0][2] * 0.06) * est.caboEsp * (sel === key ? 2 : 1), fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, gl);
      var g = mk("g", { "class": "ecabo" + (apagado ? " off" : "") }, gn);
      mk("circle", { cx: o[0], cy: o[1], r: rr, fill: est.etqCor, stroke: est.caboCor, "stroke-width": aro }, g);
      mk("circle", { cx: o[0], cy: o[1], r: rr - aro, fill: "none", stroke: corFase(k.fase), "stroke-width": aro * 1.8 }, g); // o anel mostra a fase
      var tg = mk("text", { "class": "enum", x: o[0], y: o[1], "font-size": lado * 0.46, fill: claro(est.etqCor) ? "#111" : "#fff" }, g);
      tg.textContent = k.n + (tom === "warn" ? "!" : tom === "over" ? "!!" : "");
    });
  });
  // os gabinetes entram na ordem da planta: o painel da frente cobre o de trás
  var ordem = {};
  pl.paineis.forEach(function (o, i) { ordem[o.t.id] = i; });
  // contorno de cada cabo: os lados em que o vizinho é de outro cabo (cabos da mesma fase não se misturam)
  var dono = {}, borda = {};
  retangulos.forEach(function (c) { dono[c.t + ":" + c.c + ":" + c.r] = c.key; });
  retangulos.forEach(function (c) {
    var fora = function (dc, dr) { return dono[c.t + ":" + (c.c + dc) + ":" + (c.r + dr)] !== c.key; }, d = borda[c.t] || "";
    if (fora(0, -1)) d += "M" + c.x + " " + c.y + "h" + c.w;
    if (fora(0, 1)) d += "M" + c.x + " " + (c.y + c.h) + "h" + c.w;
    if (fora(-1, 0)) d += "M" + c.x + " " + c.y + "v" + c.h;
    if (fora(1, 0)) d += "M" + (c.x + c.w) + " " + c.y + "v" + c.h;
    borda[c.t] = d;
  });
  retangulos.sort(function (a, b) { return ordem[a.t] - ordem[b.t]; }).forEach(function (c) {
    var rc = mk("rect", { "class": "ecell" + (c.apagado ? " off" : "") + (sel === c.key ? " sel" : ""), x: c.x, y: c.y, width: c.w, height: c.h, style: "--cor:" + c.cor, "data-cabo": c.key }, gc);
    rc.addEventListener("click", function () { selecionar(c.key); });
  });
  pl.paineis.forEach(function (o) { if (borda[o.t.id]) mk("path", { "class": "eborda", d: borda[o.t.id] }, gc); });
}

function claro(hex) { var n = parseInt(String(hex).slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6; }

var comparando = false;
var recolhidos = {}; // painéis com a lista de cabos recolhida (só nesta sessão)
// cores dos condutores: padrão de quem usa o app, vale para todos os projetos deste aparelho
var CHAVE_CORES = "ledmap-cores-fase", CAMPOS_COR = [["e-cor-r", "R"], ["e-cor-s", "S"], ["e-cor-t", "T"], ["e-cor-n", "N"]];
function mostrarCores() { CAMPOS_COR.forEach(function (p) { document.getElementById(p[0]).value = COR_FASE[p[1]]; }); }
function trocarCores(c) {
  definirCores(c);
  try { if (c) localStorage.setItem(CHAVE_CORES, JSON.stringify(c)); else localStorage.removeItem(CHAVE_CORES); } catch (e) {}
  mostrarCores(); renderEletrica();
}
function ligarCores() {
  try { definirCores(JSON.parse(localStorage.getItem(CHAVE_CORES) || "null")); } catch (e) {}
  mostrarCores();
  CAMPOS_COR.forEach(function (p) {
    document.getElementById(p[0]).addEventListener("change", function () {
      var c = {}; CAMPOS_COR.forEach(function (q) { c[q[1]] = document.getElementById(q[0]).value; }); trocarCores(c);
    });
  });
  document.getElementById("e-cor-padrao").addEventListener("click", function () { trocarCores(null); });
}
function renderComparar(r) {
  var cabos = r.screens.reduce(function (a, s) { return a.concat(s.cabos); }, []);
  desenharComparar(document.getElementById("e-comp"), { pico: r.total.kVA * 1000, trab: r.total.tkVA * 1000, cabos: cabos, vk: cfg.vk, brilho: cfg.brilho, conteudo: cfg.conteudo },
    function (vk) { cfg.vk = limpa(Object.assign({}, cfg, { vk: vk })).vk; salvar(); renderEletrica(); });
}

export function renderEletrica() {
  var root = document.getElementById("e-root");
  if (!root) return;
  root.textContent = "";
  var r = calcular(), t = r.total; ultimo = r;
  document.getElementById("e-vk").value = cfg.vk;
  if (document.activeElement !== document.getElementById("e-bri")) document.getElementById("e-bri").value = cfg.brilho;
  if (document.activeElement !== document.getElementById("e-con")) document.getElementById("e-con").value = cfg.conteudo;
  if (document.activeElement !== document.getElementById("e-mar")) document.getElementById("e-mar").value = cfg.margem;
  var nCabos = r.screens.reduce(function (a, s) { return a + s.cabos.length; }, 0), al = alertas(r);

  if (comparando) renderComparar(r);

  // barra de cima: veredito e a resposta que importa
  var vd = document.getElementById("e-veredito");
  vd.className = "everd " + (!r.screens.length ? "" : al.some(function (x) { return x.nivel === "erro"; }) ? "erro" : al.length ? "aviso" : "ok");
  vd.textContent = !r.screens.length ? "Sem painéis" : al.length ? al.length + (al.length === 1 ? " alerta" : " alertas") : "Tudo certo";
  document.getElementById("e-stat").innerHTML = "<b>" + nf(t.gab) + "</b> gabinetes · <b>" + nCabos + "</b> cabos de energia · pico <b>" + f1(t.kVA) + "</b> kVA";

  // Resumo
  if (!r.screens.length) { root.appendChild(h("p", "empty", "A energia é calculada sozinha a partir dos painéis do Palco. Ainda não há painéis.")); root.appendChild((function () { var b = h("button", "btn pri", "Ir ao Palco e adicionar o primeiro painel"); b.type = "button"; b.addEventListener("click", function () { document.getElementById("tab-m").click(); }); return b; })()); }
  else {
    if (al.length) {
      var cA = h("section", "sinal kcard"); cA.appendChild(h("h3", "kh", "Alertas"));
      var ul = h("ol", "ealert"); al.forEach(function (x) { ul.appendChild(h("li", x.nivel, x.txt)); }); cA.appendChild(ul);
      root.appendChild(cA);
    }
    // a resposta que se leva para o show: que gerador pedir
    var cG = h("section", "sinal kcard eger-card"); cG.appendChild(h("h3", "kh", "Gerador mínimo"));
    var num = h("div", "eger-v", f1(t.ger)); num.appendChild(h("span", null, "kVA")); cG.appendChild(num);
    cG.appendChild(h("p", "note", voltNome(cfg.vk) + " · pico × 1,25"));
    var medidor = h("span", "etrack"), cheio = document.createElement("i"); cheio.style.width = Math.min(100, t.gerPct) + "%"; medidor.appendChild(cheio); cG.appendChild(medidor);
    cG.appendChild(h("p", "note", "O consumo típico ocupa " + t.gerPct + "% dele."));
    root.appendChild(cG);
    var grade = h("div", "egrid");
    grade.appendChild(bloco("Pico", f1(t.kVA) + " kVA", nf(Math.round(t.W)) + " W · " + f1(t.I) + " A"));
    grade.appendChild(bloco("Típico", f1(t.tkVA) + " kVA", f1(t.tI) + " A"));
    grade.appendChild(bloco("Cabos", nf(nCabos), "de energia"));
    grade.appendChild(bloco("Gabinetes", nf(t.gab), r.screens.length + (r.screens.length === 1 ? " screen" : " screens")));
    root.appendChild(grade);
    var ft = t.fases;
    if (ft.length) {
      var cF = h("section", "sinal kcard"); cF.appendChild(h("h3", "kh", "Corrente por fase"));
      var fb = h("div", "efases"), maxF = Math.max.apply(null, ft.map(function (x) { return x.A; }));
      ft.forEach(function (f) {
        var l = h("div", "ef"); l.appendChild(h("span", "ef-n", "Fase " + f.fase));
        var tr = h("span", "etrack"), fl = document.createElement("i"); fl.style.width = (maxF ? f.A / maxF * 100 : 0) + "%"; fl.style.background = corFase(f.fase); tr.appendChild(fl); l.appendChild(tr);
        l.appendChild(h("span", "ef-v", f1(f.A) + " A · " + f.cabos + " cabos")); fb.appendChild(l);
      });
      cF.appendChild(fb); cF.appendChild(h("p", "note", "No mapa, cada cabo usa a cor da sua fase.")); root.appendChild(cF);
    } else root.appendChild(h("p", "note", "Esta configuração não faz rodízio de fases: os cabos usam a mesma fase."));
  }

  // Cabos: por painel (o do primeiro gabinete do cabo); clicar seleciona no mapa
  var cb = document.getElementById("e-cabos"); cb.textContent = "";
  var porPainel = {};
  r.screens.forEach(function (s) {
    s.cabos.forEach(function (k) { var t = k.cells[0].t; (porPainel[t.id] = porPainel[t.id] || { t: t, screen: s.nome, cabos: [] }).cabos.push({ k: k, key: chaveCabo(s, k) }); });
  });
  Object.keys(porPainel).map(function (id) { return porPainel[id]; }).sort(function (a, b) { return a.cabos[0].k.n - b.cabos[0].k.n; }).forEach(function (g) {
    var c = h("details", "sinal kcard egrupo"), n = g.cabos.length, id = g.t.id, cab = h("summary");
    c.open = !recolhidos[id];
    c.addEventListener("toggle", function () { recolhidos[id] = !c.open; });
    cab.appendChild(h("h3", "kh", nomeTela(g.t))); c.appendChild(cab);
    cab.appendChild(h("p", "note", n + (n === 1 ? " cabo · " : " cabos · ") + f1(g.cabos.reduce(function (a, o) { return a + o.k.A; }, 0)) + " A" + (r.screens.length > 1 ? " · " + g.screen : "")));
    var lista = h("div", "ecabos");
    g.cabos.forEach(function (o) {
      var k = o.k, key = o.key, tom = acTone(k.pct), b = h("button", "ec " + tom); b.type = "button"; b.setAttribute("data-cabo", key); b.setAttribute("aria-pressed", String(sel === key));
      var outros = k.telas.filter(function (id) { return id !== g.t.id; }).map(function (id) { var x = tiles.filter(function (t) { return t.id === id; })[0]; return x ? nomeTela(x) : ""; }).join(", ");
      if (outros) b.title = "Continua em " + outros;
      b.appendChild(h("span", "ec-n", "Cabo " + k.n + (k.fase ? " · " + k.fase : "") + (outros ? " +" : "")));
      var tr = h("span", "etrack"), fl = document.createElement("i"); fl.style.width = Math.min(100, k.pct) + "%"; if (tom !== "warn" && tom !== "over") fl.style.background = corCabo(k); tr.appendChild(fl); b.appendChild(tr);
      b.appendChild(h("span", "ec-v", k.cells.length + " gab. · " + f1(k.A) + " / " + k.rating + " A"));
      b.addEventListener("click", function () { selecionar(key); });
      lista.appendChild(b);
    });
    c.appendChild(lista); cb.appendChild(c);
  });
  if (!r.screens.length) cb.appendChild(h("p", "empty", "Sem cabos: adicione painéis."));
  desenharMapa(r);
}

function csvCabos() {
  var r = calcular(), rows = [["screen", "cabo", "fase", "paineis", "gabinetes", "corrente_A", "limite_A", "uso_pct", "conector", "gabinete"]];
  r.screens.forEach(function (s) {
    s.cabos.forEach(function (k) { rows.push([s.nome, k.n, k.fase || "", k.telas.join("+"), k.cells.length, f1(k.A), k.rating, Math.round(k.pct), k.conector, cabNome(k.cells[0].t)]); });
  });
  return csv(rows);
}

export function init() {
  ESTORE = chave("eletrica");
  var sv = null;
  try { sv = JSON.parse(localStorage.getItem(ESTORE) || "null"); } catch (e) {}
  cfg = limpa(sv);
  var sel = document.getElementById("e-vk");
  Object.keys(VOLT).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = voltNome(k); sel.appendChild(o); });
  sel.value = cfg.vk;
  sel.addEventListener("change", function () { cfg.vk = limpa({ vk: sel.value }).vk; salvar(); renderEletrica(); });
  [["e-bri", "brilho"], ["e-con", "conteudo"], ["e-mar", "margem"]].forEach(function (p) {
    document.getElementById(p[0]).addEventListener("change", function (e) { var n = limpa(Object.assign({}, cfg, (function () { var o = {}; o[p[1]] = e.target.value; return o; })())); cfg = n; salvar(); renderEletrica(); });
  });
  svgE = document.getElementById("svg-e");
  ligarCores();
  viewE = makeViewer(svgE.parentNode, svgE, { label: "e-zlabel", lock: "e-lock", zin: "e-zin", zout: "e-zout", zfit: "e-zfit" },
    function () {}, undefined, function () { return caixaMapa; });
  var abas = document.querySelectorAll("#view-e .ktab");
  function abrirAba(b) {
    Array.prototype.forEach.call(abas, function (x) {
      var on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById("ep-" + x.getAttribute("data-kt")).hidden = !on;
    });
  }
  Array.prototype.forEach.call(abas, function (b, i) {
    b.addEventListener("click", function () { abrirAba(b); });
    b.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
      if (n < 0) return; n = (n + abas.length) % abas.length; e.preventDefault(); abas[n].focus(); abrirAba(abas[n]);
    });
  });
  abrirAba(abas[0]);
  Array.prototype.forEach.call(document.querySelectorAll("#e-vista .btn"), function (b) {
    b.addEventListener("click", function () {
      comparando = b.getAttribute("data-v") === "comp";
      Array.prototype.forEach.call(document.querySelectorAll("#e-vista .btn"), function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      document.getElementById("view-e").classList.toggle("comparando", comparando);
      renderEletrica();
      if (!comparando && viewE) viewE.apply();
    });
  });
  document.getElementById("e-csv").addEventListener("click", function () {
    if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; }
    saveFile("eletrica-cabos.csv", csvCabos());
  });
}

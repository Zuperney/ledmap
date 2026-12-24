import { tiles, groups, gname, res, nf, fmt, gabPx } from "./core.js";
import { makeViewer, caixaPx } from "./visor.js";
import { chave } from "./projetos.js";
import { cabDe, cabNome } from "./gabinetes.js";
import { cellEl, ports, routes, autoState, pname } from "./cabeamento.js";
import { snakePorTela } from "./auto-cabos.js";
import { desenharComparar } from "./eletrica-comparar.js";
import { VOLT, voltNome, phaseOf, phaseBalance, acTone, ampCab, typicalPerTile, dividirPorAmp } from "./eletrica-calc.js";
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
// antes = quantos cabos as Screens anteriores já têm: o rodízio de fases segue contando pelo palco todo (n é o da Screen)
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
      var A = seg.reduce(function (a, c) { return a + c.a; }, 0), n = cabos.length + 1;
      var rating = Math.min.apply(null, seg.map(function (c) { return cabDe(c.t).amp; }));
      cabos.push({ n: n, fase: phaseOf((antes || 0) + n, vc), cells: seg, A: A, rating: rating, pct: A / rating * 100, conector: cabDe(seg[0].t).conector, telas: seg.map(function (c) { return c.t.id; }).filter(function (v, i, a) { return a.indexOf(v) === i; }) });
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

// cor de cada fase no mapa (o par RS usa a cor de R e S juntos: uma cor por combinação)
var COR_FASE = { RS: "#f5a524", ST: "#3ecf8e", TR: "#4a97f0", R: "#f5a524", S: "#3ecf8e", T: "#4a97f0" };
function corFase(f) { return COR_FASE[f] || "#99a0b0"; }

var svgE, viewE, sel = "", ultimo = null, svgNS = "http://www.w3.org/2000/svg";
export { viewE };
function chaveCabo(s, k) { return s.id + "|" + k.n; }
function selecionar(c) { sel = sel === c ? "" : c; renderEletrica(); if (sel) { var b = document.querySelector('#e-cabos [data-cabo="' + sel + '"]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest" }); } }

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

function desenharMapa(r) {
  svgE.textContent = "";
  var bb = tiles.length ? caixaPx(tiles) : { x: 0, y: 0, w: 2000, h: 1000 };
  svgE.setAttribute("viewBox", [bb.x - 100, bb.y - 100, bb.w + 200, bb.h + 200].join(" "));
  var mk = function (nome, at, pai) { var e = document.createElementNS(svgNS, nome); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); pai.appendChild(e); return e; };
  var gc = mk("g", {}, svgE), gl = mk("g", { "pointer-events": "none" }, svgE);
  r.screens.forEach(function (s) {
    s.cabos.forEach(function (k) {
      var key = chaveCabo(s, k), cor = corFase(k.fase), apagado = sel && sel !== key, tom = acTone(k.pct);
      var pts = [];
      k.cells.forEach(function (c) {
        var q = res(c.t), p = gabPx(c.t, c.c, c.r);
        var rc = mk("rect", { "class": "ecell" + (apagado ? " off" : "") + (sel === key ? " sel" : ""), x: p[0], y: p[1], width: q.cw, height: q.ch, style: "--cor:" + cor, "data-cabo": key }, gc);
        rc.addEventListener("click", function () { selecionar(key); });
        pts.push([p[0] + 0.5 * q.cw, p[1] + 0.5 * q.ch, q.u]);
      });
      if (!pts.length) return;
      var g = mk("g", { "class": "ecabo" + (apagado ? " off" : "") }, gl);
      mk("polyline", { "class": "kline" + (tom === "over" ? " bad" : ""), points: pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "), stroke: tom === "over" ? "#ff6b6b" : cor, "stroke-width": sel === key ? 4 : 2.5, fill: "none" }, g);
      mk("circle", { "class": "kdot", cx: pts[0][0], cy: pts[0][1], r: pts[0][2] * 0.22, fill: cor }, g);
      var tg = mk("text", { "class": "ktag" + (tom === "over" ? " bad" : ""), x: pts[0][0] + pts[0][2] * 0.3, y: pts[0][1] - pts[0][2] * 0.3, "font-size": pts[0][2] * 0.5, "stroke-width": pts[0][2] * 0.15 }, g);
      tg.textContent = "C" + k.n + (tom === "warn" ? " !" : tom === "over" ? " !!" : "");
    });
  });
}

var comparando = false;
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
  document.getElementById("e-ger").textContent = r.screens.length ? "Gerador mínimo: " + f1(t.ger) + " kVA · " + voltNome(cfg.vk) : "";
  document.getElementById("e-stat").innerHTML = "<b>" + nf(t.gab) + "</b> gabinetes · <b>" + nCabos + "</b> cabos de energia · pico <b>" + f1(t.kVA) + "</b> kVA";

  // Resumo
  if (!r.screens.length) { root.appendChild(h("p", "empty", "A energia é calculada sozinha a partir dos painéis do Palco. Ainda não há painéis.")); root.appendChild((function () { var b = h("button", "btn pri", "Ir ao Palco e adicionar o primeiro painel"); b.type = "button"; b.addEventListener("click", function () { document.getElementById("tab-m").click(); }); return b; })()); }
  else {
    var cA = h("section", "sinal kcard"); cA.appendChild(h("h3", "kh", "Alertas"));
    if (al.length) { var ul = h("ol", "ealert"); al.forEach(function (x) { ul.appendChild(h("li", x.nivel, x.txt)); }); cA.appendChild(ul); }
    else cA.appendChild(h("p", "note", "Nenhum cabo acima de 80% e as fases estão equilibradas."));
    root.appendChild(cA);
    var cR = h("section", "sinal kcard"); cR.appendChild(h("h3", "kh", "Projeto · " + voltNome(cfg.vk)));
    var grade = h("div", "egrid");
    grade.appendChild(bloco("Gerador mínimo", f1(t.ger) + " kVA", "pico × 1,25 · típico ocupa " + t.gerPct + "%"));
    grade.appendChild(bloco("Pico", f1(t.kVA) + " kVA", nf(Math.round(t.W)) + " W · " + f1(t.I) + " A"));
    grade.appendChild(bloco("Típico", f1(t.tkVA) + " kVA", f1(t.tI) + " A (brilho " + cfg.brilho + "%, conteúdo " + cfg.conteudo + "%)"));
    grade.appendChild(bloco("Gabinetes", nf(t.gab), nCabos + " cabos de energia"));
    cR.appendChild(grade); root.appendChild(cR);
    var ft = t.fases;
    if (ft.length) {
      var cF = h("section", "sinal kcard"); cF.appendChild(h("h3", "kh", "Corrente por fase (palco todo)"));
      var fb = h("div", "efases"), maxF = Math.max.apply(null, ft.map(function (x) { return x.A; }));
      ft.forEach(function (f) {
        var l = h("div", "ef"); l.appendChild(h("span", "ef-n", "Fase " + f.fase));
        var tr = h("span", "etrack"), fl = document.createElement("i"); fl.style.width = (maxF ? f.A / maxF * 100 : 0) + "%"; fl.style.background = corFase(f.fase); tr.appendChild(fl); l.appendChild(tr);
        l.appendChild(h("span", "ef-v", f1(f.A) + " A · " + f.cabos + " cabos")); fb.appendChild(l);
      });
      cF.appendChild(fb); cF.appendChild(h("p", "note", "No mapa, cada cabo usa a cor da sua fase.")); root.appendChild(cF);
    } else root.appendChild(h("p", "note", "Esta configuração não faz rodízio de fases: os cabos usam a mesma fase."));
  }

  // Cabos: por Screen; clicar seleciona no mapa
  var cb = document.getElementById("e-cabos"); cb.textContent = "";
  r.screens.forEach(function (s) {
    var c = h("section", "sinal kcard"); c.appendChild(h("h3", "kh", s.nome));
    c.appendChild(h("p", "note", s.telas + (s.telas === 1 ? " painel" : " painéis") + " · " + nf(s.gab) + " gab. · " + f1(s.S / 1000) + " kVA · " + f1(s.I) + " A"));
    var lista = h("div", "ecabos");
    s.cabos.forEach(function (k) {
      var key = chaveCabo(s, k), b = h("button", "ec " + acTone(k.pct)); b.type = "button"; b.setAttribute("data-cabo", key); b.setAttribute("aria-pressed", String(sel === key));
      b.appendChild(h("span", "ec-n", "Cabo " + k.n + (k.fase ? " · " + k.fase : "")));
      var tr = h("span", "etrack"), fl = document.createElement("i"); fl.style.width = Math.min(100, k.pct) + "%"; tr.appendChild(fl); b.appendChild(tr);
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
  viewE = makeViewer(svgE.parentNode, svgE, { label: "e-zlabel", lock: "e-lock", zin: "e-zin", zout: "e-zout", zfit: "e-zfit" },
    function () {}, undefined, function () { return tiles.length ? caixaPx(tiles) : null; });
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

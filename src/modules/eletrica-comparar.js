// Comparar tensões: um cartão por ligação (pico e trabalho por fase) e o simulador de desequilíbrio.
// Só desenha: as contas estão em eletrica-calc.js e os números do projeto chegam de eletrica.js.
import { VOLT, voltNome, circuitos, correntes, geradorMin, partesDoPalco } from "./eletrica-calc.js";

var NS = "http://www.w3.org/2000/svg";
var LIGACOES = ["380_tri", "380_bi", "220_tri", "380_mono", "220_bi"];
var FIOS = { "380_tri": "3 fases + neutro", "380_bi": "2 fases + neutro", "220_tri": "3 fases, sem neutro", "380_mono": "1 fase + neutro", "220_bi": "2 fases, um circuito só" };
var COR = { R: "#f5a524", S: "#3ecf8e", T: "#4a97f0", F: "#f5a524", N: "#ff6b9d" };
var local = { "380_tri": true, "380_bi": true, "220_tri": true, "380_mono": true, "220_bi": true };
var aba = "comp", lig = "", regime = "pico", parte = null, dados = null, raiz = null, usar = null;

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function el(tag, at, pai, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }
function n0(v) { return Math.round(v).toLocaleString("pt-BR"); }
function cor(nome) { return COR[nome.charAt(0)] || COR.R; }
function svg(vb, rotulo) { return el("svg", { viewBox: vb, role: "img", "aria-label": rotulo }); }
function iguais(vk) { var c = circuitos(vk); return c.map(function () { return 1 / c.length; }); }
function seg(rotulo, itens, valor, escolher) {
  var s = h("div", "seg"); s.setAttribute("role", "group"); s.setAttribute("aria-label", rotulo);
  itens.forEach(function (it) { var b = h("button", "btn" + (it[0] === valor ? " on" : ""), it[1]); b.type = "button"; b.setAttribute("aria-pressed", String(it[0] === valor)); b.addEventListener("click", function () { escolher(it[0]); }); s.appendChild(b); });
  return s;
}
function cartao(titulo) { var c = h("div", "cmp-box"); if (titulo) c.appendChild(h("h3", "kh", titulo)); return c; }

// d = { pico, trab (VA), cabos, vk (em uso), brilho, conteudo }; aoUsar(vk) troca a ligação do projeto
export function desenharComparar(caixa, d, aoUsar) { raiz = caixa; dados = d; usar = aoUsar; desenhar(); }

function desenhar() {
  var rolagem = raiz.scrollTop;
  raiz.textContent = "";
  if (!dados.pico) { raiz.appendChild(h("p", "empty", "Adicione painéis no Palco para comparar as tensões.")); return; }
  var topo = h("div", "cmp-topo");
  topo.appendChild(seg("Vista", [["comp", "Comparar"], ["ent", "Entender o desequilíbrio"]], aba, function (v) { aba = v; desenhar(); }));
  topo.appendChild(h("span", "cmp-nota", "pico " + n0(dados.pico / 1000) + " kVA · trabalho " + n0(dados.trab / 1000) + " kVA"));
  raiz.appendChild(topo);
  if (aba === "comp") comparar(); else entender();
  raiz.scrollTop = rolagem;
}

function comparar() {
  var faz = h("div", "cmp-local"); faz.appendChild(h("span", "cmp-nota", "O local oferece:"));
  LIGACOES.forEach(function (vk) {
    var b = h("button", "btn" + (local[vk] ? " on" : ""), voltNome(vk).replace(/ \(.*\)/, "")); b.type = "button"; b.setAttribute("aria-pressed", String(local[vk]));
    b.addEventListener("click", function () { local[vk] = !local[vk]; desenhar(); });
    faz.appendChild(b);
  });
  raiz.appendChild(faz);

  var maior = dados.pico / VOLT["220_bi"].div;
  var melhor = LIGACOES.filter(function (v) { return local[v]; }).sort(function (a, b) { return VOLT[b].div - VOLT[a].div; })[0];
  var rec = h("div", "cmp-rec" + (melhor && VOLT[melhor].ph === 3 ? " ok" : " warn"));
  if (!melhor) rec.appendChild(h("span", null, "Marque ao menos uma ligação que o local oferece."));
  else {
    var menos = Math.round((1 - VOLT["220_bi"].div / VOLT[melhor].div) * 100);
    var motivo = VOLT[melhor].ph === 3 ? "Divide a carga em três fases." : VOLT[melhor].ph === 2 && VOLT[melhor].g === "380" ? "Divide a carga em duas fases; o neutro carrega tanto quanto cada uma." : "Concentra tudo em um circuito: só para telas pequenas. Peça uma ligação trifásica.";
    rec.appendChild(h("b", null, "Use " + voltNome(melhor)));
    rec.appendChild(h("span", null, n0(dados.pico / VOLT[melhor].div) + " A por fase no pico" + (menos > 0 ? ", " + menos + "% menos que ligar tudo em um circuito" : "") + ". " + motivo));
  }
  raiz.appendChild(rec);

  var grade = h("div", "cmp-cartoes");
  LIGACOES.forEach(function (vk) {
    var p = correntes(vk, dados.pico, iguais(vk)), t = correntes(vk, dados.trab, iguais(vk));
    var c = h("div", "cmp-c" + (vk === melhor ? " melhor" : "") + (local[vk] ? "" : " fora"));
    c.appendChild(h("h3", null, voltNome(vk).replace(/ \(.*\)/, "")));
    c.appendChild(h("small", null, FIOS[vk]));
    c.appendChild(h("b", "cmp-num", n0(p.linhas[0]) + " A"));
    c.appendChild(h("small", null, "no pico · " + n0(t.linhas[0]) + " A em trabalho"));
    var s = svg("0 0 150 130", voltNome(vk) + ": " + n0(p.linhas[0]) + " ampères por fio no pico"), ini = 75 - (p.linhas.length * 36 - 10) / 2;
    p.linhas.forEach(function (A, i) {
      var x = ini + i * 36, hp = A / maior * 108, ht = t.linhas[i] / maior * 108;
      el("rect", { x: x, y: 112 - hp, width: 26, height: hp, rx: 3, fill: cor(p.nomes[i]), "fill-opacity": .28 }, s);
      el("rect", { x: x, y: 112 - ht, width: 26, height: ht, rx: 3, fill: cor(p.nomes[i]) }, s);
      el("text", { x: x + 13, y: 126, "text-anchor": "middle", "class": "m" }, s, p.nomes[i]);
    });
    el("line", { x1: 4, x2: 146, y1: 112.5, y2: 112.5, "class": "eixo" }, s);
    c.appendChild(s);
    if (vk === dados.vk) c.appendChild(h("span", "cmp-uso", "Em uso no projeto"));
    else { var b = h("button", "btn", "Usar esta"); b.type = "button"; b.addEventListener("click", function () { usar(vk); }); c.appendChild(b); }
    grade.appendChild(c);
  });
  raiz.appendChild(grade);
  raiz.appendChild(h("p", "cmp-nota", "Barra clara: pico (tudo branco). Barra cheia: trabalho (brilho " + dados.brilho + "%, conteúdo " + dados.conteudo + "%). Mesma escala em todos os cartões, com a carga dividida por igual."));

  var rk = cartao("Corrente por fio no pico, da pior para a melhor"), g = svg("0 0 900 162", "Ranking de corrente por fio no pico");
  LIGACOES.slice().sort(function (a, b) { return VOLT[a].div - VOLT[b].div; }).forEach(function (vk, i) {
    var y = 4 + i * 32, A = dados.pico / VOLT[vk].div, tr = dados.trab / VOLT[vk].div, c = vk === melhor ? "#3ecf8e" : "#99a0b0";
    el("text", { x: 0, y: y + 15 }, g, voltNome(vk).replace(/ \(.*\)/, ""));
    el("rect", { x: 170, y: y, width: A / maior * 640, height: 22, rx: 3, fill: c, "fill-opacity": .3 }, g);
    el("rect", { x: 170, y: y, width: tr / maior * 640, height: 22, rx: 3, fill: c }, g);
    el("text", { x: 178 + A / maior * 640, y: y + 15 }, g, n0(A) + " A");
  });
  rk.appendChild(g); raiz.appendChild(rk);
}

function normaliza(v) { var s = v.reduce(function (a, b) { return a + b; }, 0); return v.map(function (x) { return x / s; }); }

function entender() {
  if (["380_tri", "380_bi", "220_tri"].indexOf(lig) < 0) lig = ["380_tri", "380_bi", "220_tri"].indexOf(dados.vk) >= 0 ? dados.vk : "380_tri";
  var nomes = circuitos(lig), doPalco = partesDoPalco(dados.cabos, lig);
  var p = parte || doPalco;
  var topo = h("div", "cmp-topo");
  topo.appendChild(seg("Ligação", [["380_tri", "380 V trifásico"], ["220_tri", "220 V trifásico"], ["380_bi", "380 V bifásico"]], lig, function (v) { lig = v; parte = null; desenhar(); }));
  topo.appendChild(seg("Regime", [["pico", "No pico"], ["trab", "Em trabalho"]], regime, function (v) { regime = v; desenhar(); }));
  raiz.appendChild(topo);

  var frase = h("p", "cmp-rec"); frase.setAttribute("role", "status"); raiz.appendChild(frase);
  var dois = h("div", "cmp-dois"), esq = cartao("Como a carga está dividida"), graf = h("div", "cmp-graf");
  var fios = cartao("Corrente em cada fio"), ger = cartao("Gerador mínimo (pico × 1,25)"), tempo = cartao(); tempo.className += " largo";
  var saidas = [];
  nomes.forEach(function (nome, i) {
    var l = h("label", "cmp-sl"), r = document.createElement("input"), v = h("span");
    var t = h("b", null, nome); t.style.color = cor(nome);
    r.type = "range"; r.min = 0; r.max = 100; r.setAttribute("aria-label", "Carga em " + nome);
    r.addEventListener("input", function () {
      var x = r.value / 100, atual = parte || doPalco, resto = atual.reduce(function (a, b, k) { return k === i ? a : a + b; }, 0);
      parte = atual.map(function (b, k) { return k === i ? x : resto > 0 ? b / resto * (1 - x) : (1 - x) / (atual.length - 1); });
      atualizar();
    });
    l.appendChild(t); l.appendChild(r); l.appendChild(v); esq.appendChild(l); saidas.push([r, v]);
  });
  var atalhos = h("div", "cmp-local");
  var tres = nomes.length === 3;
  [["Como está no projeto", null], ["Equilibrado", iguais(lig)], ["Um circuito pesado", normaliza(tres ? [6, 2, 2] : [8, 2])], tres ? ["Um circuito vazio", normaliza([1, 1, 0])] : null, ["Tudo em um", normaliza(tres ? [1, 0, 0] : [1, 0])]].forEach(function (a) {
    if (!a) return;
    var b = h("button", "btn", a[0]); b.type = "button"; b.addEventListener("click", function () { parte = a[1]; atualizar(); }); atalhos.appendChild(b);
  });
  esq.appendChild(atalhos);
  esq.appendChild(h("p", "cmp-nota", "Arraste um circuito: os outros repartem o resto. A carga total não muda."));
  graf.appendChild(fios); graf.appendChild(ger); graf.appendChild(tempo);
  dois.appendChild(esq); dois.appendChild(graf); raiz.appendChild(dois);
  raiz.appendChild(h("p", "cmp-nota", "Fontes chaveadas geram harmônicas que podem somar no neutro mesmo com as fases equilibradas; o gráfico mostra só a frequência principal. O surto de partida não é calculado. Cabos e proteção são dimensionados pelo eletricista."));

  function barras(box, itens, max, uni) {
    var g = svg("0 0 320 190", itens.map(function (i) { return i.nome + " " + n0(i.v) + uni; }).join(", ")), passo = 300 / itens.length, larg = Math.min(56, passo - 16);
    itens.forEach(function (it, i) {
      var x = 10 + i * passo + (passo - larg) / 2, alt = max ? it.v / max * 140 : 0;
      el("rect", { x: x, y: 165 - alt, width: larg, height: alt, rx: 4, fill: it.cor }, g);
      el("text", { x: x + larg / 2, y: 158 - alt, "text-anchor": "middle" }, g, n0(it.v) + uni);
      el("text", { x: x + larg / 2, y: 182, "text-anchor": "middle", "class": "m" }, g, it.nome);
    });
    el("line", { x1: 0, x2: 320, y1: 165.5, y2: 165.5, "class": "eixo" }, g);
    var velho = box.querySelector("svg"); if (velho) velho.remove(); box.appendChild(g);
  }
  function ondas(c, max) {
    var g = svg("0 0 700 190", "Formas de onda das fases" + (c.neutro != null ? " e do neutro" : "")), amp = 72 / max;
    el("line", { x1: 0, x2: 700, y1: 100, y2: 100, "class": "eixo" }, g);
    var onda = function (f, tom, larg) { var d = ""; for (var x = 0; x <= 700; x += 5) d += (x ? "L" : "M") + x + " " + (100 - f(x / 700 * 4 * Math.PI) * amp).toFixed(1); el("path", { d: d, fill: "none", stroke: tom, "stroke-width": larg }, g); };
    var fi = function (i) { return -i * 2 * Math.PI / 3; };
    c.linhas.forEach(function (A, i) { onda(function (w) { return A * Math.sin(w + fi(i)); }, cor(c.nomes[i]), 1.6); });
    if (c.neutro != null) onda(function (w) { return c.linhas.reduce(function (a, A, i) { return a + A * Math.sin(w + fi(i)); }, 0); }, COR.N, 3.5);
    c.nomes.concat(c.neutro != null ? ["Neutro"] : []).forEach(function (nome, i) { el("rect", { x: 8 + i * 70, y: 4, width: 10, height: 10, fill: nome === "Neutro" ? COR.N : cor(nome) }, g); el("text", { x: 22 + i * 70, y: 13 }, g, nome); });
    tempo.textContent = "";
    tempo.appendChild(h("h3", "kh", c.neutro != null ? "As fases e o neutro no tempo" : "As três fases no tempo (esta ligação não tem neutro)"));
    tempo.appendChild(g);
  }
  function atualizar() {
    var p = parte || doPalco, S = regime === "pico" ? dados.pico : dados.trab;
    saidas.forEach(function (s, i) { s[0].value = Math.round(p[i] * 100); s[0].style.setProperty("--p", s[0].value + "%"); s[1].textContent = Math.round(p[i] * 100) + "%"; });
    var c = correntes(lig, S, p), eq = correntes(lig, S, iguais(lig)), teto = S / 220;
    var itens = c.linhas.map(function (v, i) { return { v: v, nome: "Fase " + c.nomes[i], cor: cor(c.nomes[i]) }; });
    if (c.neutro != null) itens.push({ v: c.neutro, nome: "Neutro", cor: COR.N });
    barras(fios, itens, teto, " A");
    var ge = geradorMin(lig, correntes(lig, dados.pico, iguais(lig))), ga = geradorMin(lig, correntes(lig, dados.pico, p));
    var pior = geradorMin(lig, correntes(lig, dados.pico, p.map(function (_, i) { return i ? 0 : 1; })));
    barras(ger, [{ v: ge, nome: "Equilibrado", cor: "#3ecf8e" }, { v: ga, nome: "Como está", cor: ga > ge * 1.15 ? "#ff6b6b" : ga > ge * 1.02 ? "#f5a524" : "#3ecf8e" }], pior, " kVA");
    ondas(c, teto);
    var mx = Math.max.apply(null, c.linhas), mn = Math.min.apply(null, c.linhas), dif = mx ? Math.round((mx - mn) / mx * 100) : 0;
    frase.className = "cmp-rec " + (dif <= 10 ? "ok" : dif <= 20 ? "warn" : "bad");
    var neutro = c.neutro == null ? "" : lig === "380_bi" && dif <= 10 ? " No bifásico o neutro carrega " + n0(c.neutro) + " A mesmo equilibrado." : " Neutro com " + n0(c.neutro) + " A.";
    var extra = Math.round(ga - ge);
    frase.textContent = (dif <= 10 ? "Equilibrado: a fase mais carregada puxa " + n0(mx) + " A." : (dif <= 20 ? "Atenção: " : "Desequilibrado: ") + dif + "% de diferença entre as fases. A mais carregada vai a " + n0(mx) + " A (equilibrado seriam " + n0(eq.linhas[0]) + " A)" + (extra > 0 ? " e o gerador precisa de " + n0(extra) + " kVA a mais." : ".")) + neutro;
  }
  atualizar();
}

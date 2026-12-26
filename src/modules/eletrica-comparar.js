// Comparar tensões: um cartão por ligação (pico e trabalho por fase) e o simulador de desequilíbrio.
// Só desenha: as contas estão em eletrica-calc.js e os números do projeto chegam de eletrica.js.
import { COR_FASE, VOLT, voltNome, circuitos, correntes, geradorMin, partesDoPalco } from "./eletrica-calc.js";

var NS = "http://www.w3.org/2000/svg";
var LIGACOES = ["380_tri", "380_bi", "220_tri", "380_mono", "220_bi"];
var FIOS = { "380_tri": "3 fases + neutro", "380_bi": "2 fases + neutro", "220_tri": "3 fases, sem neutro", "380_mono": "1 fase + neutro", "220_bi": "2 fases, um circuito só" };
var local = { "380_tri": true, "380_bi": true, "220_tri": true, "380_mono": true, "220_bi": true };
var ver = "", antes = null, quadro = 0;
var aba = "comp", lig = "", regime = "pico", parte = null, dados = null, raiz = null, usar = null;

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function el(tag, at, pai, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }
function n0(v) { return Math.round(v).toLocaleString("pt-BR"); }
function cor(nome) { return COR_FASE[nome.charAt(0)] || COR_FASE.R; }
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

// condutores que alimentam o painel em cada ligação, com a carga dividida por igual; a corrente de cada um sai de correntes()
function condutores(vk, S) {
  var c = correntes(vk, S, iguais(vk));
  if (vk === "220_bi") return [{ nome: "Fase 1", A: c.linhas[0], cor: COR_FASE.R }, { nome: "Fase 2", A: c.linhas[0], cor: COR_FASE.S }];
  var l = c.linhas.map(function (A, i) { return { nome: c.nomes[i] === "F" ? "Fase" : "Fase " + c.nomes[i], A: A, cor: cor(c.nomes[i]) }; });
  if (c.neutro != null) l.push({ nome: "Neutro", A: c.neutro < 0.5 ? 0 : c.neutro, cor: COR_FASE.N });
  return l;
}
function nomeCurto(vk) { return voltNome(vk).replace(/ \(.*\)/, ""); }
function corrente(vk) { return dados.pico / VOLT[vk].div; }
function gerador(vk) { return geradorMin(vk, correntes(vk, dados.pico, iguais(vk))); }

function comparar() {
  var ordem = LIGACOES.slice().sort(function (a, b) { return VOLT[b].div - VOLT[a].div; });
  var melhor = ordem.filter(function (v) { return local[v]; })[0], pior = ordem[ordem.length - 1], maior = corrente(pior);
  if (LIGACOES.indexOf(ver) < 0) ver = dados.vk;

  var vezes = melhor ? maior / corrente(melhor) : 0;
  var rec = h("div", "cmp-rec" + (melhor && VOLT[melhor].ph === 3 ? " ok" : " warn"));
  if (!melhor) rec.appendChild(h("span", null, "Marque ao menos uma ligação que o local oferece."));
  else {
    var motivo = VOLT[melhor].ph === 3 ? "Divide a carga em três fases." : VOLT[melhor].ph === 2 && VOLT[melhor].g === "380" ? "Divide a carga em duas fases; o neutro carrega tanto quanto cada uma." : "Concentra tudo em um circuito: só para telas pequenas. Peça uma ligação trifásica.";
    rec.appendChild(h("b", null, "Use " + nomeCurto(melhor)));
    rec.appendChild(h("span", null, (vezes >= 1.05 ? (Math.round(vezes * 10) / 10).toLocaleString("pt-BR") + "× menos corrente por fio que " + nomeCurto(pior) + ". " : "") + motivo));
  }
  raiz.appendChild(rec);

  var dois = h("div", "cmp-palco"), lista = h("div", "cmp-lista"), painel = h("div", "cmp-box cmp-flux");
  lista.setAttribute("role", "group"); lista.setAttribute("aria-label", "Corrente por fio em cada ligação");
  var linhas = {};
  ordem.forEach(function (vk) {
    var b = h("button", "cmp-lin" + (local[vk] ? "" : " fora")); b.type = "button";
    var topo = h("span", "cmp-lin-t"); topo.appendChild(h("b", null, nomeCurto(vk)));
    if (vk === melhor) topo.appendChild(h("span", "cmp-tag ok", "✓ Recomendada"));
    if (vk === dados.vk) topo.appendChild(h("span", "cmp-tag", "Em uso"));
    topo.appendChild(h("span", "cmp-lin-v", n0(corrente(vk)) + " A"));
    var barra = h("span", "cmp-barra"), cheia = document.createElement("i"); cheia.style.width = corrente(vk) / maior * 100 + "%"; barra.appendChild(cheia);
    b.appendChild(topo); b.appendChild(barra); b.appendChild(h("small", null, FIOS[vk]));
    b.addEventListener("click", function () { ver = vk; atualizar(); });
    lista.appendChild(b); linhas[vk] = b;
  });
  var faz = h("div", "cmp-local"); faz.appendChild(h("span", "cmp-nota", "O local oferece:"));
  LIGACOES.forEach(function (vk) {
    var b = h("button", "btn" + (local[vk] ? " on" : ""), nomeCurto(vk)); b.type = "button"; b.setAttribute("aria-pressed", String(local[vk]));
    b.addEventListener("click", function () { local[vk] = !local[vk]; desenhar(); });
    faz.appendChild(b);
  });
  lista.appendChild(faz);
  dois.appendChild(lista); dois.appendChild(painel); raiz.appendChild(dois);

  // o desenho do fluxo: a espessura de cada condutor é a corrente, na mesma escala para todas as ligações
  var cab = h("div", "cmp-flux-t"), titulo = h("h3", null), acao = h("span"); cab.appendChild(titulo); cab.appendChild(acao); painel.appendChild(cab);
  var g = svg("0 0 720 340", ""), fios = [];
  el("rect", { x: 0, y: 105, width: 132, height: 130, rx: 10, "class": "fx-carga" }, g);
  el("text", { x: 66, y: 148, "text-anchor": "middle", "class": "m" }, g, "Carga no pico");
  el("text", { x: 66, y: 184, "text-anchor": "middle", "class": "fx-v" }, g, n0(dados.pico / 1000));
  el("text", { x: 66, y: 208, "text-anchor": "middle", "class": "m" }, g, "kVA");
  for (var i = 0; i < 4; i++) {
    var grupo = el("g", {}, g);
    fios.push({ g: grupo, pico: el("path", { fill: "none", "stroke-opacity": .3 }, grupo), trab: el("path", { fill: "none" }, grupo), luz: el("path", { fill: "none", "class": "fx-luz" }, grupo), nome: el("text", { x: 578, "class": "m" }, grupo), valor: el("text", { x: 578, "class": "fx-v" }, grupo) });
  }
  painel.appendChild(g);
  var leg = h("p", "cmp-nota", "Quanto mais grosso, mais corrente no fio. Faixa clara: pico (tudo branco). Faixa cheia: trabalho (brilho " + dados.brilho + "%, conteúdo " + dados.conteudo + "%)."); painel.appendChild(leg);
  var tiles = h("div", "cmp-tiles"); painel.appendChild(tiles);

  function pintar(lista, k) {
    var total = lista.reduce(function (a, w) { return a + w.A / maior * 96; }, 0) + (lista.length - 1) * 3, y0 = 170 - total / 2, slot = 320 / lista.length;
    fios.forEach(function (f, i) {
      var w = lista[i];
      f.g.style.display = w ? "" : "none";
      if (!w) return;
      var larg = w.A / maior * 96, a = y0 + larg / 2, b = 10 + slot * (i + .5);
      y0 += larg + 3;
      var d = "M132 " + a + "C340 " + a + " 360 " + b + " 565 " + b, vazio = w.A < 1;
      [f.pico, f.trab, f.luz].forEach(function (p) { p.setAttribute("d", d); p.setAttribute("stroke", w.cor); });
      f.pico.setAttribute("stroke-width", vazio ? 1.5 : larg); f.pico.setAttribute("stroke-opacity", vazio ? .7 : .3); f.pico.setAttribute("stroke-dasharray", vazio ? "5 6" : "none");
      f.trab.setAttribute("stroke-width", vazio ? 0 : Math.max(1.5, larg * k));
      f.luz.style.display = vazio ? "none" : "";
      f.nome.setAttribute("y", b - 8); f.nome.textContent = w.nome;
      f.valor.setAttribute("y", b + 18); f.valor.textContent = n0(w.A) + " A";
    });
  }
  function tile(rotulo, valor, sub) { var d = h("div", "cmp-tile"); d.appendChild(h("small", null, rotulo)); d.appendChild(h("b", null, valor)); d.appendChild(h("small", null, sub)); tiles.appendChild(d); }
  function atualizar() {
    var vk = ver, alvo = condutores(vk, dados.pico), k = dados.trab / dados.pico;
    LIGACOES.forEach(function (v) { linhas[v].setAttribute("aria-pressed", String(v === vk)); });
    titulo.textContent = voltNome(vk).replace(/ \(.*\)/, "") + " · " + FIOS[vk];
    g.setAttribute("aria-label", voltNome(vk) + ": " + alvo.map(function (w) { return w.nome + " " + n0(w.A) + " A"; }).join(", "));
    acao.textContent = "";
    if (vk === dados.vk) acao.appendChild(h("span", "cmp-tag", "Em uso no projeto"));
    else { var b = h("button", "btn pri", "Usar no projeto"); b.type = "button"; b.addEventListener("click", function () { usar(vk); }); acao.appendChild(b); }

    tiles.textContent = "";
    var p = corrente(vk), dif = Math.round((p / corrente(dados.vk) - 1) * 100);
    tile("Por fio no pico", n0(p) + " A", n0(p * k) + " A em trabalho");
    tile("Gerador mínimo", n0(gerador(vk)) + " kVA", "pico × 1,25, carga equilibrada");
    if (vk === dados.vk) tile("Contra " + nomeCurto(pior), vk === pior ? "a maior" : "−" + Math.round((1 - p / maior) * 100) + "%", vk === pior ? "corrente entre as opções" : "de corrente por fio");
    else tile("Contra a do projeto", (dif > 0 ? "+" : dif < 0 ? "−" : "") + Math.abs(dif) + "%", dif > 0 ? "mais corrente por fio" : dif < 0 ? "menos corrente por fio" : "a mesma corrente por fio");

    cancelAnimationFrame(quadro);
    var de = antes || alvo.map(function (w) { return { A: 0 }; }), ini = null, parado = matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden;
    var passo = function (t) {
      if (ini === null) ini = t;
      var x = parado ? 1 : Math.min(1, (t - ini) / 450), e = 1 - Math.pow(1 - x, 3);
      antes = alvo.map(function (w, i) { var A = de[i] ? de[i].A : 0; return { nome: w.nome, cor: w.cor, A: A + (w.A - A) * e }; });
      pintar(antes, k);
      if (x < 1) quadro = requestAnimationFrame(passo);
    };
    if (parado) passo(0); else { pintar(alvo.map(function (w, i) { return { nome: w.nome, cor: w.cor, A: de[i] ? de[i].A : 0 }; }), k); quadro = requestAnimationFrame(passo); }
  }
  atualizar();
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
    if (c.neutro != null) onda(function (w) { return c.linhas.reduce(function (a, A, i) { return a + A * Math.sin(w + fi(i)); }, 0); }, COR_FASE.N, 3.5);
    c.nomes.concat(c.neutro != null ? ["Neutro"] : []).forEach(function (nome, i) { el("rect", { x: 8 + i * 70, y: 4, width: 10, height: 10, fill: nome === "Neutro" ? COR_FASE.N : cor(nome) }, g); el("text", { x: 22 + i * 70, y: 13 }, g, nome); });
    tempo.textContent = "";
    tempo.appendChild(h("h3", "kh", c.neutro != null ? "As fases e o neutro no tempo" : "As três fases no tempo (esta ligação não tem neutro)"));
    tempo.appendChild(g);
  }
  function atualizar() {
    var p = parte || doPalco, S = regime === "pico" ? dados.pico : dados.trab;
    saidas.forEach(function (s, i) { s[0].value = Math.round(p[i] * 100); s[0].style.setProperty("--p", s[0].value + "%"); s[1].textContent = Math.round(p[i] * 100) + "%"; });
    var c = correntes(lig, S, p), eq = correntes(lig, S, iguais(lig)), teto = S / 220;
    var itens = c.linhas.map(function (v, i) { return { v: v, nome: "Fase " + c.nomes[i], cor: cor(c.nomes[i]) }; });
    if (c.neutro != null) itens.push({ v: c.neutro, nome: "Neutro", cor: COR_FASE.N });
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

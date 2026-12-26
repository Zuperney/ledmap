import { groups, gname } from "./core.js";
import { focoState, setFoco, sinalState, setSinal, setMaxPortas, resumoScreens, usoProcessadores, limiteTxt, onSinal, autoState, setAuto, distribuirAuto, compararEstrategias, kmsg, twoStep, vjState, setVJ, genlockState, setGenlock, ports, routes, contarEstados, portState, limiteRota, pname, simularSinal } from "./cabeamento.js";
import { snake, ordemPortas, esquemaDe, marcaPainel } from "./auto-cabos.js";
import { sugerirProcessador } from "./processadores.js";
import { colocarNaScreen } from "./screen-cartao.js";
import { preencherSelectProc, ligarSelectProc, abrirProcessadores, preencherSelectBackup, escolherBackup } from "./proc-ui.js";
import { abrirHub } from "./hub-ui.js";
import { tiles } from "./core.js";
import { capSugerida, limitePx, limpaSinal } from "./sinal.js";
import { nf } from "./core.js";

let escopo = "";
const $ = function (id) { return document.getElementById(id); };
const NOME_ESTRATEGIA = { continuo: "Menos portas", linha: "Linha", coluna: "Coluna", bloco: "Bloco" };

// Assistente de distribuição: tabela das quatro estratégias com a recomendada marcada. Comparar não muda nada; o clique no
// nome escolhe a estratégia e, já recabeia (como os cartões da estratégia).
function mostrarComparacao(r) {
    var box = $("ka-comp-res");
    box.textContent = "";
    box.hidden = false;
    if (!r.gabinetes) { box.appendChild(Object.assign(document.createElement("p"), { className: "hint", textContent: "Não há gabinetes livres para cabear (portas travadas ficam de fora)." })); return; }
    var cab = document.createElement("p"); cab.className = "hint";
    cab.textContent = r.gabinetes + " gabinetes · mínimo pela área: " + r.minimo + (r.minimo === 1 ? " porta" : " portas") + (r.oc ? " · overclock ligado" : "");
    box.appendChild(cab);
    // painel lateral é estreito: carga mínima e máxima numa coluna só, saltos só se alguma estratégia tiver, e o nome da
    // estratégia é o botão que a escolhe (a marcada é a que está em uso)
    var comSaltos = r.resultados.some(function (x) { return x.saltos > 0; });
    var tb = document.createElement("table"), hd = tb.createTHead().insertRow();
    [["Estratégia", "clique no nome para escolher"], ["Portas", "acima do limite entre parênteses"], ["Carga", "da porta mais vazia à mais cheia"], ["<50%", "portas com menos da metade da carga"]].concat(comSaltos ? [["Saltos", "cabos atravessando vão"]] : []).forEach(function (h) {
      var th = document.createElement("th"); th.textContent = h[0]; th.title = h[1]; hd.appendChild(th);
    });
    var corpo = tb.createTBody(), atual = autoState().estrategia;
    r.resultados.forEach(function (x) {
      var tr = corpo.insertRow(), rec = x.estrategia === r.recomendada, uso = x.estrategia === atual;
      if (rec) tr.className = "rec";
      var bt = document.createElement("button");
      bt.type = "button"; bt.className = "ka-nome";
      bt.textContent = (rec ? "★ " : "") + NOME_ESTRATEGIA[x.estrategia];
      bt.setAttribute("aria-pressed", String(uso));
      bt.title = uso ? "Estratégia em uso" : "Usar " + NOME_ESTRATEGIA[x.estrategia];
      bt.addEventListener("click", function () {
        if (uso) return;
        $("ka-estrategia").value = x.estrategia;
        $("ka-estrategia").dispatchEvent(new Event("change", { bubbles: true }));
        mostrarComparacao(r);
        kmsg("Estratégia " + NOME_ESTRATEGIA[x.estrategia] + " escolhida. Clique em Cabear para aplicar.", "ok");
        aplicarSeVivo();
      });
      tr.insertCell().appendChild(bt);
      var carga = Math.round(x.cargaMin * 100) + "–" + Math.round(x.cargaMax * 100) + "%";
      [x.portas + (x.excede ? " (" + x.excede + ")" : ""), carga, String(x.abaixo50)].concat(comSaltos ? [String(x.saltos)] : []).forEach(function (v) { tr.insertCell().textContent = v; });
    });
    box.appendChild(tb);
    if (r.recomendada) {
      var p = document.createElement("p"); p.className = "hint";
      p.textContent = "Recomendada: " + NOME_ESTRATEGIA[r.recomendada] + " (" + r.motivo + "). Clique num nome para usar.";
      box.appendChild(p);
    }
    box.scrollIntoView({ block: "nearest" }); // o resultado abre no fim do painel, muitas vezes fora da vista
  }

function cfgEscopo() { var st = sinalState(); return escopo ? (st.sinalScreens[escopo] || st.sinal) : st.sinal; }

// o que o cabeamento automático muda: o painel em foco ou, sem foco, todos
function escopoAtual() { var f = focoState(); return f ? "t:" + f : "*"; }
var focoAntes = "";
function desenharFoco() {
  var box = $("k-foco"), f = focoState(), sig = f + "|" + tiles.map(function (t) { return t.id + t.name; }).join(",");
  if (f !== focoAntes) { focoAntes = f; $("ka-comp-res").hidden = true; }
  var t = tiles.filter(function (x) { return x.id === f; })[0];
  $("ka-alvo").textContent = $("ka-alvo").title = tiles.length < 2 ? "" : t ? "Muda só " + (t.name || t.id) : "Muda todos os painéis";
  box.hidden = tiles.length < 2;
  if (box.getAttribute("data-sig") === sig) return;
  box.setAttribute("data-sig", sig);
  box.textContent = "";
  [{ id: "", name: "Todos" }].concat(tiles).forEach(function (x) {
    var b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = x.name || x.id;
    b.setAttribute("aria-pressed", String(x.id === f));
    b.addEventListener("click", function () { setFoco(x.id); });
    box.appendChild(b);
  });
}

function preencherAuto() {
    desenharFoco();
    $("ka-livre").checked = !!autoState().livre;
    $("ka-canto").value = autoState().corner;
    $("ka-sentido").value = autoState().routing;
    $("ka-ordem").value = autoState().ordem;
    $("ka-ordem-canto").value = autoState().ordemCanto;
    desenharTopo(); marcarTopo();
    desenharOrdem(); marcarOrdem();
    $("ka-estrategia").value = autoState().estrategia;
    marcarEstrategia();
    if (document.activeElement !== $("ka-salto")) $("ka-salto").value = autoState().salto;
    $("ka-paineis").checked = autoState().paineis;
  }

// cartões da estratégia (aba Distribuir): espelham o select escondido #ka-estrategia, que continua sendo a fonte do valor
function marcarEstrategia() {
  var v = $("ka-estrategia").value;
  Array.prototype.forEach.call(document.querySelectorAll("#ka-cards .kest"), function (b) {
    var on = b.getAttribute("data-v") === v;
    b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
  });
}

// marcas das rotas que saíram do Cabear, guardadas neste navegador: o app recarrega a página a cada painel editado no Palco,
// e sem isto ele esqueceria que os cabos são automáticos. Valem também depois de desfazer
const MARCAS = "ledmap-cabear-marcas";
function lerMarcas() { try { var l = JSON.parse(localStorage.getItem(MARCAS)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function ehAuto(id, marcas) { var m = marcaPainel(ports, routes, id); return !m || marcas.indexOf(m) >= 0; }
function alvos() { var f = focoState(); return tiles.map(function (t) { return t.id; }).filter(function (id) { return !f || id === f; }); }

// cabeia o painel em foco (ou todos) com a configuração atual (o botão Cabear e a escolha de um ícone usam a mesma função).
// soOrdem = o clique foi em "Onde entra o próximo cabo"
function cabear(soOrdem) {
  // uma porta pode atravessar painéis: recabear um muda a marca do vizinho, que continua automático se já era
  var marcas = lerMarcas(), al = alvos(), autos = tiles.map(function (t) { return t.id; }).filter(function (id) { return al.indexOf(id) >= 0 || ehAuto(id, marcas); });
  var r = distribuirAuto(escopoAtual());
  // a marca de quem não mudou volta para o fim da lista, para não sair no corte
  autos.forEach(function (id) { var m = marcaPainel(ports, routes, id); if (m) marcas = marcas.filter(function (x) { return x !== m; }).concat(m); });
  try { localStorage.setItem(MARCAS, JSON.stringify(marcas.slice(-1000))); } catch (e) {}
  var extra = (r.travadas ? " " + r.travadas + (r.travadas === 1 ? " porta travada ficou" : " portas travadas ficaram") + " como estava." : "") +
    (r.pequenas ? " " + r.pequenas + (r.pequenas === 1 ? " porta ficou" : " portas ficaram") + " com poucos gabinetes (a forma obriga ou vale ajustar à mão)." : "") +
    (r.saltos ? " " + r.saltos + (r.saltos === 1 ? " salto de vão." : " saltos de vão.") : "");
  if (r.aviso && !r.portas) kmsg(r.aviso);
  else if (soOrdem === true && r.ordemIndiferente) kmsg("Aqui as quatro opções dão a mesma ordem. A diferença só aparece com portas em mais de uma linha e mais de uma coluna.", "ok");
  else kmsg((r.portas === 1 ? "1 porta criada para " : r.portas + " portas criadas para ") + (r.gabinetes === 1 ? "1 gabinete." : r.gabinetes + " gabinetes.") + extra + (r.aviso ? " " + r.aviso : "") + " Ctrl+Z desfaz.", "ok");
}
// há cabo no que vai ser mudado? (o painel em foco, ou qualquer um)
function temRotas() { var f = focoState(); return ports.some(function (p) { return (routes[p.id] || []).some(function (k) { return !f || k.indexOf(f + ":") === 0; }); }); }
// toda escolha reflete no desenho na hora
function aplicarSeVivo(soOrdem, soComCabo) {
  // ajustes do sinal não criam cabo do nada; escolher um ícone cria
  if (soComCabo && !temRotas()) return;
  // cabos feitos ou mexidos à mão não se apagam sozinhos
  var marcas = lerMarcas();
  if (!alvos().every(function (id) { return ehAuto(id, marcas); })) { kmsg("Não mexi nos cabos, porque podem ter sido feitos à mão. Para aplicar a escolha, clique em Cabear (Ctrl+Z desfaz).", "ok"); return; }
  cabear(soOrdem);
}

// grupos de escolha (radiogroup) e abas: um só Tab por grupo (tabindex rotativo) e setas/Home/End movem e escolhem, como manda o padrão ARIA
function ligarSetas(box, sel) {
  function itens() { return Array.prototype.slice.call(box.querySelectorAll(sel)); }
  function rotativo() {
    var its = itens(), on = its.filter(function (b) { return b.getAttribute("aria-checked") === "true" || b.getAttribute("aria-selected") === "true"; })[0] || its[0];
    its.forEach(function (b) { b.tabIndex = b === on ? 0 : -1; });
  }
  box.addEventListener("keydown", function (e) {
    var its = itens(), i = its.indexOf(document.activeElement), k = e.key, n = -1;
    if (i < 0) return;
    if (k === "ArrowRight" || k === "ArrowDown") n = (i + 1) % its.length;
    else if (k === "ArrowLeft" || k === "ArrowUp") n = (i - 1 + its.length) % its.length;
    else if (k === "Home") n = 0; else if (k === "End") n = its.length - 1;
    if (n < 0) return;
    e.preventDefault(); its[n].focus(); its[n].click(); rotativo();
  });
  new MutationObserver(rotativo).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked", "aria-selected"] });
  rotativo();
}

// ---- ícones: ordem das portas (bloco 3 × 3 numerado), caminho do cabo e canto de entrada ----
// os desenhos saem das mesmas funções que cabeiam (ordemPortas, snake), então mostram o que de fato acontece
var CANTOS = { bl: "embaixo à esquerda", br: "embaixo à direita", tl: "em cima à esquerda", tr: "em cima à direita" };
// os quatro sentidos a partir de um canto de entrada: coluna e linha em sobe e desce, linha e coluna em zigzag
function sentidos(canto) {
  var c = canto || $("ka-canto").value, baixo = c.charAt(0) === "b", esq = c.charAt(1) === "l";
  var lado = esq ? "direita" : "esquerda", volta = esq ? "esquerda" : "direita", linha = "linha de " + (baixo ? "cima" : "baixo");
  return [
    (baixo ? "sobe por uma coluna e desce" : "desce por uma coluna e sobe") + " pela seguinte",
    "vai para a " + lado + " e volta na " + linha,
    "sempre para a " + lado + "; a " + linha + " recomeça da " + volta,
    "sempre " + (baixo ? "subindo" : "descendo") + "; a coluna seguinte recomeça de " + (baixo ? "baixo" : "cima")
  ];
}
// caminho do cabo: por coluna (em cima) ou por linha (embaixo), a partir de cada canto. [eixo, canto]
var CAMINHOS = [];
["updown", "zigzag"].forEach(function (eixo) { ["bl", "br", "tl", "tr"].forEach(function (c) { CAMINHOS.push([eixo, c]); }); });
function ehZigzag() { return /-z$/.test($("ka-sentido").value); }
function svgEl(tag, at, pai) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in at) e.setAttribute(k, at[k]); if (pai) pai.appendChild(e); return e; }
function icone(vb) { return svgEl("svg", { viewBox: vb, "aria-hidden": "true" }); }

// ícones no estilo do Quick Topo do Unico: a linha do cabo num bloco 3 × 3, azul onde começa e laranja onde termina.
// Os pontos saem das mesmas funções que cabeiam (ordemPortas, snake), então mostram o que de fato acontece
function quickTopo(cels, curvo) {
  var svg = icone("0 0 24 24"), pts = cels.map(function (c) { return [5 + c.x * 7, 5 + c.y * 7]; }), d = "M" + pts[0];
  function ate(a, b, r) { var dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [a[0] + dx * r / n, a[1] + dy * r / n]; }
  for (var i = 1; i < pts.length; i++) {
    var p = pts[i], a = pts[i - 1], b = pts[i + 1];
    var reto = !b || (p[0] - a[0]) * (b[1] - p[1]) === (p[1] - a[1]) * (b[0] - p[0]);
    d += !curvo || reto ? "L" + p : "L" + ate(p, a, 3.5) + "Q" + p + " " + ate(p, b, 3.5);
  }
  svgEl("path", { d: d, "class": "qt-l" }, svg);
  [[pts[0], "qt-ini"], [pts[pts.length - 1], "qt-fim"]].forEach(function (q) { svgEl("circle", { cx: q[0][0], cy: q[0][1], r: 2.6, "class": q[1] }, svg); });
  return svg;
}
function bloco3() { var c = [], x, y; for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) c.push({ x: x, y: y }); return c; }

// as 16 opções, na ordem da grade: em cima sobe e desce, embaixo zigzag; à esquerda por linha, à direita por coluna
var QT_CANTOS = ["bl", "tl", "br", "tr"];
function opcoes(linha, coluna) {
  var out = [];
  [false, true].forEach(function (z) { [linha, coluna].forEach(function (eixo) { QT_CANTOS.forEach(function (c) { out.push([eixo, c, z]); }); }); });
  return out;
}
var CAMINHOS = opcoes("zigzag", "updown"), ORDENS = [];
["row", "col"].forEach(function (eixo) { [false, true].forEach(function (z) { QT_CANTOS.forEach(function (c) { ORDENS.push([eixo, c, z]); }); }); });
function montarGrade(box, itens, escolher, marcar, desc) {
  if (box.children.length) return;
  itens.forEach(function (it, i) {
    if (i === 4) box.appendChild(document.createElement("i")).className = "qt-div";
    var b = document.createElement("button"); b.type = "button"; b.className = "ktp"; b.setAttribute("role", "radio");
    b.addEventListener("click", function () { escolher(it); });
    ["mouseenter", "focus"].forEach(function (ev) { b.addEventListener(ev, function () { $(desc).textContent = b.title; }); });
    ["mouseleave", "blur"].forEach(function (ev) { b.addEventListener(ev, function () { marcar(); }); });
    box.appendChild(b);
  });
  ligarSetas(box, ".ktp");
}

// onde entra o próximo cabo: [eixo, canto, zigzag]
function cantoOrdem() { return $("ka-ordem-canto").value || $("ka-canto").value; }
function escolherOrdem(it) {
  var ordem = it[0] + (it[2] ? "" : "-serp");
  $("ka-ordem-canto").value = it[1]; $("ka-ordem").value = ordem;
  $("ka-ordem").dispatchEvent(new Event("change", { bubbles: true }));
  marcarOrdem(); aplicarSeVivo(true);
}
// 3 × 3 cabos numerados: 1, 2 e 3 em azul, o 4 em laranja mostra onde entra a fileira seguinte
function iconeOrdem(ordem) {
  var svg = icone("0 0 32 32");
  ordem.forEach(function (c, i) { svgEl("rect", { x: c.x * 11.5, y: c.y * 11.5, width: 9, height: 9, rx: 2, "class": "qo-c" + (i < 4 ? " n" + (i + 1) : "") }, svg); });
  // caminho sutil por todos os quadrados, por baixo dos números: mostra para onde a entrada anda e onde ela volta
  var quatro = ordem.slice(0, 4);
  svgEl("polyline", { points: ordem.map(function (c) { return (c.x * 11.5 + 4.5) + "," + (c.y * 11.5 + 4.5); }).join(" "), "class": "qo-l" }, svg);
  quatro.forEach(function (c, i) { svgEl("text", { x: c.x * 11.5 + 4.5, y: c.y * 11.5 + 7.2, "class": "qo-n" + (i < 3 ? "" : " n4") }, svg).textContent = i + 1; });
  return svg;
}
function desenharOrdem() {
  var box = $("ka-ordem-ic");
  if (!box.children.length) {
    ORDENS.forEach(function (it, i) {
      if (i % 8 === 0) { var t = document.createElement("span"); t.className = "qo-t"; t.textContent = i ? "Por coluna" : "Por linha"; box.appendChild(t); }
      var b = document.createElement("button"); b.type = "button"; b.className = "ktp"; b.setAttribute("role", "radio");
      b.addEventListener("click", function () { escolherOrdem(it); });
      ["mouseenter", "focus"].forEach(function (ev) { b.addEventListener(ev, function () { $("ka-ordem-desc").textContent = b.title; }); });
      ["mouseleave", "blur"].forEach(function (ev) { b.addEventListener(ev, function () { marcarOrdem(); }); });
      var cels = bloco3(), portas = cels.map(function (c) { return [c]; });
      b.appendChild(iconeOrdem(ordemPortas(portas, esquemaDe(it[0], !it[2], it[1])).map(function (p) { return p[0]; })));
      box.appendChild(b);
    });
    ligarSetas(box, ".ktp:not([hidden])");
    // o alternador mantém o eixo e o canto e troca só o jeito de voltar
    Array.prototype.forEach.call($("ka-ordem-modo").children, function (b) {
      b.addEventListener("click", function () { escolherOrdem([$("ka-ordem").value.split("-")[0], cantoOrdem(), b.getAttribute("data-z") === "1"]); });
    });
    ligarSetas($("ka-ordem-modo"), ".btn");
  }
}
function marcarOrdem() {
  var serp = /serp/.test($("ka-ordem").value), eixo = $("ka-ordem").value.split("-")[0], canto = cantoOrdem();
  var bs = $("ka-ordem-ic").querySelectorAll(".ktp");
  Array.prototype.forEach.call($("ka-ordem-modo").children, function (b) {
    var on = (b.getAttribute("data-z") === "0") === serp;
    b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
  });
  ORDENS.forEach(function (it, i) {
    var b = bs[i], on = it[0] === eixo && it[1] === canto && it[2] !== serp;
    var s = sentidos(it[1]), frase = it[0] === "col" ? s[it[2] ? 3 : 0] : s[it[2] ? 2 : 1];
    b.hidden = it[2] === serp; // só o modo escolhido
    b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
    b.title = "Primeiro cabo " + CANTOS[it[1]] + ": " + frase;
    b.setAttribute("aria-label", b.title);
    if (on) $("ka-ordem-desc").textContent = b.title;
  });
}
// o select muda por programa: um "change" só grava tudo (o ouvinte lê os dois valores)
function escolherCaminho(it) {
  $("ka-canto").value = it[1]; $("ka-sentido").value = it[0] + (it[2] ? "-z" : "");
  $("ka-sentido").dispatchEvent(new Event("change", { bubbles: true }));
  marcarTopo(); marcarOrdem(); aplicarSeVivo();
}
function desenharTopo() {
  var box = $("ka-topo");
  montarGrade(box, CAMINHOS, escolherCaminho, marcarTopo, "ka-topo-desc");
  var bs = box.querySelectorAll(".ktp");
  CAMINHOS.forEach(function (it, i) {
    if (!bs[i].firstChild) bs[i].appendChild(quickTopo(snake(bloco3(), it[0] + (it[2] ? "-z" : ""), it[1]), !it[2]));
  });
}
function marcarTopo() {
  var v = $("ka-sentido").value, canto = $("ka-canto").value, bs = $("ka-topo").querySelectorAll(".ktp");
  CAMINHOS.forEach(function (it, i) {
    var b = bs[i], on = it[0] + (it[2] ? "-z" : "") === v && it[1] === canto;
    var s = sentidos(it[1]), frase = it[0] === "updown" ? s[it[2] ? 3 : 0] : s[it[2] ? 2 : 1];
    b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
    b.title = "Entra " + CANTOS[it[1]] + ": " + frase;
    b.setAttribute("aria-label", b.title);
    if (on) $("ka-topo-desc").textContent = b.title;
  });
}

function preencherEscopo() {
    var sel = $("ks-escopo"), v = escopo;
    sel.textContent = "";
    var o = document.createElement("option"); o.value = ""; o.textContent = "Padrão do projeto"; sel.appendChild(o);
    groups.forEach(function (g) { var x = document.createElement("option"); x.value = g.id; x.textContent = gname(g); sel.appendChild(x); });
    if (v && !groups.some(function (g) { return g.id === v; })) v = "";
    escopo = v; sel.value = v;
  }

export function atualizarSinal() {
    atualizarCaber();
    preencherEscopo();
    preencherAuto();
    var st = sinalState(), c = cfgEscopo(), tem = !!(escopo && st.sinalScreens[escopo]);
    if (document.activeElement !== $("ks-bits")) $("ks-bits").value = c.bits;
    if (document.activeElement !== $("ks-hz")) $("ks-hz").value = c.hz;
    if (document.activeElement !== $("ks-cap")) $("ks-cap").value = c.cap || "";
    if (document.activeElement !== $("ks-margem")) $("ks-margem").value = c.margem;
    $("ks-cap").placeholder = "auto: " + nf(capSugerida(c.bits));
    $("ks-padrao").hidden = !tem;
    var aviso = c.cap > 0 || c.bits === 8 || c.bits === 10 ? "" : " Para " + c.bits + " bits o valor é uma estimativa proporcional; confira no datasheet do processador e, se precisar, preencha o campo manualmente.";
    var folga = c.margem < 100 ? " Acima de " + nf(Math.floor(limitePx(c) * c.margem / 100)) + " px (" + c.margem + "%) a porta fica em Alerta: sem folga para trocar um gabinete ou subir a taxa de quadros." : " Margem em 100%: sem alerta, só o limite.";
    $("ks-info").textContent = (escopo && !tem ? "Esta Screen usa o padrão do projeto. " : "") + "Capacidade: " + nf(limitePx(c)) + " px por porta a " + c.hz + " Hz, " + c.bits + " bits." + folga + aviso;
    $("ks-max").value = st.maxPortas;
    $("ks-vj").checked = vjState();
    $("ks-genlock").checked = genlockState();
    $("ks-res").textContent = limiteTxt() + " px/porta";
    $("k-cfg-res").textContent = c.bits + " bits · " + c.hz + " Hz";
    // uma linha por Screen: portas pelo limite dela (o do processador ou o máximo manual), a escolha do processador e,
    // sem processador, a sugestão do catálogo (pelo maior entre o mínimo de área e as portas em uso)
    var box = $("ks-lista"), uso = {};
    box.textContent = "";
    usoProcessadores().forEach(function (u) { uso[u.id] = u; });
    // uma barra de carga por processador: portas em uso (com backup) sobre as úteis; vermelha se passou ou se há problema
    Object.keys(uso).forEach(function (id) {
      var u = uso[id], pct = u.uteis ? Math.round(u.usadas / u.uteis * 100) : 0, ruim = u.problemas.length > 0 || u.usadas > u.uteis;
      var w = document.createElement("div"); w.className = "pbar" + (ruim ? " bad" : pct >= 90 ? " alerta" : "");
      var t = document.createElement("span"); t.textContent = u.nome + ": " + u.usadas + " de " + u.uteis + " portas (" + pct + "%)";
      var b = document.createElement("span"); b.className = "bar"; var f = document.createElement("i"); f.style.width = Math.min(100, pct) + "%"; b.appendChild(f);
      w.title = u.screens.join(", ") + (u.problemas.length ? ": " + u.problemas.map(function (p) { return p.texto; }).join(" ") : ""); w.appendChild(t); w.appendChild(b); box.appendChild(w);
    });
    resumoScreens(groups).forEach(function (x) {
      var u = x.processador ? uso[x.processador] : null, ruim = u ? u.problemas.length > 0 : x.min > x.max || x.usadas + x.bkPortas > x.max;
      var d = document.createElement("div");
      d.className = "srow" + (ruim ? " bad" : "");
      var a = document.createElement("span"); a.textContent = x.nome + " · " + nf(x.px) + " px";
      var b = document.createElement("b"); b.textContent = x.usadas + (x.bkPortas ? " + " + x.bkPortas + " de backup" : "") + " em uso · mín. " + x.min + " de " + x.max + " · " + x.livres + (x.livres === 1 ? " livre" : " livres") + (ruim ? " ⚠" : "");
      b.title = "Portas livres ficam de reserva (backup de porta, gabinete extra, troca de última hora)." + (x.proc ? " Limite do " + x.proc.nome + (x.proc.reserva ? ", sem as " + x.proc.reserva + " de reserva" : "") + "." : " Limite: o máximo manual.");
      d.appendChild(a); d.appendChild(b);
      if (!x.id) {
        // painéis sem Screen: um clique cria a Screen com eles e abre a ficha do processador já sugerida (o caminho antigo eram 3 telas)
        var lp = document.createElement("div"); lp.className = "sproc";
        var bl = document.createElement("button"); bl.type = "button"; bl.className = "btn"; bl.textContent = "Ligar processador…";
        var sugS = sugerirProcessador({ portas: Math.max(x.min, x.usadas), w: x.w, h: x.h });
        bl.title = "Cria uma Screen com estes painéis e abre a ficha do processador" + (sugS ? ", já com a sugestão " + sugS.descricao : "") + ". Ao salvar, ele fica ligado e você volta aqui.";
        bl.addEventListener("click", function () {
          var gid = colocarNaScreen(tiles.filter(function (t) { return !t.grp; }).map(function (t) { return t.id; }), "__nova");
          abrirProcessadores({ paraScreen: gid, sugestao: sugS });
        });
        lp.appendChild(bl); d.appendChild(lp);
      }
      if (x.id) {
        var linha = document.createElement("div"); linha.className = "sproc";
        var sel = document.createElement("select"); sel.setAttribute("aria-label", "Processador da Screen " + x.nome);
        var sug = x.processador ? null : sugerirProcessador({ portas: Math.max(x.min, x.usadas), w: x.w, h: x.h });
        preencherSelectProc(sel, x.processador);
        ligarSelectProc(sel, x.id, function () { return sug; });
        linha.appendChild(sel);
        if (sug) {
          var bs = document.createElement("button"); bs.type = "button"; bs.className = "lnk";
          bs.textContent = "Sugestão: " + sug.descricao;
          bs.title = "O menor do catálogo para " + Math.max(x.min, x.usadas) + " portas e o retângulo de " + x.w + " × " + x.h + " px. Clique para criar e ligar à Screen.";
          bs.addEventListener("click", function () { abrirProcessadores({ paraScreen: x.id, sugestao: sug }); });
          linha.appendChild(bs);
        }
        d.appendChild(linha);
        // backup de porta (backup.js): o modo e quantos gabinetes uma falha apaga
        var lb = document.createElement("div"); lb.className = "sproc";
        var sb = document.createElement("select"); sb.setAttribute("aria-label", "Backup de porta da Screen " + x.nome);
        preencherSelectBackup(sb, x.backup, x.processador);
        sb.addEventListener("change", function () { escolherBackup(x.id, sb.value); });
        lb.appendChild(sb); d.appendChild(lb);
        if (x.usadas || x.backup) { var pb = document.createElement("p"); pb.className = "sbk"; pb.textContent = x.backupTxt; d.appendChild(pb); }
        if (u && u.problemas.length) { var pr = document.createElement("p"); pr.className = "sprob"; pr.textContent = u.problemas.map(function (p) { return p.texto; }).join(" "); d.appendChild(pr); }
      }
      box.appendChild(d);
    });
  }

function aplicar() {
    var c = limpaSinal({ bits: $("ks-bits").value, hz: $("ks-hz").value, cap: $("ks-cap").value, margem: $("ks-margem").value });
    var antes = contarEstados().bad, depois = simularSinal(escopo, c);
    // prévia: se a mudança fizer portas passarem do limite, mostra quais e só grava com o "Aplicar mesmo assim"
    if (depois.length > antes) { mostrarPrevia(c, depois); return; }
    esconderPrevia();
    setSinal(escopo, c);
    if (contarEstados().bad < antes) kmsg("As portas voltaram a caber no limite.", "ok");
  }
function esconderPrevia() { var b = $("ks-previa"); b.hidden = true; b.textContent = ""; }
function mostrarPrevia(c, lista) {
  var b = $("ks-previa"); b.textContent = "";
  var p = document.createElement("p");
  p.textContent = "Com " + c.bits + " bits e " + c.hz + " Hz, " + lista.length + (lista.length === 1 ? " porta passa" : " portas passam") + " do limite: " + lista.map(function (x) { return x.nome + " " + x.pct + "%"; }).join(", ") + ". Nada foi gravado ainda.";
  var ac = document.createElement("div"); ac.className = "kacts";
  var ok = document.createElement("button"); ok.type = "button"; ok.className = "btn"; ok.textContent = "Aplicar mesmo assim";
  ok.addEventListener("click", function () { esconderPrevia(); setSinal(escopo, c); kmsg("Sinal aplicado. Use Recabear portas cheias, ou Ctrl+Z para voltar."); });
  var no = document.createElement("button"); no.type = "button"; no.className = "btn"; no.textContent = "Cancelar";
  no.addEventListener("click", function () { esconderPrevia(); atualizarSinal(); });
  ac.appendChild(ok); ac.appendChild(no); b.appendChild(p); b.appendChild(ac); b.hidden = false;
}
// botão "Recabear portas cheias": só aparece com porta acima do limite
function atualizarCaber() { $("k-fit").hidden = !contarEstados().bad; }

// configuração do sinal num balão da barra: fecha ao tocar fora ou com Esc
function ligarConfig() {
  var box = $("k-cfg"), b = $("k-cfg-b");
  function abrir(v) { box.hidden = !v; b.setAttribute("aria-expanded", String(v)); }
  b.addEventListener("click", function () { abrir(box.hidden); });
  document.addEventListener("pointerdown", function (e) { if (!box.hidden && !e.target.closest(".kcfg-wrap")) abrir(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) abrir(false); });
}

export function init() {
  ligarConfig();
  $("ks-escopo").addEventListener("change", function (e) { escopo = e.target.value; atualizarSinal(); });
  ["ks-bits", "ks-hz", "ks-cap", "ks-margem"].forEach(function (id) { $(id).addEventListener("change", aplicar); });
  Array.prototype.forEach.call(document.querySelectorAll(".presets button"), function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var i = $(b.parentNode.getAttribute("data-for"));
        i.value = b.textContent;
        i.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  $("ks-max").addEventListener("change", function (e) { setMaxPortas(e.target.value); });
  $("ks-procs").addEventListener("click", function () { abrirProcessadores(); });
  $("ks-hub").addEventListener("click", function () { abrirHub(); });
  $("ks-genlock").addEventListener("change", function (e) { setGenlock(e.target.checked); });
  $("ks-vj").addEventListener("change", function (e) { setVJ(e.target.checked); kmsg(e.target.checked ? "Palco com VJ: cada processador precisa de programa, load-in e preview (Processadores e entradas…)." : ""); });
  $("ks-padrao").addEventListener("click", function () { setSinal(escopo, null); });
  ["ka-canto", "ka-sentido", "ka-estrategia", "ka-ordem", "ka-ordem-canto", "ka-salto", "ka-paineis", "ka-livre"].forEach(function (id) { $(id).addEventListener("change", function () { setAuto({ ordemCanto: $("ka-ordem-canto").value, corner: $("ka-canto").value, routing: $("ka-sentido").value, estrategia: $("ka-estrategia").value, ordem: $("ka-ordem").value, salto: $("ka-salto").value, paineis: $("ka-paineis").checked, livre: $("ka-livre").checked }); }); });
  ["ka-salto", "ka-paineis", "ka-livre"].forEach(function (id) { $(id).addEventListener("change", function () { aplicarSeVivo(false, true); }); });
  // a comparação vale para o escopo e a configuração de quando foi feita: mudou, some (a estratégia não conta, a comparação cobre as quatro)
  ["ka-canto", "ka-sentido", "ka-ordem", "ka-ordem-canto", "ka-salto", "ka-paineis", "ka-livre"].forEach(function (id) { $(id).addEventListener("change", function () { $("ka-comp-res").hidden = true; }); });
  $("ka-comp").addEventListener("click", function () { mostrarComparacao(compararEstrategias(escopoAtual())); });
  // sem rota nenhuma não há o que substituir: roda direto. Com rotas, pede o segundo clique (6 s) e o texto curto não muda a largura
  twoStep($("k-fit"), "Recabear portas cheias", "Confirmar?", cabear, { ms: 6000 });
  twoStep($("ka-go"), "Cabear", "Confirmar?", cabear, { skip: function () { return !temRotas(); }, ms: 6000 });
  $("ka-go").title = "Cabeia sozinho o painel em foco (ou todos, sem foco), com as escolhas de Cabear automático. Com rotas já feitas, pede para clicar de novo (\"Confirmar?\") e substitui as rotas; Ctrl+Z desfaz.";
  Array.prototype.forEach.call(document.querySelectorAll("#ka-cards .kest"), function (b) {
    b.addEventListener("click", function () { $("ka-estrategia").value = b.getAttribute("data-v"); $("ka-estrategia").dispatchEvent(new Event("change", { bubbles: true })); marcarEstrategia(); aplicarSeVivo(); });
  });
  $("ka-estrategia").addEventListener("change", marcarEstrategia);
  ligarSetas($("ka-cards"), ".kest");
  onSinal(atualizarSinal);
  atualizarSinal();
}

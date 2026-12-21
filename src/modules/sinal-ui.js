import { groups, gname } from "./core.js";
import { sinalState, setSinal, setMaxPortas, resumoScreens, usoProcessadores, limiteTxt, onSinal, autoState, setAuto, distribuirAuto, compararEstrategias, kmsg, twoStep, vjState, setVJ, genlockState, setGenlock, ports, routes, contarEstados, portState, limiteRota, pname, simularSinal } from "./cabeamento.js";
import { sugerirProcessador } from "./processadores.js";
import { colocarNaScreen } from "./screen-cartao.js";
import { preencherSelectProc, ligarSelectProc, abrirProcessadores, preencherSelectBackup, escolherBackup } from "./proc-ui.js";
import { abrirHub } from "./hub-ui.js";
import { tiles } from "./core.js";
import { capSugerida, limitePx, limpaSinal } from "./sinal.js";
import { nf } from "./core.js";

let escopo = "";
const $ = function (id) { return document.getElementById(id); };
const NOME_ESTRATEGIA = { continuo: "Contínuo", linha: "Linha", coluna: "Coluna", bloco: "Bloco" };

// Assistente de distribuição: tabela das quatro estratégias com a recomendada marcada. "Usar" só escolhe a estratégia;
// aplicar continua sendo o Distribuir (que pede confirmação).
function mostrarComparacao(r) {
    var box = $("ka-comp-res");
    box.textContent = "";
    box.hidden = false;
    if (!r.gabinetes) { box.appendChild(Object.assign(document.createElement("p"), { className: "hint", textContent: "Não há gabinetes livres nesse escopo (portas travadas ficam de fora)." })); return; }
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
      bt.title = uso ? "Estratégia em uso" : "Usar " + NOME_ESTRATEGIA[x.estrategia] + " (o Cabear aplica)";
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
      p.textContent = "Recomendada: " + NOME_ESTRATEGIA[r.recomendada] + " (" + r.motivo + "). Nada foi aplicado: escolha pelo nome e use Cabear.";
      box.appendChild(p);
    }
  }

function cfgEscopo() { var st = sinalState(); return escopo ? (st.sinalScreens[escopo] || st.sinal) : st.sinal; }

function preencherAuto() {
    var sel = $("ka-escopo"), v = sel.value || "*";
    sel.textContent = "";
    [["*", "Todos os painéis"]].concat(groups.map(function (g) { return [g.id, "Screen: " + gname(g)]; })).concat([["_", "Painéis sem Screen"]], tiles.map(function (t) { return ["t:" + t.id, "Só o painel " + t.id + " · " + t.name]; })).forEach(function (a) {
      var o = document.createElement("option"); o.value = a[0]; o.textContent = a[1]; sel.appendChild(o);
    });
    sel.value = Array.prototype.some.call(sel.options, function (o) { return o.value === v; }) ? v : "*";
    $("ka-canto").value = autoState().corner;
    $("ka-sentido").value = autoState().routing;
    desenharTopo(); marcarTopo();
    desenharOrdem(); marcarOrdem();
    $("ka-estrategia").value = autoState().estrategia;
    marcarEstrategia();
    $("ka-ordem").value = autoState().ordem;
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

// cabeia o escopo escolhido com a configuração atual (o botão Cabear e o "aplicar ao escolher" usam a mesma função)
function cabear() {
  var r = distribuirAuto($("ka-escopo").value);
  var extra = (r.travadas ? " " + r.travadas + (r.travadas === 1 ? " porta travada ficou" : " portas travadas ficaram") + " como estava." : "") +
    (r.pequenas ? " " + r.pequenas + (r.pequenas === 1 ? " porta ficou" : " portas ficaram") + " com poucos gabinetes (a forma obriga ou vale ajustar à mão)." : "") +
    (r.saltos ? " " + r.saltos + (r.saltos === 1 ? " salto de vão." : " saltos de vão.") : "");
  if (r.aviso && !r.portas) kmsg(r.aviso);
  else kmsg(r.portas + " portas criadas para " + r.gabinetes + " gabinetes." + extra + (r.aviso ? " " + r.aviso : "") + " Ctrl+Z desfaz.", "ok");
  ultimaAssinatura = assinaturaRotas();
}
// o que o cabeamento automático deixou: se as rotas mudarem depois (à mão, desfazer, outro projeto), o recabear ao escolher não age sozinho
var ultimaAssinatura = "";
function assinaturaRotas() { return JSON.stringify(ports.map(function (p) { return [p.id, routes[p.id] || []]; })); }
function temRotas() { return ports.some(function (p) { return (routes[p.id] || []).length; }); }
// escolheu um ícone ou cartão: com portas já criadas e "Aplicar ao escolher" ligado, recabeia na hora
function aplicarSeVivo() {
  if (!$("ka-live").checked) return;
  // só recabeia se já há gabinete numa porta (portas vazias recém-criadas não contam)
  if (!temRotas()) return;
  // rotas que não saíram do último Cabear (feitas à mão, anteriores ao projeto aberto ou restauradas pelo desfazer) não se apagam sozinhas
  if (assinaturaRotas() !== ultimaAssinatura) { kmsg("Há rotas que não vieram do último Cabear (feitas à mão, ou de antes): não recabeei sozinho. Clique em Cabear para recabear; Ctrl+Z desfaz.", "ok"); return; }
  cabear();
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

// ---- ordem das portas: 4 ícones (por linha ou coluna × leitura corrida ou serpentina) ----
var ORDENS = [
  ["row", "Por linha, em leitura", "Numera as portas linha por linha, sempre começando pela mesma ponta (como ler um texto). Cada linha de portas entra no mesmo lado."],
  ["row-serp", "Por linha, em serpentina", "Numera as portas linha por linha, mas a linha seguinte volta no sentido contrário. O próximo cabo entra perto de onde o anterior terminou."],
  ["col", "Por coluna, em leitura", "Numera as portas coluna por coluna (empilhado), sempre começando pela mesma ponta. Cada coluna de portas entra no mesmo lado."],
  ["col-serp", "Por coluna, em serpentina", "Numera as portas coluna por coluna, e a coluna seguinte vai no sentido contrário. O próximo cabo entra perto de onde o anterior terminou."]
];
function iconeOrdem(o) {
  var ns = "http://www.w3.org/2000/svg", col = o.indexOf("col") === 0, serp = /serp/.test(o), n = 3;
  var svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 44 30"); svg.setAttribute("aria-hidden", "true");
  function cx(i) { return 9 + i * 13; } function cy(j) { return 5 + j * 10; }
  function pt(l, k) { return col ? [cx(l), cy(k)] : [cx(k), cy(l)]; } // l = faixa (linha ou coluna), k = posição na faixa
  var i, j, r, el, ultimo = null, primeiro = null;
  for (i = 0; i < n; i++) for (j = 0; j < n; j++) { el = document.createElementNS(ns, "rect"); el.setAttribute("x", cx(i) - 4); el.setAttribute("y", cy(j) - 3); el.setAttribute("width", 8); el.setAttribute("height", 6); el.setAttribute("rx", 1); el.setAttribute("class", "tp-cel"); svg.appendChild(el); }
  function linha(a, b, tracejada) { el = document.createElementNS(ns, "line"); el.setAttribute("x1", a[0]); el.setAttribute("y1", a[1]); el.setAttribute("x2", b[0]); el.setAttribute("y2", b[1]); el.setAttribute("class", "tp-linha" + (tracejada ? " tp-salto" : "")); svg.appendChild(el); }
  for (r = 0; r < n; r++) {
    var inv = serp && r % 2, a = pt(r, inv ? n - 1 : 0), b = pt(r, inv ? 0 : n - 1);
    linha(a, b, false);
    if (!primeiro) primeiro = a;
    if (r < n - 1) linha(b, pt(r + 1, serp && (r + 1) % 2 ? n - 1 : 0), !serp);
    ultimo = b;
  }
  var d1 = document.createElementNS(ns, "circle"), d2 = document.createElementNS(ns, "circle");
  d1.setAttribute("cx", primeiro[0]); d1.setAttribute("cy", primeiro[1]); d1.setAttribute("r", 2.6); d1.setAttribute("class", "tp-ini");
  d2.setAttribute("cx", ultimo[0]); d2.setAttribute("cy", ultimo[1]); d2.setAttribute("r", 2.6); d2.setAttribute("class", "tp-fim");
  svg.appendChild(d1); svg.appendChild(d2);
  return svg;
}
function desenharOrdem() {
  var box = $("ka-ordem-ic");
  if (!box || box.children.length) return;
  ORDENS.forEach(function (o) {
    var b = document.createElement("button"); b.type = "button"; b.className = "ktp"; b.setAttribute("role", "radio"); b.setAttribute("data-o", o[0]);
    b.title = o[1] + ". " + o[2]; b.setAttribute("aria-label", o[1]); b.setAttribute("aria-describedby", "ka-ordem-desc");
    b.appendChild(iconeOrdem(o[0]));
    b.addEventListener("click", function () { $("ka-ordem").value = o[0]; $("ka-ordem").dispatchEvent(new Event("change", { bubbles: true })); marcarOrdem(); aplicarSeVivo(); });
    ["mouseenter", "focus"].forEach(function (ev) { b.addEventListener(ev, function () { $("ka-ordem-desc").textContent = o[1] + ": " + o[2]; }); });
    ["mouseleave", "blur"].forEach(function (ev) { b.addEventListener(ev, marcarOrdem); });
    box.appendChild(b);
  });
  ligarSetas(box, ".ktp");
  marcarOrdem();
}
function marcarOrdem() {
  var v = $("ka-ordem").value, o = ORDENS.filter(function (x) { return x[0] === v; })[0] || ORDENS[0];
  Array.prototype.forEach.call(document.querySelectorAll("#ka-ordem-ic .ktp"), function (b) { var on = b.getAttribute("data-o") === o[0]; b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on); });
  $("ka-ordem-desc").textContent = o[1] + ": " + o[2];
}

// ---- tipo de cabeamento: 8 ícones (4 cantos de entrada × serpentina vertical ou horizontal), no lugar dos selects Canto e Sentido ----
var CANTOS = { bl: "embaixo à esquerda", br: "embaixo à direita", tl: "em cima à esquerda", tr: "em cima à direita" };
function caminhoTopo(corner, routing) {
  var dir = corner === "br" || corner === "tr", baixo = corner === "bl" || corner === "br";
  var W = 44, H = 30, px = 6, py = 5, pts = [], n = routing === "updown" ? 4 : 3, i, a, b;
  var xs = [], ys = [];
  for (i = 0; i < 4; i++) xs.push(px + (W - 2 * px) * i / 3);
  for (i = 0; i < 3; i++) ys.push(py + (H - 2 * py) * i / 2);
  if (dir) xs.reverse();
  if (baixo) ys.reverse();
  var cima = ys[ys.length - 1], topo = ys[0], esq = xs[0], dirx = xs[xs.length - 1];
  if (routing === "updown") {
    var ini = baixo ? ys[0] : ys[ys.length - 1], fim = baixo ? ys[ys.length - 1] : ys[0];
    var a1 = ini, b1 = fim; // primeira coluna: do lado de entrada para o outro
    for (i = 0; i < n; i++) { a = i % 2 ? b1 : a1; b = i % 2 ? a1 : b1; pts.push([xs[i], a], [xs[i], b]); }
  } else {
    var x1 = xs[0], x2 = xs[xs.length - 1];
    for (i = 0; i < n; i++) { a = i % 2 ? x2 : x1; b = i % 2 ? x1 : x2; pts.push([a, ys[i]], [b, ys[i]]); }
  }
  return { pts: pts, W: W, H: H };
}
function iconeTopo(corner, routing) {
  var c = caminhoTopo(corner, routing), p = c.pts, ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 " + c.W + " " + c.H); svg.setAttribute("aria-hidden", "true");
  var pl = document.createElementNS(ns, "polyline"); pl.setAttribute("points", p.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ")); pl.setAttribute("class", "tp-linha");
  var d1 = document.createElementNS(ns, "circle"), d2 = document.createElementNS(ns, "circle");
  d1.setAttribute("cx", p[0][0]); d1.setAttribute("cy", p[0][1]); d1.setAttribute("r", 2.6); d1.setAttribute("class", "tp-ini");
  d2.setAttribute("cx", p[p.length - 1][0]); d2.setAttribute("cy", p[p.length - 1][1]); d2.setAttribute("r", 2.6); d2.setAttribute("class", "tp-fim");
  svg.appendChild(pl); svg.appendChild(d1); svg.appendChild(d2);
  return svg;
}
function descTopo(corner, routing) {
  var baixo = corner === "bl" || corner === "br", dir = corner === "br" || corner === "tr";
  return "Entra " + CANTOS[corner] + (routing === "updown"
    ? ": " + (baixo ? "sobe" : "desce") + " a primeira coluna, volta pela seguinte e segue assim (serpentina vertical)."
    : ": percorre a primeira linha para " + (dir ? "a esquerda" : "a direita") + ", volta pela seguinte e segue assim (serpentina horizontal).");
}
function desenharTopo() {
  var box = $("ka-topo");
  if (!box || box.children.length) return;
  [["updown", "br"], ["updown", "tr"], ["updown", "bl"], ["updown", "tl"], ["zigzag", "bl"], ["zigzag", "br"], ["zigzag", "tl"], ["zigzag", "tr"]].forEach(function (t) {
    var b = document.createElement("button"); b.type = "button"; b.className = "ktp"; b.setAttribute("role", "radio");
    b.setAttribute("data-corner", t[1]); b.setAttribute("data-routing", t[0]);
    b.title = descTopo(t[1], t[0]); b.setAttribute("aria-describedby", "ka-topo-desc");
    b.setAttribute("aria-label", "Entra " + CANTOS[t[1]] + ", serpentina " + (t[0] === "updown" ? "vertical" : "horizontal"));
    b.appendChild(iconeTopo(t[1], t[0]));
    b.addEventListener("click", function () {
      $("ka-canto").value = t[1]; $("ka-sentido").value = t[0];
      $("ka-canto").dispatchEvent(new Event("change", { bubbles: true }));
      marcarTopo(); aplicarSeVivo();
    });
    ["mouseenter", "focus"].forEach(function (ev) { b.addEventListener(ev, function () { $("ka-topo-desc").textContent = descTopo(t[1], t[0]); }); });
    ["mouseleave", "blur"].forEach(function (ev) { b.addEventListener(ev, marcarTopo); });
    box.appendChild(b);
  });
  ligarSetas(box, ".ktp");
  marcarTopo();
}
function marcarTopo() {
  var c = $("ka-canto").value, r = $("ka-sentido").value;
  Array.prototype.forEach.call(document.querySelectorAll("#ka-topo .ktp"), function (b) {
    var on = b.getAttribute("data-corner") === c && b.getAttribute("data-routing") === r;
    b.setAttribute("aria-checked", String(on)); b.classList.toggle("on", on);
  });
  $("ka-topo-desc").textContent = descTopo(c, r);
}

// abas internas do painel (Portas, Processadores, Cabear automático)
export function abrirSecaoCabeamento(nome) {
  Array.prototype.forEach.call(document.querySelectorAll("#view-k .ktab"), function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-kt") === nome)); });
  Array.prototype.forEach.call(document.querySelectorAll("#view-k .kpane"), function (p) { p.hidden = p.id !== "kp-" + nome; });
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
  ok.addEventListener("click", function () { esconderPrevia(); setSinal(escopo, c); kmsg("Sinal aplicado. Use Recabear para caber, ou Ctrl+Z para voltar."); });
  var no = document.createElement("button"); no.type = "button"; no.className = "btn"; no.textContent = "Cancelar";
  no.addEventListener("click", function () { esconderPrevia(); atualizarSinal(); });
  ac.appendChild(ok); ac.appendChild(no); b.appendChild(p); b.appendChild(ac); b.hidden = false;
}
// botão "Recabear para caber": só aparece com porta acima do limite
function atualizarCaber() { $("k-fit").hidden = !contarEstados().bad; }

export function init() {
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
  ["ka-canto", "ka-sentido", "ka-estrategia", "ka-ordem", "ka-salto", "ka-paineis"].forEach(function (id) { $(id).addEventListener("change", function () { setAuto({ corner: $("ka-canto").value, routing: $("ka-sentido").value, estrategia: $("ka-estrategia").value, ordem: $("ka-ordem").value, salto: $("ka-salto").value, paineis: $("ka-paineis").checked }); }); });
  // a comparação vale para o escopo e a configuração de quando foi feita: mudou, some (a estratégia não conta, a comparação cobre as quatro)
  ["ka-escopo", "ka-canto", "ka-sentido", "ka-ordem", "ka-salto", "ka-paineis"].forEach(function (id) { $(id).addEventListener("change", function () { $("ka-comp-res").hidden = true; }); });
  $("ka-comp").addEventListener("click", function () { mostrarComparacao(compararEstrategias($("ka-escopo").value)); });
  // sem rota nenhuma não há o que substituir: roda direto. Com rotas, pede o segundo clique (6 s) e o texto curto não muda a largura
  twoStep($("k-fit"), "Recabear para caber", "Confirmar?", cabear, { ms: 6000 });
  twoStep($("ka-go"), "Cabear", "Confirmar?", cabear, { skip: function () { return !temRotas(); }, ms: 6000 });
  $("ka-go").title = "Cabeia sozinho todos os painéis do escopo escolhido em Cabear automático, com a estratégia e o tipo de cabeamento escolhidos. Com rotas já feitas, pede para clicar de novo (\"Confirmar?\") e substitui as rotas; Ctrl+Z desfaz.";
  try { $("ka-live").checked = localStorage.getItem("ledmap-cabear-vivo") !== "0"; } catch (e) {}
  $("ka-live").addEventListener("change", function () { try { localStorage.setItem("ledmap-cabear-vivo", $("ka-live").checked ? "1" : "0"); } catch (e) {} });
  Array.prototype.forEach.call(document.querySelectorAll("#view-k .ktab"), function (b) { b.addEventListener("click", function () { abrirSecaoCabeamento(b.getAttribute("data-kt")); }); });
  Array.prototype.forEach.call(document.querySelectorAll("#ka-cards .kest"), function (b) {
    b.addEventListener("click", function () { $("ka-estrategia").value = b.getAttribute("data-v"); $("ka-estrategia").dispatchEvent(new Event("change", { bubbles: true })); marcarEstrategia(); aplicarSeVivo(); });
  });
  $("ka-estrategia").addEventListener("change", marcarEstrategia);
  ligarSetas($("ka-cards"), ".kest");
  var abas = document.querySelector("#view-k .ktabs");
  Array.prototype.forEach.call(abas.querySelectorAll(".ktab"), function (b) { b.setAttribute("aria-controls", "kp-" + b.getAttribute("data-kt")); });
  ligarSetas(abas, ".ktab");
  onSinal(atualizarSinal);
  atualizarSinal();
}

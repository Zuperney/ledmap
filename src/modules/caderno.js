/* Etapa 5 — Caderno: o que sai do projeto. Diagrama da cadeia de sinal (fonte → processador → portas → gabinetes) e a
   ficha do instalador (dados do projeto, gabinetes, Screens, portas e energia), prontas para imprimir ou salvar em PDF.
   Tudo é calculado dos dados que já existem (Palco, Cabeamento, Elétrica); este módulo não guarda nada. A única edição
   aqui é o meio físico (F3): meio, comprimento e conversor de cada trecho, sobre o diagrama, guardados no cabeamento. */
import { tiles, groups, res, nf, fmt, gname, blocosDe, CW, CH } from "./core.js";
import { cabDe, cabNome, pitchMm } from "./gabinetes.js";
import { ports, routes, cellEl, portState, limiteRota, pname, pcolor, sinalState, resumoScreens, usoProcessadores, diagRota, owners, avaliarTrechos, setTrecho, onTrechos, vjState, genlockState, hubState, problemasHub, trechoDe, materiaisState, setMateriais, equipeState, setEquipe, twoStep, pdfState, setPdf } from "./cabeamento.js";
import { fluxoDasEntradas, sinalTxt } from "./fluxo.js";
import { MEIOS, CONVERSORES, avaliarTrecho, saidaFibra } from "./meios.js";
import { listaDeMateriais, agruparMateriais, materiaisCsv, CATEGORIAS } from "./materiais.js";
import { estimarEquipe, MAX_EXTRAS } from "./equipe.js";
import { listaDeCabos, cabosCsv, textoComprimento } from "./lista-cabos.js";
import { PUBLICOS, ESCALAS, MARGEM_MM, CARIMBO_MM, MAX_ITENS_CHECK, publicoPorId, areaDoPublico, nomeFolha, aplicarPublico, ligarFolha, moverFolha, folhasLigadas, escalaDaPlanta, checklistEnergizar } from "./folhas.js";
import { desenharPlanta, medidaPlanta, MARGENS_MM } from "./planta.js";
import { lerGrade, porHorario, viradas, conflitos, linhaDoTempo } from "./programacao.js";
import { ORIGENS, tipoPorId, origemPorId, papelPorId, nomeEntrada } from "./entradas.js";
import { calcularSeguro, erroEletrica, eletricaState } from "./eletrica.js";
import { voltNome } from "./eletrica-calc.js";
import { checagemPreShow } from "./checagem.js";
import { projetoAtivo } from "./projetos.js";
import { palcosState, setCenarios, onCenarios, setProgramacao, onProgramacao } from "./palcos.js";
import { MAX_CENARIOS, proximoIdCenario, montarCenario, compararCenarios } from "./cenarios.js";
import { histTick } from "./historico.js";
import { resolver } from "./processadores.js";
import { cartoesExtras, textoMontagem } from "./serie-h.js";
import { paleta, desenharHub } from "./hub-desenho.js";
import { saveFile, pmsg, csv } from "./exportar.js";
import { folhasObra, ajustarObra, telas, secaoMapa } from "./obra.js";
import { nomeTela } from "./obra-vistas.js";
import { textoCases } from "./gabinetes.js";
import { TIPOS_NO } from "./hub.js";
import { docNaTela, docsMarcados, listaDeDocumentos } from "./documentos.js";
import { paginar, tamanhoFolha } from "./caderno-paginas.js";

var NS = "http://www.w3.org/2000/svg";
var MONO = "IBM Plex Mono, ui-monospace, Menlo, Consolas, monospace";
var ultimoSvg = null;

function $(id) { return document.getElementById(id); }
function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function s(tag, attrs, pai) {
  var e = document.createElementNS(NS, tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  if (pai) pai.appendChild(e);
  return e;
}

// ---- dados: o que o diagrama e a ficha mostram ----
export function coletarCadeia() {
  var porG = {};
  ports.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
    var r = (routes[p.id] || []).filter(function (k) { return cellEl[k]; });
    if (!r.length) return;
    var st = portState(r), lim = limiteRota(r), gid = cellEl[r[0]].t.grp || "", cabs = {};
    r.forEach(function (k) { cabs[cabNome(cellEl[k].t)] = 1; });
    (porG[gid] = porG[gid] || []).push({
      nome: pname(p), n: r.length, load: st.load, lim: lim, pct: lim ? Math.round(st.load / lim * 100) : 0,
      cls: st.cls, txt: st.txt, cabs: Object.keys(cabs).join(", "), cor: pcolor(p)
    });
  });
  var chaves = groups.map(function (g) { return { id: g.id, nome: gname(g) }; }).concat([{ id: "", nome: "Sem screen" }]);
  return chaves.map(function (c) { return { id: c.id, nome: c.nome, portas: porG[c.id] || [] }; }).filter(function (g) { return g.portas.length; });
}

// ---- diagrama de sinal (SVG autônomo, com cores resolvidas: serve para tela, impressão e PNG) ----

export function desenharDiagrama(claro) {
  var C = paleta(claro), gs = coletarCadeia(), maxP = sinalState().maxPortas, rsc = {}, trs = {};
  resumoScreens(groups).forEach(function (x) { rsc[x.id] = x; });
  avaliarTrechos().forEach(function (x) { trs[x.id] = x; });
  var W = 1200, ROW = 30, TOP = 56, svg = s("svg", { xmlns: NS, viewBox: "0 0 " + W + " 100", "font-family": MONO });
  var fundo = s("rect", { x: 0, y: 0, width: W, height: 100, fill: C.fundo }, svg);
  function txt(pai, x, y, str, tam, cor, peso, ancora) {
    var t = s("text", { x: x, y: y, "font-size": tam, fill: cor, "font-weight": peso || 400 }, pai);
    if (ancora) t.setAttribute("text-anchor", ancora);
    t.textContent = str; return t;
  }
  txt(svg, 20, 28, "Cadeia de sinal", 16, C.texto, 700);
  txt(svg, 20, 44, "origem → processador → portas → gabinetes (cada quadradinho é um gabinete, na ordem do cabo; PVW = entrada no preview)", 10, C.mudo);
  if (!gs.length) {
    txt(svg, 20, 90, "Nenhuma porta com cabeamento ainda. Trace as portas em Endereçamento › Cabeamento.", 12, C.mudo);
    svg.setAttribute("viewBox", "0 0 " + W + " 110"); fundo.setAttribute("height", 110);
    return svg;
  }
  var y = TOP, blocos = [];
  gs.forEach(function (g) {
    var alto = Math.max(90, g.portas.length * ROW + 10);
    blocos.push({ g: g, y: y, h: alto }); y += alto + 18;
  });
  // origens (F6): cada origem das entradas dos processadores é um ponto da cadeia, com as entradas que saem dela e um
  // fio até cada processador que ela alimenta. Sem entradas cadastradas, fica a fonte genérica.
  var porOrigem = {}, procs = {};
  blocos.forEach(function (b) { var x = rsc[b.g.id]; if (x && x.proc) procs[x.proc.id] = 1; });
  var variosProc = Object.keys(procs).length > 1;
  blocos.forEach(function (b) {
    var x = rsc[b.g.id], r = x && x.proc;
    (r ? r.entradas : []).forEach(function (e) {
      var o = porOrigem[e.origem] = porOrigem[e.origem] || { linhas: [], vistos: {}, blocos: [] }, k = r.id + ":" + e.id;
      if (!o.vistos[k]) {
        o.vistos[k] = 1;
        var l = (variosProc ? r.nome + ": " : "") + nomeEntrada(e) + " · " + tipoPorId(e.tipo).nome + (r.preview === e.id ? " · PVW" : "");
        o.linhas.push(l.length > 27 ? l.slice(0, 26) + "…" : l);
      }
      if (o.blocos.indexOf(b) < 0) o.blocos.push(b);
    });
  });
  var origens = ORIGENS.filter(function (o) { return porOrigem[o.id]; }).map(function (o) {
    var d = porOrigem[o.id], n = Math.min(d.linhas.length, 6) + (d.linhas.length > 6 ? 1 : 0);
    return { nome: o.nome, linhas: d.linhas, blocos: d.blocos, h: 34 + n * 13 };
  });
  if (!origens.length) origens = [{ nome: "Fonte de vídeo", linhas: [], blocos: blocos, h: 72, generica: true }];
  var altO = origens.reduce(function (a, o) { return a + o.h; }, 0) + (origens.length - 1) * 12;
  var total = Math.max(y + 6, TOP + altO + 12);
  var oy = TOP + Math.max(0, (total - TOP - 6 - altO) / 2);
  origens.forEach(function (o) {
    var gO = s("g", {}, svg), my = oy + o.h / 2;
    s("rect", { x: 20, y: oy, width: 150, height: o.h, rx: 8, fill: C.caixa, stroke: C.acento, "stroke-width": 1.5 }, gO);
    if (o.generica) { txt(gO, 95, oy + 30, o.nome, 12, C.texto, 700, "middle"); txt(gO, 95, oy + 48, "PC / servidor", 10, C.mudo, 400, "middle"); }
    else {
      txt(gO, 95, oy + 19, o.nome, 11, C.texto, 700, "middle");
      o.linhas.slice(0, 6).forEach(function (l, i) { txt(gO, 28, oy + 36 + i * 13, l, 9, C.mudo); });
      if (o.linhas.length > 6) txt(gO, 28, oy + 36 + 6 * 13, "+" + (o.linhas.length - 6) + " entradas", 9, C.mudo);
    }
    o.blocos.forEach(function (b) {
      var cy = b.y + b.h / 2;
      s("path", { d: "M170," + my + " C210," + my + " 210," + cy + " 250," + cy, fill: "none", stroke: C.linha, "stroke-width": 1.5 }, svg);
    });
    oy += o.h + 12;
  });
  blocos.forEach(function (b) {
    var g = b.g, cy = b.y + b.h / 2;
    var pr = s("g", {}, svg);
    s("rect", { x: 250, y: b.y, width: 180, height: b.h, rx: 8, fill: C.caixa, stroke: C.acento, "stroke-width": 1.5 }, pr);
    // com processador escolhido (F2): o nome dele, e portas e livres pelo limite dele (livres descontam as outras Screens)
    var x = rsc[g.id], pn = x && x.proc ? x.proc.nome : "Processador", lim = x ? x.max : maxP, livres = x ? x.livres : Math.max(0, maxP - g.portas.length);
    txt(pr, 340, cy - 20, pn.length > 22 ? pn.slice(0, 21) + "…" : pn, 12, C.texto, 700, "middle");
    var nome = g.nome.length > 22 ? g.nome.slice(0, 21) + "…" : g.nome;
    txt(pr, 340, cy - 3, nome, 11, C.acento, 600, "middle");
    txt(pr, 340, cy + 13, g.portas.length + (x && x.bkPortas ? "+" + x.bkPortas : "") + " de " + lim + " portas · " + livres + " livres", 10, C.mudo, 400, "middle");
    // meio físico até o LED (F3): meio e comprimento; vermelho com problema, apagado sem comprimento
    var tr = trs[g.id];
    if (tr) txt(pr, 340, cy + 29, rotuloTrecho(tr), 10, tr.av.problemas.length ? C.ruim : tr.trecho.comprimento === null ? C.mudo : C.ok, 600, "middle");
    var y0 = b.y + (b.h - g.portas.length * ROW) / 2;
    g.portas.forEach(function (p, i) {
      var py = y0 + i * ROW + ROW / 2, estado = p.cls === "ok" ? C.ok : p.cls === "oc" || p.cls === "alerta" ? C.aviso : p.cls === "bad" ? C.ruim : C.mudo;
      s("path", { d: "M430," + cy + " C455," + cy + " 445," + py + " 478," + py, fill: "none", stroke: p.cor, "stroke-width": 1.5 }, svg);
      s("rect", { x: 478, y: py - 11, width: 74, height: 22, rx: 5, fill: C.caixa, stroke: p.cor, "stroke-width": 1.5 }, svg);
      txt(svg, 515, py + 4, p.nome.length > 9 ? p.nome.slice(0, 8) + "…" : p.nome, 10, C.texto, 700, "middle");
      var max = 22, q = Math.min(p.n, max), x = 562;
      s("line", { x1: 552, y1: py, x2: 562, y2: py, stroke: p.cor, "stroke-width": 1.5 }, svg);
      for (var k = 0; k < q; k++) { s("rect", { x: x + k * 15, y: py - 6, width: 12, height: 12, rx: 2, fill: p.cor, opacity: 0.85 }, svg); if (k) s("line", { x1: x + k * 15 - 3, y1: py, x2: x + k * 15, y2: py, stroke: p.cor }, svg); }
      var fim = x + q * 15 + 4;
      if (p.n > max) txt(svg, fim, py + 4, "+" + (p.n - max), 10, C.mudo);
      txt(svg, 935, py + 4, p.n + " gab · " + nf(p.load) + " px · " + p.pct + "%", 10, estado, 600);
      txt(svg, W - 14, py + 4, p.txt, 10, estado, 700, "end");
    });
  });
  svg.setAttribute("viewBox", "0 0 " + W + " " + total); fundo.setAttribute("height", total);
  return svg;
}

function fmtM(m) { return m >= 1000 ? fmt(Math.round(m / 100) / 10) + " km" : fmt(m) + " m"; }
function rotuloTrecho(x) {
  var t = x.trecho, a = x.av;
  // cabe na caixa do processador (180 px): o nome do conversor fica na tabela acima do diagrama
  return (a.problemas.length ? "⚠ " : "→ ") + a.meio.curto + " · " + (t.comprimento === null ? "? m" : fmtM(t.comprimento)) + (a.conversor ? " · CVT" : "");
}

// ---- meio físico (F3): um trecho por Screen, do processador até o LED; mexer aqui refaz o caderno ----
function opcoes(sel, lista, valor) {
  lista.forEach(function (o) { var e = h("option", "", o[1]); e.value = o[0]; sel.appendChild(e); });
  sel.value = valor;
}
function conversoresTxt(a) {
  if (!a.meio.fibra) return "—";
  var nome = a.conversor ? a.conversor.nome : "conversor";
  return a.noLed + "× " + nome + " no LED" + (a.noProc === null ? " · confira se o processador tem saída de fibra" : a.noProc ? " + " + a.noProc + "× junto do processador (sem saída de fibra)" : "");
}
function editorTrechos() {
  var lista = avaliarTrechos();
  if (!lista.length) return null;
  var t = h("table", "r-tab r-trechos"), th = h("thead"), tr = h("tr"), tb = h("tbody");
  ["Screen", "Meio", "Comprimento (m)", "Conversor no LED", "Conversores", "Estado"].forEach(function (c) { tr.appendChild(h("th", "", c)); });
  th.appendChild(tr); t.appendChild(th);
  lista.forEach(function (x) {
    var r = h("tr"), a = x.av, tc = x.trecho;
    var c0 = h("td"); c0.appendChild(h("b", "", x.nome)); c0.appendChild(h("small", "", (x.proc ? x.proc.nome : "Processador") + " → LED")); r.appendChild(c0);
    var c1 = h("td"), sm = h("select");
    sm.setAttribute("aria-label", "Meio de " + x.nome);
    opcoes(sm, MEIOS.map(function (m) { return [m.id, m.nome + " · até " + fmtM(m.limite)]; }), tc.meio);
    sm.addEventListener("change", function () { setTrecho(x.id, { meio: sm.value }); });
    c1.appendChild(sm); r.appendChild(c1);
    var c2 = h("td", "num"), ic = h("input");
    ic.type = "number"; ic.min = "0"; ic.step = "0.1"; ic.inputMode = "decimal"; ic.placeholder = "a medir";
    ic.value = tc.comprimento === null ? "" : String(tc.comprimento);
    ic.setAttribute("aria-label", "Comprimento do trecho de " + x.nome + " em metros");
    ic.setAttribute("data-foco", x.id + ":m");
    ic.addEventListener("change", function () { setTrecho(x.id, { comprimento: ic.value === "" ? null : ic.value }); });
    c2.appendChild(ic); r.appendChild(c2);
    var c3 = h("td");
    if (a.meio.fibra) {
      var sc = h("select");
      sc.setAttribute("aria-label", "Conversor junto do LED de " + x.nome);
      opcoes(sc, [["", "Nenhum"]].concat(CONVERSORES.map(function (c) { return [c.id, c.nome]; })), tc.conversor);
      sc.addEventListener("change", function () { setTrecho(x.id, { conversor: sc.value }); });
      c3.appendChild(sc);
    } else c3.textContent = "—";
    r.appendChild(c3);
    r.appendChild(h("td", "", conversoresTxt(a)));
    var est = a.problemas.length ? a.problemas.map(function (p) { return p.texto; }).join(" ") : tc.comprimento === null ? "Falta medir o comprimento." : "Dentro do limite de " + fmtM(a.limite) + ".";
    r.appendChild(h("td", "r-est " + (a.problemas.length ? a.problemas[0].nivel : tc.comprimento === null ? "mudo" : "ok"), est));
    tb.appendChild(r);
  });
  t.appendChild(tb);
  var w = h("div", "tablewrap"); w.appendChild(t);
  var box = h("div", "r-meio"); box.appendChild(w);
  box.appendChild(h("p", "r-fonte", "Limites: " + MEIOS.map(function (m) { return m.tipo + " até " + fmtM(m.limite) + " (" + m.fonte + ")"; }).join("; ") + ". Conversor: " + CONVERSORES[0].fonte + "."));
  return box;
}

// ---- tabelas da ficha ----
function tabela(cabecas, linhas, classes) {
  var t = h("table", "r-tab"), th = h("thead"), tr = h("tr"), tb = h("tbody");
  cabecas.forEach(function (c, i) { var e = h("th", classes && classes[i] || "", c); tr.appendChild(e); });
  th.appendChild(tr); t.appendChild(th);
  linhas.forEach(function (l) { var r = h("tr"); l.forEach(function (c, i) { var e = h("td", classes && classes[i] || "", c); r.appendChild(e); }); tb.appendChild(r); });
  t.appendChild(tb);
  var w = h("div", "tablewrap"); w.appendChild(t); return w;
}
function secao(titulo, filho) { var d = h("section", "r-sec"); d.appendChild(h("h3", "", titulo)); d.appendChild(filho); return d; }
function ek(t, v) { var d = h("div", "ek"); d.appendChild(h("span", "ek-t", t)); d.appendChild(h("b", "ek-v", v)); return d; }

function nomeGab(g) { return (g.marca && g.nome.indexOf(g.marca) !== 0 ? g.marca + " " : "") + g.nome; }

// o que a lista de materiais (materiais.js) precisa do palco aberto
export function dadosMateriais() {
  var gabinetes = dadosGabinetes().map(function (o) { return { nome: nomeGab(o.g), n: o.n, placa: o.g.placa || "", placas: o.g.placas || 1, porCase: o.g.porCase || 0 }; });
  var jd = {};
  ports.forEach(function (p) { (routes[p.id] || []).forEach(function (k, i) { if (!i || !cellEl[k]) return; var nm = nomeGab(cabDe(cellEl[k].t)); jd[nm] = (jd[nm] || 0) + 1; }); });
  var rs = resumoScreens(groups), procR = {}, usados = {}, procs = [];
  palcosState().processadores.forEach(function (p) { var r = resolver(p); if (r) procR[r.id] = r; });
  rs.forEach(function (x) { if (x.processador) usados[x.processador] = "principal"; });
  rs.forEach(function (x) { if (x.backup && x.backup !== "mesmo" && !usados[x.backup]) usados[x.backup] = "backup"; });
  // série H montada: os cartões de entrada, de saída de vídeo e de preview entram como itens (os de saída LED já estão na descrição)
  Object.keys(usados).forEach(function (id) { var r = procR[id]; if (r) procs.push({ descricao: r.descricao, nome: r.nome, backup: usados[id] === "backup", cartoes: r.slots ? cartoesExtras(r.modelo, r.slots) : [] }); });
  // um cabo por porta, mais as de backup, no meio do trecho da Screen (sem Screen: cabo de rede, a medir)
  var trechos = rs.map(function (x) {
    var t = trechoDe(x.id), portas = x.usadas + x.backupPortas, av = avaliarTrecho(t, { usadas: x.usadas, backup: x.backupPortas, fibra: saidaFibra(x.proc), proc: x.proc ? x.proc.nome : "" });
    return { screen: x.nome, meio: av.meio, comprimento: t.comprimento, conversor: av.conversor ? av.conversor.nome : "", portas: portas, noLed: av.noLed, noProc: av.noProc || 0 };
  });
  var cabos = [], ger = 0;
  var el = calcularSeguro();
  if (el) { ger = el.total.ger; el.screens.forEach(function (s) { s.cabos.forEach(function (c) { cabos.push({ conector: c.conector, gabinetes: c.cells.length }); }); }); }
  return { gabinetes: gabinetes, jumpersDados: Object.keys(jd).map(function (k) { return { gabinete: k, n: jd[k] }; }), processadores: procs, trechos: trechos, energia: { cabos: cabos, gerKVA: ger } };
}

// seção da lista de materiais: a reserva de cada categoria se edita ali mesmo (o caderno se refaz e o foco volta)
var CATS_AREA = { energia: ["energia", "jumperEnergia", "distro", "gerador"], video: ["placa", "processador", "conversor", "sinal", "jumperDados"] };
function tipoNo(id) { return (TIPOS_NO.filter(function (x) { return x.id === id; })[0] || { nome: id }).nome; }
function secaoMateriais(area) {
  var cfg = materiaisState(), lista = listaDeMateriais(dadosMateriais(), cfg), box = h("div", "r-meio r-mat");
  if (area) lista.linhas = lista.linhas.filter(function (l) { return CATS_AREA[area].indexOf(l.cat) >= 0; });
  var cats = CATEGORIAS.filter(function (c) { return lista.linhas.some(function (l) { return l.cat === c.id; }); });
  if (cats.length) {
    var fr = h("div", "r-res");
    cats.forEach(function (c) {
      var l = h("label", ""), i = h("input");
      i.type = "number"; i.min = "0"; i.max = "200"; i.step = "1"; i.inputMode = "numeric"; i.value = cfg.reservas[c.id];
      i.setAttribute("data-foco", "res:" + c.id);
      i.setAttribute("aria-label", "Reserva de " + c.nome + " em %");
      i.addEventListener("change", function () { var r = Object.assign({}, cfg.reservas); r[c.id] = i.value; setMateriais({ reservas: r, saidasDistro: cfg.saidasDistro }); });
      l.appendChild(h("span", "", c.nome)); l.appendChild(i); l.appendChild(h("small", "", "%"));
      fr.appendChild(l);
    });
    if (lista.circuitos && area !== "video") {
      var ld = h("label", ""), id = h("input");
      id.type = "number"; id.min = "1"; id.max = "64"; id.step = "1"; id.inputMode = "numeric"; id.value = cfg.saidasDistro;
      id.setAttribute("data-foco", "res:distro-saidas");
      id.setAttribute("aria-label", "Saídas por distro");
      id.addEventListener("change", function () { setMateriais({ reservas: cfg.reservas, saidasDistro: id.value }); });
      ld.appendChild(h("span", "", "Saídas por distro")); ld.appendChild(id);
      fr.appendChild(ld);
    }
    box.appendChild(h("p", "r-fonte r-edit", "Reserva por categoria (%):"));
    box.appendChild(fr);
  }
  // o que o Hub tem além de processador e Screen: conversores de fibra e periféricos
  var hb = hubState(), cvt = 0, per = {};
  (hb ? hb.nos : []).forEach(function (n) {
    if (n.tipo === "conversor") cvt++;
    else if (["fonte", "sync", "mesa", "distribuidor", "monitor"].indexOf(n.tipo) >= 0) { var nm = n.rotulo || tipoNo(n.tipo); per[nm] = (per[nm] || 0) + 1; }
  });
  if (!hb) cvt = lista.linhas.filter(function (l) { return l.cat === "conversor"; }).reduce(function (a, l) { return a + l.qtd; }, 0);
  var grupos = agruparMateriais(lista.linhas, cvt, area === "energia" ? [] : Object.keys(per).map(function (k) { return { item: k, qtd: per[k] }; }));
  if (area === "energia") grupos = grupos.map(function (g) { return Object.assign(g, { linhas: g.linhas.filter(function (l) { return CATS_AREA.energia.indexOf(l.cat) >= 0; }) }); }).filter(function (g) { return g.linhas.length; });
  grupos.forEach(function (g) {
    box.appendChild(h("h4", "r-grupo", g.nome));
    box.appendChild(tabela(["Item", "Qtd", "Reserva", "Total", "De onde vem"], g.linhas.map(function (l) {
      return [l.item, nf(l.qtd), l.reserva ? "+" + nf(l.reserva) : "—", nf(l.total), l.obs];
    }), ["", "num", "num", "num", ""]));
  });
  if (!grupos.length) box.appendChild(h("p", "p-nada", "Nada a listar ainda."));
  box.appendChild(h("p", "r-fonte", ["Reserva arredondada para cima; os padrões são só um ponto de partida.",
    area !== "energia" && "Cabos de sinal: um por porta, mais as portas de backup, no meio do trecho de cada Screen. Jumpers de dados: os gabinetes de cada porta menos um.",
    area !== "video" && "Cabos de alimentação e jumpers de energia: as linhas da Elétrica. Distros: circuitos ÷ saídas. Gerador: pico + 25%, como na Elétrica."].filter(Boolean).join(" ")));
  return box;
}

// ---- lista de cabos (loomex) numerada: o que lista-cabos.js usa do palco aberto ----
function rotGab(c) { return nomeTela(c.t) + " · col " + (c.c + 1) + ", lin " + (c.r + 1); }

export function dadosCabos() {
  var rs = resumoScreens(groups), procR = {}, porG = {};
  palcosState().processadores.forEach(function (p) { var r = resolver(p); if (r) procR[r.id] = r; });
  ports.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
    var r = (routes[p.id] || []).filter(function (k) { return cellEl[k]; });
    if (!r.length) return;
    var g = cellEl[r[0]].t.grp || "";
    (porG[g] = porG[g] || []).push({ nome: pname(p), primeiro: rotGab(cellEl[r[0]]), ultimo: rotGab(cellEl[r[r.length - 1]]) });
  });
  var screens = rs.map(function (x) {
    var t = trechoDe(x.id), f = saidaFibra(x.proc), portas = x.usadas + x.backupPortas;
    var av = avaliarTrecho(t, { usadas: x.usadas, backup: x.backupPortas, fibra: f, proc: x.proc ? x.proc.nome : "" });
    return {
      nome: x.nome, proc: x.proc ? x.proc.nome : "", meio: av.meio, comprimento: t.comprimento, conversor: av.conversor ? av.conversor.nome : "",
      porConversor: f ? f.porConversor : 10, semFibraNoProc: av.noProc > 0, portas: porG[x.id] || [],
      backup: !x.backup ? "" : x.backup === "mesmo" ? "mesmo" : "outro", backupProc: x.backup && procR[x.backup] ? procR[x.backup].nome : ""
    };
  });
  var energia = [];
  var elc = calcularSeguro();
  if (elc) elc.screens.forEach(function (s) { s.cabos.forEach(function (c) { energia.push({ screen: s.nome, n: c.n, conector: c.conector, fase: c.fase, primeiro: rotGab(c.cells[0]), gabinetes: c.cells.length }); }); });
  return { screens: screens, energia: energia };
}

function secaoCabos(area) {
  var l = listaDeCabos(dadosCabos()), box = h("div", "r-meio r-cabos"), t = l.totais;
  if (area) {
    l.linhas = l.linhas.filter(function (x) { return (x.num[0] === "E") === (area === "energia"); });
    t = area === "energia" ? { energia: t.energia } : { sinal: t.sinal, fibra: t.fibra };
  }
  if (!l.linhas.length) { box.appendChild(h("p", "p-nada", "Nenhum cabo ainda: trace as portas (Endereçamento › Cabeamento) e veja as linhas de energia na Elétrica.")); return box; }
  box.appendChild(h("p", "r-fonte", [t.sinal && nf(t.sinal) + (t.sinal === 1 ? " cabo de sinal (S)" : " cabos de sinal (S)"), t.fibra && nf(t.fibra) + (t.fibra === 1 ? " fibra (F)" : " fibras (F)"), t.energia && nf(t.energia) + (t.energia === 1 ? " cabo de energia (E)" : " cabos de energia (E)")].filter(Boolean).join(" · ") + ". O número vai na etiqueta das duas pontas."));
  box.appendChild(tabela(["Nº", "Tipo", "De", "Para", "Comprimento", "Screen", "Obs."], l.linhas.map(function (x) { return [x.num, x.tipo, x.de, x.para, textoComprimento(x.comprimento), x.screen, x.obs]; }), ["", "", "", "", "num", "", ""]));
  box.appendChild(h("p", "r-fonte", [area !== "energia" && "Comprimento: o do trecho de cada Screen (processador → LED), em Cadeia de sinal; confira a sobra até o gabinete de cada porta. Curto: do conversor ao gabinete, junto do LED.",
    area !== "video" && "Energia: a medir, da distro ao primeiro gabinete de cada linha da Elétrica.", "Gabinete: painel · coluna, linha."].filter(Boolean).join(" ")));
  return box;
}

// o que a estimativa de equipe (equipe.js) usa do palco aberto
export function dadosEquipe() {
  var d = dadosMateriais();
  return {
    gabinetes: d.gabinetes.reduce(function (a, g) { return a + g.n; }, 0),
    processadores: d.processadores.length,
    vj: vjState(),
    fibra: d.trechos.some(function (t) { return t.portas > 0 && t.meio.fibra; }),
    gerador: d.energia.gerKVA > 0
  };
}

function numIn(valor, foco, rotulo, fn, extra) {
  var i = h("input");
  i.type = "number"; i.min = "0"; i.step = "1"; i.inputMode = "numeric"; i.value = valor === null || valor === undefined ? "" : valor;
  i.setAttribute("data-foco", foco); i.setAttribute("aria-label", rotulo);
  if (extra) Object.keys(extra).forEach(function (k) { i[k] = extra[k]; });
  i.addEventListener("change", function () { fn(i.value); });
  return i;
}

// seção da equipe: a regra de cada função à vista, a quantidade editável (vazio volta à sugestão) e funções a mais
function secaoEquipe() {
  var cfg = equipeState(), est = estimarEquipe(dadosEquipe(), cfg), box = h("div", "r-meio r-eq");
  var nova = function (mudar) { var c = JSON.parse(JSON.stringify(cfg)); mudar(c); setEquipe(c); };
  var fr = h("div", "r-res"), lg = h("label", "");
  lg.appendChild(h("span", "", "Gabinetes por técnico na montagem"));
  lg.appendChild(numIn(cfg.gabPorTecnico, "eq:gab", "Gabinetes por técnico na montagem", function (v) { nova(function (c) { c.gabPorTecnico = v; }); }, { min: "1" }));
  fr.appendChild(lg);
  box.appendChild(fr);
  var t = h("table", "r-tab r-trechos"), th = h("thead"), tr = h("tr"), tb = h("tbody");
  ["Função", "Regra", "Sugerido", "Quantidade"].forEach(function (c, i) { tr.appendChild(h("th", i > 1 ? "num" : "", c)); });
  th.appendChild(tr); t.appendChild(th);
  est.linhas.forEach(function (l) {
    var r = h("tr"), c0 = h("td");
    if (l.extra) {
      var k = Number(l.id.slice(1)), nm = h("input");
      nm.type = "text"; nm.maxLength = 40; nm.value = l.nome; nm.className = "r-txt";
      nm.setAttribute("data-foco", "eq:n" + k); nm.setAttribute("aria-label", "Nome da função");
      nm.addEventListener("change", function () { nova(function (c) { if (nm.value.trim()) c.extras[k].nome = nm.value; else c.extras.splice(k, 1); }); });
      c0.appendChild(nm);
    } else c0.textContent = l.nome;
    r.appendChild(c0);
    r.appendChild(h("td", "", l.regra));
    r.appendChild(h("td", "num", l.sugerido === null ? "—" : String(l.sugerido)));
    var c3 = h("td", "num");
    c3.appendChild(numIn(l.ajustado || l.extra ? l.qtd : "", "eq:q" + l.id, "Quantidade de " + l.nome, function (v) {
      nova(function (c) { if (l.extra) c.extras[Number(l.id.slice(1))].n = v; else if (v === "") delete c.ajustes[l.id]; else c.ajustes[l.id] = v; });
    }, l.extra ? {} : { placeholder: String(l.sugerido) }));
    r.appendChild(c3);
    tb.appendChild(r);
  });
  var rt = h("tr", "r-total"); rt.appendChild(h("td", "", "Total")); rt.appendChild(h("td")); rt.appendChild(h("td")); rt.appendChild(h("td", "num", est.total + (est.total === 1 ? " pessoa" : " pessoas"))); tb.appendChild(rt);
  t.appendChild(tb);
  var w = h("div", "tablewrap"); w.appendChild(t); box.appendChild(w);
  if (cfg.extras.length < MAX_EXTRAS) {
    var add = h("button", "btn r-edit", "+ Função"); add.type = "button";
    add.addEventListener("click", function () { nova(function (c) { c.extras.push({ nome: "Nova função", n: 1 }); }); setTimeout(function () { var e = document.querySelector("[data-foco=\"eq:n" + cfg.extras.length + "\"]"); if (e) { e.focus(); e.select(); } }, 30); });
    box.appendChild(add);
  }
  box.appendChild(h("p", "r-fonte", "Hipótese para conversar com a produção, não norma: as regras são simples e cada quantidade pode ser trocada (vazio volta à sugestão)."));
  return box;
}

// ---- cenários (F8): retratos de palcos guardados no projeto, lado a lado com o palco aberto ----
var cenMarcados = null; // ids marcados para comparar (null: todos); só da tela, não vai no projeto

function hojeLocal() { var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }

function procTexto(procs) {
  var c = {}, ordem = [];
  procs.forEach(function (p) { if (!c[p.descricao]) { c[p.descricao] = 0; ordem.push(p.descricao); } c[p.descricao]++; });
  return ordem.map(function (k) { return c[k] + "× " + k; }).join(" + ");
}

// retrato do palco aberto, no formato de cenarios.js
function retratoAtual(id, nome) {
  var dm = dadosMateriais(), px = 0, el = { total: { kVA: 0, ger: 0 } }, chk = checagemPreShow(dadosChecagem());
  tiles.forEach(function (t) { px += res(t).total; });
  el = calcularSeguro() || el;
  var portas = resumoScreens(groups).reduce(function (a, x) { return a + x.usadas + x.backupPortas; }, 0);
  return montarCenario(id, {
    nome: nome, palco: palcosState().ativo.nome, data: hojeLocal(),
    gabinetes: dm.gabinetes.reduce(function (a, g) { return a + g.n; }, 0), pixels: px, portas: portas,
    processadores: procTexto(dm.processadores), kva: el.total.kVA, gerador: el.total.ger,
    pessoas: estimarEquipe(dadosEquipe(), equipeState()).total, erros: chk.erros, alertas: chk.alertas,
    materiais: listaDeMateriais(dm, materiaisState()).linhas
  });
}

function gravarCenarios(lista) { if (!setCenarios(lista)) pmsg("Não consegui gravar neste navegador."); histTick(); }

function fmtCel(v) { return typeof v === "number" ? (Math.round(v) === v ? nf(v) : fmt(v)) : String(v); }

function secaoCenarios() {
  var lista = palcosState().cenarios, box = h("div", "r-meio r-cen");
  var fr = h("div", "r-res r-edit"), nm = h("input"), bt = h("button", "btn", "Guardar o palco aberto como cenário");
  nm.type = "text"; nm.maxLength = 40; nm.className = "r-txt"; nm.placeholder = "Ex.: Proposta da locadora";
  nm.setAttribute("data-foco", "cen:novo"); nm.setAttribute("aria-label", "Nome do cenário");
  bt.type = "button";
  if (lista.length >= MAX_CENARIOS) { bt.disabled = true; bt.title = "Até " + MAX_CENARIOS + " cenários por projeto: apague um para guardar outro."; }
  var guardar = function () {
    if (lista.length >= MAX_CENARIOS) return;
    var id = proximoIdCenario(lista), c = retratoAtual(id, nm.value.trim() || palcosState().ativo.nome);
    if (cenMarcados) cenMarcados.push(id);
    gravarCenarios(lista.concat([c]));
    pmsg("Cenário guardado: " + c.nome);
  };
  bt.addEventListener("click", guardar);
  nm.addEventListener("keydown", function (e) { if (e.key === "Enter") guardar(); });
  fr.appendChild(nm); fr.appendChild(bt);
  box.appendChild(fr);
  if (!lista.length) {
    box.appendChild(h("p", "p-nada", "Nenhum cenário guardado. Para comparar propostas (produção × locadora, VX × série H, cabo × fibra), guarde o palco como está; depois mude o que a outra proposta muda (no mesmo palco ou numa cópia dele, por Duplicar palco) e guarde de novo."));
    return box;
  }
  var marc = function (id) { return !cenMarcados || cenMarcados.indexOf(id) >= 0; };
  // a lista: marcar para comparar, renomear, refazer com o palco aberto, apagar
  var t = h("table", "r-tab r-trechos r-edit"), th = h("thead"), tr = h("tr"), tb = h("tbody");
  ["Comparar", "Cenário", "Palco", "Guardado em", ""].forEach(function (c) { tr.appendChild(h("th", "", c)); });
  th.appendChild(tr); t.appendChild(th);
  lista.forEach(function (c, i) {
    var r = h("tr"), c0 = h("td"), ck = h("input"), c1 = h("td"), ni = h("input"), c4 = h("td", "r-cen-acoes");
    ck.type = "checkbox"; ck.checked = marc(c.id); ck.setAttribute("aria-label", "Comparar " + c.nome); ck.setAttribute("data-foco", "cen:ck" + c.id);
    ck.addEventListener("change", function () {
      var m = cenMarcados ? cenMarcados.slice() : lista.map(function (x) { return x.id; });
      m = ck.checked ? m.concat([c.id]) : m.filter(function (x) { return x !== c.id; });
      cenMarcados = m; refazComFoco();
    });
    c0.appendChild(ck); r.appendChild(c0);
    ni.type = "text"; ni.maxLength = 40; ni.className = "r-txt"; ni.value = c.nome; ni.setAttribute("data-foco", "cen:n" + c.id); ni.setAttribute("aria-label", "Nome do cenário");
    ni.addEventListener("change", function () { if (!ni.value.trim()) { ni.value = c.nome; return; } var l = lista.slice(); l[i] = Object.assign({}, c, { nome: ni.value }); gravarCenarios(l); });
    c1.appendChild(ni); r.appendChild(c1);
    r.appendChild(h("td", "", c.palco || "—"));
    r.appendChild(h("td", "", c.data ? c.data.split("-").reverse().join("/") : "—"));
    var up = h("button", "btn", "Refazer com o palco aberto"), del = h("button", "btn", "Apagar");
    up.type = "button"; del.type = "button";
    twoStep(up, "Refazer com o palco aberto", "Confirmar: troca o retrato", function () { var l = lista.slice(); l[i] = retratoAtual(c.id, c.nome); gravarCenarios(l); pmsg("Cenário refeito: " + c.nome); });
    twoStep(del, "Apagar", "Confirmar apagar", function () { gravarCenarios(lista.filter(function (x) { return x.id !== c.id; })); pmsg("Cenário apagado: " + c.nome + " (Ctrl+Z desfaz)"); });
    c4.appendChild(up); c4.appendChild(del); r.appendChild(c4);
    tb.appendChild(r);
  });
  t.appendChild(tb);
  var w = h("div", "tablewrap"); w.appendChild(t); box.appendChild(w);
  // a comparação: o palco aberto agora e os marcados; o que difere da primeira coluna fica marcado
  var cols = [retratoAtual("c0", "Agora")].concat(lista.filter(function (c) { return marc(c.id); }));
  var cmp = compararCenarios(cols), tc = h("table", "r-tab r-cmp"), thc = h("thead"), trc = h("tr"), tbc = h("tbody");
  trc.appendChild(h("th", "", ""));
  cmp.colunas.forEach(function (c, i) { var e = h("th", "num"); e.appendChild(h("b", "", c.nome)); e.appendChild(h("small", "", i ? c.palco + (c.data ? " · " + c.data.split("-").reverse().join("/") : "") : "palco aberto: " + c.palco)); trc.appendChild(e); });
  thc.appendChild(trc); tc.appendChild(thc);
  var grupo = "";
  cmp.linhas.forEach(function (l) {
    if (l.grupo !== grupo) {
      grupo = l.grupo;
      if (grupo === "materiais") { var g = h("tr", "r-cmp-grupo"), gc = h("td", "", "Materiais (total com reserva)"); gc.colSpan = cols.length + 1; g.appendChild(gc); tbc.appendChild(g); }
    }
    var r = h("tr");
    r.appendChild(h("td", "", l.rotulo));
    l.valores.forEach(function (v, i) { var td = h("td", "num" + (l.difere[i] ? " r-dif" : ""), fmtCel(v)); if (l.difere[i]) td.title = "Difere da primeira coluna"; r.appendChild(td); });
    tbc.appendChild(r);
  });
  tc.appendChild(tbc);
  var wc = h("div", "tablewrap"); wc.appendChild(tc); box.appendChild(wc);
  box.appendChild(h("p", "r-fonte", "Cada cenário é um retrato: guarda os números do palco no momento em que foi guardado e não muda sozinho. A primeira coluna é o palco aberto agora; as células destacadas diferem dela. Os materiais usam a reserva de cada palco."));
  return box;
}

// ---- PDF por folhas e público ----
var pdfAberto = false;

function paginaCss(cfg) {
  var st = document.getElementById("r-pagina");
  if (!st) { st = document.createElement("style"); st.id = "r-pagina"; document.head.appendChild(st); }
  st.textContent = "@media print { @page { size: " + cfg.papel + " " + (cfg.orient === "paisagem" ? "landscape" : "portrait") + "; margin: " + (paginado ? 0 : MARGEM_MM + "mm") + "; } }";
}
var paginado = false; // o relatório sai em folhas prontas (sem margem do navegador); o modo de edição é corrido

function selPdf(rotulo, opcoes, valor, foco, fn) {
  var l = h("label", "r-pdf-sel"), s0 = h("select");
  opcoes.forEach(function (o) { var op = h("option", "", o[1]); op.value = String(o[0]); if (String(o[0]) === String(valor)) op.selected = true; s0.appendChild(op); });
  s0.setAttribute("data-foco", foco); s0.setAttribute("aria-label", rotulo);
  s0.addEventListener("change", function () { fn(s0.value); });
  l.appendChild(h("span", "", rotulo)); l.appendChild(s0);
  return l;
}

// o resumo do painel conta as folhas que o palco tem (o Hub só existe quando editado; Processadores, com processador)
function resumoPdf(cfg, n) {
  var pub = publicoPorId(cfg.publico);
  return (pub ? pub.nome : "Seleção própria") + " · " + n + (n === 1 ? " folha" : " folhas") + " · " + cfg.papel + " " + cfg.orient + " · planta " + (cfg.escala ? "1:" + cfg.escala : "em escala automática");
}

// cargas e dimensões por painel, para quem monta a estrutura: só o peso dos gabinetes (a ficha não traz o resto)
function secaoCargas() {
  var box = h("div", "r-meio"), total = 0, area = 0;
  var kg = function (n) { return fmt(Math.round(n * 10) / 10) + " kg"; };
  var linhas = tiles.map(function (t) {
    var q = res(t), g = cabDe(t), col = 0;
    for (var c = 0; c < q.cols; c++) {
      var n = 0;
      for (var l = 0; l < q.rows; l++) if (!q.fora[c + ":" + l]) n++;
      col = Math.max(col, n);
    }
    var larg = q.cols * g.mw, alt = q.rows * g.mh, m2 = q.n * g.mw * g.mh, peso = q.n * g.peso;
    total += peso; area += m2;
    return [t.name || t.id, nomeGab(g), fmt(Math.round(larg * 100) / 100) + " × " + fmt(Math.round(alt * 100) / 100), fmt(Math.round(m2 * 100) / 100), q.cols + " × " + q.rows, nf(q.n), textoCases(q.n, g.porCase), kg(peso), kg(col * g.peso), kg(col * g.peso / g.mw)];
  });
  box.appendChild(tabela(["Painel", "Gabinete", "L × A (m)", "Área (m²)", "Colunas × linhas", "Gabinetes", "Cases", "Peso", "Coluna mais pesada", "Por metro de largura"], linhas, ["", "", "num", "num", "num", "num", "", "num", "num", "num"]));
  var cs = dadosGabinetes(), semCase = cs.filter(function (o) { return !o.g.porCase; }).map(function (o) { return nomeGab(o.g); });
  var totCases = cs.filter(function (o) { return o.g.porCase; }).map(function (o) { return nomeGab(o.g) + ": " + textoCases(o.n, o.g.porCase) + " (" + o.g.porCase + " por case)"; });
  if (totCases.length) box.appendChild(h("p", "r-cases", "Cases do projeto, sem reserva · " + totCases.join(" · ")));
  if (semCase.length) box.appendChild(h("p", "r-fonte r-edit", "Para contar os cases, informe “Gabinetes por case” em " + semCase.join(", ") + " (biblioteca de Gabinetes)."));
  box.appendChild(h("p", "r-fonte", "Total: " + kg(total) + " em " + fmt(Math.round(area * 100) / 100) + " m². Só o peso dos gabinetes: bumpers, cabos, cintas, talhas e acessórios não entram. O cálculo de pontos, cargas e fixação é do responsável pela estrutura."));
  return secao("Cargas e dimensões", box);
}

function painelPdf(cfg) {
  var d = h("details", "r-pdf r-edit"), sm = h("summary"), lig = folhasLigadas(cfg);
  d.open = pdfAberto;
  d.addEventListener("toggle", function () { pdfAberto = d.open; });
  sm.appendChild(h("b", "", "Montar o PDF"));
  sm.appendChild(h("span", "r-pdf-res", resumoPdf(cfg, lig.length)));
  d.appendChild(sm);
  var corpo = h("div", "r-pdf-corpo"), lp = h("div", "r-pdf-pub");
  lp.appendChild(h("span", "", "Para quem:"));
  PUBLICOS.forEach(function (p) {
    var b = h("button", "btn", p.nome); b.type = "button"; b.setAttribute("aria-pressed", String(cfg.publico === p.id)); b.setAttribute("data-foco", "pdf:pub:" + p.id);
    b.addEventListener("click", function () { setPdf(aplicarPublico(cfg, p.id)); });
    lp.appendChild(b);
  });
  corpo.appendChild(lp);
  var lo = h("div", "r-pdf-opc"), muda = function (k, v) { var c = JSON.parse(JSON.stringify(cfg)); c[k] = v; setPdf(c); };
  lo.appendChild(selPdf("Escala da planta", [[0, "Automática (a maior que cabe)"]].concat(ESCALAS.map(function (n) { return [n, "1:" + n]; })), cfg.escala, "pdf:escala", function (v) { muda("escala", Number(v)); }));
  corpo.appendChild(lo);
  var ol = h("ol", "r-pdf-folhas");
  cfg.folhas.forEach(function (f, i) {
    var li = h("li", f.on ? "" : "off"), ck = h("input"), lb = h("label"), up = h("button", "btn", "↑"), dn = h("button", "btn", "↓");
    ck.type = "checkbox"; ck.checked = f.on; ck.id = "pdf-on-" + f.id; ck.setAttribute("data-foco", "pdf:on:" + f.id);
    ck.addEventListener("change", function () { setPdf(ligarFolha(cfg, f.id, ck.checked)); });
    lb.htmlFor = ck.id; lb.textContent = nomeFolha(f.id);
    [[up, -1, "Subir"], [dn, 1, "Descer"]].forEach(function (x) {
      x[0].type = "button"; x[0].title = x[2] + " " + nomeFolha(f.id); x[0].setAttribute("aria-label", x[0].title); x[0].setAttribute("data-foco", "pdf:" + (x[1] < 0 ? "up:" : "dn:") + f.id);
      x[0].disabled = x[1] < 0 ? i === 0 : i === cfg.folhas.length - 1;
      x[0].addEventListener("click", function () { setPdf(moverFolha(cfg, f.id, x[1])); });
    });
    li.appendChild(ck); li.appendChild(lb); li.appendChild(up); li.appendChild(dn);
    ol.appendChild(li);
  });
  corpo.appendChild(ol);
  corpo.appendChild(h("p", "r-fonte", "O Caderno mostra só as folhas ligadas, na ordem da lista; cada folha começa numa página nova. Na impressão, deixe a escala em 100% (sem ajustar à página) para a planta sair na escala marcada."));
  d.appendChild(corpo);
  return d;
}

function secaoPlanta(vista, cfg) {
  var md = medidaPlanta(tiles, vista);
  if (!md) return null;
  var e = escalaDaPlanta(md.w, md.h, cfg, MARGENS_MM.w, MARGENS_MM.h + CARIMBO_MM), m = e.medida, box = h("div", "r-meio");
  var info = "Escala 1:" + e.escala + (cfg.escala ? "" : e.ajustada ? " (ajustada à folha)" : " (automática)") + " · " + cfg.papel + " " + cfg.orient + " · desenho de " + fmt(Math.round(m.w)) + " × " + fmt(Math.round(m.h)) + " mm · conjunto de " + fmt(Math.round(md.w * 100) / 100) + " × " + fmt(Math.round((md.v1 - md.base) * 100) / 100) + " m.";
  box.appendChild(h("p", "r-fonte", info));
  if (e.ajustada) box.appendChild(h("p", "r-est alerta", "Não cabe em 1:" + ESCALAS[ESCALAS.length - 1] + " no " + cfg.papel + " " + cfg.orient + ": a planta foi ajustada à folha, sem escala da lista. Use A3 ou paisagem para 1:" + ESCALAS[ESCALAS.length - 1] + "."));
  else if (!e.cabe) {
    var sug = ["uma escala menor (a automática escolhe a maior que cabe)"];
    box.appendChild(h("p", "r-est erro", "Em 1:" + e.escala + " o desenho (" + fmt(Math.round(m.w)) + " × " + fmt(Math.round(m.h)) + " mm) não cabe no " + cfg.papel + " " + cfg.orient + " (" + m.area.w + " × " + m.area.h + " mm úteis). Escolha " + sug.slice(0, -1).join(", ") + (sug.length > 1 ? " ou " : "") + sug[sug.length - 1] + "."));
  }
  if (vista === "tras") box.appendChild(h("p", "r-fonte", "Vista de trás: a tela como a equipe vê por trás, com esquerda e direita trocadas."));
  var w = h("div", "r-planta"), svg = desenharPlanta(tiles, vista, e.escala);
  if (svg) w.appendChild(svg);
  box.appendChild(w);
  return secao(vista === "tras" ? "Planta de trás" : "Planta da frente", box);
}

// o que o checklist antes de energizar (folhas.js) usa do palco aberto
function dadosChecklist(cfg) {
  var chk = checagemPreShow(dadosChecagem()), el = null, dm = dadosMateriais(), lc = listaDeCabos(dadosCabos());
  el = calcularSeguro();
  var nums = function (p) { return lc.linhas.filter(function (l) { return l.num[0] === p; }).map(function (l) { return l.num; }); };
  var conv = dm.trechos.reduce(function (a, t) { return a + (t.portas > 0 && t.meio.fibra ? (t.noLed || 0) + (t.noProc || 0) : 0); }, 0);
  return {
    erros: chk.erros, alertas: chk.alertas, tensao: voltNome(eletricaState().vk),
    pico: el ? el.total.kVA : 0, gerador: el ? el.total.ger : 0, fases: el ? el.screens.map(function (s) { return { screen: s.nome, fases: s.fases }; }) : [],
    energia: nums("E"), sinal: nums("S"), fibras: nums("F"), conversores: conv,
    backup: resumoScreens(groups).some(function (x) { return x.backup && x.usadas; }),
    processadores: dm.processadores.filter(function (p) { return !p.backup; }).map(function (p) { return p.nome || p.descricao; }),
    genlock: genlockState() && dm.processadores.length > 1, extras: cfg.checklist
  };
}

function secaoChecklist(cfg) {
  var area = areaDoPublico(cfg.publico), fora = area === "energia" ? "Sinal" : area === "video" ? "Energia" : "";
  var grupos = checklistEnergizar(dadosChecklist(cfg)).filter(function (g) { return g.grupo !== fora && !(area === "energia" && g.grupo === "Ao acender"); }), box = h("div", "r-meio r-ck");
  grupos.forEach(function (g) {
    box.appendChild(h("h4", "", g.grupo));
    var ul = h("ul");
    g.itens.forEach(function (i) { var li = h("li", i.pendente ? "pend" : ""); li.appendChild(h("span", "r-ck-box", "☐")); li.appendChild(h("span", "", i.texto + (i.pendente ? " (pendente)" : ""))); ul.appendChild(li); });
    box.appendChild(ul);
  });
  // itens da equipe: guardados no palco, editados aqui
  var ed = h("div", "r-ck-ed r-edit"), nova = function (mudar) { var c = JSON.parse(JSON.stringify(cfg)); mudar(c.checklist); setPdf(c); };
  ed.appendChild(h("p", "r-fonte", "Itens da equipe (ficam guardados no palco):"));
  cfg.checklist.forEach(function (t, i) {
    var inp = h("input"); inp.type = "text"; inp.maxLength = 160; inp.className = "r-txt"; inp.value = t;
    inp.setAttribute("data-foco", "ck:" + i); inp.setAttribute("aria-label", "Item " + (i + 1) + " do checklist (vazio apaga)");
    inp.addEventListener("change", function () { nova(function (l) { if (inp.value.trim()) l[i] = inp.value; else l.splice(i, 1); }); });
    ed.appendChild(inp);
  });
  if (cfg.checklist.length < MAX_ITENS_CHECK) {
    var add = h("button", "btn", "+ Item"); add.type = "button";
    add.addEventListener("click", function () { nova(function (l) { l.push("Novo item"); }); setTimeout(function () { var e = document.querySelector("[data-foco=\"ck:" + cfg.checklist.length + "\"]"); if (e) { e.focus(); e.select(); } }, 30); });
    ed.appendChild(add);
  }
  box.appendChild(ed);
  box.appendChild(h("p", "r-fonte", "Montado com os números do palco (checagem, elétrica, lista de cabos, backup e processadores). É um roteiro para a equipe, não norma: o eletricista responsável confere a instalação."));
  return secao("Checklist antes de energizar", box);
}

// ---- programação do evento (F7): a grade de todos os palcos, viradas, fontes e operadores por horário ----
var progAvisos = [];
var ESTADO_PROG = { show: "Show", dj: "DJ", outro: "Bloco", virada: "Virada" };

// o que cada palco do projeto tem para a programação: VJ, processador e as entradas de programa e de load-in (F6)
function infoPalcosProg() {
  var ps = palcosState(), procR = {}, info = {};
  ps.processadores.forEach(function (p) { var r = resolver(p); if (r) procR[r.id] = r; });
  function montar(nome, vj, ids) {
    var procs = ids.filter(function (id, i) { return procR[id] && ids.indexOf(id) === i; }).map(function (id) { return procR[id]; });
    var rot = function (papel) { var l = []; procs.forEach(function (r) { r.entradas.forEach(function (e) { if (e.papel === papel) l.push(nomeEntrada(e) + (procs.length > 1 ? " (" + r.nome + ")" : "")); }); }); return l; };
    info[nome.toLowerCase()] = { vj: !!vj, sistema: procs.length > 0, programa: rot("programa"), loadin: rot("loadin") };
  }
  montar(ps.ativo.nome, vjState(), groups.map(function (g) { return g.processador; }).filter(Boolean));
  ps.outros.forEach(function (p) {
    var cab = p.cabeamento || {};
    montar(p.nome || "", cab.programacaoVJ === true, (Array.isArray(p.screens) ? p.screens : []).map(function (s) { return s && s.processador; }).filter(Boolean));
  });
  return info;
}

function lerParaProgramacao(texto) {
  var r = lerGrade(texto);
  progAvisos = r.avisos.slice();
  if (!r.itens.length) { pmsg("Nenhum horário lido."); refazComFoco(); return; }
  if (!setProgramacao(r.itens)) pmsg("Não consegui gravar neste navegador.");
  histTick();
  pmsg(r.itens.length + (r.itens.length === 1 ? " horário lido." : " horários lidos."));
}

function secaoProgramacao() {
  var lista = palcosState().programacao, box = h("div", "r-meio r-prog");
  // importar: arquivo ou texto colado; substitui a programação do projeto
  var bar = h("div", "r-res r-edit"), arq = h("input"), bi = h("button", "btn", "Importar grade (CSV ou JSON)…");
  arq.type = "file"; arq.accept = ".csv,.json,.txt,text/csv,application/json"; arq.hidden = true;
  arq.addEventListener("change", function () { var f = arq.files && arq.files[0]; if (!f) return; f.text().then(lerParaProgramacao); arq.value = ""; });
  bi.type = "button"; bi.addEventListener("click", function () { arq.click(); });
  bar.appendChild(arq); bar.appendChild(bi);
  if (lista.length) {
    var lp = h("button", "btn", "Limpar programação"); lp.type = "button";
    twoStep(lp, "Limpar programação", "Confirmar limpar", function () { progAvisos = []; setProgramacao([]); histTick(); pmsg("Programação limpa (Ctrl+Z desfaz)."); });
    bar.appendChild(lp);
  }
  box.appendChild(bar);
  var cola = h("details", "r-edit r-prog-cola"), ta = h("textarea"), bl = h("button", "btn", "Ler o texto colado");
  cola.appendChild(h("summary", "", "Colar a grade"));
  ta.rows = 5; ta.className = "r-txt"; ta.placeholder = "Palco;Início;Fim;Tipo;Atração\nArena;13:00;14:00;Show;Biquini\n… ou o JSON do app de grade"; ta.setAttribute("aria-label", "Grade colada (CSV ou JSON)");
  bl.type = "button"; bl.addEventListener("click", function () { lerParaProgramacao(ta.value); });
  cola.appendChild(ta); cola.appendChild(bl);
  box.appendChild(cola);
  progAvisos.forEach(function (a) { box.appendChild(h("p", "r-est alerta r-edit", a)); });
  if (!lista.length) {
    box.appendChild(h("p", "p-nada", "Nenhuma programação. Importe a grade do evento: JSON do app de grade, JSON com { palco, inicio, fim, tipo, atracao } ou CSV com cabeçalho Palco, Início, Fim, Tipo e Atração."));
    return box;
  }
  var info = infoPalcosProg(), ph = porHorario(lista, info), vs = viradas(lista), cf = conflitos(lista), aberto = palcosState().ativo.nome.toLowerCase();
  var fora = ph.palcos.filter(function (p) { return !info[p.toLowerCase()]; });
  box.appendChild(h("p", "r-fonte", lista.length + (lista.length === 1 ? " horário" : " horários") + " em " + ph.palcos.length + (ph.palcos.length === 1 ? " palco" : " palcos") + " · " + vs.length + (vs.length === 1 ? " virada" : " viradas") + (ph.pico.n ? " · pico de " + ph.pico.n + (ph.pico.n === 1 ? " operador" : " operadores") + " ao mesmo tempo (" + (ph.pico.continuo ? ph.pico.inicio + "–" + ph.pico.ate : "a primeira vez às " + ph.pico.inicio) + ")" : "") + "."));
  cf.forEach(function (c) { box.appendChild(h("p", "r-est erro", c.palco + ": " + c.a + " e " + c.b + " ao mesmo tempo (" + c.inicio + "). Confira a grade.")); });
  if (fora.length) box.appendChild(h("p", "r-est alerta", (fora.length === 1 ? "O palco " + fora[0] + " não está" : "Os palcos " + fora.join(", ") + " não estão") + " no projeto: sem fontes nem operadores. O nome na grade tem de ser igual ao do palco."));
  // por horário: o que cada palco tem, as fontes e quem opera
  var t = h("table", "r-tab r-prog-tab"), th = h("thead"), tr = h("tr"), tb = h("tbody");
  tr.appendChild(h("th", "", "Horário"));
  ph.palcos.forEach(function (p) { tr.appendChild(h("th", "", p + (p.toLowerCase() === aberto ? " (aberto)" : !info[p.toLowerCase()] ? " (fora do projeto)" : ""))); });
  tr.appendChild(h("th", "num", "Operadores"));
  th.appendChild(tr); t.appendChild(th);
  ph.faixas.forEach(function (f) {
    var r = h("tr");
    r.appendChild(h("td", "", f.inicio + "–" + f.fim));
    f.celulas.forEach(function (c) {
      var td = h("td", c.estado ? "r-prog-" + c.estado : "");
      if (c.estado) {
        td.appendChild(h("b", "", c.estado === "virada" ? "Virada → " + c.atracao : (c.estado === "dj" && c.atracao === "DJ" ? "DJ" : ESTADO_PROG[c.estado] + ": " + c.atracao)));
        if (!c.noProjeto) {
          td.appendChild(h("small", c.faltaFonte ? "r-falta" : "", (c.estado === "virada" ? "load-in: " : "programa: ") + (c.fontes.length ? c.fontes.join(", ") : c.faltaFonte ? "nenhuma entrada cadastrada" : "—")));
          if (c.operadores.length) td.appendChild(h("small", "", c.operadores.join(" + ")));
        }
      } else td.textContent = "—";
      r.appendChild(td);
    });
    r.appendChild(h("td", "num", String(f.operadores)));
    tb.appendChild(r);
  });
  t.appendChild(tb);
  var w = h("div", "tablewrap"); w.appendChild(t); box.appendChild(w);
  box.appendChild(h("p", "r-fonte", "Fontes: as entradas de programa (no show e no DJ) e de load-in (na virada) cadastradas nos processadores de cada palco. Operadores, hipótese: VJ em palco com programação de VJ e operador de sistema em palco com processador."));
  if (vs.length) {
    box.appendChild(h("h4", "r-sub", "Viradas de palco"));
    box.appendChild(tabela(["Palco", "Começa", "Termina", "Duração", "Próxima atração"], vs.map(function (v) { return [v.palco, v.inicio, v.fim, v.min + " min", v.proxima]; }), ["", "", "", "num", ""]));
  }
  box.appendChild(h("h4", "r-sub", "Grade"));
  var tl = linhaDoTempo(lista).slice().sort(function (a, b) { return a.sm - b.sm || a.palco.localeCompare(b.palco); });
  box.appendChild(tabela(["Palco", "Início", "Fim", "Tipo", "Atração", "Load-in", "Obs."], tl.map(function (x) { return [x.palco, x.inicio, x.fim, ESTADO_PROG[x.tipo], x.atracao, x.loadin || "—", x.obs]; })));
  return box;
}

function dadosGabinetes() {
  var m = {};
  tiles.forEach(function (t) { var g = cabDe(t), n = res(t).n; if (!m[g.id]) m[g.id] = { g: g, n: 0 }; m[g.id].n += n; });
  return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.n - a.n; });
}

// ---- checagem pré-show: os números do app no formato que checagem.js espera ----
export function dadosChecagem() {
  var st = sinalState(), d = { margem: st.sinal.margem, portas: [], semPorta: 0, screens: [], telas: [], fases: [], cabosEnergia: [] };
  ports.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
    var r = (routes[p.id] || []).filter(function (k) { return cellEl[k]; });
    if (!r.length) return;
    var s = portState(r), lim = limiteRota(r);
    d.portas.push({ nome: pname(p), estado: s.cls, pct: lim ? Math.round(s.load / lim * 100) : 0, saltos: diagRota(r).saltos });
  });
  d.semPorta = Object.keys(cellEl).length - Object.keys(owners()).length;
  // Screens com processador são conferidas pelo processador (portas somadas, capacidade, largura e altura); as outras, pelo máximo manual
  d.screens = resumoScreens(groups).filter(function (x) { return !x.processador; }).map(function (x) { return { nome: x.nome, usadas: x.usadas + x.bkPortas, min: x.min, max: x.max }; });
  d.processadores = usoProcessadores();
  d.fluxo = []; // o aviso de genlock saiu junto com a opção: não haveria como resolvê-lo
  d.hub = hubState() ? problemasHub() : []; // o hub gerado do projeto não tem o que apontar além do que a checagem já vê
  d.trechos = avaliarTrechos().map(function (x) { return { nome: x.nome, problemas: x.av.problemas }; });
  // canvas: blocos de cada painel fora de 0..CW × 0..CH, ou cruzando o bloco de outro painel (como o aviso da aba Screen)
  var rets = [], fora = {}, sob = {};
  tiles.forEach(function (t) {
    blocosDe(t).forEach(function (b) {
      rets.push({ id: t.id, x: b.x, y: b.y, w: b.w, h: b.h });
      if (b.x < 0 || b.y < 0 || b.x + b.w > CW || b.y + b.h > CH) fora[t.id] = 1;
    });
  });
  rets.forEach(function (a, i) {
    rets.forEach(function (b, j) {
      if (j <= i || a.id === b.id) return;
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) { sob[a.id] = 1; sob[b.id] = 1; }
    });
  });
  d.telas = tiles.map(function (t) { return { nome: t.id + " · " + t.name, fora: !!fora[t.id], sobreposta: !!sob[t.id] }; });
  var aconf = {};
  tiles.forEach(function (t) { var g = cabDe(t); if (g.aconf) aconf[g.nome] = 1; });
  d.gabsAConfirmar = Object.keys(aconf);
  var elx = calcularSeguro();
  if (elx) {
    elx.screens.forEach(function (s) {
      d.fases.push({ screen: s.nome, fases: s.fases });
      s.cabos.forEach(function (c) { d.cabosEnergia.push({ nome: "cabo " + c.n + " de " + s.nome, pct: c.pct }); });
    });
    d.fasesTotal = elx.total.fases;
  } else d.erroEletrica = erroEletrica();
  return d;
}

// Documentos num PDF só: cada folha pede a sua página. Relatório e pranchas em A3 deitado sem margem (a folha já tem
// moldura); checklists e etiquetas em A4 em pé.
function paginaDocumentos() {
  var st = document.getElementById("r-pagina");
  if (!st) { st = document.createElement("style"); st.id = "r-pagina"; document.head.appendChild(st); }
  st.textContent = "@page a3 { size: A3 landscape; margin: 0; } @page a4 { size: A4 portrait; margin: 10mm; } @media print { .lm-folha, .obra-prancha { page: a3; } .obra-ficha { page: a4; } }";
}
// o seletor de equipe da barra é o "público" do relatório: vale para todos os documentos
function seletorEquipe(cfg) {
  var s0 = $("r-equipe");
  if (!s0) return;
  s0.textContent = "";
  var lista = PUBLICOS.map(function (p) { return [p.id, p.id === "tudo" ? "Todas" : p.nome]; });
  if (!cfg.publico) lista.push(["", "Seleção própria"]);
  lista.forEach(function (o) { var op = h("option", "", o[1]); op.value = o[0]; op.selected = o[0] === cfg.publico; s0.appendChild(op); });
  s0.onchange = function () { if (s0.value) setPdf(aplicarPublico(pdfState(), s0.value)); };
}

export function renderCaderno(claro) {
  var raiz = $("r-root");
  if (!raiz) return;
  raiz.textContent = "";
  var vr = $("view-r");
  paginado = false; vr.classList.remove("lm");
  if (!tiles.length) { raiz.appendChild(h("p", "p-nada", "Documentos junta o relatório, a checagem e as exportações do projeto. Ainda não há painéis.")); raiz.appendChild((function () { var b = h("button", "btn pri", "Ir ao Palco e adicionar o primeiro painel"); b.type = "button"; b.addEventListener("click", function () { document.getElementById("tab-m").click(); }); return b; })()); return; }
  var F = {}, cfg = pdfState(); // cada folha do PDF, pelo id de folhas.js
  // relatório (e qualquer impressão): folhas do modelo, sempre no papel claro
  seletorEquipe(cfg);
  paginado = (!!claro || vr.classList.contains("r-rel")) && raiz.clientWidth > 0;
  var imprimindo = !!claro;
  if (paginado) claro = true;
  if (paginado) paginaDocumentos(); else paginaCss(cfg);
  if (!paginado) raiz.appendChild(painelPdf(cfg));
  var pj = projetoAtivo() || {}, gabs = dadosGabinetes(), cab = 0, px = 0, peso = 0, kva = 0, pw = 0;
  tiles.forEach(function (t) { var q = res(t), g = cabDe(t); cab += q.n; px += q.total; peso += q.n * g.peso; pw += q.n * g.pw; });
  var elk = calcularSeguro();
  if (elk) kva = elk.total.kVA;

  var capa = h("section", "r-capa");
  capa.appendChild(h("h2", "", pj.nome || "Projeto"));
  // projeto com vários palcos (F1): o caderno é do palco aberto, e a capa diz qual
  var ps = palcosState();
  if (ps.outros.length) capa.appendChild(h("p", "r-meta", "Palco: " + ps.ativo.nome + " (" + (ps.ordem.indexOf(ps.ativo.id) + 1 || 1) + " de " + (ps.outros.length + 1) + "). Abra cada palco pelo seletor da barra de cima para o caderno dele."));
  var meta = [pj.cliente && "Cliente: " + pj.cliente, pj.local && "Local: " + pj.local, pj.data && "Data: " + pj.data].filter(Boolean);
  capa.appendChild(h("p", "r-meta", meta.length ? meta.join("  ·  ") : "Preencha cliente, local e data na etapa 1 (Projeto)."));
  if (pj.obs) capa.appendChild(h("p", "r-obs", pj.obs));
  var res0 = h("div", "egrid");
  res0.appendChild(ek("Painéis", nf(tiles.length))); res0.appendChild(ek("Gabinetes", nf(cab))); res0.appendChild(ek("Pixels", nf(px)));
  res0.appendChild(ek("Peso", nf(Math.round(peso)) + " kg")); res0.appendChild(ek("Potência máx.", fmt(Math.round(pw / 100) / 10) + " kW")); res0.appendChild(ek("Pico", fmt(Math.round(kva * 10) / 10) + " kVA"));
  capa.appendChild(res0);
  F.capa = capa;
  var area = areaDoPublico(cfg.publico);
  F.cargas = secaoCargas();

  // placa receptora (quando a biblioteca tem): modelo e o total de placas do palco, para a lista de material e reservas
  var comPlaca = gabs.some(function (o) { return o.g.placa; });
  F.gabinetes = (secao("Gabinetes", tabela(["Modelo", "Qtd", "Pitch (mm)", "Pixels", "Tamanho (m)", "Peso", "Potência máx."].concat(comPlaca ? ["Placa receptora"] : []),
    gabs.map(function (o) { var g = o.g; return [(g.marca && g.nome.indexOf(g.marca) !== 0 ? g.marca + " " : "") + g.nome, nf(o.n), fmt(pitchMm(g)), g.rx + " × " + g.ry, fmt(g.mw) + " × " + fmt(g.mh), fmt(Math.round(o.n * g.peso * 10) / 10) + " kg", nf(o.n * g.pw) + " W"].concat(comPlaca ? [g.placa ? nf(o.n * g.placas) + "× " + g.placa + (g.placas > 1 ? " (" + g.placas + " por gabinete)" : "") : "—"] : []); }),
    ["", "num", "num", "num", "num", "num", "num"].concat(comPlaca ? [""] : []))));

  var rs = resumoScreens(groups), procNome = {}, procR = {};
  palcosState().processadores.forEach(function (p) { var r = resolver(p); if (r) { procNome[r.id] = r.nome; procR[r.id] = r; } });
  // backup de porta (backup.js): o modo e o que uma falha apaga (cabo ou porta; processador parado)
  var bkTxt = function (r) { return !r.backup ? "—" : (r.backup === "mesmo" ? "Loop no mesmo" : "Loop no " + procNome[r.backup]) + " (+" + r.backupPortas + ")"; };
  var apagaTxt = function (r) { if (!r.usadas) return "—"; var a = r.apagam, l = []; if (a.cabo) l.push("cabo: até " + nf(a.cabo) + " gab."); if (a.processador) l.push("processador: " + nf(a.processador) + " gab."); return l.length ? l.join("; ") : "nada"; };
  F.screens = (secao("Screens", tabela(["Screen", "Painéis", "Pixels", "Limite/porta", "Portas mín.", "Portas usadas", "Backup", "Uma falha apaga"],
    rs.map(function (r) { return [r.nome, nf(r.telas), nf(r.px), nf(r.limite), String(r.min), String(r.usadas), bkTxt(r), apagaTxt(r)]; }), ["", "num", "num", "num", "num", "num", "", ""])));

  var up = usoProcessadores();
  // coluna Cartões só quando algum processador da série H tem os cartões montados (Montador, serie-h.js)
  var comSlots = up.some(function (u) { return procR[u.id] && procR[u.id].slots; });
  if (up.length) F.processadores = (secao("Processadores", tabela(["Processador", "Modelo", "Screens", "Portas", "Retângulo / capacidade (px)"].concat(comSlots ? ["Cartões"] : []).concat(["Ficha"]),
    up.map(function (u) { var r = procR[u.id], m = r ? r.modelo : null; return [u.nome, u.descricao, u.screens.join(", "), u.usadas + " de " + u.uteis + (u.backup ? ", " + u.backup + " de backup" : "") + (u.reserva ? " (+" + u.reserva + " reserva)" : ""), nf(u.area) + " / " + nf(u.capacidade)].concat(comSlots ? [r && r.slots ? textoMontagem(m, r.slots) : "—"] : []).concat([m ? m.fonte : ""]); }),
    ["", "", "", "num", "num"].concat(comSlots ? [""] : []).concat([""]))));

  // entradas de vídeo (F6): o que chega em cada processador, de onde, e o preview
  var linhasE = [];
  up.forEach(function (u) {
    var r = procR[u.id]; // também o que só recebe backup
    if (!r) return;
    var fx = fluxoDasEntradas(r, {}).porEntrada; // conector de cada entrada pela ficha (VX) e o adaptador
    r.entradas.forEach(function (e) { linhasE.push([u.nome, nomeEntrada(e), fx[e.id].conector || tipoPorId(e.tipo).nome, e.w ? sinalTxt(e) : "—", origemPorId(e.origem).nome, papelPorId(e.papel).nome, r.preview === e.id ? "Sim" : "", fx[e.id].adaptador || "—"]); });
  });
  var vj = vjState();
  if (linhasE.length || vj) {
    var be = h("div", "r-meio");
    if (vj) be.appendChild(h("p", "r-fonte", "Palco com programação de VJ: cada processador precisa das entradas de programa e load-in e de um preview (a checagem confere)."));
    be.appendChild(linhasE.length ? tabela(["Processador", "Entrada", "Conector", "Sinal da fonte", "Origem", "Papel", "Preview", "Adaptador"], linhasE) : h("p", "p-nada", "Nenhuma entrada cadastrada. Use Sinal › Processador, em Entradas de vídeo."));
    F.entradas = secao("Entradas de vídeo", be);
  }

  var cx = h("div", "r-diagrama");
  var svg = desenharDiagrama(!!claro);
  cx.appendChild(svg); ultimoSvg = svg;
  var sc = secao("Cadeia de sinal", cx), ed = editorTrechos();
  if (ed) sc.insertBefore(ed, cx);
  F.cadeia = sc;

  // HUB editado (hub-ui.js): o fluxo como o usuário desenhou, com fontes, distribuidores, conversores e backup
  var hb = hubState();
  if (hb) {
    var ch = h("div", "r-diagrama r-hub");
    ch.appendChild(desenharHub(hb, { C: paleta(!!claro), problemas: problemasHub(hb) }));
    F.hub = secao("Hub do fluxo", ch);
  }

  F.materiais = secao("Lista de materiais", secaoMateriais(area));
  F.cabos = secao("Lista de cabos", secaoCabos(area));
  F.equipe = secao("Equipe (hipótese)", secaoEquipe());
  F.cenarios = secao("Cenários", secaoCenarios());
  F.programacao = secao("Programação do evento", secaoProgramacao());

  var gs = coletarCadeia(), linhas = [];
  gs.forEach(function (g) { g.portas.forEach(function (p) { linhas.push([p.nome, g.nome, p.cabs, nf(p.n), nf(p.load), nf(p.lim), p.pct + "%", p.txt]); }); });
  F.portas = (secao("Portas", linhas.length ? tabela(["Porta", "Screen", "Gabinete", "Gab.", "Carga (px)", "Limite (px)", "%", "Estado"], linhas, ["", "", "", "num", "num", "num", "num", ""])
    : h("p", "p-nada", "Nenhuma porta traçada. Use Endereçamento › Cabeamento (ou a distribuição automática).")));

  F.planta = secaoPlanta("frente", cfg);
  F.verso = secaoPlanta("tras", cfg);
  F.checklist = secaoChecklist(cfg);
  var lt = telas(gs, resumoScreens(groups)), ms = secaoMapa(lt, "sinal"), me = secaoMapa(lt, "energia");
  if (ms) F.msinal = secao("Mapa de sinal", juntar(ms));
  if (me) F.menergia = secao("Mapa de energia", juntar(me));
  F.criterios = secao("Critérios de cálculo", textos(CRITERIOS.filter(function (c) { return !(area === "energia" && c[0] === "Sinal"); }), "r-meio"));
  F.glossario = secao("Glossário", textos(GLOSSARIO, "r-meio"));
  if (paginado) {
    vr.classList.add("lm");
    var lig = folhasLigadas(cfg).filter(function (id) { return F[id] && id !== "capa"; }), pub = publicoPorId(cfg.publico);
    var equipe = cfg.publico, grade = h("div", "doc-grade"), previa = h("div", "doc-previa");
    grade.appendChild(listaDeDocumentos(equipe, function () { refazComFoco(); }, function () { $("r-m-ed").click(); },
      tiles.slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id), "pt-BR", { numeric: true }); }).map(function (t) { return { chave: ps.ativo.id + ":" + t.id, nome: t.id + " · " + nomeTela(t) }; })));
    grade.appendChild(previa); raiz.appendChild(grade);
    // na tela só o documento escolhido; na impressão, todos os marcados
    (imprimindo ? docsMarcados(equipe) : [docNaTela(equipe)]).forEach(function (doc) {
      var area1 = h("div", "doc-folhas");
      previa.appendChild(area1);
      if (doc !== "rel") {
        folhasObra(doc, lt, equipe).forEach(function (d) { area1.appendChild(d); });
        area1.dataset.mm = doc === "pr" ? 420 : 210;
        ajustarObra(area1, Number(area1.dataset.mm));
        return;
      }
    paginar(area1, lig.map(function (id) { return { id: id, titulo: nomeFolha(id), el: F[id] }; }), {
      projeto: pj.nome || "Projeto", cliente: pj.cliente, local: pj.local, obs: pj.obs, palco: ps.ativo.nome,
      meta: meta.length ? meta.join("  ·  ") : "Preencha cliente, local e data na etapa 1 (Projeto).",
      publico: !pub ? "seleção própria" : pub.nome, gerado: new Date().toLocaleDateString("pt-BR"),
      numeros: [["Painéis", nf(tiles.length)], ["Gabinetes", nf(cab)], ["Pixels", nf(px)], ["Peso", nf(Math.round(peso)) + " kg"], ["Potência máx.", fmt(Math.round(pw / 100) / 10) + " kW"], ["Pico", fmt(Math.round(kva * 10) / 10) + " kVA"]],
      aviso: AVISO
    }, cfg);
      area1.dataset.mm = tamanhoFolha(cfg)[0];
      ajustarObra(area1, Number(area1.dataset.mm));
    });
    return;
  }
  // as folhas ligadas, na ordem escolhida; cada uma começa numa página nova e diz qual é
  var ids = folhasLigadas(cfg).filter(function (id) { return F[id]; });
  // a cadeia de sinal não vai no PDF, mas é aqui que se preenche meio e comprimento
  if (ids.indexOf("cadeia") < 0 && F.cadeia) ids.push("cadeia");
  ids.forEach(function (id, i) {
    var el = F[id];
    el.classList.add("r-folha"); el.setAttribute("data-folha", id);
    el.insertBefore(h("p", "r-folha-n", (pj.nome || "Projeto") + " · " + ps.ativo.nome + " · folha " + (i + 1) + " de " + ids.length), el.firstChild);
    raiz.appendChild(el);
  });
  var rp = raiz.querySelector(".r-pdf-res");
  if (rp) rp.textContent = resumoPdf(cfg, ids.length);
  if (!ids.length) raiz.appendChild(h("p", "p-nada", "Nenhuma folha ligada. Abra Montar o PDF e ligue as folhas que devem sair."));
  montarIndice(raiz);
  raiz.appendChild(h("p", "r-aviso", AVISO));
}
var AVISO = "Cálculos para planejamento. Confira os dados do gabinete e do processador no datasheet do fabricante e no software de configuração antes da instalação.";

// os mapas chegam um por filho; secao() espera um elemento só, e os recipientes são desfeitos na paginação
function juntar(sec) { var d = h("div", "r-meio"); while (sec.firstChild) d.appendChild(sec.firstChild); return d; }
function textos(lista, cls) {
  var d = h("div", cls);
  lista.forEach(function (x) { var p = h("div", "lm-def"); p.appendChild(h("b", "", x[0])); p.appendChild(h("span", "", x[1])); d.appendChild(p); });
  return d;
}
var CRITERIOS = [
  ["Potência e corrente", "O dimensionamento usa a potência máxima do gabinete (branco total). Potência aparente S = W ÷ fator de potência; cada circuito de gabinete é alimentado em 220 V."],
  ["Consumo típico", "Preto + (máximo − preto) × brilho × conteúdo. Serve para estimar consumo; nunca para dimensionar."],
  ["Fases", "Os cabos se revezam entre as fases na ordem da numeração. Em 220 V trifásico o circuito fica entre duas fases e a corrente de cada fio é a soma vetorial (60°), não a soma direta."],
  ["Margem do circuito", "Cada cabo de energia recebe gabinetes até a margem escolhida em Energia sobre a corrente do conector."],
  ["Gerador e proteção", "Gerador mínimo = potência de pico × 1,25. Disjuntor, bitola e quadro são definidos pelo eletricista responsável."],
  ["Sinal", "A capacidade de cada porta vem do processador escolhido ou do limite configurado em Sinal."]
];
var GLOSSARIO = [
  ["Pico e típico", "Pico é o consumo em branco total; típico é o consumo médio com o conteúdo do show."],
  ["kW e kVA", "kW é a potência usada; kVA é a aparente (kW ÷ fator de potência), a que dimensiona cabo e gerador."],
  ["Pitch", "Distância entre os LEDs, em milímetros."],
  ["Gabinete", "A menor peça de montagem do painel."],
  ["Screen", "O conjunto de painéis que o processador enxerga como uma tela."],
  ["Porta e circuito", "Porta é a saída de sinal do processador; circuito é o cabo de energia. O mesmo gabinete pertence a um de cada."]
];

// índice do modo Editar e montar PDF: um atalho por bloco da página, preso logo abaixo do cabeçalho
function montarIndice(raiz) {
  var itens = [];
  Array.prototype.forEach.call(raiz.children, function (el) {
    var t = el.classList.contains("r-capa") ? "Capa" : el.classList.contains("r-pdf") || el.querySelector(":scope > summary") ? "Montar o PDF" : (el.querySelector("h3") || {}).textContent;
    if (t) itens.push([t, el]);
  });
  if (itens.length < 2) return;
  var nav = h("nav", "r-indice r-edit"); nav.setAttribute("aria-label", "Índice dos documentos");
  itens.forEach(function (it) {
    var b = h("button", "btn", it[0]); b.type = "button";
    b.addEventListener("click", function () {
      var topo = document.querySelector(".top").offsetHeight + nav.offsetHeight + 8;
      window.scrollTo({ top: it[1].getBoundingClientRect().top + window.scrollY - topo, behavior: "smooth" });
    });
    nav.appendChild(b);
  });
  nav.style.top = document.querySelector(".top").offsetHeight + "px";
  raiz.insertBefore(nav, raiz.firstChild);
}

// ---- saídas ----
function svgParaPng(svg, nome) {
  var vb = svg.getAttribute("viewBox").split(" ").map(Number), esc = 2, W = vb[2], H = vb[3];
  var xml = new XMLSerializer().serializeToString(svg), url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" })), img = new Image();
  img.onload = function () {
    var c = document.createElement("canvas"); c.width = W * esc; c.height = H * esc;
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(function (b) { if (b) saveFile(nome, b); else pmsg("Não consegui gerar o PNG."); }, "image/png");
  };
  img.onerror = function () { URL.revokeObjectURL(url); pmsg("Não consegui gerar o PNG."); };
  img.src = url;
}

function portasCsv() {
  var rows = [["Screen", "Porta", "Gabinete", "Gabinetes", "Carga px", "Limite px", "Uso %", "Estado"]];
  coletarCadeia().forEach(function (g) { g.portas.forEach(function (p) { rows.push([g.nome, p.nome, p.cabs, p.n, p.load, p.lim, p.pct, p.txt]); }); });
  return csv(rows);
}

// algo editado no caderno mudou: refaz e devolve o foco ao campo onde a pessoa estava (Tab entre os campos)
function refazComFoco() {
  setTimeout(function () {
    if (document.body.getAttribute("data-aba") !== "r") return;
    var a = document.activeElement, k = a && a.getAttribute && a.getAttribute("data-foco");
    renderCaderno(false);
    var e = k && document.querySelector("[data-foco=\"" + k + "\"]");
    if (e) e.focus();
  }, 0);
}

export function init() {
  var imp = $("r-print"), png = $("r-png"), cs = $("r-csv"), mat = $("r-mat"), cb = $("r-cabos");
  if (cb) cb.addEventListener("click", function () { if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; } saveFile("cabos.csv", csv(cabosCsv(listaDeCabos(dadosCabos())))); });
  if (mat) mat.addEventListener("click", function () { if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; } saveFile("materiais.csv", csv(materiaisCsv(listaDeMateriais(dadosMateriais(), materiaisState())))); });
  if (imp) imp.addEventListener("click", function () {
    if (!tiles.length) { pmsg("Adicione painéis antes de imprimir."); return; }
    var antes = document.title, pj = projetoAtivo() || {};
    document.title = "Documentos - " + (pj.nome || "Projeto"); // vira o nome sugerido do arquivo
    window.addEventListener("afterprint", function () { document.title = antes; }, { once: true });
    window.print();
  });
  var gerar = $("r-gerar"); if (gerar && imp) gerar.addEventListener("click", function () { imp.click(); });
  if (png) png.addEventListener("click", function () { if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; } svgParaPng(desenharDiagrama(true), "cadeia-de-sinal.png"); });
  if (cs) cs.addEventListener("click", function () { if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; } saveFile("portas.csv", portasCsv()); });
  // troca de modo da Entrega (o estado dos botões é do config.js): redesenha depois que a classe mudou
  ["r-m-rel", "r-m-ed"].forEach(function (id) { var b = $(id); if (b) b.addEventListener("click", function () { setTimeout(function () { renderCaderno(false); }, 0); }); });
  window.addEventListener("resize", function () { if (document.body.getAttribute("data-aba") === "r") document.querySelectorAll(".doc-folhas").forEach(function (d) { ajustarObra(d, Number(d.dataset.mm)); }); });
  // meio físico, materiais, equipe ou cenários mudaram
  onTrechos(refazComFoco);
  onCenarios(refazComFoco);
  onProgramacao(refazComFoco);
  // na impressão o diagrama sai com cores claras, mesmo no tema escuro
  window.addEventListener("beforeprint", function () { if (document.body.getAttribute("data-aba") === "r") renderCaderno(true); });
  window.addEventListener("afterprint", function () { if (document.body.getAttribute("data-aba") === "r") renderCaderno(false); });
}

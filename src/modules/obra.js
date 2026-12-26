// Entrega · Pranchas e fichas: as pranchas A3 (com carimbo) para quem assina e as fichas A4 para quem monta, uma série
// por Screen, com os dados do projeto. Só desenha: cadeia e resumo das Screens chegam do caderno.js.
import { tiles, groups, res, gname, nf, fmt } from "./core.js";
import { cabDe } from "./gabinetes.js";
import { ports, routes, cellEl, pname, pcolor } from "./cabeamento.js";
import { desenharPlanta, medidaPlanta, MARGENS_MM } from "./planta.js";
import { calcularSeguro, eletricaState } from "./eletrica.js";
import { voltNome } from "./eletrica-calc.js";
import { projetoAtivo } from "./projetos.js";
import { palcosState } from "./palcos.js";
import { escalaQueCabe, paginar, totais, daEquipe } from "./obra-dados.js";
import { desenharVistas, desenharCamera, desenharLocalizador, nomeTela } from "./obra-vistas.js";
import { extensao } from "./espaco.js";
import { telaMarcada } from "./documentos.js";

var FASE_COR = { RS: "#f5a524", ST: "#3ecf8e", TR: "#4a97f0", R: "#f5a524", S: "#3ecf8e", T: "#4a97f0" };

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function f1(v) { return fmt(Math.round(v * 10) / 10); }
function hoje() { return new Date().toLocaleDateString("pt-BR"); }
function onde(t, c, r) { return nomeTela(t) + " · col " + (c + 1) + ", lin " + (r + 1); }
// nas etiquetas, "Porta 3" vira "P 3" (nome dado pelo usuário fica como está)
function curta(nome) { return nome.replace(/^Porta (?=\d+$)/, "P "); }
function corCabo(k) { return FASE_COR[k.fase] || "#b0b7c3"; }

// tudo o que as folhas de uma Screen precisam
export function telas(cadeia, resumo) {
  var el = calcularSeguro(), porId = {};
  cadeia.forEach(function (g) { g.portas.forEach(function (p) { porId[p.nome] = p; }); });
  return groups.map(function (g) { return { id: g.id, nome: gname(g) }; }).concat([{ id: "", nome: "Sem screen" }]).map(function (s) {
    var lista = tiles.filter(function (t) { return (t.grp || "") === s.id; });
    if (!lista.length) return null;
    var mod = {};
    lista.forEach(function (t) { var g = cabDe(t), m = mod[g.id] || (mod[g.id] = { nome: g.nome, n: 0, peso: g.peso, pw: g.pw, rx: g.rx, ry: g.ry, conector: g.conector }); m.n += res(t).n; });
    var modelos = Object.keys(mod).map(function (k) { return mod[k]; });
    var portas = [];
    ports.slice().sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
      var cels = (routes[p.id] || []).filter(function (k) { return cellEl[k]; }).map(function (k) { return cellEl[k]; });
      if (!cels.length || (cels[0].t.grp || "") !== s.id) return;
      var i = porId[pname(p)] || {};
      portas.push({ nome: pname(p), cor: pcolor(p), cels: cels, gab: cels.length, pct: i.pct, load: i.load });
    });
    var es = el && el.screens.filter(function (x) { return x.id === s.id; })[0];
    var cabos = (es ? es.cabos : []).map(function (k) { return { nome: "C" + k.n, fase: k.fase || "", cor: corCabo(k), cels: k.cells, gab: k.cells.length, A: k.A, rating: k.rating, pct: k.pct, conector: k.conector }; });
    var r = resumo.filter(function (x) { return x.id === s.id; })[0] || {};
    return { nome: s.nome, lista: lista, modelos: modelos, tot: totais(modelos), md: medidaPlanta(lista, "frente"), portas: portas, cabos: cabos, fases: es ? es.fases : [], kVA: es ? es.S / 1000 : null, proc: r.proc ? r.proc.nome : "", backup: !!(r.backup && r.usadas) };
  }).filter(Boolean);
}

function tabela(cab, linhas) {
  var t = h("table", "obra-t"), tr = h("tr");
  cab.forEach(function (c) { tr.appendChild(h("th", "", c)); });
  var hd = h("thead"); hd.appendChild(tr); t.appendChild(hd);
  var tb = h("tbody");
  linhas.forEach(function (l) { var r = h("tr"); l.forEach(function (v) { r.appendChild(h("td", "", v)); }); tb.appendChild(r); });
  t.appendChild(tb);
  return t;
}

// ---- pranchas ----
function carimbo(sc, titulo, escala) {
  var pj = projetoAtivo() || {}, ps = palcosState(), c = h("aside", "obra-carimbo");
  var bloco = function (rot, val, cls) { var d = h("div", "cb " + (cls || "")); d.appendChild(h("span", "", rot)); if (val) d.appendChild(h("b", "", val)); c.appendChild(d); return d; };
  bloco("LED MAP", "Caderno técnico", "marca");
  bloco("Projeto", (pj.nome || "Projeto") + (ps.outros.length ? " · " + ps.ativo.nome : ""));
  if (pj.cliente) bloco("Cliente", pj.cliente);
  bloco("Local · data do evento", [pj.local, pj.data].filter(Boolean).join(" · ") || "—");
  bloco("Tela", sc.nome);
  bloco("Desenho", titulo);
  if (escala) bloco("Escala (em A3, 100%)", "1:" + escala);
  var rv = bloco("Revisões", "", "revs");
  rv.appendChild(tabela(["Rev.", "Data", "O que mudou"], [["00", hoje(), "Emissão"], ["", "", ""], ["", "", ""]]));
  bloco("Responsável técnico (preencher)", "", "assina");
  bloco("ART / RRT / TRT nº (preencher)", "", "assina");
  bloco("Aprovação", "", "assina");
  bloco("Peso dos gabinetes", sc.tot.kg === null ? "sem peso no cadastro" : nf(Math.round(sc.tot.kg)) + " kg", "peso").appendChild(h("small", "", "sem estrutura e cabos"));
  bloco("Folha", "", "folha");
  return c;
}

function prancha(sc, titulo, escala) {
  var d = h("div", "obra-folha obra-prancha"), corpo = h("div", "obra-corpo");
  d.appendChild(corpo); d.appendChild(carimbo(sc, titulo, escala));
  corpo.appendChild(h("h3", "", sc.nome + " · " + titulo));
  return { d: d, corpo: corpo };
}

function desenho(sc, atras, escala, opts) {
  var w = h("div", "obra-desenho"), svg = desenharPlanta(sc.lista, atras ? "tras" : "frente", escala, opts);
  if (svg) w.appendChild(svg);
  return w;
}

// folha do desenho com a tabela; o que não couber segue em folhas de continuação
function comTabela(saida, tipo, sc, titulo, escala, desenhoEl, cab, linhas, rodape) {
  paginar(linhas, 22, 60).forEach(function (parte, i, todas) {
    var p = prancha(sc, titulo + (i ? " (continuação " + i + ")" : ""), i ? 0 : escala);
    if (!i) p.corpo.appendChild(desenhoEl);
    var cols = h("div", "obra-cols"), meio = Math.ceil(parte.length / 2);
    if (parte.length) { cols.appendChild(tabela(cab, parte.slice(0, meio))); if (parte.length > meio) cols.appendChild(tabela(cab, parte.slice(meio))); }
    else cols.appendChild(h("p", "", "Nada ligado nesta tela ainda."));
    p.corpo.appendChild(cols);
    if (i === todas.length - 1 && rodape) p.corpo.appendChild(h("p", "obra-rodape", rodape));
    p.d.dataset.tipo = tipo;
    saida.push(p.d);
  });
}

// ---- montagem: o palco em três vistas e uma folha por tela, com a câmera de frente para ela ----
function m2(v) { return fmt(Math.round(v * 100) / 100 || 0) + " m"; }
function totalDe(lista) {
  return totais(lista.map(function (t) { var g = cabDe(t); return { n: res(t).n, peso: g.peso, pw: g.pw }; }));
}
function faixa(a, b) { return Math.abs(b - a) < 0.005 ? m2(a) : m2(a) + " a " + m2(b); }
// recuo em palavras, a partir da linha de frente do palco (positivo = para trás)
function recuo(v) { return Math.abs(v) < 0.05 ? "0 m" : m2(Math.abs(v)) + (v > 0 ? " atrás" : " à frente"); }
function fundo(a, b) { var x = recuo(a), y = recuo(b); return x === y ? x : x + " a " + y; }
function giro(t) {
  var l = [["inclinação", t.rx], ["abertura", t.ry], ["rotação", t.rz]].filter(function (x) { return x[1]; });
  return l.length ? l.map(function (x) { return x[0] + " " + fmt(x[1]) + "°"; }).join(" · ") : "de frente";
}
function kg(t) { var g = cabDe(t); return g.peso > 0 ? nf(Math.round(res(t).n * g.peso)) + " kg" : "sem peso"; }

function marcada(t) { return telaMarcada(palcosState().ativo.id + ":" + t.id); }

function folhasMontagem() {
  var out = [], todas = tiles.slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id), "pt-BR", { numeric: true }); });
  if (!todas.length) return out;
  var v = desenharVistas(todas), palco = { nome: "Palco inteiro", tot: totalDe(todas) };
  var linhas = todas.map(function (t) {
    var e = extensao(t), q = res(t);
    return [String(t.id), nomeTela(t), m2(t.w) + " × " + m2(t.h), q.cols + " × " + q.rows, nf(q.n), kg(t), m2(e.y0), fundo(e.r0, e.r1), giro(t)];
  });
  paginar(linhas, 11, 50).forEach(function (parte, i) {
    var p = prancha(palco, "Montagem: vistas do palco" + (i ? " (continuação " + i + ")" : ""), i ? 0 : v.escala);
    if (!i) { var w = h("div", "obra-desenho"); w.appendChild(v.svg); p.corpo.appendChild(w); }
    p.corpo.appendChild(tabela(["Nº", "Tela", "L × A", "Colunas × linhas", "Gab.", "Peso", "Base do chão", "Profundidade", "Giro"], parte));
    p.d.dataset.tipo = "vistas";
    out.push(p.d);
  });
  todas.filter(marcada).forEach(function (t) {
    var cam = desenharCamera(tiles, t), e = extensao(t), q = res(t), g = cabDe(t);
    var p = prancha({ nome: nomeTela(t), tot: totalDe([t]) }, "Montagem: tela " + t.id, cam.escala);
    var w = h("div", "obra-desenho"); w.appendChild(cam.svg); p.corpo.appendChild(w);
    var cols = h("div", "obra-cols obra-tela");
    cols.appendChild(tabela(["Posição e medidas", ""], [
      ["Gabinete", g.nome], ["Gabinetes", nf(q.n) + " (" + q.cols + " × " + q.rows + ")"], ["Peso dos gabinetes", kg(t)],
      ["Base do chão", m2(e.y0)], ["Topo do chão", m2(e.y1)], ["Lateral (X, do centro)", faixa(e.x0, e.x1)], ["Profundidade", fundo(e.r0, e.r1)], ["Giro", giro(t)]
    ]));
    var loc = h("div", "obra-local"); loc.appendChild(desenharLocalizador(tiles, t.id)); cols.appendChild(loc);
    p.corpo.appendChild(cols);
    p.corpo.appendChild(h("p", "obra-rodape", "Vista de frente para a tela, com a câmera no centro dela. Em cinza, as outras telas como aparecem deste ponto; tracejado, o que passa na frente."));
    p.d.dataset.tipo = "montagem";
    out.push(p.d);
  });
  return out;
}

function pranchas(lista) {
  var out = folhasMontagem();
  lista.filter(function (sc) { return sc.lista.some(marcada); }).forEach(function (sc) {
    var esc = escalaQueCabe(sc.md.w, sc.md.v1 - sc.md.v0, 315, 150, MARGENS_MM.w, MARGENS_MM.h);
    var corDe = {};
    sc.portas.forEach(function (x) { x.cels.forEach(function (c) { corDe[c.t.id + ":" + c.c + ":" + c.r] = x.cor; }); });
    comTabela(out, "sinal", sc, "Verso: sinal", esc, desenho(sc, true, esc, { cor: function (t, c, r) { return corDe[t.id + ":" + c + ":" + r]; }, rotas: sc.portas.map(function (x) { return { rotulo: curta(x.nome), cor: x.cor, cels: x.cels }; }) }),
      ["Porta", "Entra em", "Gab.", "Uso"], sc.portas.map(function (x) { return [x.nome, onde(x.cels[0].t, x.cels[0].c, x.cels[0].r), String(x.gab), x.pct == null ? "—" : x.pct + "%"]; }),
      "Vista de trás. Ponto verde: entrada do cabo; vermelho: último gabinete." + (sc.proc ? " Processador: " + sc.proc + "." : ""));

    var corE = {};
    sc.cabos.forEach(function (x) { x.cels.forEach(function (c) { corE[c.t.id + ":" + c.c + ":" + c.r] = x.cor; }); });
    comTabela(out, "energia", sc, "Verso: energia", esc, desenho(sc, true, esc, { cor: function (t, c, r) { return corE[t.id + ":" + c + ":" + r]; }, rotas: sc.cabos.map(function (x) { return { rotulo: x.nome, cor: x.cor, cels: x.cels }; }) }),
      ["Cabo", "Entra em", "Gab.", "Fase", "Corrente"], sc.cabos.map(function (x) { return [x.nome, onde(x.cels[0].t, x.cels[0].c, x.cels[0].r), String(x.gab), x.fase || "—", f1(x.A) + " / " + x.rating + " A"]; }),
      "Vista de trás · cor = fase · " + voltNome(eletricaState().vk) + "." + (sc.fases.length ? " Corrente no pico: " + sc.fases.map(function (f) { return f.fase + " " + f1(f.A) + " A"; }).join(" · ") + "." : "") + " Proteção e bitola do quadro são do eletricista responsável.");
  });
  return out;
}

// ---- mapas do relatório: um por tela, ocupando a folha, sempre vistos de trás ----
export function secaoMapa(lista, tipo) {
  var energia = tipo === "energia", sec = h("section"), alguma = false;
  lista.forEach(function (sc) {
    var cabos = energia ? sc.cabos : sc.portas;
    if (!cabos.length) return;
    alguma = true;
    var corDe = {};
    cabos.forEach(function (x) { x.cels.forEach(function (c) { corDe[c.t.id + ":" + c.c + ":" + c.r] = x.cor; }); });
    var caixa = h("div", "lm-mapa"); caixa.dataset.inteiro = "1"; caixa.dataset.nova = "1";
    var specs = h("div", "lm-specs");
    var fatos = [["Tela", sc.nome], ["Vista", "de trás"]].concat(energia
      ? [["Cabos", String(cabos.length)], ["Tensão", voltNome(eletricaState().vk)], ["Corrente no pico", sc.fases.length ? sc.fases.map(function (f) { return f.fase + " " + f1(f.A) + " A"; }).join(" · ") : "—"], ["Cor", "fase"]]
      : [["Portas", String(cabos.length)], ["Gabinetes", nf(sc.tot.n)], ["Processador", sc.proc || "—"], ["Cor", "porta"]]);
    fatos.forEach(function (p) { var d = h("div"); d.appendChild(h("span", "", p[0])); d.appendChild(h("b", "", p[1])); specs.appendChild(d); });
    caixa.appendChild(specs);
    var esc = escalaQueCabe(sc.md.w, sc.md.v1 - sc.md.v0, 270, 130, MARGENS_MM.w, MARGENS_MM.h);
    caixa.appendChild(desenho(sc, true, esc, { semEscala: true, cor: function (t, c, r) { return corDe[t.id + ":" + c + ":" + r]; }, rotas: cabos.map(function (x) { return { rotulo: energia ? x.nome + "\n" + f1(x.A) + " A" : curta(x.nome), cor: x.cor, cels: x.cels }; }) }));
    caixa.appendChild(h("p", "lm-leg", "Ponto verde: entrada do cabo. Ponto vermelho: último gabinete."));
    sec.appendChild(caixa);
  });
  return alguma ? sec : null;
}

// ---- fichas ----
function ficha(papel, cor, sc, numeros) {
  var pj = projetoAtivo() || {}, d = h("div", "obra-folha obra-ficha"), fx = h("div", "obra-faixa");
  d.style.setProperty("--faixa", cor);
  fx.appendChild(h("b", "", papel)); fx.appendChild(h("span", "", sc.nome + " · " + (pj.nome || "Projeto"))); d.appendChild(fx);
  if (numeros) { var g = h("div", "obra-grandes"); numeros.forEach(function (n) { var x = h("div"); x.appendChild(h("b", "", n[0])); x.appendChild(h("span", "", n[1])); g.appendChild(x); }); d.appendChild(g); }
  return d;
}
function secao(d, titulo, tarefas) {
  if (!tarefas.length) tarefas = [["Nada ligado nesta tela ainda", "ligue os cabos no app antes de imprimir"]];
  d.appendChild(h("h4", "", titulo));
  tarefas.forEach(function (t) {
    var l = h("div", "obra-tarefa"), m = h("div", "", t[0]);
    l.appendChild(h("i")); if (t[1]) m.appendChild(h("small", "", t[1])); l.appendChild(m); l.appendChild(h("em", "", t[2] || ""));
    if (t[3]) { var tg = h("span", "obra-tag", t[3][0]); tg.style.background = t[3][1]; m.insertBefore(tg, m.querySelector("small")); }
    d.appendChild(l);
  });
}
function assinatura(d) { d.appendChild(h("p", "obra-assina", "Responsável: ______________________     Conferido às ____:____")); }

function fichas(lista) {
  var out = [];
  lista.forEach(function (sc) {
    var alt = sc.md.v1 - sc.md.base, peso = sc.tot.kg === null ? "—" : nf(Math.round(sc.tot.kg)) + " kg";
    var m = ficha("MONTAGEM", "#ffd54f", sc, [[nf(sc.tot.n), "gabinetes"], [f1(sc.md.w) + " × " + f1(alt) + " m", "largura × altura"], [peso, "peso dos gabinetes"]]);
    secao(m, "Antes de subir", [["Estrutura liberada pelo responsável", sc.tot.kg === null ? "peso não cadastrado: confirmar antes" : f1(sc.tot.kg / sc.md.w) + " kg por metro de largura, fora estrutura e cabos"], ["Contar gabinetes no chão", sc.modelos.map(function (x) { return x.n + " × " + x.nome; }).join(" · "), sc.tot.n + " un."], ["Separar travas, bumpers e reservas"]]);
    secao(m, "Montar, de baixo para cima", sc.lista.map(function (t) { var q = res(t); return ["Painel " + t.id + (t.name && t.name !== "Painel " + t.id ? " · " + t.name : ""), q.cols + " colunas × " + q.rows + " linhas · conferir nível a cada linha", q.n + " gab."]; }));
    assinatura(m); m.dataset.tipo = "montagem"; out.push(m);

    var pior = sc.fases.length ? Math.max.apply(null, sc.fases.map(function (f) { return f.A; })) : null;
    var e = ficha("ELÉTRICA", "#ff8a65", sc, [[sc.kVA === null || sc.tot.W === null ? "—" : f1(sc.kVA) + " kVA", "pico desta tela"], [String(sc.cabos.length), "cabos de energia"], pior === null ? [voltNome(eletricaState().vk).split(" · ")[0], "tensão"] : [Math.round(pior) + " A", "fase mais carregada"]]);
    secao(e, "Ligar cabo por cabo", sc.cabos.map(function (x) { return [x.nome, "entra no " + onde(x.cels[0].t, x.cels[0].c, x.cels[0].r) + " · " + x.gab + " gab. · " + x.conector, f1(x.A) + " A", x.fase ? [x.fase, x.cor] : null]; }));
    secao(e, "Antes de energizar", [["Aterramento da estrutura conferido"], ["Tensão da rede medida", voltNome(eletricaState().vk)], ["Ligar um cabo de cada vez"]]);
    assinatura(e); e.dataset.tipo = "eletrica"; out.push(e);

    var px = sc.modelos.length === 1 ? sc.modelos[0].rx + " × " + sc.modelos[0].ry : "vários";
    var v = ficha("VÍDEO", "#4dd0e1", sc, [[String(sc.portas.length), "portas usadas"], [sc.proc || "—", "processador"], [px, "pixels por gabinete"]]);
    secao(v, "Ligar as portas", sc.portas.map(function (x) { return [x.nome, "entra no " + onde(x.cels[0].t, x.cels[0].c, x.cels[0].r) + " · " + x.gab + " gab.", x.pct == null ? "" : x.pct + "%", ["●", x.cor]]; }));
    secao(v, "Testar", [["Padrão de teste com numeração de gabinete", "nada invertido ou fora de lugar"], ["Cores chapadas: branco, vermelho, verde e azul", "procurar módulo com defeito"]].concat(sc.backup ? [["Ligar o backup e desligar a porta principal", "a imagem não pode cair"]] : []).concat([["Salvar a configuração no processador"]]));
    assinatura(v); v.dataset.tipo = "video"; out.push(v);
  });
  return out;
}

// ---- etiquetas para recortar, em botão próprio para imprimir só elas ----
function etiquetas(lista, equipe) {
  var etqs = [];
  lista.forEach(function (sc) {
    sc.portas.forEach(function (x) { etqs.push({ id: "S-" + curta(x.nome), cor: x.cor, t: "Sinal · " + sc.nome, o: onde(x.cels[0].t, x.cels[0].c, x.cels[0].r) }); });
    sc.cabos.forEach(function (x) { etqs.push({ id: "E-" + x.nome, cor: x.cor, t: "Energia · " + sc.nome + (x.fase ? " · " + x.fase : ""), o: onde(x.cels[0].t, x.cels[0].c, x.cels[0].r) }); });
  });
  etqs = etqs.filter(function (x) { return daEquipe("et", equipe, x.id.charAt(0)); });
  if (etqs.length) {
    var d = h("div", "obra-folha obra-ficha"), fx = h("div", "obra-faixa"), g = h("div", "obra-etqs");
    d.style.setProperty("--faixa", "#ddd"); fx.appendChild(h("b", "", "ETIQUETAS")); fx.appendChild(h("span", "", "Uma por ponta de cabo · recortar")); d.appendChild(fx);
    etqs.forEach(function (x) {
      for (var k = 0; k < 2; k++) {
        var el = h("div", "obra-etq"), barra = h("i"), tx = h("span");
        barra.style.background = x.cor; tx.appendChild(h("b", "", x.id)); tx.appendChild(h("small", "", x.t)); tx.appendChild(h("small", "", x.o));
        el.appendChild(barra); el.appendChild(tx); g.appendChild(el);
      }
    });
    d.appendChild(g); return [d];
  }
  var vazio = h("div", "obra-folha obra-ficha");
  vazio.appendChild(h("p", "obra-assina", "Nenhum cabo ligado ainda. Ligue o sinal ou a energia para gerar as etiquetas."));
  return [vazio];
}

// a folha é desenhada no tamanho do papel e encolhida para caber na tela (na impressão volta a 100%)
export function ajustarObra(raiz, mm) {
  var larg = raiz.clientWidth || 1000, px = mm * 96 / 25.4;
  raiz.style.setProperty("--obra-zoom", String(Math.min(1, larg / px)));
}

// as folhas de um documento ("pr", "fi" ou "et") para a equipe, já numeradas
export function folhasObra(doc, lista, equipe) {
  if (doc === "et") return etiquetas(lista, equipe);
  var out = (doc === "pr" ? pranchas : fichas)(lista).filter(function (d) { return daEquipe(doc, equipe, d.dataset.tipo); });
  if (doc === "pr") out.forEach(function (d, i) { var f = d.querySelector(".cb.folha"); f.appendChild(h("b", "", "E-" + String(i + 1).padStart(2, "0"))); f.appendChild(h("small", "", "de " + out.length)); });
  return out;
}

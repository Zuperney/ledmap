// A aba Documentos: a lista do que dá para imprimir, o que está marcado e o que aparece na prévia.
import { docVale } from "./obra-dados.js";

export var DOCUMENTOS = [
  { id: "rel", nome: "Relatório", sobre: "A3 · texto e tabelas" },
  { id: "pr", nome: "Pranchas", sobre: "A3 · desenhos" },
  { id: "fi", nome: "Checklists", sobre: "A4 · para marcar" },
  { id: "et", nome: "Etiquetas de cabo", sobre: "A4 · para recortar" }
];
var CHAVE = "ledmap-documentos";
var estado = { ver: "rel", on: { rel: true, pr: true, fi: false, et: false } };
try {
  var salvo = JSON.parse(localStorage.getItem(CHAVE));
  DOCUMENTOS.forEach(function (d) { if (salvo && salvo.on && typeof salvo.on[d.id] === "boolean") estado.on[d.id] = salvo.on[d.id]; if (salvo && salvo.ver === d.id) estado.ver = d.id; });
} catch (e) {}
function guardar() { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) {} }

// telas deixadas de fora das pranchas (chave "palco:painel"); vale enquanto o app está aberto
var fora = {}, telasAbertas = false;
export function telaMarcada(chave) { return !fora[chave]; }

// "quais telas entram": um quadradinho por tela, mais Todas e Nenhuma
function escolhaDeTelas(telas, redesenhar) {
  var n = telas.filter(function (t) { return telaMarcada(t.chave); }).length;
  var d = h("details", "doc-telas"), s = h("summary", "", n === telas.length ? "Telas: todas (" + n + ")" : "Telas: " + n + " de " + telas.length);
  d.open = telasAbertas; d.addEventListener("toggle", function () { telasAbertas = d.open; });
  s.setAttribute("data-foco", "doc:telas"); d.appendChild(s);
  var acoes = h("div", "doc-telas-acoes");
  [["Todas", false], ["Nenhuma", true]].forEach(function (a) {
    var b = h("button", "btn", a[0]); b.type = "button"; b.setAttribute("data-foco", "doc:telas:" + a[0]);
    b.addEventListener("click", function () { telas.forEach(function (t) { fora[t.chave] = a[1]; }); redesenhar(); });
    acoes.appendChild(b);
  });
  d.appendChild(acoes);
  telas.forEach(function (t) {
    var l = h("label"), ck = h("input"); ck.type = "checkbox"; ck.checked = telaMarcada(t.chave); ck.setAttribute("data-foco", "doc:tela:" + t.chave);
    ck.addEventListener("change", function () { fora[t.chave] = !ck.checked; redesenhar(); });
    l.appendChild(ck); l.appendChild(h("span", "", t.nome)); d.appendChild(l);
  });
  d.appendChild(h("p", "doc-nota", "As vistas do palco saem sempre. Sinal e energia saem das Screens com alguma tela marcada."));
  return d;
}

// a prévia mostra o documento escolhido; se a equipe não o usa, o relatório
export function docNaTela(equipe) { return docVale(estado.ver, equipe) ? estado.ver : "rel"; }
export function docsMarcados(equipe) { return DOCUMENTOS.map(function (d) { return d.id; }).filter(function (id) { return estado.on[id] && docVale(id, equipe); }); }

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

export function listaDeDocumentos(equipe, redesenhar, personalizar, telas) {
  var box = h("nav", "doc-lista"), ver = docNaTela(equipe);
  box.setAttribute("aria-label", "Documentos");
  DOCUMENTOS.forEach(function (d) {
    var vale = docVale(d.id, equipe), item = h("div", "doc-item" + (ver === d.id ? " on" : "") + (vale ? "" : " fora"));
    var ck = h("input"), bt = h("button", "doc-nome");
    ck.type = "checkbox"; ck.checked = vale && estado.on[d.id]; ck.disabled = !vale; ck.setAttribute("aria-label", "Incluir no PDF: " + d.nome); ck.setAttribute("data-foco", "doc:on:" + d.id);
    ck.addEventListener("change", function () { estado.on[d.id] = ck.checked; guardar(); redesenhar(); });
    bt.type = "button"; bt.disabled = !vale; bt.setAttribute("aria-pressed", String(ver === d.id)); bt.setAttribute("data-foco", "doc:ver:" + d.id);
    bt.appendChild(h("b", "", d.nome)); bt.appendChild(h("span", "", vale ? d.sobre : "não se aplica a esta equipe"));
    bt.addEventListener("click", function () { estado.ver = d.id; guardar(); redesenhar(); });
    item.appendChild(ck); item.appendChild(bt); box.appendChild(item);
    if (d.id === "pr" && vale && ver === "pr" && telas && telas.length > 1) box.appendChild(escolhaDeTelas(telas, redesenhar));
  });
  var p = h("button", "btn doc-ajustes", "Personalizar"); p.type = "button"; p.title = "Folhas do relatório, escala, equipe, cenários, programação e trechos de cabo";
  p.addEventListener("click", personalizar);
  box.appendChild(p);
  box.appendChild(h("p", "doc-nota", "Exportar PDF sai com tudo o que está marcado, na escala 100%."));
  return box;
}

// Processadores do projeto (Fase 3 do roadmap, F2): janela com a lista e o formulário, e a escolha do processador de cada
// Screen (painel Sinal do Cabeamento e aba Screen). O catálogo e as contas ficam em processadores.js.
import { groups, groupById, save, nf } from "./core.js";
import { twoStep, renderCabling } from "./cabeamento.js";
import { palcosState, setProcessadores, proximoIdProcessador, onProcessadores } from "./palcos.js";
import { CATALOGO, modeloPorId, cartaoPorId, limpaProcessador, resolver } from "./processadores.js";
import { pmsg } from "./exportar.js";

var modal, atual = null, paraScreen = "";
function $(id) { return document.getElementById(id); }
function vista(form) { $("proc-v-lista").hidden = form; $("proc-v-form").hidden = !form; }
function lista() { return palcosState().processadores; }
function screensDe(id) { return groups.filter(function (g) { return g.processador === id; }).map(function (g) { return g.name.trim() || "Sem nome"; }); }

// ---- escolha por Screen ----
export const NOVO = "__novo";

// opções de um <select> de processador: nenhum (limite manual), os do projeto e "+ Novo processador…"
export function preencherSelectProc(sel, valor) {
  sel.textContent = "";
  function op(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); }
  op("", "Nenhum (máximo manual)");
  lista().forEach(function (p) { var r = resolver(p); op(p.id, r ? r.nome + (r.nome !== r.descricao ? " (" + r.modelo.modelo + ")" : "") : (p.nome || p.modelo) + " (modelo desconhecido)"); });
  op(NOVO, "+ Novo processador…");
  sel.value = valor && lista().some(function (p) { return p.id === valor; }) ? valor : "";
}

export function escolherProcessador(gid, pid) {
  var g = groupById(gid);
  if (!g) return;
  if (pid) g.processador = pid; else delete g.processador;
  save();
  renderCabling();
  avisarScreens();
}

// select de processador de uma Screen (gid: o id, ou uma função que devolve o id da hora): escolher grava; "+ Novo"
// abre a janela já com a sugestão, se houver
export function ligarSelectProc(sel, gid, sugestao) {
  var gidDe = typeof gid === "function" ? gid : function () { return gid; };
  sel.addEventListener("change", function () {
    var id = gidDe(), g = groupById(id);
    if (!g) return;
    if (sel.value === NOVO) { preencherSelectProc(sel, g.processador); abrirProcessadores({ paraScreen: id, sugestao: sugestao && sugestao() }); return; }
    escolherProcessador(id, sel.value);
  });
}

let ouvintesScreens = [];
export function onScreensProc(fn) { ouvintesScreens.push(fn); }
function avisarScreens() { ouvintesScreens.forEach(function (fn) { fn(); }); }

// ---- janela ----
function desenharLista() {
  var box = $("proc-lista");
  box.textContent = "";
  lista().forEach(function (p) {
    var r = resolver(p), b = document.createElement("button");
    b.type = "button"; b.className = "grow";
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = r ? r.nome : (p.nome || p.modelo);
    var sb = document.createElement("span"); sb.className = "sb";
    var usa = screensDe(p.id);
    sb.textContent = r ? (r.nome !== r.descricao ? r.descricao + " · " : "") + r.portas + " portas" + (r.reserva ? " (" + r.reserva + " de reserva)" : "") + " · " + nf(r.capacidade) + " px" + (usa.length ? " · " + usa.join(", ") : " · sem Screen neste palco")
      : "Modelo fora do catálogo desta versão: as Screens dele usam o máximo manual.";
    nm.appendChild(sb); b.appendChild(nm);
    b.addEventListener("click", function () { editar(p); });
    box.appendChild(b);
  });
  if (!box.children.length) { var e = document.createElement("p"); e.className = "empty"; e.textContent = "Nenhum processador ainda. Sem processador, cada Screen usa o máximo manual de portas do painel Sinal."; box.appendChild(e); }
}

function preencherModelos() {
  var sel = $("pr-modelo");
  sel.textContent = "";
  [["vx", "Tudo-em-um (VX)"], ["h", "Série H (modular, por cartão)"]].forEach(function (gr) {
    var og = document.createElement("optgroup"); og.label = gr[1];
    CATALOGO.filter(function (m) { return m.grupo === gr[0]; }).forEach(function (m) {
      var o = document.createElement("option"); o.value = m.id; o.textContent = m.fabricante + " " + m.modelo + (m.grupo === "vx" ? " · " + m.portas + " portas" : " · até " + m.cartoesMax + " cartões");
      og.appendChild(o);
    });
    sel.appendChild(og);
  });
}

function preencherCartoes(m, valor) {
  var sel = $("pr-cartao");
  sel.textContent = "";
  m.cartoesAceitos.forEach(function (id) { var c = cartaoPorId(id), o = document.createElement("option"); o.value = id; o.textContent = c.nome; sel.appendChild(o); });
  sel.value = m.cartoesAceitos.indexOf(valor) >= 0 ? valor : m.cartoesAceitos[0];
  $("pr-cartoes").max = m.cartoesMax;
}

function lerForm() {
  return limpaProcessador({ id: atual ? atual.id : proximoIdProcessador(), nome: $("pr-nome").value, modelo: $("pr-modelo").value, cartao: $("pr-cartao").value, cartoes: $("pr-cartoes").value, reserva: $("pr-reserva").value });
}

function ficha() {
  var m = modeloPorId($("pr-modelo").value);
  $("pr-h").hidden = !m || m.grupo !== "h";
  var p = lerForm(), r = resolver(p), box = $("pr-ficha");
  box.textContent = "";
  if (!r) return;
  function linha(t) { var d = document.createElement("div"); d.textContent = t; box.appendChild(d); }
  linha(r.descricao + ": " + r.portas + " portas" + (r.reserva ? " (" + r.uteis + " para uso, " + r.reserva + " de reserva)" : "") + " · " + nf(r.capacidade) + " px" + (r.maxW ? " · máx. " + r.maxW + " × " + r.maxH + " px" : ""));
  if (r.cartao) linha("Cartão: " + r.cartao.nome + ", " + nf(r.cartao.capacidade) + " px e máx. " + r.cartao.maxW + " × " + r.cartao.maxH + " px por cartão. " + r.cartao.fibra);
  else linha("Fibra: " + m.fibra);
  linha("Entradas: " + m.entradas.join(", ") + ".");
  linha("Redundância: " + (r.cartao ? r.cartao.redundancia + " " : "") + m.redundancia);
  if (r.pxPorta) linha("Px por porta pela ficha: " + nf(r.pxPorta[8]) + " (8 bits), " + nf(r.pxPorta[10]) + " (10 bits). O cabeamento usa o valor do painel Sinal.");
  linha("Fonte: " + m.fonte + ".");
  var usa = atual ? screensDe(atual.id) : [];
  if (usa.length) linha("Usado por: " + usa.join(", ") + ".");
  $("pr-err").textContent = p.reserva >= r.portas ? "A reserva precisa ser menor que as " + r.portas + " portas." : "";
}

function editar(p, sugestao) {
  atual = p || null;
  var base = p || sugestao || { modelo: "vx2000pro" };
  $("proc-tit").textContent = p ? "Processador" : "Novo processador";
  $("pr-modelo").value = modeloPorId(base.modelo) ? base.modelo : "vx2000pro";
  var m = modeloPorId($("pr-modelo").value);
  if (m.grupo === "h") preencherCartoes(m, base.cartao);
  $("pr-cartoes").value = base.cartoes || 1;
  $("pr-nome").value = p ? p.nome : "";
  $("pr-reserva").value = p ? p.reserva : 0;
  $("pr-del").hidden = !p;
  vista(true); ficha();
}

function salvar() {
  var p = lerForm(), r = resolver(p);
  if (!r) { $("pr-err").textContent = "Escolha um modelo."; return; }
  if (p.reserva >= r.portas) { ficha(); return; }
  var l = lista().filter(function (x) { return x.id !== p.id; }), i = atual ? lista().findIndex(function (x) { return x.id === p.id; }) : -1;
  if (i >= 0) l.splice(i, 0, p); else l.push(p);
  if (!setProcessadores(l)) { $("pr-err").textContent = "Não consegui gravar neste navegador."; return; }
  if (paraScreen) { escolherProcessador(paraScreen, p.id); pmsg(r.nome + " ligado à Screen."); paraScreen = ""; fechar(); return; }
  pmsg(r.nome + (atual ? " atualizado." : " adicionado. Escolha a Screen dele no painel Sinal ou na aba Screen."));
  atual = null; vista(false); desenharLista();
}

function excluir() {
  if (!atual) return;
  var id = atual.id, nome = (resolver(atual) || atual).nome;
  setProcessadores(lista().filter(function (x) { return x.id !== id; }));
  var soltas = 0;
  groups.forEach(function (g) { if (g.processador === id) { delete g.processador; soltas++; } });
  if (soltas) { save(); renderCabling(); avisarScreens(); }
  pmsg(nome + " excluído." + (soltas ? " " + soltas + (soltas === 1 ? " Screen voltou" : " Screens voltaram") + " ao máximo manual." : ""));
  atual = null; vista(false); desenharLista();
}

// opcoes = { paraScreen: id da Screen que recebe o novo processador, sugestao: { modelo, cartao, cartoes } }
export function abrirProcessadores(opcoes) {
  opcoes = opcoes || {};
  paraScreen = opcoes.paraScreen || "";
  modal.hidden = false;
  if (paraScreen) editar(null, opcoes.sugestao);
  else { atual = null; vista(false); desenharLista(); }
}
function fechar() { modal.hidden = true; atual = null; paraScreen = ""; }

export function init() {
  modal = $("proc-modal");
  preencherModelos();
  $("pr-modelo").addEventListener("change", function () { var m = modeloPorId($("pr-modelo").value); if (m && m.grupo === "h") { preencherCartoes(m, $("pr-cartao").value); $("pr-cartoes").value = Math.min(m.cartoesMax, Number($("pr-cartoes").value) || 1); } ficha(); });
  ["pr-cartao", "pr-cartoes", "pr-reserva", "pr-nome"].forEach(function (id) { $(id).addEventListener("input", ficha); $(id).addEventListener("change", ficha); });
  $("proc-novo").addEventListener("click", function () { editar(null); });
  $("proc-fechar").addEventListener("click", fechar);
  $("pr-voltar").addEventListener("click", function () { if (paraScreen) { fechar(); return; } atual = null; vista(false); desenharLista(); });
  $("pr-ok").addEventListener("click", salvar);
  twoStep($("pr-del"), "Excluir", "Confirmar exclusão", excluir);
  modal.addEventListener("click", function (e) { if (e.target === modal) fechar(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) { e.stopImmediatePropagation(); fechar(); } }, true);
  onProcessadores(function () { if (!modal.hidden && !$("proc-v-lista").hidden) desenharLista(); });
}


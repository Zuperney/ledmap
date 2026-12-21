// Processadores do projeto (Fase 3 do roadmap, F2): janela com a lista e o formulário, e a escolha do processador de cada
// Screen (painel Sinal do Cabeamento e aba Screen). O catálogo e as contas ficam em processadores.js.
import { groups, groupById, save, nf } from "./core.js";
import { twoStep, renderCabling, vjState, setBackup } from "./cabeamento.js";
import { TIPOS, ORIGENS, PAPEIS, tipoPorId, proximoIdEntrada, nomeEntrada, verificarEntradas, MAX_ENTRADAS } from "./entradas.js";
import { fluxoDasEntradas } from "./fluxo.js";
import { sinalState } from "./cabeamento.js";
import { palcosState, setProcessadores, proximoIdProcessador, onProcessadores } from "./palcos.js";
import { CATALOGO, modeloPorId, cartaoPorId, limpaProcessador, resolver } from "./processadores.js";
import { pmsg } from "./exportar.js";

var modal, atual = null, paraScreen = "", ents = [], prev = "";
function $(id) { return document.getElementById(id); }
function vista(form) { $("proc-v-lista").hidden = form; $("proc-v-form").hidden = !form; }
function lista() { return palcosState().processadores; }
// Screens ligadas ao processador; as que só têm o backup nele aparecem como "backup de …"
function screensDe(id) {
  return groups.filter(function (g) { return g.processador === id || (g.backup === id && g.processador !== id); }).map(function (g) { var n = g.name.trim() || "Sem nome"; return g.processador === id ? n : "backup de " + n; });
}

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

// select do backup de porta de uma Screen (backup.js): sem backup, loop no mesmo processador ou loop em outro
export function preencherSelectBackup(sel, valor, procDaScreen) {
  sel.textContent = "";
  function op(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); }
  op("", "Sem backup de porta");
  op("mesmo", procDaScreen ? "Backup: loop no mesmo processador" : "Backup: loop nas portas livres");
  lista().forEach(function (p) { if (p.id === procDaScreen) return; var r = resolver(p); op(p.id, "Backup: loop no " + (r ? r.nome : p.nome || p.modelo)); });
  sel.value = valor && (valor === "mesmo" || lista().some(function (p) { return p.id === valor && p.id !== procDaScreen; })) ? valor : "";
}

export function escolherBackup(gid, modo) {
  var g = groupById(gid);
  if (!g) return;
  setBackup(g, modo);
  save();
  renderCabling();
  avisarScreens();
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
    sb.textContent = r ? (r.nome !== r.descricao ? r.descricao + " · " : "") + r.portas + " portas" + (r.reserva ? " (" + r.reserva + " de reserva)" : "") + " · " + nf(r.capacidade) + " px" + (r.entradas.length ? " · " + r.entradas.length + (r.entradas.length === 1 ? " entrada" : " entradas") : "") + (usa.length ? " · " + usa.join(", ") : " · sem Screen neste palco")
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
  return limpaProcessador({ id: atual ? atual.id : proximoIdProcessador(), nome: $("pr-nome").value, modelo: $("pr-modelo").value, cartao: $("pr-cartao").value, cartoes: $("pr-cartoes").value, reserva: $("pr-reserva").value, entradas: ents, preview: prev });
}

// ---- entradas de vídeo (F6): editadas aqui, gravadas com o processador ao salvar ----
function opcoesSel(sel, lista, valor) {
  sel.textContent = "";
  lista.forEach(function (o) { var e = document.createElement("option"); e.value = o.id; e.textContent = o.nome; sel.appendChild(e); });
  sel.value = valor;
}
function desenharEntradas() {
  var box = $("pr-entradas");
  box.textContent = "";
  ents.forEach(function (e) {
    var row = document.createElement("div"); row.className = "pr-erow";
    var rot = document.createElement("input");
    rot.type = "text"; rot.maxLength = 40; rot.autocomplete = "off"; rot.value = e.rotulo; rot.placeholder = nomeEntrada(Object.assign({}, e, { rotulo: "" }));
    rot.setAttribute("aria-label", "Nome da entrada");
    rot.addEventListener("input", function () { e.rotulo = rot.value; preencherPreview(); });
    var tipo = document.createElement("select"), orig = document.createElement("select"), pap = document.createElement("select");
    tipo.setAttribute("aria-label", "Tipo da entrada"); orig.setAttribute("aria-label", "Origem do sinal"); pap.setAttribute("aria-label", "Papel da entrada");
    opcoesSel(tipo, TIPOS, e.tipo); opcoesSel(orig, ORIGENS, e.origem); opcoesSel(pap, PAPEIS, e.papel);
    tipo.addEventListener("change", function () { e.tipo = tipo.value; ficha(); });
    orig.addEventListener("change", function () { e.origem = orig.value; });
    pap.addEventListener("change", function () { e.papel = pap.value; rot.placeholder = nomeEntrada(Object.assign({}, e, { rotulo: "" })); preencherPreview(); ficha(); });
    var del = document.createElement("button");
    del.type = "button"; del.className = "btn pr-edel"; del.textContent = "×"; del.title = "Tirar esta entrada";
    del.addEventListener("click", function () { ents = ents.filter(function (x) { return x !== e; }); if (prev === e.id) prev = ""; desenharEntradas(); ficha(); });
    // sinal da fonte e saída dela (verificar fluxo): resolução × entrada, Hz × tela e adaptador
    function num(campo, ph, rot2, passo) {
      var i = document.createElement("input");
      i.type = "number"; i.min = "1"; i.step = passo || "1"; i.inputMode = "decimal"; i.placeholder = ph; i.className = "pr-num";
      i.value = e[campo] == null ? "" : String(e[campo]);
      i.setAttribute("aria-label", rot2);
      i.addEventListener("change", function () { e[campo] = i.value === "" ? null : Number(i.value); ficha(); });
      return i;
    }
    var sw = num("w", "largura", "Largura do sinal da fonte em px"), sh = num("h", "altura", "Altura do sinal da fonte em px"), shz = num("hz", "Hz", "Taxa de quadros da fonte em Hz", "0.01");
    var sai = document.createElement("select");
    sai.setAttribute("aria-label", "Saída da fonte");
    opcoesSel(sai, [{ id: "", nome: "Fonte sai no mesmo conector" }].concat(TIPOS.map(function (t) { return { id: t.id, nome: "Fonte sai em " + t.nome }; })), e.saida || "");
    sai.addEventListener("change", function () { e.saida = sai.value; ficha(); });
    var saiBox = document.createElement("div"); saiBox.className = "pr-sai"; saiBox.appendChild(sai);
    var at = document.createElement("label"); at.className = "chk pr-ativo";
    var atc = document.createElement("input"); atc.type = "checkbox"; atc.checked = !!e.ativo;
    atc.addEventListener("change", function () { e.ativo = atc.checked; ficha(); });
    at.appendChild(atc); at.appendChild(document.createTextNode("conversor ativo"));
    var info = document.createElement("small"); info.className = "pr-con"; info.setAttribute("data-ent", e.id);
    row.appendChild(rot); row.appendChild(del); row.appendChild(tipo); row.appendChild(orig); row.appendChild(pap);
    row.appendChild(sw); row.appendChild(sh); row.appendChild(shz); row.appendChild(saiBox); row.appendChild(at); row.appendChild(info);
    box.appendChild(row);
  });
  if (!ents.length) { var p = document.createElement("p"); p.className = "empty"; p.textContent = "Nenhuma entrada. Liste o que chega no processador (programa, load-in, câmeras) e de onde vem."; box.appendChild(p); }
  $("pr-ent-add").disabled = ents.length >= MAX_ENTRADAS;
  preencherPreview();
}
function preencherPreview() {
  var sel = $("pr-preview");
  opcoesSel(sel, [{ id: "", nome: "Nenhuma" }].concat(ents.map(function (e) { return { id: e.id, nome: nomeEntrada(e) + " · " + tipoPorId(e.tipo).nome }; })), ents.some(function (e) { return e.id === prev; }) ? prev : "");
  sel.disabled = !ents.length;
}
function novaEntrada(campos) {
  var e = Object.assign({ id: proximoIdEntrada(ents), tipo: "hdmi", rotulo: "", origem: "sala", papel: "" }, campos);
  ents.push(e);
  return e;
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
  $("pr-ent-info").textContent = r.conectores ? "Pela ficha: " + TIPOS.filter(function (t) { return r.conectores[t.id]; }).map(function (t) { return r.conectores[t.id] + " " + t.nome; }).join(", ") + ". A origem diz de onde o sinal sai; cada origem vira um ponto da cadeia de sinal no Caderno."
    : "Série H: as entradas dependem dos cartões de entrada instalados (" + m.entradas[0] + "). A origem diz de onde o sinal sai; cada origem vira um ponto da cadeia de sinal no Caderno.";
  // taxas das telas que usam este processador no palco aberto (Hz da fonte × tela)
  var st = sinalState(), hzT = atual ? groups.filter(function (g) { return g.processador === atual.id; }).map(function (g) { return (st.sinalScreens[g.id] || st.sinal).hz; }) : [st.sinal.hz];
  var fx = fluxoDasEntradas(r, { hzTelas: hzT }), pe = verificarEntradas(r, { vj: vjState() }).concat(fx.problemas);
  $("pr-ent-err").textContent = pe.map(function (x) { return x.texto; }).join(" ");
  Array.prototype.forEach.call(document.querySelectorAll("#pr-entradas .pr-con"), function (el) {
    var x = fx.porEntrada[el.getAttribute("data-ent")];
    el.textContent = x ? [x.conector && "Conector: " + x.conector, x.adaptador].filter(Boolean).join(" · ") : "";
  });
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
  ents = (p && p.entradas || []).map(function (e) { return Object.assign({}, e); });
  prev = p && p.preview || "";
  desenharEntradas();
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
  var semBk = 0;
  groups.forEach(function (g) {
    if (g.processador === id) { delete g.processador; soltas++; }
    if (g.backup === id) { delete g.backup; semBk++; } // o backup nele some junto
  });
  if (soltas || semBk) { save(); renderCabling(); avisarScreens(); }
  pmsg(nome + " excluído." + (soltas ? " " + soltas + (soltas === 1 ? " Screen voltou" : " Screens voltaram") + " ao máximo manual." : "") + (semBk ? " " + semBk + (semBk === 1 ? " Screen ficou" : " Screens ficaram") + " sem backup de porta." : ""));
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
  $("pr-ent-add").addEventListener("click", function () { novaEntrada({}); desenharEntradas(); ficha(); var l = $("pr-entradas").querySelectorAll("input"); if (l.length) l[l.length - 1].focus(); });
  $("pr-ent-vj").addEventListener("click", function () {
    if (!ents.some(function (e) { return e.papel === "programa"; })) novaEntrada({ rotulo: "Programa", papel: "programa" });
    var li = ents.filter(function (e) { return e.papel === "loadin"; })[0] || novaEntrada({ rotulo: "Load-in", papel: "loadin" });
    if (!prev) prev = li.id;
    desenharEntradas(); ficha();
  });
  $("pr-preview").addEventListener("change", function () { prev = $("pr-preview").value; ficha(); });
  $("proc-fechar").addEventListener("click", fechar);
  $("pr-voltar").addEventListener("click", function () { if (paraScreen) { fechar(); return; } atual = null; vista(false); desenharLista(); });
  $("pr-ok").addEventListener("click", salvar);
  twoStep($("pr-del"), "Excluir", "Confirmar exclusão", excluir);
  modal.addEventListener("click", function (e) { if (e.target === modal) fechar(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) { e.stopImmediatePropagation(); fechar(); } }, true);
  onProcessadores(function () { if (!modal.hidden && !$("proc-v-lista").hidden) desenharLista(); });
}


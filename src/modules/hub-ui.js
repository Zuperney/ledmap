// Editor do HUB (Fase 4 do roadmap): aba com o diagrama do fluxo do palco aberto (hub.js, desenho em hub-desenho.js).
// Arrastar move os nós; "Ligar" liga dois nós (clique na origem e depois no destino); o painel do lado edita o nó ou a
// ligação escolhidos; Delete apaga. Enquanto ninguém mexe, o hub é o gerado do projeto (hubState() null) e acompanha as
// mudanças do projeto; a primeira mudança guarda o do usuário com o palco (cabeamento), com desfazer.
import { groups } from "./core.js";
import { hubState, setHub, hubAtual, dadosHub, problemasHub, onHub, twoStep } from "./cabeamento.js";
import { palcosState } from "./palcos.js";
import { resolver } from "./processadores.js";
import { TIPOS_NO, SINAIS, MODELOS, NO_W, NO_H, LIN_H, MAX_NOS, gerarHub, proximoId, nomeNo, tipoNoPorId } from "./hub.js";
import { desenharHub, tamanhoHub, paleta } from "./hub-desenho.js";
import { showTab, aoMudarAba, irCadeia } from "./abas.js";

var vista, svg, h = null, sel = null, ligando = false, origem = "", arrasto = null, tam = null, probs = [], zoom = null; // zoom null = ajustar à largura
var GRADE = 8;

function $(id) { return document.getElementById(id); }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function copia(o) { return JSON.parse(JSON.stringify(o)); }
function noPorId(id) { return h.nos.filter(function (n) { return n.id === id; })[0] || null; }
function ligPorId(id) { return h.ligacoes.filter(function (l) { return l.id === id; })[0] || null; }
function msg(t) { $("hub-msg").textContent = t || ""; }

function procsDoProjeto() {
  return palcosState().processadores.map(function (p) { var r = resolver(p); return { id: p.id, nome: r ? r.nome : p.nome || p.modelo }; });
}

// grava (limpa, guarda com o palco, entra no desfazer); o aviso de volta (onHub) redesenha
function gravar() { setHub(h); }

function recarregar() {
  h = copia(hubAtual());
  if (sel && ((sel.no && !noPorId(sel.no)) || (sel.lig && !ligPorId(sel.lig)))) sel = null;
  if (origem && !noPorId(origem)) origem = "";
  desenhar();
}

// ajustar: a largura da área visível, entre 50% e 100%; com zoom escolhido, de 40% a 200%
function escala() {
  if (arrasto && arrasto.z) return arrasto.z; // a escala não muda no meio do arrasto
  if (zoom) return zoom;
  var w = $("hub-tela").clientWidth - 2;
  return w > 0 ? Math.min(1, Math.max(0.5, w / tam.w)) : 1;
}
function mudarZoom(passo) {
  var z = Math.round(escala() * 10) / 10 + passo;
  zoom = Math.min(2, Math.max(0.4, Math.round(z * 10) / 10));
  desenhar();
}

function desenhar() {
  if (!arrasto) probs = problemasHub(h); // durante o arrasto, os problemas não mudam
  tam = tamanhoHub(h, { w: Math.max(tam ? tam.w : 0, 640), h: Math.max(tam ? tam.h : 0, 320) }); // não encolhe com a janela aberta
  desenharHub(h, { C: paleta(false), tam: tam, sel: sel, origem: origem, problemas: probs, editor: true }, svg);
  var z = escala();
  svg.setAttribute("width", Math.round(tam.w * z)); svg.setAttribute("height", Math.round(tam.h * z));
  $("hub-zv").textContent = Math.round(z * 100) + "%";
  if (arrasto) return;
  var editado = !!hubState();
  $("hub-estado").textContent = editado ? "Hub editado, guardado com este palco." : "Gerado do projeto: acompanha as entradas, o meio físico, o backup de porta e o genlock até você mexer.";
  $("hub-auto").hidden = !editado;
  $("hub-del").disabled = !sel;
  $("hub-ligar").setAttribute("aria-pressed", ligando ? "true" : "false");
  lado();
  var ul = $("hub-probs");
  ul.textContent = "";
  probs.forEach(function (p) {
    var li = el("li", p.nivel, p.texto);
    li.addEventListener("click", function () { sel = p.no ? { no: p.no } : p.lig ? { lig: p.lig } : null; desenhar(); });
    ul.appendChild(li);
  });
}

// ---- painel do lado ----
function campo(rotulo, entrada) { var l = el("label", "fld"); l.appendChild(document.createTextNode(rotulo)); l.appendChild(entrada); return l; }
function selectDe(opcoes, valor) {
  var s = document.createElement("select");
  opcoes.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); });
  s.value = valor;
  return s;
}

function lado() {
  var box = $("hub-lado");
  box.textContent = "";
  if (!sel) {
    box.appendChild(el("p", "hint", "Arraste os nós para arrumar. Ligar: clique na origem e depois no destino. Clique num nó ou numa ligação para editar; Delete apaga."));
    box.appendChild(el("p", "hint", "Cores: vídeo em azul, cabo de rede em verde, fibra monomodo amarela, multimodo água. Tracejado é backup."));
    return;
  }
  if (sel.no) {
    var n = noPorId(sel.no);
    if (!n) return;
    var rot = document.createElement(n.tipo === "nota" ? "textarea" : "input");
    if (n.tipo !== "nota") { rot.type = "text"; rot.maxLength = 40; rot.placeholder = tipoNoPorId(n.tipo).nome; } else { rot.maxLength = 200; rot.rows = 4; }
    rot.value = n.rotulo; rot.id = "hub-rotulo";
    rot.addEventListener("change", function () { n.rotulo = rot.value.trim(); gravar(); });
    box.appendChild(campo(n.tipo === "nota" ? "Texto" : "Rótulo (\" · \" quebra em duas linhas)", rot));
    var tipo = selectDe(TIPOS_NO.map(function (t) { return [t.id, t.nome]; }), n.tipo);
    tipo.addEventListener("change", function () { n.tipo = tipo.value; if (n.tipo !== "processador") delete n.proc; if (n.tipo !== "screen") delete n.screen; gravar(); });
    box.appendChild(campo("Tipo", tipo));
    if (n.tipo === "processador" || n.tipo === "screen") {
      var ehP = n.tipo === "processador", lista = ehP ? procsDoProjeto() : groups.map(function (g) { return { id: g.id, nome: g.name.trim() || "Sem nome" }; });
      var atual = ehP ? n.proc || "" : n.screen || "";
      var ref = selectDe([["", ehP ? "Nenhum (só desenho)" : "Nenhuma (só desenho)"]].concat(lista.map(function (x) { return [x.id, x.nome]; })), lista.some(function (x) { return x.id === atual; }) ? atual : "");
      ref.addEventListener("change", function () {
        var antigo = (lista.filter(function (x) { return x.id === atual; })[0] || {}).nome, novo = lista.filter(function (x) { return x.id === ref.value; })[0];
        if (ehP) { if (ref.value) n.proc = ref.value; else delete n.proc; } else { if (ref.value) n.screen = ref.value; else delete n.screen; }
        if (novo && (!n.rotulo || n.rotulo === antigo)) n.rotulo = novo.nome;
        gravar();
      });
      box.appendChild(campo(ehP ? "Processador do projeto" : "Screen do palco", ref));
    }
    var entra = h.ligacoes.filter(function (l) { return l.para === n.id; }).length, sai = h.ligacoes.filter(function (l) { return l.de === n.id; }).length;
    if (n.tipo !== "nota") box.appendChild(el("p", "hint", entra + (entra === 1 ? " ligação chega, " : " ligações chegam, ") + sai + (sai === 1 ? " sai." : " saem.")));
    return;
  }
  var l = ligPorId(sel.lig);
  if (!l) return;
  box.appendChild(el("p", "hint", nomeNo(noPorId(l.de)) + " → " + nomeNo(noPorId(l.para))));
  var si = selectDe(SINAIS.map(function (x) { return [x.id, x.nome]; }), l.sinal);
  si.addEventListener("change", function () { l.sinal = si.value; gravar(); });
  box.appendChild(campo("Sinal ou meio", si));
  var pa = selectDe([["", "Principal"], ["backup", "Backup"]], l.papel);
  pa.addEventListener("change", function () { l.papel = pa.value; gravar(); });
  box.appendChild(campo("Papel", pa));
  var co = document.createElement("input");
  co.type = "number"; co.min = "0"; co.max = "20000"; co.step = "0.5"; co.inputMode = "decimal"; co.placeholder = "sem medida";
  co.value = l.comprimento || "";
  co.addEventListener("change", function () { var v = Number(co.value); if (co.value !== "" && v > 0) l.comprimento = v; else delete l.comprimento; gravar(); });
  box.appendChild(campo("Comprimento (m)", co));
  box.appendChild(el("p", "hint", "Este comprimento é só do desenho. Para a lista de materiais, preencha em Cabos e distâncias."));
  var inv = el("button", "btn", "Inverter o sentido");
  inv.type = "button";
  inv.addEventListener("click", function () { var d = l.de; l.de = l.para; l.para = d; gravar(); });
  box.appendChild(inv);
}

// ---- ações ----
function sinalPadrao(a, b) {
  if (a.tipo === "sync") return "sync";
  if (a.tipo === "conversor" && b.tipo === "conversor") return "sm";
  if (b.tipo === "screen" || (b.tipo === "conversor" && a.tipo === "processador")) return "cat6";
  return "hdmi";
}

function clicarLigar(id) {
  var n = noPorId(id);
  if (!n) return;
  if (n.tipo === "nota") { msg("Nota não tem ligação."); return; }
  if (!origem) { origem = id; msg("Agora clique no destino (Esc cancela)."); desenhar(); return; }
  if (origem === id) { origem = ""; msg(""); desenhar(); return; }
  var a = noPorId(origem), sinal = sinalPadrao(a, n);
  if (h.ligacoes.some(function (l) { return l.de === origem && l.para === id && l.sinal === sinal && !l.papel; })) { msg("Essa ligação já existe."); origem = ""; desenhar(); return; }
  var l = { id: proximoId(h.ligacoes, "l"), de: origem, para: id, sinal: sinal, papel: "" };
  h.ligacoes.push(l);
  origem = ""; ligando = false; sel = { lig: l.id };
  msg("Ligado. Ajuste o sinal, o papel e o comprimento ao lado.");
  gravar();
}

function addNo() {
  if (h.nos.length >= MAX_NOS) { msg("Até " + MAX_NOS + " nós por hub."); return; }
  var tipo = $("hub-tipo").value, box = $("hub-tela");
  var x = Math.round((box.scrollLeft + 24) / GRADE) * GRADE, y = Math.round((box.scrollTop + 24) / GRADE) * GRADE;
  while (h.nos.some(function (n) { return Math.abs(n.x - x) < NO_W + 16 && Math.abs(n.y - y) < NO_H + 16; })) y += LIN_H;
  var n = { id: proximoId(h.nos, "n"), tipo: tipo, rotulo: tipo === "nota" ? "Nota" : "", x: x, y: y };
  h.nos.push(n);
  sel = { no: n.id }; ligando = false; origem = "";
  gravar();
  var r = $("hub-rotulo"); if (r) { r.focus(); if (r.select) r.select(); }
}

function apagar() {
  if (!sel) return;
  if (sel.no) {
    var id = sel.no;
    h.nos = h.nos.filter(function (n) { return n.id !== id; });
    h.ligacoes = h.ligacoes.filter(function (l) { return l.de !== id && l.para !== id; });
  } else {
    var lid = sel.lig;
    h.ligacoes = h.ligacoes.filter(function (l) { return l.id !== lid; });
  }
  sel = null;
  msg("");
  gravar();
}

// ---- arrastar ----
function ponto(e) {
  var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
function pointerDown(e) {
  var gNo = e.target.closest("[data-no]"), gLig = e.target.closest("[data-lig]");
  if (gNo) {
    var id = gNo.getAttribute("data-no");
    if (ligando) { clicarLigar(id); return; }
    var n = noPorId(id), p = ponto(e), z = escala();
    sel = { no: id };
    arrasto = { id: id, dx: p.x - n.x, dy: p.y - n.y, moveu: false, z: z };
    svg.setPointerCapture(e.pointerId);
    e.preventDefault();
    desenhar();
  } else if (gLig) { sel = { lig: gLig.getAttribute("data-lig") }; desenhar(); }
  else { sel = null; origem = ""; desenhar(); }
}
function pointerMove(e) {
  if (!arrasto) return;
  var n = noPorId(arrasto.id), p = ponto(e);
  var x = Math.max(0, Math.round((p.x - arrasto.dx) / GRADE) * GRADE), y = Math.max(0, Math.round((p.y - arrasto.dy) / GRADE) * GRADE);
  if (x === n.x && y === n.y) return;
  n.x = x; n.y = y; arrasto.moveu = true;
  desenhar();
}
function pointerUp() {
  if (!arrasto) return;
  var moveu = arrasto.moveu;
  arrasto = null;
  if (moveu) gravar(); else desenhar();
}

export function abrirHub() { showTab("h"); }
function entrar() { tam = null; sel = null; ligando = false; origem = ""; zoom = null; msg(""); recarregar(); }
function sair() { arrasto = null; ligando = false; origem = ""; }

export function init() {
  vista = $("view-h");
  aoMudarAba(function (w, antes) { if (w === "h") entrar(); else if (antes === "h") sair(); });
  svg = $("hub-svg");
  MODELOS.forEach(function (m) { var o = document.createElement("option"); o.value = m.id; o.textContent = m.nome; $("hub-modelo").appendChild(o); });
  TIPOS_NO.forEach(function (t) { var o = document.createElement("option"); o.value = t.id; o.textContent = t.nome; $("hub-tipo").appendChild(o); });
  twoStep($("hub-aplicar"), "Aplicar modelo", "Confirmar: substitui o hub", function () {
    var m = $("hub-modelo").value;
    h = gerarHub(m, dadosHub()); sel = null; origem = ""; ligando = false; tam = null;
    msg("Modelo aplicado: " + MODELOS.filter(function (x) { return x.id === m; })[0].nome + ".");
    gravar();
  });
  twoStep($("hub-auto"), "Voltar ao gerado do projeto", "Confirmar: descarta o hub editado", function () { sel = null; tam = null; setHub(null); msg("O hub volta a seguir o projeto."); });
  $("hub-add").addEventListener("click", addNo);
  $("hub-ligar").addEventListener("click", function () { ligando = !ligando; origem = ""; msg(ligando ? "Clique no nó de origem." : ""); desenhar(); });
  $("hub-del").addEventListener("click", apagar);
  $("hub-cabos").addEventListener("click", irCadeia);
  $("hub-zm").addEventListener("click", function () { mudarZoom(-0.1); });
  $("hub-zp").addEventListener("click", function () { mudarZoom(0.1); });
  $("hub-zv").addEventListener("click", function () { zoom = null; desenhar(); });
  svg.addEventListener("pointerdown", pointerDown);
  svg.addEventListener("pointermove", pointerMove);
  svg.addEventListener("pointerup", pointerUp);
  svg.addEventListener("pointercancel", pointerUp);
  document.addEventListener("keydown", function (e) {
    if (vista.hidden || document.querySelector(".modal:not([hidden])")) return;
    var digitando = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
    if (e.key === "Escape") {
      if (ligando || origem) { e.stopImmediatePropagation(); ligando = false; origem = ""; msg(""); desenhar(); }
    } else if ((e.key === "Delete" || e.key === "Backspace") && !digitando && sel) { e.preventDefault(); e.stopImmediatePropagation(); apagar(); }
  }, true);
  // desfazer, abrir outro projeto, trocar de palco ou mudar o projeto: a aba aberta acompanha
  onHub(function () { if (!vista.hidden && !arrasto) recarregar(); });
}

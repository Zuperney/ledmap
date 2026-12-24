// Configurações (⚙), Exportar da Entrega e a busca de comandos (Ctrl+K).
import { showTab } from "./abas.js";

var $ = function (id) { return document.getElementById(id); };
var ultimoFoco = null;

function abrir(m, foco) {
  ultimoFoco = document.activeElement;
  m.hidden = false;
  var alvo = foco || m.querySelector("input, select, button");
  if (alvo) alvo.focus();
}
function fechar(m) {
  m.hidden = true;
  if (ultimoFoco && ultimoFoco.focus) { try { ultimoFoco.focus(); } catch (e) {} }
}
// Tab não escapa da janela aberta
function prender(m) {
  m.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.stopPropagation(); fechar(m); return; }
    if (e.key !== "Tab") return;
    var f = Array.prototype.filter.call(m.querySelectorAll("button, input, select, textarea, [tabindex]:not([tabindex='-1'])"), function (x) { return !x.disabled && x.offsetParent; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  m.addEventListener("mousedown", function (e) { if (e.target === m) fechar(m); });
}

// ---- comandos ----
function clicar(id) { var b = $(id); if (b) b.click(); }
function comandos() {
  return [
    { t: "Ir para Projeto", k: "etapa", f: function () { showTab("p"); } },
    { t: "Ir para Palco", k: "etapa", f: function () { showTab("m"); } },
    { t: "Ir para Sinal: Screen (mapa de pixels)", k: "etapa", f: function () { showTab("c"); } },
    { t: "Ir para Sinal: Processador", k: "etapa processadores novastar", f: function () { showTab("o"); } },
    { t: "Ir para Sinal: Endereçamento", k: "etapa cabeamento cabos portas", f: function () { showTab("k"); } },
    { t: "Ir para Sinal: Composição", k: "etapa", f: function () { showTab("n"); } },
    { t: "Ir para Energia", k: "etapa elétrica", f: function () { showTab("e"); } },
    { t: "Ir para Entrega", k: "etapa caderno relatório", f: function () { showTab("r"); } },
    { t: "Biblioteca de gabinetes", k: "gabinetes", f: function () { clicar("gab-open"); } },
    { t: "Processadores e entradas", k: "processadores", f: function () { clicar("proc-open"); } },
    { t: "Configurações", k: "tema atalhos", f: function () { abrirConfig(); } },
    { t: "Cabear (distribuir portas)", k: "cabeamento", f: function () { showTab("k"); setTimeout(function () { clicar("ka-go"); }, 50); } },
    { t: "Desfazer", k: "undo", f: function () { clicar("undo"); } },
    { t: "Refazer", k: "redo", f: function () { clicar("redo"); } },
    { t: "Salvar projeto", k: "arquivo", f: function () { clicar("p-salvar"); } },
    { t: "Exportar projeto (JSON)", k: "arquivo", f: function () { clicar("proj-export"); } },
    { t: "Exportar: Caderno em PDF", k: "imprimir", f: function () { showTab("r"); setTimeout(function () { clicar("r-print"); }, 50); } },
    { t: "Exportar: Cena 3D (MVR)", k: "vectorworks grandma", f: function () { clicar("m-mvr"); } },
    { t: "Exportar: Pixel map (PNG)", k: "imagem", f: function () { clicar("m-export"); } },
    { t: "Exportar: Layout (PNG)", k: "imagem", f: function () { clicar("m-lay-png"); } },
    { t: "Exportar: Cabos (CSV)", k: "lista", f: function () { clicar("r-cabos"); } },
    { t: "Exportar: Cabeamento (CSV)", k: "portas", f: function () { clicar("k-csv"); } },
    { t: "Exportar: Cabeamento (PNG)", k: "imagem", f: function () { clicar("k-png"); } },
    { t: "Exportar: Screens (CSV)", k: "lista", f: function () { clicar("scr-csv"); } },
    { t: "Exportar: Screens (PNG)", k: "imagem", f: function () { clicar("scr-png"); } },
    { t: "Exportar: Composição (PNG)", k: "imagem", f: function () { clicar("n-png"); } },
    { t: "Exportar: Cabos de energia (CSV)", k: "elétrica lista", f: function () { clicar("e-csv"); } },
    { t: "Premissas do projeto (tensão, brilho, margem do cabo)", k: "sinal energia brilho margem", f: function () { showTab("p"); var c = $("p-premissas"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "start" }); } },
    { t: "Novo painel", k: "adicionar", f: function () { showTab("m"); setTimeout(function () { clicar("m-novo"); }, 50); } },
    { t: "Exportar: Materiais (CSV)", k: "lista", f: function () { clicar("r-mat"); } }
  ];
}
function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

var pal, palIn, palLista, palItens = [], palSel = 0;
function desenharPal() {
  var q = norm(palIn.value.trim());
  palItens = comandos().filter(function (c) { return !q || q.split(/\s+/).every(function (p) { return norm(c.t + " " + c.k).indexOf(p) >= 0; }); });
  palSel = Math.min(palSel, Math.max(0, palItens.length - 1));
  palLista.textContent = "";
  if (!palItens.length) { var v = document.createElement("div"); v.className = "empty"; v.textContent = "Nenhum comando com esse texto."; palLista.appendChild(v); return; }
  palItens.forEach(function (c, i) {
    var b = document.createElement("button"); b.type = "button"; b.className = "mi pal-it"; b.setAttribute("role", "option");
    b.setAttribute("aria-selected", String(i === palSel)); b.textContent = c.t;
    b.addEventListener("click", function () { executar(i); });
    palLista.appendChild(b);
  });
}
function executar(i) { var c = palItens[i]; if (!c) return; fechar(pal); c.f(); }
function abrirPal() {
  palIn.value = ""; palSel = 0; desenharPal(); abrir(pal, palIn);
}
function abrirConfig() { abrir($("cfg-modal"), $("theme-sel")); }

export function init() {
  var cfg = $("cfg-modal");
  prender(cfg);
  $("cfg-btn").addEventListener("click", abrirConfig);
  $("cfg-fechar").addEventListener("click", function () { fechar(cfg); });
  // abrir biblioteca / JSON a partir daqui fecha a janela (o clique original continua e abre o destino)
  ["gab-open", "proc-open", "paste-open"].forEach(function (id) { $(id).addEventListener("click", function () { cfg.hidden = true; }); });
  // Projeto > Biblioteca
  $("p-lib-gab").addEventListener("click", function () { $("gab-open").click(); });
  $("p-lib-proc").addEventListener("click", function () { $("proc-open").click(); });
  // itens do Exportar da Entrega que reaproveitam os botões do Palco
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-clica]");
    if (b) clicar(b.getAttribute("data-clica"));
  }, true); // na captura: o menu do Exportar (ui.js) para a propagação do clique e o ouvinte do document nunca o receberia
  // Entrega: Relatório (limpo) ou Editar (mostra os editores)
  var rv = $("view-r"), mRel = $("r-m-rel"), mEd = $("r-m-ed"), mObra = $("r-m-obra");
  function modoEntrega(m) {
    rv.classList.toggle("r-rel", m !== "ed");
    rv.classList.toggle("obra", m === "obra");
    mRel.setAttribute("aria-pressed", String(m === "rel")); mEd.setAttribute("aria-pressed", String(m === "ed")); mObra.setAttribute("aria-pressed", String(m === "obra"));
    try { localStorage.setItem("ledmap-entrega-modo", m); } catch (e) {}
  }
  mRel.addEventListener("click", function () { modoEntrega("rel"); });
  mEd.addEventListener("click", function () { modoEntrega("ed"); });
  mObra.addEventListener("click", function () { modoEntrega("obra"); });
  try { var salvo = localStorage.getItem("ledmap-entrega-modo"); if (salvo === "ed" || salvo === "obra") modoEntrega(salvo); } catch (e) {}
  $("k-vazio-ir").addEventListener("click", function () { showTab("m"); });
  $("busca-btn").addEventListener("click", function () { abrirPal(); });
  // premissas do cálculo de energia moram no Projeto, com os mesmos campos e ligações; à vista só a tensão
  var en = document.querySelector("#ep-prem > section");
  if (en) $("pp-corpo").appendChild(en);
  var vk = $("e-vk") && $("e-vk").closest("label");
  if (vk) { if (vk.firstChild.nodeType === 3) vk.firstChild.textContent = "Tensão da rede "; $("pp-vista").appendChild(vk); }
  $("e-prem-ir").addEventListener("click", function () { showTab("p"); var c = $("p-premissas"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "start" }); });
  // busca de comandos
  pal = document.createElement("div"); pal.className = "modal"; pal.id = "cmd-modal"; pal.hidden = true;
  pal.setAttribute("role", "dialog"); pal.setAttribute("aria-modal", "true"); pal.setAttribute("aria-label", "Buscar comando");
  pal.innerHTML = '<div class="box cmd-box"><input type="text" id="cmd-in" autocomplete="off" placeholder="Buscar comando… (ex.: cabear, mvr, tema)" aria-label="Buscar comando"><div class="cmd-lista" role="listbox" id="cmd-lista"></div><p class="hint">↑ ↓ escolhe · Enter executa · Esc fecha</p></div>';
  document.body.appendChild(pal);
  palIn = $("cmd-in"); palLista = $("cmd-lista");
  prender(pal);
  palIn.addEventListener("input", function () { palSel = 0; desenharPal(); });
  palIn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      palSel = (palSel + (e.key === "ArrowDown" ? 1 : -1) + palItens.length) % Math.max(1, palItens.length);
      desenharPal();
      var s = palLista.children[palSel]; if (s && s.scrollIntoView) s.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); executar(palSel); }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === "k") { e.preventDefault(); if (pal.hidden) abrirPal(); else fechar(pal); }
  });
}

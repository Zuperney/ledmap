// Navegação entre as etapas: "Anterior / Próximo" no rodapé, selo de alertas da Checagem em todas as abas e
// "← Voltar" da biblioteca de Gabinetes, que devolve à aba de onde o usuário veio.
import { showTab, aoMudarAba, PASSOS, NOME_MODO, irCadeia } from "./abas.js";
import { tiles, res } from "./core.js";
import { projetoAtivo } from "./projetos.js";
import { checagemPreShow } from "./checagem.js";
import { dadosChecagem } from "./caderno.js";

var $ = function (id) { return document.getElementById(id); };
var ETAPAS = ["Projeto", "Palco", "Sinal", "Hub", "Energia", "Documentos"];
var IDS = ["p", "m", "x", "h", "e", "r"];
var atual = 1, aba = "m", origemLib = "p", resumo = { erros: 0, alertas: 0, itens: [] }, tmr = null, gav = null;

function etapaDe(w) { return w === "p" || w === "g" ? 0 : w === "m" ? 1 : (w === "o" || w === "c" || w === "k" || w === "n") ? 2 : w === "h" ? 3 : w === "e" ? 4 : 5; }
// dentro do Sinal, o rodapé anda pelos passos (Processador → Endereçamento → Screens → Mapa de pixels) antes de mudar de etapa
function passoVizinho(d) { return atual === 2 ? PASSOS[PASSOS.indexOf(aba) + d] : undefined; }
function irEtapa(i) { if (IDS[i] === "x") $("tab-x").click(); else showTab(IDS[i]); }
function destinoDaArea(area) { return { Canvas: "c", "Elétrica": "e", Gabinetes: "g" }[area] || "k"; }

function faltas() { return resumo.itens.filter(function (i) { return i.falta; }).length; }
function texto() {
  var f = faltas(), e = resumo.erros - f, a = resumo.alertas;
  if (!e && !a && !f) return "Tudo certo";
  var p = [];
  if (f) p.push("Falta cabear");
  if (e) p.push(e + (e === 1 ? " erro" : " erros"));
  if (a) p.push(a + (a === 1 ? " alerta" : " alertas"));
  return p.join(" e ");
}

function pintarSelo() {
  var s = $("selo");
  var erros = resumo.erros - faltas();
  s.classList.toggle("erro", erros > 0);
  s.classList.toggle("alerta", resumo.alertas > 0 && !erros);
  s.classList.toggle("falta", faltas() > 0 && !erros && !resumo.alertas);
  pintarEtapas();
  $("selo-t").textContent = texto();
  pintarPasso();
  if (gav && !gav.hidden) desenharGaveta();
}

// bolinha em cada etapa com o que há para resolver nela (vermelho erro, âmbar alerta, azul falta fazer)
var PESO = { falta: 1, alerta: 2, erro: 3 }, ROTULO = { falta: "falta fazer", alerta: "com alerta", erro: "com erro" };
function abaDaArea(area) { return { "Elétrica": "e", Hub: "h", Gabinetes: "p", "Meio físico": "r" }[area] || "x"; }
function pintarEtapas() {
  var st = {};
  resumo.itens.forEach(function (i) {
    var w = abaDaArea(i.area), n = i.falta ? "falta" : i.nivel;
    if (!st[w] || PESO[n] > PESO[st[w]]) st[w] = n;
  });
  IDS.forEach(function (w) {
    var b = $("tab-" + w);
    b.classList.toggle("feita", tiles.length > 0 && !st[w] && IDS.indexOf(w) < atual); // etapa já passada, sem nada a resolver
    if (st[w]) { b.setAttribute("data-st", st[w]); b.title = ETAPAS[IDS.indexOf(w)] + ": " + ROTULO[st[w]]; }
    else { b.removeAttribute("data-st"); b.removeAttribute("title"); }
  });
}

// nome do projeto no topo e totais no rodapé do Palco
function pintarTotais() {
  var p = projetoAtivo();
  $("top-proj").textContent = p ? p.nome : "";
  var el = $("passo-tot"); el.textContent = "";
  if (aba !== "m" || !tiles.length) return;
  var g = 0, px = 0;
  tiles.forEach(function (t) { var q = res(t); g += q.n; px += q.total; });
  [[tiles.length, tiles.length === 1 ? "painel" : "painéis"], [g, "gabinetes"], [px, "px"]].forEach(function (x) {
    var s = document.createElement("span"), b = document.createElement("b");
    b.textContent = x[0].toLocaleString("pt-BR"); s.appendChild(b); s.appendChild(document.createTextNode(" " + x[1])); el.appendChild(s);
  });
}

// No Palco, em tela larga, o conjunto e o zoom descem para a barra do rodapé: uma linha em vez de duas. Em tela cheia
// (sem rodapé) e em tela estreita eles voltam para junto do desenho.
var estadoM = null;
function juntarRodape() {
  if (!estadoM) estadoM = document.querySelector("#view-m > .p-estado");
  if (!estadoM) return;
  var junto = aba === "m" && window.innerWidth >= 1100 && !document.body.classList.contains("fs");
  var casa = junto ? $("passo-slot") : $("view-m");
  if (estadoM.parentNode !== casa) casa.appendChild(estadoM);
}

function pintarPasso() {
  juntarRodape(); pintarTotais();
  var ant = $("passo-ant"), prox = $("passo-prox"), pend = resumo.erros + resumo.alertas;
  ant.style.visibility = atual === 0 ? "hidden" : "visible";
  $("passo-st").textContent = "Etapa " + (atual + 1) + " de " + ETAPAS.length;
  ant.hidden = false;
  if (atual > 0) ant.textContent = "← " + ETAPAS[atual - 1];
  if (atual < ETAPAS.length - 1) { prox.hidden = false; prox.textContent = "Próximo: " + ETAPAS[atual + 1] + " →"; prox.setAttribute("data-acao", "prox"); }
  else if (pend) { prox.hidden = false; prox.textContent = "Rever " + pend + (pend === 1 ? " ponto" : " pontos") + " antes de exportar"; prox.setAttribute("data-acao", "rever"); }
  else prox.hidden = true;
  if (passoVizinho(-1)) ant.textContent = "← " + NOME_MODO[passoVizinho(-1)];
  if (passoVizinho(1)) prox.textContent = "Próximo: " + NOME_MODO[passoVizinho(1)] + " →";
}

function recalcular() {
  try { resumo = tiles.length ? checagemPreShow(dadosChecagem()) : { erros: 0, alertas: 0, itens: [] }; } catch (e) { return; }
  pintarSelo();
}
function agendar() { clearTimeout(tmr); tmr = setTimeout(recalcular, 600); }

function desenharGaveta() {
  gav.textContent = "";
  var t = document.createElement("h4"); t.textContent = "Checagem pré-show"; gav.appendChild(t);
  if (!resumo.itens.length) { var p = document.createElement("p"); p.className = "hint"; p.textContent = tiles.length ? "Nada a apontar: sinal, canvas, meio físico e energia dentro dos limites." : "Ainda não há painéis para checar."; gav.appendChild(p); }
  resumo.itens.forEach(function (i) {
    var li = document.createElement("div"); li.className = "chk-it " + (i.falta ? "falta" : i.nivel);
    var b = document.createElement("b"); b.textContent = (i.falta ? "Falta fazer" : i.nivel === "erro" ? "Erro" : "Alerta") + " · " + i.area; li.appendChild(b);
    var s = document.createElement("span"); s.textContent = i.texto; li.appendChild(s);
    var v = document.createElement("button"); v.type = "button"; v.className = "btn"; v.textContent = "Ver onde";
    v.addEventListener("click", function () { fecharGaveta(); if (i.area === "Meio físico") irCadeia(); else showTab(destinoDaArea(i.area)); });
    li.appendChild(v); gav.appendChild(li);
  });
}
function abrirGaveta() {
  recalcular();
  if (!gav) { gav = document.createElement("div"); gav.id = "chk-gaveta"; gav.className = "chk-gaveta"; gav.setAttribute("role", "dialog"); gav.setAttribute("aria-label", "Checagem pré-show"); document.body.appendChild(gav); }
  gav.hidden = false; desenharGaveta();
  var r = $("selo").getBoundingClientRect();
  gav.style.top = Math.round(r.bottom + 6) + "px";
  gav.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + "px";
  $("selo").setAttribute("aria-expanded", "true");
}
function fecharGaveta() { if (gav) gav.hidden = true; $("selo").setAttribute("aria-expanded", "false"); }

export function init() {
  aba = document.body.getAttribute("data-aba") || aba; // a última tela usada já foi reaberta antes deste módulo começar a escutar
  $("passo-ant").addEventListener("click", function () { if (passoVizinho(-1)) showTab(passoVizinho(-1)); else irEtapa(atual - 1); });
  $("passo-prox").addEventListener("click", function () {
    if (passoVizinho(1)) showTab(passoVizinho(1)); else if ($("passo-prox").getAttribute("data-acao") === "rever") abrirGaveta(); else irEtapa(atual + 1);
  });
  $("selo").addEventListener("click", function (e) { e.stopPropagation(); if (gav && !gav.hidden) fecharGaveta(); else abrirGaveta(); });
  document.addEventListener("click", function (e) { if (gav && !gav.hidden && !e.target.closest("#chk-gaveta, #selo, #passo-prox")) fecharGaveta(); });
  ["pointerup", "change", "keyup"].forEach(function (ev) { document.addEventListener(ev, agendar); });

  document.querySelectorAll("[data-voltar]").forEach(function (b) { b.addEventListener("click", function () { showTab(origemLib || "p"); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (gav && !gav.hidden) { fecharGaveta(); return; }
      var tag = e.target && e.target.tagName;
      if (aba === "g" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !document.querySelector(".modal:not([hidden])")) showTab(origemLib || "p");
    }
  });

  aoMudarAba(function (w, anterior) {
    aba = w; atual = etapaDe(w);
    if (w === "g" && anterior && anterior !== "g") origemLib = anterior;
    pintarPasso(); pintarEtapas(); fecharGaveta(); agendar();
  });
  new MutationObserver(juntarRodape).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", juntarRodape);
  atual = etapaDe(aba); pintarPasso(); agendar();
}

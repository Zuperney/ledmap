/* Aba Projeto: cadastro do projeto atual (nome, dados, observações), resumo e exportar/importar.
   A troca de projeto fica num seletor compacto no topo. */
import { tiles, res, nf, fmt } from "./core.js";
import { twoStep, kflush } from "./cabeamento.js";
import { pmsg } from "./exportar.js";
import { KEY_PEND } from "./telas.js";
import { conciliarGabs } from "./projeto.js";
import { calcularSeguro } from "./eletrica.js";
import { listar, projetoAtivo, atualizarMeta, criarProjeto, duplicarProjeto, excluirProjeto, abrirProjeto } from "./projetos.js";
import { temApi, salvar, abrir, infoArquivo, onArquivo } from "./arquivo.js";

function bloco(titulo, valor) {
  var d = document.createElement("div"), t = document.createElement("span"), v = document.createElement("b");
  d.className = "ek"; t.className = "ek-t"; v.className = "ek-v";
  t.textContent = titulo; v.textContent = valor;
  d.appendChild(t); d.appendChild(v);
  return d;
}

function desenharResumo() {
  var box = document.getElementById("p-resumo");
  if (!box) return;
  var cab = 0, px = 0, kva = 0;
  tiles.forEach(function (t) { var q = res(t); cab += q.n; px += q.total; });
  var elp = calcularSeguro();
  if (elp) kva = elp.total.kVA;
  box.textContent = "";
  box.appendChild(bloco("Painéis", nf(tiles.length)));
  box.appendChild(bloco("Gabinetes", nf(cab)));
  box.appendChild(bloco("Pixels", nf(px)));
  box.appendChild(bloco("Pico", fmt(Math.round(kva * 10) / 10) + " kVA"));
}

function desenharSeletor() {
  var sel = document.getElementById("p-sel"), at = projetoAtivo();
  sel.textContent = "";
  listar().forEach(function (p) {
    var o = document.createElement("option");
    o.value = p.id; o.textContent = p.nome || "Sem nome";
    sel.appendChild(o);
  });
  if (at) sel.value = at.id;
}

// o que está recolhido aparece resumido na própria linha, para não precisar abrir
function resumirRecolhidos() {
  var v = function (id) { var e = document.getElementById(id); return e ? e.value : ""; };
  document.getElementById("pp-res").textContent = "brilho " + v("e-bri") + "% · conteúdo " + v("e-con") + "% · margem do cabo " + v("e-mar") + "%";
  var obs = v("p-obs").trim();
  document.getElementById("p-obs-res").textContent = obs ? obs.split("\n")[0] : "nenhuma";
}

export function atualizarResumoProjeto() {
  desenharResumo();
  desenharSeletor();
  setTimeout(resumirRecolhidos, 0); // depois que os campos de sinal e energia foram preenchidos
}

export function init() {
  var at = projetoAtivo(), campos = { nome: "p-nome", cliente: "p-cliente", local: "p-local", data: "p-data", obs: "p-obs" };
  Object.keys(campos).forEach(function (f) {
    var el = document.getElementById(campos[f]);
    el.value = at ? at[f] || "" : "";
    el.addEventListener("input", function () {
      var a = projetoAtivo(); if (!a) return;
      var v = el.value; if (f === "nome" && !v.trim()) return;
      var patch = {}; patch[f] = v; atualizarMeta(a.id, patch);
      if (f === "nome") desenharSeletor();
    });
  });
  document.getElementById("p-sel").addEventListener("change", function (e) {
    var a = projetoAtivo();
    if (e.target.value && (!a || e.target.value !== a.id)) abrirProjeto(e.target.value);
  });
  document.getElementById("p-novo").addEventListener("click", function () { abrirProjeto(criarProjeto("", "limpo")); });
  document.getElementById("p-dup").addEventListener("click", function () {
    var a = projetoAtivo(); if (!a) return;
    kflush(); // a cópia lê o cabeamento do armazenamento
    var id = duplicarProjeto(a.id);
    if (id) abrirProjeto(id);
  });
  twoStep(document.getElementById("p-del"), "Excluir", "Confirmar?", function () {
    var a = projetoAtivo(); if (!a) return;
    if (listar().length <= 1) { pmsg("Mantenha pelo menos um projeto."); return; }
    kflush(); // grava o pendente antes de apagar, senão o flush da saída recriaria a chave do projeto excluído
    abrirProjeto(excluirProjeto(a.id));
  });
  // o arquivo (ou o modelo) vira um projeto novo; devolve false se não for um projeto
  function abrirTexto(txt, padrao) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { pmsg("O arquivo não é um JSON válido."); return false; }
    if (!o || (o.tipo !== "ledmap" && o.tipo !== "mapa-telas-led")) { pmsg("Este arquivo não é um projeto do Led Map."); return false; }
    var meta = o.projeto || {}, id = criarProjeto(meta.nome || padrao || "Importado", "vazio");
    atualizarMeta(id, { cliente: meta.cliente || "", local: meta.local || "", data: meta.data || "", obs: meta.obs || "" });
    try { localStorage.setItem(KEY_PEND, conciliarGabs(txt)); } catch (e) { pmsg("Não consegui guardar o arquivo neste navegador."); return false; }
    abrirProjeto(id);
    return true;
  }
  // projetos de modelo (src/modelos): só são baixados quando pedidos
  var MODELOS = { simples: function () { return import("../modelos/simples.json?raw"); }, complexo: function () { return import("../modelos/complexo.json?raw"); } };
  document.querySelectorAll("[data-modelo]").forEach(function (b) {
    b.addEventListener("click", function () {
      MODELOS[b.getAttribute("data-modelo")]().then(function (m) { kflush(); abrirTexto(m.default); }, function () { pmsg("Não consegui carregar o modelo."); });
    });
  });
  var arq = document.createElement("input");
  arq.type = "file"; arq.accept = ".json,application/json"; arq.hidden = true; document.body.appendChild(arq);
  document.getElementById("p-importar").addEventListener("click", function () { arq.click(); });
  arq.addEventListener("change", function () {
    var f = arq.files && arq.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) { pmsg("Arquivo grande demais para ser um projeto."); arq.value = ""; return; }
    var rd = new FileReader();
    rd.onload = function () { if (!abrirTexto(String(rd.result), f.name.replace(/\.json$/i, ""))) arq.value = ""; };
    rd.onerror = function () { pmsg("Não consegui ler o arquivo."); arq.value = ""; };
    rd.readAsText(f);
  });
  // salvar em arquivo: com a API de arquivos, Salvar / Salvar como / Abrir no lugar de Exportar / Importar
  if (temApi()) {
    ["p-salvar", "p-salvar-como", "p-abrir"].forEach(function (id) { document.getElementById(id).hidden = false; });
    document.getElementById("proj-export").hidden = true;
    document.getElementById("p-importar").hidden = true;
    document.getElementById("p-nota").textContent = "Salvo neste navegador e, ao salvar (Ctrl+S), também no arquivo.";
    document.getElementById("p-salvar").addEventListener("click", function () { salvar(false); });
    document.getElementById("p-salvar-como").addEventListener("click", function () { salvar(true); });
    document.getElementById("p-abrir").addEventListener("click", function () { abrir(function () { arq.click(); }); });
  }
  ["change", "click", "input"].forEach(function (ev) {
    document.getElementById("view-p").addEventListener(ev, function () { setTimeout(resumirRecolhidos, 0); });
  });
  onArquivo(mostrarArquivo);
  mostrarArquivo();
  atualizarResumoProjeto();
}

function mostrarArquivo() {
  var a = infoArquivo(), el = document.getElementById("p-arquivo");
  el.hidden = !a;
  if (!a) return;
  var d = new Date(a.quando), dois = function (n) { return (n < 10 ? "0" : "") + n; };
  el.textContent = "Arquivo: " + a.nome + " · salvo em " + dois(d.getDate()) + "/" + dois(d.getMonth() + 1) + " às " + dois(d.getHours()) + ":" + dois(d.getMinutes()) + ".";
}

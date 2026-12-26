// Salvar em arquivo (Fase 2 do roadmap): o projeto vira um arquivo no disco e o próximo Salvar (ou Ctrl+S) regrava o
// mesmo arquivo sem perguntar. Usa a API de arquivos do navegador (Chrome e Edge no computador, e o app de Windows);
// a "alça" do arquivo fica no IndexedDB, por projeto, e sobrevive às recargas. Onde a API não existe (celular, Firefox,
// Safari), Salvar baixa o JSON como o Exportar de sempre e Abrir usa o Importar.
import { buildProject, conciliarGabs } from "./projeto.js";
import { projetoAtivo, ativoIdAtual, criarProjeto, atualizarMeta, abrirProjeto, chave, chaveDe, idsDosProjetos } from "./projetos.js";
import { paraV3 } from "./modelo.js";
import { saveFile, pmsg } from "./exportar.js";
import { KEY_PEND } from "./telas.js";
import { kflush } from "./cabeamento.js";

const DB = "ledmap-arquivos", ST = "alcas";
const TIPOS = [{ description: "Projeto do Led Map", accept: { "application/json": [".json"] } }];

export function temApi() { return typeof window !== "undefined" && typeof window.showSaveFilePicker === "function" && typeof window.indexedDB !== "undefined"; }

function abrirDb() {
  return new Promise(function (ok, erro) {
    var r = indexedDB.open(DB, 1);
    r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
    r.onsuccess = function () { ok(r.result); };
    r.onerror = function () { erro(r.error); };
  });
}
function idb(modo, fn) {
  return abrirDb().then(function (db) {
    return new Promise(function (ok, erro) {
      var tx = db.transaction(ST, modo), req = fn(tx.objectStore(ST));
      tx.oncomplete = function () { db.close(); ok(req && req.result); };
      tx.onerror = function () { db.close(); erro(tx.error); };
    });
  });
}
function lerAlca(id) { return idb("readonly", function (s) { return s.get(id); }).catch(function () { return null; }); }
function guardarAlca(id, h) { return idb("readwrite", function (s) { return s.put(h, id); }).catch(function () {}); }

function nomeSugerido() {
  return (((projetoAtivo() || {}).nome || "ledmap").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "ledmap") + ".json";
}
function texto() { kflush(); return JSON.stringify(buildProject(), null, 2); }

// arquivo ligado ao projeto aberto: { nome, quando } (para mostrar na aba Projeto)
export function infoArquivo() {
  try { var o = JSON.parse(localStorage.getItem(chave("arquivo")) || "null"); return o && typeof o.nome === "string" ? o : null; } catch (e) { return null; }
}
function marcar(nome) {
  try { localStorage.setItem(chave("arquivo"), JSON.stringify({ nome: nome, quando: Date.now() })); } catch (e) {}
  if (aoMudar) aoMudar();
}
let aoMudar = null;
export function onArquivo(fn) { aoMudar = fn; }

function permitir(h) {
  if (!h.queryPermission) return Promise.resolve(true);
  return h.queryPermission({ mode: "readwrite" }).then(function (s) {
    return s === "granted" ? true : h.requestPermission({ mode: "readwrite" }).then(function (s2) { return s2 === "granted"; });
  });
}
function gravar(h, txt) { return h.createWritable().then(function (w) { return w.write(txt).then(function () { return w.close(); }); }); }

// Salvar (como = sempre perguntar onde). O texto é montado antes de qualquer espera, com o estado do momento do clique.
export function salvar(como) {
  var txt = texto();
  if (!temApi()) { saveFile(nomeSugerido(), txt); return Promise.resolve(); }
  var id = ativoIdAtual();
  return (como ? Promise.resolve(null) : lerAlca(id)).then(function (h) {
    if (!h) return window.showSaveFilePicker({ suggestedName: (infoArquivo() || {}).nome || nomeSugerido(), types: TIPOS });
    return permitir(h).then(function (ok) { return ok ? h : window.showSaveFilePicker({ suggestedName: h.name, types: TIPOS }); });
  }).then(function (h) {
    return gravar(h, txt).then(function () { return guardarAlca(id, h); }).then(function () {
      marcar(h.name);
      pmsg("Salvo em " + h.name + ".");
    });
  }).catch(function (e) {
    if (e && e.name === "AbortError") return; // a pessoa fechou a janela de salvar
    pmsg("Não consegui salvar o arquivo (" + ((e && (e.message || e.name)) || "erro") + "). Use Exportar projeto.");
  });
}

// Abrir arquivo: como o Importar (abre como projeto novo), mas guarda a alça para o Salvar regravar o mesmo arquivo
export function abrir(alternativa) {
  if (!temApi() || typeof window.showOpenFilePicker !== "function") { if (alternativa) alternativa(); return Promise.resolve(); }
  var h;
  return window.showOpenFilePicker({ types: TIPOS, multiple: false }).then(function (l) {
    h = l[0];
    return h.getFile();
  }).then(function (f) {
    if (f.size > 5 * 1024 * 1024) throw new Error("Arquivo grande demais para ser um projeto.");
    return f.text();
  }).then(function (txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { throw new Error("O arquivo não é um JSON válido."); }
    if (o && o.tipo !== "mapa-telas-led") paraV3(o); // confere antes de criar o projeto (lança o motivo)
    var meta = (o && o.projeto) || {}, nome = meta.nome || h.name.replace(/\.json$/i, "") || "Importado";
    var id = criarProjeto(nome, "vazio");
    atualizarMeta(id, { cliente: meta.cliente || "", local: meta.local || "", data: meta.data || "", obs: meta.obs || "" });
    localStorage.setItem(KEY_PEND, conciliarGabs(txt));
    try { localStorage.setItem(chaveDe(id, "arquivo"), JSON.stringify({ nome: h.name, quando: Date.now() })); } catch (e) {}
    return guardarAlca(id, h).then(function () { abrirProjeto(id); });
  }).catch(function (e) {
    if (e && e.name === "AbortError") return;
    pmsg((e && e.message) || "Não consegui abrir o arquivo.");
  });
}

// tira do banco as alças de projetos que já não existem (excluídos antes de o app apagar a alça junto)
function limparAlcasOrfas() {
  if (typeof indexedDB === "undefined") return;
  var vivos = idsDosProjetos();
  idb("readwrite", function (s) {
    var c = s.openCursor();
    c.onsuccess = function () { var cur = c.result; if (!cur) return; if (vivos.indexOf(cur.key) < 0) cur.delete(); cur.continue(); };
    return c;
  }).catch(function () {});
}

export function init() {
  limparAlcasOrfas();
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "s" || e.key === "S")) {
      e.preventDefault();
      salvar(e.shiftKey);
    }
  });
}

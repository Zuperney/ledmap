// Palcos do projeto aberto (modelo v3). O app edita um palco por vez: o ativo vive nas chaves de sempre (config, cabos,
// comp, eletrica) e o canvas dele no config; os outros palcos ficam guardados aqui, inteiros e no formato do v3, com a
// ordem, os gabinetes que eles usam e os processadores do projeto. Assim exportar, desfazer e reabrir não perdem nada.
// A troca de palco (Fase 3, F1) usa este mesmo lugar.
import { chave } from "./projetos.js";
import { gravarDados } from "./gravacao.js";
import { limpaProcessadores } from "./processadores.js";
import { limpaCenarios } from "./cenarios.js";
import { limpaProgramacao } from "./programacao.js";

let PSTORE = null, estado = null;

function limpa(o) {
  o = o && typeof o === "object" ? o : {};
  var a = o.ativo && typeof o.ativo === "object" ? o.ativo : {};
  return {
    ativo: { id: typeof a.id === "string" && /^s\d{1,6}$/.test(a.id) ? a.id : "s1", nome: typeof a.nome === "string" && a.nome.trim() ? a.nome.trim().slice(0, 40) : "Palco 1" },
    ordem: Array.isArray(o.ordem) ? o.ordem.filter(function (x) { return typeof x === "string"; }) : [],
    outros: Array.isArray(o.outros) ? o.outros.filter(function (p) { return p && typeof p === "object" && typeof p.id === "string"; }) : [],
    gabinetes: Array.isArray(o.gabinetes) ? o.gabinetes : [],
    processadores: limpaProcessadores(o.processadores),
    cenarios: limpaCenarios(o.cenarios),
    programacao: limpaProgramacao(o.programacao)
  };
}

function carregar() {
  if (estado) return estado;
  PSTORE = chave("palcos");
  var o = null;
  try { o = JSON.parse(localStorage.getItem(PSTORE) || "null"); } catch (e) {}
  estado = limpa(o);
  return estado;
}

export function palcosState() { return carregar(); }

// o que applyProject leu do arquivo: o palco ativo (id e nome), os outros, a ordem, os gabinetes, os processadores, os
// cenários e a programação
export function guardarPalcos(novo) {
  carregar();
  estado = limpa(novo);
  var ok = gravarDados(PSTORE, JSON.stringify(estado));
  avisarPalcos();
  return ok;
}

// quem mostra o palco aberto (seletor da barra de cima) ouve as mudanças: importar, desfazer, trocar, renomear
let aoMudarPalcos = [];
export function onPalcos(fn) { aoMudarPalcos.push(fn); }
function avisarPalcos() { aoMudarPalcos.forEach(function (fn) { try { fn(); } catch (e) {} }); }

// processadores do projeto (F2): a lista inteira de uma vez; quem mostra portas e limites ouve por onProcessadores
let aoMudarProc = [];
export function onProcessadores(fn) { aoMudarProc.push(fn); }
export function setProcessadores(lista) {
  carregar();
  estado.processadores = limpaProcessadores(lista);
  var ok = gravarDados(PSTORE, JSON.stringify(estado));
  aoMudarProc.forEach(function (fn) { fn(); });
  return ok;
}
// cenários do projeto (F8): retratos de palcos para comparar propostas; a lista inteira de uma vez
let aoMudarCen = [];
export function onCenarios(fn) { aoMudarCen.push(fn); }
export function setCenarios(lista) {
  carregar();
  estado.cenarios = limpaCenarios(lista);
  var ok = gravarDados(PSTORE, JSON.stringify(estado));
  aoMudarCen.forEach(function (fn) { try { fn(); } catch (e) {} });
  return ok;
}
// programação do evento (F7): a grade de todos os palcos
let aoMudarProg = [];
export function onProgramacao(fn) { aoMudarProg.push(fn); }
export function setProgramacao(lista) {
  carregar();
  estado.programacao = limpaProgramacao(lista);
  var ok = gravarDados(PSTORE, JSON.stringify(estado));
  aoMudarProg.forEach(function (fn) { try { fn(); } catch (e) {} });
  return ok;
}
export function proximoIdProcessador() {
  var n = 0;
  carregar().processadores.forEach(function (p) { n = Math.max(n, Number(p.id.slice(1)) || 0); });
  return "p" + (n + 1);
}

// nome do palco aberto (os outros mudam de nome quando abertos)
export function renomearAtivo(nome) {
  carregar();
  nome = String(nome || "").trim().slice(0, 40);
  if (!nome) return false;
  estado.ativo = { id: estado.ativo.id, nome: nome };
  var ok = gravarDados(PSTORE, JSON.stringify(estado));
  avisarPalcos();
  return ok;
}

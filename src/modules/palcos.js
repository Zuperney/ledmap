// Palcos do projeto aberto (modelo v3). O app edita um palco por vez: o ativo vive nas chaves de sempre (config, cabos,
// comp, eletrica) e o canvas dele no config; os outros palcos ficam guardados aqui, inteiros e no formato do v3, com a
// ordem, os gabinetes que eles usam e os processadores do projeto. Assim exportar, desfazer e reabrir não perdem nada.
// A troca de palco (Fase 3, F1) usa este mesmo lugar.
import { chave } from "./projetos.js";
import { gravarDados } from "./gravacao.js";

let PSTORE = null, estado = null;

function limpa(o) {
  o = o && typeof o === "object" ? o : {};
  var a = o.ativo && typeof o.ativo === "object" ? o.ativo : {};
  return {
    ativo: { id: typeof a.id === "string" && /^s\d{1,6}$/.test(a.id) ? a.id : "s1", nome: typeof a.nome === "string" && a.nome.trim() ? a.nome.trim().slice(0, 40) : "Palco 1" },
    ordem: Array.isArray(o.ordem) ? o.ordem.filter(function (x) { return typeof x === "string"; }) : [],
    outros: Array.isArray(o.outros) ? o.outros.filter(function (p) { return p && typeof p === "object" && typeof p.id === "string"; }) : [],
    gabinetes: Array.isArray(o.gabinetes) ? o.gabinetes : [],
    processadores: Array.isArray(o.processadores) ? o.processadores : []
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

// o que applyProject leu do arquivo: o palco ativo (id e nome), os outros, a ordem, os gabinetes e os processadores
export function guardarPalcos(novo) {
  carregar();
  estado = limpa(novo);
  return gravarDados(PSTORE, JSON.stringify(estado));
}

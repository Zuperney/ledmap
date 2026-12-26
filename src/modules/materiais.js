// Lista de materiais com % de reserva (Fase 5 do roadmap, F8). Puro: sem DOM e sem armazenamento, testado em
// testes/materiais.mjs.
//
// Soma o que o palco aberto pede: gabinetes por modelo, placas receptoras, processadores (os das Screens e os de backup),
// conversores de fibra (meios.js), cabos de sinal do processador até o LED (um por porta, mais as de backup), jumpers de
// dados entre gabinetes (gabinetes da porta menos um), cabos de alimentação e jumpers de energia (as linhas da elétrica),
// distros (circuitos ÷ saídas por distro) e o gerador (pico + 25%, como na elétrica). A reserva de cada categoria é uma
// porcentagem que o usuário escolhe; arredonda para cima. Os padrões são só um ponto de partida: a política de reserva é
// da locadora.

import { textoCases } from "./gabinetes.js";

export const CATEGORIAS = [
  { id: "gabinete", nome: "Gabinetes", reserva: 5 },
  { id: "placa", nome: "Placas receptoras", reserva: 5 },
  { id: "processador", nome: "Processadores", reserva: 0 },
  { id: "conversor", nome: "Conversores de fibra", reserva: 0 },
  { id: "sinal", nome: "Cabos de sinal", reserva: 10 },
  { id: "jumperDados", nome: "Jumpers de dados", reserva: 10 },
  { id: "energia", nome: "Cabos de alimentação", reserva: 10 },
  { id: "jumperEnergia", nome: "Jumpers de energia", reserva: 10 },
  { id: "distro", nome: "Distros", reserva: 0 },
  { id: "gerador", nome: "Gerador", reserva: 0 }
];
export const SAIDAS_DISTRO_PADRAO = 6;

function inteiro(v, lo, hi, d) { var n = Math.round(Number(v)); return v !== null && v !== "" && v !== undefined && isFinite(n) && n >= lo && n <= hi ? n : d; }

export function limpaMateriaisCfg(c) {
  c = c && typeof c === "object" ? c : {};
  var rs = c.reservas && typeof c.reservas === "object" ? c.reservas : {}, out = {};
  CATEGORIAS.forEach(function (k) { out[k.id] = inteiro(rs[k.id], 0, 200, k.reserva); });
  return { reservas: out, saidasDistro: inteiro(c.saidasDistro, 1, 64, SAIDAS_DISTRO_PADRAO) };
}

export function reservaDe(qtd, pct) { return qtd > 0 && pct > 0 ? Math.ceil(qtd * pct / 100 - 1e-9) : 0; }

function fmtM(m) { return String(m).replace(".", ",") + " m"; }

// d = {
//   gabinetes: [{ nome, n, placa, placas, porCase }],
//   jumpersDados: [{ gabinete (nome), n }],
//   processadores: [{ descricao, nome, backup (só de backup), cartoes (série H montada: [{ nome, n }]) }],
//   trechos: [{ screen, meio: { id, curto, fibra }, comprimento, conversor (nome ou ""), portas, noLed, noProc }],
//   energia: { cabos: [{ conector, gabinetes }], gerKVA }
// }, cfg = limpaMateriaisCfg(...). Devolve { linhas: [{ cat, item, qtd, reserva, total, obs }], circuitos }.
export function listaDeMateriais(d, cfg) {
  d = d || {}; cfg = limpaMateriaisCfg(cfg);
  var linhas = [], porItem = {};
  function add(cat, item, qtd, obs) {
    if (!(qtd > 0)) return;
    var k = cat + "|" + item;
    if (porItem[k]) { porItem[k].qtd += qtd; if (obs && porItem[k].obsL.indexOf(obs) < 0) porItem[k].obsL.push(obs); return; }
    porItem[k] = { cat: cat, item: item, qtd: qtd, obsL: obs ? [obs] : [] };
    linhas.push(porItem[k]);
  }
  var porCase = {};
  (d.gabinetes || []).forEach(function (g) {
    porCase[g.nome] = g.porCase;
    add("gabinete", g.nome, g.n);
    if (g.placa) add("placa", g.placa, g.n * (g.placas || 1), g.nome);
  });
  (d.processadores || []).forEach(function (p) {
    var dono = p.nome + (p.backup ? " (backup)" : "");
    add("processador", p.descricao, 1, dono);
    (p.cartoes || []).forEach(function (c) { add("processador", c.nome, c.n, dono); }); // cartões da série H montada
  });
  (d.trechos || []).forEach(function (t) {
    if (!(t.portas > 0)) return;
    var med = t.comprimento ? fmtM(t.comprimento) : "a medir";
    if (!t.meio.fibra) { add("sinal", "Cabo de rede (Cat6) · " + med, t.portas, t.screen); return; }
    var cv = t.conversor || "Conversor de fibra (escolha o modelo)";
    add("conversor", cv, (t.noLed || 0) + (t.noProc || 0), t.screen + ": " + t.noLed + " no LED" + (t.noProc ? ", " + t.noProc + " no processador" : ""));
    add("sinal", t.meio.curto + " duplex · " + med, t.noLed || 1, t.screen);
    add("sinal", "Cabo de rede curto (conversor → gabinete)", t.portas, t.screen);
    if (t.noProc) add("sinal", "Cabo de rede curto (processador → conversor)", t.portas, t.screen);
  });
  (d.jumpersDados || []).forEach(function (j) { add("jumperDados", "Jumper de dados · " + j.gabinete, j.n); });
  var cabos = (d.energia && d.energia.cabos) || [];
  cabos.forEach(function (c) {
    add("energia", "Cabo de alimentação · " + (c.conector || "conector do gabinete"), 1);
    add("jumperEnergia", "Jumper de energia · " + (c.conector || "conector do gabinete"), Math.max(0, c.gabinetes - 1));
  });
  var circ = cabos.length;
  if (circ) add("distro", "Distro de " + cfg.saidasDistro + " saídas", Math.ceil(circ / cfg.saidasDistro), circ + (circ === 1 ? " circuito" : " circuitos"));
  var ger = d.energia && d.energia.gerKVA;
  if (ger > 0) add("gerador", "Gerador de " + String(Math.ceil(ger * 10) / 10).replace(".", ",") + " kVA (pico + 25%)", 1);
  var ordem = CATEGORIAS.map(function (c) { return c.id; });
  linhas.sort(function (a, b) { return ordem.indexOf(a.cat) - ordem.indexOf(b.cat); });
  return {
    circuitos: circ,
    linhas: linhas.map(function (l) {
      var r = reservaDe(l.qtd, cfg.reservas[l.cat]), obs = l.obsL.join("; ");
      // o que vai no caminhão: o total com a reserva, em cases
      if (l.cat === "gabinete" && porCase[l.item] > 0) obs = textoCases(l.qtd + r, porCase[l.item]) + " (" + porCase[l.item] + " por case)";
      return { cat: l.cat, item: l.item, qtd: l.qtd, reserva: r, total: l.qtd + r, obs: obs };
    })
  };
}

export function nomeCategoria(id) { var c = CATEGORIAS.filter(function (x) { return x.id === id; })[0]; return c ? c.nome : id; }

export function materiaisCsv(lista) {
  return [["Categoria", "Item", "Quantidade", "Reserva", "Total", "Observação"]].concat(lista.linhas.map(function (l) {
    return [nomeCategoria(l.cat), l.item, l.qtd, l.reserva, l.total, l.obs];
  }));
}

// a lista dividida por competência, como o estoque separa. Sem conversor no Hub (cvt = 0) não entra nada de fibra; com
// conversor no Hub que os trechos não contaram, ele entra aqui. perifericos = [{ item, qtd }] (os outros nós do Hub).
export const GRUPOS = [
  { id: "gabinetes", nome: "Gabinetes", cats: ["gabinete", "placa"] },
  { id: "cabos", nome: "Cabos AC, sinal e fibra", cats: ["energia", "jumperEnergia", "sinal", "jumperDados", "conversor"] },
  { id: "processadores", nome: "Processadores", cats: ["processador"] },
  { id: "mainpower", nome: "Main power", cats: ["distro", "gerador"] },
  { id: "perifericos", nome: "Periféricos", cats: ["periferico"] }
];
export function agruparMateriais(linhas, cvt, perifericos) {
  var todas = (linhas || []).filter(function (l) { return cvt || !(l.cat === "conversor" || (l.cat === "sinal" && /duplex|conversor/.test(l.item))); });
  if (cvt && !todas.some(function (l) { return l.cat === "conversor"; })) todas.push({ cat: "conversor", item: "Conversor de fibra (CVT)", qtd: cvt, reserva: 0, total: cvt, obs: "Hub do fluxo" });
  (perifericos || []).forEach(function (p) { todas.push({ cat: "periferico", item: p.item, qtd: p.qtd, reserva: 0, total: p.qtd, obs: "Hub do fluxo" }); });
  return GRUPOS.map(function (g) {
    var l = todas.filter(function (x) { return g.cats.indexOf(x.cat) >= 0; });
    l.sort(function (a, b) { return g.cats.indexOf(a.cat) - g.cats.indexOf(b.cat); });
    return { id: g.id, nome: g.nome, linhas: l };
  }).filter(function (g) { return g.linhas.length; });
}

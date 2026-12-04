// HUB: diagrama editável do fluxo de sinal (Fase 4 do roadmap). Puro: sem DOM e sem armazenamento, testado em
// testes/hub.mjs.
//
// O hub de um palco é um grafo livre: nós (fonte, gerador de sync, mesa, distribuidor, processador, monitor, conversor de
// fibra, Screen, nota) e ligações (o sinal ou o meio do cabo, principal ou backup, e o comprimento). Ele nasce do projeto
// (modelo "projeto": as entradas dos processadores, o meio físico de cada Screen, o backup de porta e o genlock) ou de um
// modelo pronto (simples, principal + backup, com fibra, principal + backup com fibra); depois o usuário arrasta, liga,
// renomeia e apaga. Os nós de processador e de Screen apontam o id do projeto ("proc", "screen").
// verificarHub confere o que tem número de ficha: o limite do meio (meios.js) e a fibra chegando na Screen sem conversor
// ou saindo de processador sem saída de fibra; e também os nós que apontam algo que não existe mais, Screen sem sinal e processador sem fonte.
import { meioPorId, conversorPorId } from "./meios.js";
import { origemPorId } from "./entradas.js";

export const TIPOS_NO = [
  { id: "fonte", nome: "Fonte" },
  { id: "sync", nome: "Gerador de sync" },
  { id: "mesa", nome: "Mesa / switcher" },
  { id: "distribuidor", nome: "Distribuidor (DA)" },
  { id: "processador", nome: "Processador" },
  { id: "monitor", nome: "Monitor (preview)" },
  { id: "conversor", nome: "Conversor de fibra" },
  { id: "screen", nome: "Screen" },
  { id: "nota", nome: "Nota" }
];

// os três meios com limite de ficha (meios.js) usam o mesmo id
export const SINAIS = [
  { id: "hdmi", nome: "HDMI" },
  { id: "dp", nome: "DisplayPort" },
  { id: "dvi", nome: "DVI" },
  { id: "sdi", nome: "SDI" },
  { id: "cat6", nome: "Cat6" },
  { id: "sm", nome: "Fibra SM" },
  { id: "mm", nome: "Fibra MM" },
  { id: "sync", nome: "Sync" }
];

export const MODELOS = [
  { id: "projeto", nome: "Do projeto (entradas, meio físico, backup e genlock)" },
  { id: "simples", nome: "Simples: fonte, processador e Screens" },
  { id: "backup", nome: "Principal + backup" },
  { id: "fibra", nome: "Com fibra" },
  { id: "backup-fibra", nome: "Principal + backup, com fibra" }
];

export const MAX_NOS = 150, MAX_LIGACOES = 400, LIMITE_XY = 4000;
// tamanho do nó e passo das colunas, para o desenho e para a disposição dos modelos
export const NO_W = 140, NO_H = 44, COL_W = 205, LIN_H = 62, MARGEM = 24;

function porId(l, id) { return l.filter(function (x) { return x.id === id; })[0] || null; }
export function tipoNoPorId(id) { return porId(TIPOS_NO, id); }
export function sinalPorId(id) { return porId(SINAIS, id); }
export function nomeNo(n) { return (n && n.rotulo) || (n && tipoNoPorId(n.tipo) ? tipoNoPorId(n.tipo).nome : "Nó"); }

function xy(v) { var n = Math.round(Number(v)); return isFinite(n) ? Math.max(0, Math.min(LIMITE_XY, n)) : 0; }

export function limpaNo(n) {
  if (!n || typeof n !== "object" || typeof n.id !== "string" || !/^n\d{1,4}$/.test(n.id)) return null;
  var tipo = tipoNoPorId(n.tipo) ? n.tipo : "fonte";
  var o = { id: n.id, tipo: tipo, rotulo: typeof n.rotulo === "string" ? n.rotulo.trim().slice(0, tipo === "nota" ? 200 : 40) : "", x: xy(n.x), y: xy(n.y) };
  if (tipo === "processador" && typeof n.proc === "string" && /^p\d{1,6}$/.test(n.proc)) o.proc = n.proc;
  if (tipo === "screen" && typeof n.screen === "string" && /^g\d{1,6}$/.test(n.screen)) o.screen = n.screen;
  return o;
}

// ids = { id do nó: tipo }
export function limpaLigacao(l, ids) {
  if (!l || typeof l !== "object" || typeof l.id !== "string" || !/^l\d{1,4}$/.test(l.id)) return null;
  if (!ids[l.de] || !ids[l.para] || l.de === l.para || ids[l.de] === "nota" || ids[l.para] === "nota") return null;
  var o = { id: l.id, de: l.de, para: l.para, sinal: sinalPorId(l.sinal) ? l.sinal : "hdmi", papel: l.papel === "backup" ? "backup" : "" };
  var c = Number(l.comprimento);
  if (l.comprimento !== null && l.comprimento !== "" && l.comprimento !== undefined && isFinite(c) && c > 0 && c <= 20000) o.comprimento = Math.round(c * 10) / 10;
  return o;
}

// null = não é um hub (o palco usa o gerado do projeto); um hub vazio é válido (o usuário apagou tudo)
export function limpaHub(h) {
  if (!h || typeof h !== "object" || !Array.isArray(h.nos)) return null;
  var ids = {}, nos = [];
  h.nos.forEach(function (n) { var o = limpaNo(n); if (o && !ids[o.id] && nos.length < MAX_NOS) { ids[o.id] = o.tipo; nos.push(o); } });
  var vistas = {}, chaves = {}, ligs = [];
  (Array.isArray(h.ligacoes) ? h.ligacoes : []).forEach(function (l) {
    var o = limpaLigacao(l, ids);
    if (!o || vistas[o.id] || ligs.length >= MAX_LIGACOES) return;
    var k = o.de + ">" + o.para + ">" + o.sinal + ">" + o.papel;
    if (chaves[k]) return;
    vistas[o.id] = chaves[k] = 1;
    ligs.push(o);
  });
  return { nos: nos, ligacoes: ligs };
}

export function proximoId(lista, prefixo) {
  return prefixo + ((lista || []).reduce(function (a, x) { return Math.max(a, parseInt(String(x.id).slice(1), 10) || 0); }, 0) + 1);
}

// Disposição em colunas (fontes à esquerda, Screens à direita): da direita para a esquerda, cada nó vai para a média da
// altura dos nós que ele alimenta, e os da mesma coluna se afastam para não encostar.
function dispor(nos, ligs, cols) {
  var porCol = {}, y = {};
  nos.forEach(function (n) { (porCol[cols[n.id]] = porCol[cols[n.id]] || []).push(n); });
  Object.keys(porCol).map(Number).sort(function (a, b) { return b - a; }).forEach(function (c) {
    var lista = porCol[c], desejo = {};
    lista.forEach(function (n, i) {
      var alvos = ligs.filter(function (l) { return l.de === n.id && y[l.para] !== undefined; }).map(function (l) { return y[l.para]; });
      desejo[n.id] = alvos.length ? alvos.reduce(function (a, b) { return a + b; }, 0) / alvos.length : i * LIN_H;
    });
    var ult = -Infinity;
    lista.slice().sort(function (a, b) { return desejo[a.id] - desejo[b.id]; }).forEach(function (n) { var v = Math.max(desejo[n.id], ult + LIN_H); y[n.id] = v; ult = v; });
  });
  var min = Math.min.apply(null, nos.map(function (n) { return y[n.id]; }).concat([0]));
  nos.forEach(function (n) { n.x = xy(MARGEM + cols[n.id] * COL_W); n.y = xy(MARGEM + y[n.id] - min); });
}

function sinalDaEntrada(tipo) {
  if (tipo === "hdmi" || tipo === "dp" || tipo === "dvi" || tipo === "sdi") return tipo;
  if (tipo === "opt") return "sm";
  if (tipo === "ip") return "cat6";
  return ""; // USB: mídia no próprio processador, sem cabo de fonte
}

// Gera um hub. dados = {
//   screens: [{ id, nome, processador, backup ("", "mesmo" ou id), meio, comprimento, conversor }] (só as com painéis),
//   processadores: { id: { nome, fibra (tem saída de fibra), entradas: [{ tipo, origem }] } },
//   genlock: sync comum marcado no palco }.
export function gerarHub(modelo, dados) {
  dados = dados || {};
  var P = dados.processadores || {}, screens = (dados.screens || []).slice();
  var nos = [], ligs = [], cols = {};
  function no(col, tipo, rotulo, extra) {
    var n = Object.assign({ id: "n" + (nos.length + 1), tipo: tipo, rotulo: String(rotulo || "").slice(0, 40), x: 0, y: 0 }, extra || {});
    nos.push(n); cols[n.id] = col; return n.id;
  }
  function lig(de, para, sinal, papel, comp) {
    var k = de + ">" + para + ">" + sinal + ">" + (papel || "");
    if (ligs.some(function (l) { return l.de + ">" + l.para + ">" + l.sinal + ">" + l.papel === k; })) return;
    var l = { id: "l" + (ligs.length + 1), de: de, para: para, sinal: sinal, papel: papel || "" };
    if (comp > 0) l.comprimento = comp;
    ligs.push(l);
  }
  var procNo = {}, convProc = {};
  function nomeDe(id) { return nos.filter(function (n) { return n.id === id; })[0].rotulo; }
  function procDe(pid, rotulo) {
    var k = pid || "_" + rotulo;
    if (!procNo[k]) procNo[k] = no(2, "processador", pid && P[pid] ? P[pid].nome : rotulo, pid && P[pid] ? { proc: pid } : null);
    return procNo[k];
  }
  // do processador até a Screen: cabo de rede direto, ou fibra com conversor junto do LED (e outro junto do processador
  // quando ele não tem saída de fibra). Devolve o nó que chega na Screen.
  function cadeia(pn, pid, s, meio, papel) {
    var fib = meio === "sm" || meio === "mm", comp = s.comprimento > 0 ? s.comprimento : 0;
    if (!fib) return { de: pn, comp: comp };
    var cv = conversorPorId(s.conversor), nomeCv = cv ? cv.nome : "Conversor de fibra", saida = pn;
    if (!(pid && P[pid] && P[pid].fibra)) {
      if (!convProc[pn]) { convProc[pn] = no(3, "conversor", nomeCv + " · " + nomeDe(pn)); lig(pn, convProc[pn], "cat6", papel); }
      saida = convProc[pn];
    }
    var c2 = no(4, "conversor", nomeCv + " · " + s.nome + (papel ? " (backup)" : ""));
    lig(saida, c2, meio, papel, comp);
    return { de: c2, comp: 0 };
  }
  var temProj = screens.length > 0;
  if (!temProj) screens = [{ id: "", nome: "Screen", processador: "", backup: "", meio: "cat6", comprimento: null, conversor: "" }];

  if (modelo === "projeto") {
    var fonteNo = {};
    var fonteDe = function (origem) { var k = origem || "_"; if (!fonteNo[k]) fonteNo[k] = no(0, "fonte", origem && origemPorId(origem) ? origemPorId(origem).nome : "Fonte de vídeo"); return fonteNo[k]; };
    var usos = {}; // processador → é principal de alguma Screen?
    screens.forEach(function (s) {
      var sn = no(5, "screen", s.nome, s.id ? { screen: s.id } : null), meio = s.meio || "cat6";
      var pa = procDe(s.processador, "Processador");
      usos[pa] = true;
      var c = cadeia(pa, s.processador, s, meio, "");
      lig(c.de, sn, "cat6", "", c.comp);
      if (s.backup === "mesmo") lig(c.de, sn, "cat6", "backup"); // o loop volta pelo mesmo caminho
      else if (s.backup) {
        var pb = procDe(s.backup, "Processador backup");
        if (!usos[pb]) usos[pb] = false;
        var cb = cadeia(pb, s.backup, s, meio, "backup");
        lig(cb.de, sn, "cat6", "backup", cb.comp);
      }
    });
    Object.keys(procNo).forEach(function (k) {
      var pid = k.charAt(0) === "_" ? "" : k, pn = procNo[k], papel = usos[pn] ? "" : "backup", n = 0;
      ((pid && P[pid] && P[pid].entradas) || []).forEach(function (e) { var si = sinalDaEntrada(e.tipo); if (si) { lig(fonteDe(e.origem), pn, si, papel); n++; } });
      if (!n) lig(fonteDe(""), pn, "hdmi", papel);
    });
    var procs = Object.keys(procNo);
    if (dados.genlock && procs.length > 1) { var sy = no(0, "sync", "Gerador de sync"); procs.forEach(function (k) { lig(sy, procNo[k], "sync", ""); }); }
  } else {
    var comBackup = modelo === "backup" || modelo === "backup-fibra", comFibra = modelo === "fibra" || modelo === "backup-fibra";
    // processador principal: o da primeira Screen que tem; backup: o backup de alguma Screen, ou outro do projeto
    var pidA = (screens.filter(function (s) { return s.processador && P[s.processador]; })[0] || {}).processador || "";
    var pidB = (screens.filter(function (s) { return s.backup && s.backup !== "mesmo" && s.backup !== pidA && P[s.backup]; })[0] || {}).backup ||
      Object.keys(P).filter(function (id) { return id !== pidA; })[0] || "";
    var f = no(0, "fonte", "Fonte de vídeo"), pa2 = procDe(pidA, comBackup ? "Processador principal" : "Processador"), pb2 = null;
    if (comBackup) {
      var da = no(1, "distribuidor", "Distribuidor (DA)");
      pb2 = procDe(pidB, "Processador backup");
      lig(f, da, "hdmi"); lig(da, pa2, "hdmi"); lig(da, pb2, "hdmi", "backup");
    } else lig(f, pa2, "hdmi");
    screens.forEach(function (s) {
      var sn = no(5, "screen", s.nome, s.id ? { screen: s.id } : null), meio = comFibra ? (s.meio === "mm" ? "mm" : "sm") : "cat6";
      var c = cadeia(pa2, pidA, s, meio, "");
      lig(c.de, sn, "cat6", "", c.comp);
      if (pb2) { var cb = cadeia(pb2, pidB, s, meio, "backup"); lig(cb.de, sn, "cat6", "backup", cb.comp); }
    });
  }
  dispor(nos, ligs, cols);
  return { nos: nos, ligacoes: ligs };
}

function fmtM(m) { return m >= 1000 && m % 1000 === 0 ? (m / 1000) + " km" : String(m).replace(".", ",") + " m"; }

// Problemas do hub ({ nivel, texto, no ou lig: o id para marcar no desenho }. ctx = { procs: { id: { nome, fibra } }, screens: { id: nome } } (o que existe no projeto).
export function verificarHub(hub, ctx) {
  ctx = ctx || {};
  var procs = ctx.procs || {}, scr = ctx.screens || {}, probs = [], byId = {};
  if (!hub) return probs;
  hub.nos.forEach(function (n) { byId[n.id] = n; });
  hub.nos.forEach(function (n) {
    var nm = nomeNo(n);
    if (n.tipo === "processador" && n.proc && !procs[n.proc]) probs.push({ nivel: "alerta", no: n.id, texto: nm + ": o processador ligado a este nó não existe mais no projeto." });
    if (n.tipo === "screen" && n.screen && !scr[n.screen]) probs.push({ nivel: "alerta", no: n.id, texto: nm + ": a Screen ligada a este nó não existe mais no palco." });
    if (n.tipo === "screen" && !hub.ligacoes.some(function (l) { return l.para === n.id && l.papel !== "backup"; })) probs.push({ nivel: "alerta", no: n.id, texto: nm + ": nenhuma ligação principal chega nesta Screen." });
    if (n.tipo === "processador" && !hub.ligacoes.some(function (l) { return l.para === n.id && l.sinal !== "sync"; })) probs.push({ nivel: "alerta", no: n.id, texto: nm + ": nenhuma fonte ligada neste processador." });
  });
  hub.ligacoes.forEach(function (l) {
    var a = byId[l.de], b = byId[l.para], m = meioPorId(l.sinal), rot = nomeNo(a) + " → " + nomeNo(b);
    if (!a || !b) return;
    if (m && l.comprimento > m.limite) probs.push({ nivel: "erro", lig: l.id, texto: rot + ": " + fmtM(l.comprimento) + " passa do limite de " + fmtM(m.limite) + " " + m.artigo + " " + m.tipo + "." });
    if (m && m.fibra) [a, b].forEach(function (n) {
      // só onde há ficha: a placa receptora da Screen só recebe cabo de rede; o processador, só com saída de fibra
      // (fontes, mesas e distribuidores podem ter módulo de fibra próprio)
      if (n.tipo === "processador") {
        var p = n.proc && procs[n.proc];
        if (p && !p.fibra) probs.push({ nivel: "erro", lig: l.id, texto: rot + ": o " + p.nome + " não tem saída de fibra; ponha um conversor no meio." });
        return;
      }
      if (n.tipo === "screen") probs.push({ nivel: "erro", lig: l.id, texto: rot + ": a fibra chega em " + nomeNo(n) + " sem conversor; as placas receptoras só recebem cabo de rede." });
    });
  });
  return probs;
}

// processador renomeado no projeto (anexar outro arquivo): os nós passam a apontar o id novo
export function remapearHub(hub, mapa) {
  var h = limpaHub(hub);
  if (!h) return hub;
  h.nos.forEach(function (n) { if (n.proc && mapa[n.proc]) n.proc = mapa[n.proc]; });
  return h;
}

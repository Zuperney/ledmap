// Programação do evento (Fase 5 do roadmap, F7, versão mínima). Puro: sem DOM e sem armazenamento, testado em
// testes/programacao.mjs.
//
// A grade vem do app de grade (JSON com { s, a, b, n, t, li, o }), no formato do projeto ({ palco, inicio, fim, tipo,
// atracao }) ou em CSV com cabeçalho (Palco, Início, Fim, Tipo, Atração, Load-in, Observação; separador ; , ou tab).
// Fica no projeto em "programacao". A virada de palco é o intervalo entre o fim de um bloco e o início do próximo no
// mesmo palco. Por horário, o app diz o que cada palco tem (show, DJ ou virada), as fontes que isso usa (as entradas de
// programa durante o show, as de load-in durante a virada, cadastradas nos processadores do palco, F6) e quantos
// operadores estão em ação ao mesmo tempo. A regra dos operadores é uma hipótese: VJ em palco com programação de VJ e
// operador de sistema em palco com processador.

export const MAX_ITENS = 300, VIRA_DIA = 6 * 60; // horário antes das 06:00 é da madrugada seguinte

function txt(v, n) { return typeof v === "string" ? v.trim().slice(0, n) : typeof v === "number" ? String(v) : ""; }

// "11:00", "11h", "11h30", "11.30", "9:5" não (minutos com dois dígitos); 24:00 vale como meia-noite
export function hora(v) {
  var m = /^(\d{1,2})\s*(?:[:hH.]\s*(\d{2})?)?\s*$/.exec(String(v == null ? "" : v).trim());
  if (!m) return null;
  var h = Number(m[1]), mi = m[2] ? Number(m[2]) : 0;
  if (h > 24 || mi > 59 || (h === 24 && mi)) return null;
  return (h === 24 ? "00" : (h < 10 ? "0" : "") + h) + ":" + (mi < 10 ? "0" : "") + mi;
}
function minutos(hhmm) { var p = hhmm.split(":"); return Number(p[0]) * 60 + Number(p[1]); }
export function fmtHora(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mi = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi; }

function tipoDe(v) {
  var t = String(v || "").trim().toLowerCase();
  if (/^dj/.test(t)) return "dj";
  if (/virada|troca/.test(t)) return "virada";
  if (!t || /show|banda|atra|artista|princip/.test(t)) return "show";
  return "outro";
}

export function limpaItem(x) {
  if (!x || typeof x !== "object") return null;
  var palco = txt(x.palco, 40), ini = hora(x.inicio), fim = hora(x.fim), tipo = tipoDe(x.tipo);
  if (!palco || !ini || !fim || tipo === "virada") return null;
  return { palco: palco, inicio: ini, fim: fim, tipo: tipo, atracao: txt(x.atracao, 60) || (tipo === "dj" ? "DJ" : "Sem nome"), loadin: txt(x.loadin, 80), obs: txt(x.obs, 160) };
}

export function limpaProgramacao(l) {
  var vistos = {};
  return (Array.isArray(l) ? l : []).map(limpaItem).filter(function (x) {
    if (!x) return false;
    var k = [x.palco.toLowerCase(), x.inicio, x.fim, x.atracao.toLowerCase()].join("|");
    if (vistos[k]) return false; vistos[k] = 1; return true;
  }).slice(0, MAX_ITENS);
}

// ---- ler a grade ----
function semAcento(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
var CAMPOS = {
  palco: ["palco", "stage", "s"],
  inicio: ["inicio", "comeca", "comeco", "start", "a", "de", "hora inicio", "horario inicio"],
  fim: ["fim", "termina", "termino", "end", "b", "ate", "hora fim", "horario fim"],
  horario: ["horario", "hora", "horarios"],
  tipo: ["tipo", "type", "t"],
  atracao: ["atracao", "artista", "nome", "show", "banda", "n"],
  loadin: ["load in", "loadin", "li"],
  obs: ["observacao", "observacoes", "obs", "o", "nota", "notas"]
};
function campoDe(chave) {
  var k = semAcento(chave);
  return Object.keys(CAMPOS).filter(function (c) { return CAMPOS[c].indexOf(k) >= 0; })[0] || null;
}
// "11:00–12:00", "11:00 - 12:00", "11h às 12h"
function faixaHorario(v) {
  var p = String(v || "").split(/\s*[–—-]\s*|\s+(?:a|às|as|ate|até)\s+/i).filter(Boolean);
  return p.length === 2 ? [hora(p[0]), hora(p[1])] : [null, null];
}
function normalizar(o) {
  var r = {};
  Object.keys(o).forEach(function (k) { var c = campoDe(k); if (c && r[c] === undefined) r[c] = o[k]; });
  if (r.horario && (!r.inicio || !r.fim)) { var f = faixaHorario(r.horario); r.inicio = r.inicio || f[0]; r.fim = r.fim || f[1]; }
  return r;
}

function linhasCsv(texto) {
  var sep = [";", "\t", ","].map(function (s) { return [s, (texto.split(/\r?\n/)[0].match(new RegExp(s === "\t" ? "\t" : "\\" + s, "g")) || []).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0];
  var linhas = [], campo = "", linha = [], aspas = false;
  for (var i = 0; i < texto.length; i++) {
    var c = texto[i];
    if (aspas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c; continue; }
    if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && texto[i + 1] === "\n") i++; linha.push(campo); campo = ""; if (linha.some(function (x) { return x.trim(); })) linhas.push(linha); linha = []; }
    else campo += c;
  }
  linha.push(campo); if (linha.some(function (x) { return x.trim(); })) linhas.push(linha);
  return linhas;
}

// texto (JSON ou CSV) → { itens, avisos: [texto] }
export function lerGrade(texto) {
  texto = String(texto || "").replace(/^﻿/, "").trim();
  var brutos = [], avisos = [];
  if (!texto) return { itens: [], avisos: ["Nada para ler."] };
  if (/^[[{]/.test(texto)) {
    var o;
    try { o = JSON.parse(texto); } catch (e) { return { itens: [], avisos: ["O JSON não abriu: " + e.message] }; }
    var l = Array.isArray(o) ? o : o && Array.isArray(o.programacao) ? o.programacao : o && o.evento && Array.isArray(o.evento.programacao) ? o.evento.programacao : null;
    if (!l) return { itens: [], avisos: ["O JSON não traz uma lista de horários (esperava uma lista ou { programacao: [...] })."] };
    brutos = l.map(function (x) { return x && typeof x === "object" ? normalizar(x) : null; });
  } else {
    var ls = linhasCsv(texto), cab = (ls.shift() || []).map(campoDe);
    if (cab.indexOf("palco") < 0 || (cab.indexOf("inicio") < 0 && cab.indexOf("horario") < 0)) return { itens: [], avisos: ["O CSV precisa de cabeçalho com Palco e Início (ou Horário), além de Fim e Atração."] };
    brutos = ls.map(function (cols) { var r = {}; cab.forEach(function (c, i) { if (c && r[c] === undefined) r[c] = cols[i]; }); if (r.horario && (!r.inicio || !r.fim)) { var f = faixaHorario(r.horario); r.inicio = r.inicio || f[0]; r.fim = r.fim || f[1]; } return r; });
  }
  var viradas = brutos.filter(function (x) { return x && tipoDe(x.tipo) === "virada"; }).length;
  var itens = limpaProgramacao(brutos), fora = brutos.length - viradas - itens.length;
  if (viradas) avisos.push(viradas + (viradas === 1 ? " linha de virada ignorada" : " linhas de virada ignoradas") + ": o app calcula as viradas pelos horários.");
  if (fora > 0) avisos.push(fora + (fora === 1 ? " linha sem palco, horário válido ou repetida ficou de fora." : " linhas sem palco, horário válido ou repetidas ficaram de fora."));
  if (brutos.length > MAX_ITENS) avisos.push("Só os primeiros " + MAX_ITENS + " horários entram.");
  return { itens: itens, avisos: avisos };
}

// ---- linha do tempo ----
// minutos corridos: o que começa antes das 06:00 (numa grade que tem horário depois disso) é da madrugada seguinte, e o
// fim antes do início passa da meia-noite
export function linhaDoTempo(itens) {
  itens = limpaProgramacao(itens);
  var algumDia = itens.some(function (x) { return minutos(x.inicio) >= VIRA_DIA; });
  return itens.map(function (x) {
    var sm = minutos(x.inicio), em = minutos(x.fim);
    if (algumDia && sm < VIRA_DIA) sm += 1440;
    if (algumDia && em < VIRA_DIA) em += 1440;
    if (em <= sm) em += 1440;
    return Object.assign({}, x, { sm: sm, em: em });
  }).sort(function (a, b) { return a.palco.toLowerCase().localeCompare(b.palco.toLowerCase()) || a.sm - b.sm; });
}

export function palcosDaGrade(itens) {
  var vistos = {}, out = [];
  linhaDoTempo(itens).slice().sort(function (a, b) { return a.sm - b.sm; }).forEach(function (x) { var k = x.palco.toLowerCase(); if (!vistos[k]) { vistos[k] = 1; out.push(x.palco); } });
  return out;
}

export function viradas(itens) {
  var t = linhaDoTempo(itens), out = [];
  palcosDaGrade(itens).forEach(function (p) {
    var l = t.filter(function (x) { return x.palco.toLowerCase() === p.toLowerCase(); });
    for (var i = 0; i < l.length - 1; i++) {
      var gap = l[i + 1].sm - l[i].em;
      if (gap > 0) out.push({ palco: p, sm: l[i].em, em: l[i + 1].sm, min: gap, proxima: l[i + 1].atracao, inicio: fmtHora(l[i].em), fim: fmtHora(l[i + 1].sm) });
    }
  });
  return out;
}

// sobreposição no mesmo palco (dois blocos ao mesmo tempo): costuma ser erro de digitação na grade
export function conflitos(itens) {
  var t = linhaDoTempo(itens), out = [];
  for (var i = 0; i < t.length; i++) for (var j = i + 1; j < t.length; j++) {
    var a = t[i], b = t[j];
    if (a.palco.toLowerCase() === b.palco.toLowerCase() && a.sm < b.em && b.sm < a.em) out.push({ palco: a.palco, a: a.atracao, b: b.atracao, inicio: fmtHora(Math.max(a.sm, b.sm)) });
  }
  return out;
}

// info = { nomeDoPalco (minúsculo): { vj, sistema, programa: [rótulos], loadin: [rótulos] } }; palco fora de info não
// está no projeto
// Devolve { palcos, faixas: [{ sm, em, inicio, fim, celulas: [{ palco, estado, atracao, fontes, faltaFonte, operadores }], operadores }], pico }
export function porHorario(itens, info) {
  info = info || {};
  var t = linhaDoTempo(itens), vs = viradas(itens), palcos = palcosDaGrade(itens), marcas = {};
  t.forEach(function (x) { marcas[x.sm] = 1; marcas[x.em] = 1; });
  var ts = Object.keys(marcas).map(Number).sort(function (a, b) { return a - b; }), faixas = [];
  for (var i = 0; i < ts.length - 1; i++) {
    var a = ts[i], b = ts[i + 1], tot = 0, algo = false;
    var cel = palcos.map(function (p) {
      var k = p.toLowerCase(), noProj = !info[k], inf = info[k] || {}, bloco = t.filter(function (x) { return x.palco.toLowerCase() === k && x.sm <= a && x.em >= b; })[0];
      var vir = bloco ? null : vs.filter(function (v) { return v.palco.toLowerCase() === k && v.sm <= a && v.em >= b; })[0];
      if (!bloco && !vir) return { palco: p, estado: null, atracao: "", fontes: [], faltaFonte: false, operadores: [], noProjeto: noProj };
      algo = true;
      var estado = bloco ? bloco.tipo : "virada", papel = bloco ? "programa" : "loadin", fs = (inf[papel] || []).slice();
      var ops = [];
      if (inf.vj) ops.push(bloco ? "VJ" : "VJ (load-in)");
      if (inf.sistema) ops.push("sistema");
      tot += ops.length;
      return { palco: p, estado: estado, atracao: bloco ? bloco.atracao : vir.proxima, fontes: fs, faltaFonte: !noProj && !!inf.vj && !fs.length, operadores: ops, noProjeto: noProj };
    });
    if (!algo) continue;
    var ult = faixas[faixas.length - 1], chave = JSON.stringify(cel);
    if (ult && ult.em === a && ult.chave === chave) { ult.em = b; ult.fim = fmtHora(b); continue; }
    faixas.push({ sm: a, em: b, inicio: fmtHora(a), fim: fmtHora(b), celulas: cel, operadores: tot, chave: chave });
  }
  faixas.forEach(function (f) { delete f.chave; });
  var pico = faixas.reduce(function (m, f) { return f.operadores > m.n ? { n: f.operadores, inicio: f.inicio, fim: f.fim } : m; }, { n: 0, inicio: "", fim: "" });
  // até quando o pico vai sem parar (faixas seguidas, sem buraco no horário, todas no máximo)
  var ip = faixas.map(function (f, i) { return f.operadores === pico.n && pico.n ? i : -1; }).filter(function (i) { return i >= 0; });
  pico.continuo = ip.length > 0 && ip.every(function (i, j) { return !j || (i === ip[j - 1] + 1 && faixas[ip[j - 1]].em === faixas[i].sm); });
  pico.ate = ip.length ? faixas[ip[ip.length - 1]].fim : "";
  return { palcos: palcos, faixas: faixas, pico: pico };
}

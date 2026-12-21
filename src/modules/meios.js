// Meio físico da cadeia de sinal (Fase 4 do roadmap, F3). Puro: sem DOM e sem armazenamento, testado em testes/meios.mjs.
//
// Um trecho é um lance de cabo entre dois pontos da cadeia: { de, para, meio, comprimento (m), conversor }. Por enquanto
// o app usa o trecho do processador até o LED de cada Screen (de: "proc", para: id da Screen); as entradas (F6) usam o
// mesmo formato. Os limites vêm das fichas da NovaStar (versão em "fonte"), lidas em 03/12/2026; nada de memória.
//
// Fibra precisa de conversor (CVT) junto do LED: as placas receptoras só têm porta de rede. Do lado do processador, a
// fibra sai pelas portas OPT dele (VX, cartões H com fibra); sem OPT (H_20xRJ45), vai outro conversor ao lado do processador.

export const MEIOS = [
  {
    id: "cat6", nome: "Cabo de rede (Cat5e/Cat6)", curto: "Cat6", tipo: "cabo de rede", artigo: "do", limite: 100, fibra: false,
    fonte: "Gigabit Ethernet (1000BASE-T): 100 m por lance; a NovaStar dá os mesmos 100 m para Cat5e e Cat6 na ficha do H9 V1.12.0"
  },
  {
    id: "sm", nome: "Fibra monomodo (OS1/OS2)", curto: "Fibra SM", tipo: "fibra monomodo", artigo: "da", limite: 10000, fibra: true,
    fonte: "NovaStar CVT10 Pro V1.0.0, VX600 V1.7.1 e VX2000 Pro V1.0.3: módulo monomodo de duas fibras até 10 km"
  },
  {
    id: "mm", nome: "Fibra multimodo (OM3/OM4)", curto: "Fibra MM", tipo: "fibra multimodo", artigo: "da", limite: 300, fibra: true,
    fonte: "NovaStar CVT10 Pro V1.0.0, VX600 V1.7.1 e VX2000 Pro V1.0.3: módulo multimodo de duas fibras até 300 m"
  }
];

// Conversores de fibra (ficha CVT10 Pro V1.0.0): 2 OPT (OPT 1 principal, OPT 2 backup) e 10 portas de rede. Fibra entrando
// e rede saindo: com aparelho de 8 ou 16 portas só as 8 primeiras funcionam; com 10 ou 20, as 10. Rede entrando: as 10.
export const CONVERSORES = [
  { id: "cvt10pro-s", nome: "CVT10 Pro-S", meio: "sm", portas: 10, fonte: "NovaStar CVT10 Pro Fiber Converter Specifications V1.0.0" },
  { id: "cvt10pro-m", nome: "CVT10 Pro-M", meio: "mm", portas: 10, fonte: "NovaStar CVT10 Pro Fiber Converter Specifications V1.0.0" }
];

export const MEIO_PADRAO = "cat6";

export function meioPorId(id) { return MEIOS.filter(function (m) { return m.id === id; })[0] || null; }
export function conversorPorId(id) { return CONVERSORES.filter(function (c) { return c.id === id; })[0] || null; }

var ID_PONTO = /^[A-Za-z][\w:-]{0,23}$/;

export function limpaTrecho(t) {
  if (!t || typeof t !== "object") return null;
  if (typeof t.de !== "string" || !ID_PONTO.test(t.de) || typeof t.para !== "string" || !ID_PONTO.test(t.para)) return null;
  var m = meioPorId(t.meio) ? t.meio : MEIO_PADRAO, n = Number(t.comprimento);
  var o = { de: t.de, para: t.para, meio: m, comprimento: t.comprimento !== null && t.comprimento !== "" && isFinite(n) && n > 0 && n <= 100000 ? Math.round(n * 10) / 10 : null, conversor: "" };
  if (meioPorId(m).fibra && conversorPorId(t.conversor)) o.conversor = t.conversor;
  return o;
}

// um trecho por par de/para (o último ganha)
export function limpaTrechos(l) {
  var porPar = {}, ordem = [];
  (Array.isArray(l) ? l : []).forEach(function (t) {
    var c = limpaTrecho(t);
    if (!c) return;
    var k = c.de + ">" + c.para;
    if (!porPar[k]) ordem.push(k);
    porPar[k] = c;
  });
  return ordem.map(function (k) { return porPar[k]; });
}

// Saída de fibra do processador resolvido (processadores.js resolver). null = sem processador escolhido.
// porConversor: quantas portas de rede cada OPT leva até um conversor no LED.
export function saidaFibra(r) {
  if (!r) return null;
  if (r.modelo && r.modelo.grupo === "vx") return { tem: true, soFibra: false, porConversor: 10 };
  var c = r.cartao;
  if (!c) return null;
  if (!c.opt) return { tem: false, soFibra: false, porConversor: 10 };
  return { tem: true, soFibra: !c.rj45, porConversor: 8 }; // H_16xRJ45+2xfiber e H_4xfiber: 8 portas por OPT
}

function fmtM(m) { return m >= 1000 && m % 1000 === 0 ? (m / 1000) + " km" : String(m).replace(".", ",") + " m"; }

// Avalia um trecho do processador até o LED. ctx = { usadas: portas da Screen, backup: portas de backup (têm fibra e
// conversores próprios, não dividem os do principal), fibra: saidaFibra(proc), proc: nome }.
// Devolve { meio, limite, conversor, noLed, noProc, problemas: [{ nivel, texto }] }; noProc null = sem como saber.
export function avaliarTrecho(t, ctx) {
  t = limpaTrecho(t) || { meio: MEIO_PADRAO, comprimento: null, conversor: "" };
  ctx = ctx || {};
  var m = meioPorId(t.meio), cv = conversorPorId(t.conversor), f = ctx.fibra, usadas = Math.max(0, Number(ctx.usadas) || 0), probs = [];
  var r = { meio: m, limite: m.limite, conversor: cv, noLed: 0, noProc: 0, problemas: probs };
  if (t.comprimento !== null && t.comprimento > m.limite) {
    probs.push({ nivel: "erro", texto: fmtM(t.comprimento) + " passa do limite de " + fmtM(m.limite) + " " + m.artigo + " " + m.tipo + (m.id === "cat6" ? ". Use fibra com conversor." : m.id === "mm" ? ". Use fibra monomodo (até 10 km)." : ".") });
  }
  if (f && f.soFibra && !m.fibra) probs.push({ nivel: "erro", texto: (ctx.proc || "O processador") + " só tem saída de fibra: o trecho precisa ser de fibra, com conversor no LED." });
  if (m.fibra) {
    if (!cv) probs.push({ nivel: "erro", texto: "Fibra sem conversor junto do LED: as placas receptoras só recebem cabo de rede." });
    else if (cv.meio !== m.id) probs.push({ nivel: "erro", texto: cv.nome + " é de " + meioPorId(cv.meio).tipo + " e o trecho é de " + m.tipo + "." });
    var porta = f ? f.porConversor : 10, bk = Math.max(0, Number(ctx.backup) || 0);
    r.noLed = Math.max(1, Math.ceil(usadas / porta)) + (bk ? Math.ceil(bk / porta) : 0);
    r.noProc = f ? (f.tem ? 0 : Math.max(1, Math.ceil(usadas / 10)) + (bk ? Math.ceil(bk / 10) : 0)) : null;
  }
  return r;
}

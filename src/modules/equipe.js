// Estimativa de equipe (Fase 5 do roadmap, F8), como hipótese editável. Puro: sem DOM e sem armazenamento, testado em
// testes/materiais.mjs.
//
// Cada função tem uma regra simples, tirada do palco aberto; o usuário troca a quantidade de qualquer uma (ajuste) e
// acrescenta funções que o app não conhece. As regras são hipóteses para conversar com a produção, não norma:
// - montagem: gabinetes ÷ gabinetes por técnico (parâmetro, padrão 50), no mínimo 1;
// - sistema: 1 por palco com processador (quem opera os processadores e o mapeamento);
// - mídia: 1 quando o palco tem programação de VJ;
// - sinal: 1 quando há fibra em algum trecho (lançar e testar fibra e conversores);
// - elétrica: 1 por palco com gerador.

export const FUNCOES = [
  { id: "montagem", nome: "Técnicos de montagem de LED" },
  { id: "sistema", nome: "Operador de sistema (processadores)" },
  { id: "midia", nome: "VJ / operador de mídia" },
  { id: "sinal", nome: "Técnico de sinal (cabos e fibra)" },
  { id: "eletrica", nome: "Eletricista" }
];
export const GAB_POR_TECNICO = 50, MAX_EXTRAS = 12;

function inteiro(v, lo, hi) { var n = Math.round(Number(v)); return v !== null && v !== "" && v !== undefined && isFinite(n) && n >= lo && n <= hi ? n : null; }

export function limpaEquipeCfg(c) {
  c = c && typeof c === "object" ? c : {};
  var aj = {}, a = c.ajustes && typeof c.ajustes === "object" ? c.ajustes : {};
  FUNCOES.forEach(function (f) { var n = inteiro(a[f.id], 0, 999); if (n !== null) aj[f.id] = n; });
  var extras = (Array.isArray(c.extras) ? c.extras : []).map(function (e) {
    if (!e || typeof e.nome !== "string" || !e.nome.trim()) return null;
    return { nome: e.nome.trim().slice(0, 40), n: inteiro(e.n, 0, 999) || 0 };
  }).filter(Boolean).slice(0, MAX_EXTRAS);
  return { gabPorTecnico: inteiro(c.gabPorTecnico, 1, 10000) || GAB_POR_TECNICO, ajustes: aj, extras: extras };
}

// d = { gabinetes, processadores (em uso no palco), vj, fibra, gerador }
export function estimarEquipe(d, cfg) {
  d = d || {}; cfg = limpaEquipeCfg(cfg);
  var sug = {
    montagem: d.gabinetes > 0 ? Math.max(1, Math.ceil(d.gabinetes / cfg.gabPorTecnico)) : 0,
    sistema: d.processadores > 0 ? 1 : 0,
    midia: d.vj ? 1 : 0,
    sinal: d.fibra ? 1 : 0,
    eletrica: d.gerador ? 1 : 0
  };
  var regra = {
    montagem: (d.gabinetes || 0) + " gabinetes ÷ " + cfg.gabPorTecnico + " por técnico",
    sistema: d.processadores ? d.processadores + (d.processadores === 1 ? " processador no palco" : " processadores no palco") : "sem processador escolhido",
    midia: d.vj ? "palco com programação de VJ" : "sem programação de VJ",
    sinal: d.fibra ? "há fibra em algum trecho" : "sem fibra",
    eletrica: d.gerador ? "palco com gerador" : "sem gerador"
  };
  var linhas = FUNCOES.map(function (f) {
    var aj = cfg.ajustes[f.id];
    return { id: f.id, nome: f.nome, regra: regra[f.id], sugerido: sug[f.id], qtd: aj === undefined ? sug[f.id] : aj, ajustado: aj !== undefined };
  }).concat(cfg.extras.map(function (e, i) { return { id: "x" + i, nome: e.nome, regra: "acrescentada", sugerido: null, qtd: e.n, ajustado: true, extra: true }; }));
  return { linhas: linhas, total: linhas.reduce(function (a, l) { return a + l.qtd; }, 0) };
}

// Cenários lado a lado (Fase 5 do roadmap, F8): produtora × locadora, VX × série H, cabo × fibra. Puro: sem DOM e sem
// armazenamento, testado em testes/materiais.mjs.
//
// Um cenário é um retrato do palco aberto, guardado no projeto (topo do v3, "cenarios"): o resumo (gabinetes, pixels,
// portas, processadores, conversores, potência, gerador, equipe, checagem) e a lista de materiais com reserva. Para
// comparar propostas, duplique o palco, mude o que a outra proposta muda e guarde cada um como cenário; o Caderno põe
// os cenários lado a lado com o palco aberto e marca o que difere da primeira coluna.

export const MAX_CENARIOS = 12, MAX_ITENS = 120;

export const LINHAS_RESUMO = [
  { id: "gabinetes", nome: "Gabinetes" },
  { id: "pixels", nome: "Pixels" },
  { id: "portas", nome: "Portas (com backup)" },
  { id: "processadores", nome: "Processadores" },
  { id: "conversores", nome: "Conversores de fibra" },
  { id: "kva", nome: "Potência de pico (kVA)" },
  { id: "gerador", nome: "Gerador (kVA)" },
  { id: "pessoas", nome: "Equipe (pessoas)" },
  { id: "checagem", nome: "Checagem (erros · alertas)" }
];

function num(v) { var n = Number(v); return isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : 0; }
function txt(v, n) { return typeof v === "string" ? v.trim().slice(0, n) : ""; }

export function limpaCenario(c) {
  if (!c || typeof c !== "object" || typeof c.id !== "string" || !/^c\d{1,4}$/.test(c.id)) return null;
  var r = c.resumo && typeof c.resumo === "object" ? c.resumo : {};
  return {
    id: c.id,
    nome: txt(c.nome, 40) || "Cenário " + c.id.slice(1),
    palco: txt(c.palco, 40),
    data: /^\d{4}-\d{2}-\d{2}$/.test(c.data) ? c.data : "",
    resumo: {
      gabinetes: num(r.gabinetes), pixels: num(r.pixels), portas: num(r.portas), processadores: txt(r.processadores, 120),
      conversores: num(r.conversores), kva: num(r.kva), gerador: num(r.gerador), pessoas: num(r.pessoas), erros: num(r.erros), alertas: num(r.alertas)
    },
    materiais: (Array.isArray(c.materiais) ? c.materiais : []).map(function (m) {
      return m && typeof m.item === "string" ? { cat: txt(m.cat, 20), item: txt(m.item, 80), total: num(m.total) } : null;
    }).filter(Boolean).slice(0, MAX_ITENS)
  };
}

export function limpaCenarios(l) {
  var vistos = {};
  return (Array.isArray(l) ? l : []).map(limpaCenario).filter(function (c) { if (!c || vistos[c.id]) return false; vistos[c.id] = 1; return true; }).slice(0, MAX_CENARIOS);
}

export function proximoIdCenario(l) {
  return "c" + ((l || []).reduce(function (a, c) { return Math.max(a, parseInt(String(c.id).slice(1), 10) || 0); }, 0) + 1);
}

// retrato a partir do que o Caderno calcula. d = { nome, palco, data, gabinetes, pixels, portas, processadores (texto),
// kva, gerador, pessoas, erros, alertas, materiais: lista de listaDeMateriais }
export function montarCenario(id, d) {
  var mats = (d.materiais || []).map(function (l) { return { cat: l.cat, item: l.item, total: l.total }; });
  return limpaCenario({
    id: id, nome: d.nome, palco: d.palco, data: d.data,
    resumo: {
      gabinetes: d.gabinetes, pixels: d.pixels, portas: d.portas, processadores: d.processadores,
      conversores: mats.filter(function (m) { return m.cat === "conversor"; }).reduce(function (a, m) { return a + m.total; }, 0),
      kva: d.kva, gerador: d.gerador, pessoas: d.pessoas, erros: d.erros, alertas: d.alertas
    },
    materiais: mats
  });
}

function valorResumo(c, id) {
  var r = c.resumo;
  if (id === "checagem") return r.erros + " · " + r.alertas;
  if (id === "processadores") return r.processadores || "—";
  return r[id];
}

// Tabela de comparação. lista = cenários (o primeiro é a referência). Devolve { colunas: [{ nome, palco, data }],
// linhas: [{ grupo ("resumo" ou "materiais"), rotulo, valores, difere: [bool por coluna] }] }.
export function compararCenarios(lista) {
  lista = lista || [];
  var linhas = [];
  function linha(grupo, rotulo, valores) {
    var ref = String(valores[0]);
    linhas.push({ grupo: grupo, rotulo: rotulo, valores: valores, difere: valores.map(function (v, i) { return i > 0 && String(v) !== ref; }) });
  }
  LINHAS_RESUMO.forEach(function (l) { linha("resumo", l.nome, lista.map(function (c) { return valorResumo(c, l.id); })); });
  var chaves = [], rot = {};
  lista.forEach(function (c) { c.materiais.forEach(function (m) { var k = m.cat + "|" + m.item; if (!rot[k]) { rot[k] = m.item; chaves.push(k); } }); });
  chaves.forEach(function (k) {
    linha("materiais", rot[k], lista.map(function (c) { var m = c.materiais.filter(function (x) { return x.cat + "|" + x.item === k; })[0]; return m ? m.total : "—"; }));
  });
  return { colunas: lista.map(function (c) { return { nome: c.nome, palco: c.palco, data: c.data }; }), linhas: linhas };
}

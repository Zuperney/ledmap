// Montador de preset do mapa de gabinetes (Composição e Vista 3D): um preset é um fundo, um texto e camadas liga/desliga.
// Só dados, sem DOM: o desenho fica em composicao.js. Testado em testes/preset-mapa.mjs.
export var FUNDOS = [["painel", "Uma cor por painel"], ["gabinete", "Arco-íris por gabinete"], ["alinhamento", "Xadrez vermelho e azul"], ["cabos", "Cabos"], ["preto", "Preto"], ["branco", "Branco"]];
export var TEXTOS = [["", "Sem texto"], ["nome", "Nome"], ["medidas", "Nome e medidas"]];
export var LIGAS = [["grade", "Grade dos gabinetes"], ["numeros", "Números"], ["geometria", "Círculos e diagonais"], ["barras", "Barras de cor"]];

// aparência do mapa (menu Estilo): vale para qualquer preset. caboEsp multiplica a espessura padrão do caminho
// tamanhos são fatores sobre o padrão (1), em sliders: [mínimo, máximo]
export var FAIXAS = { caboEsp: [0.25, 4], numTam: [0.5, 3], nomeTam: [0.3, 3], etqTam: [0.5, 2.5] };
export function limpaEstilo(e) {
  e = e && typeof e === "object" ? e : {};
  var cor = function (v, padrao) { return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : padrao || "#ffffff"; };
  var tam = function (chave) { var v = parseFloat(e[chave]), f = FAIXAS[chave]; return isFinite(v) ? Math.min(f[1], Math.max(f[0], v)) : 1; };
  return { caboCor: cor(e.caboCor), caboEsp: tam("caboEsp"), numCor: cor(e.numCor), numTam: tam("numTam"), nomeCor: cor(e.nomeCor), nomeTam: tam("nomeTam"), etqCor: cor(e.etqCor, "#0b0d10"), etqTam: tam("etqTam") };
}

function tem(lista, v) { return lista.some(function (o) { return o[0] === v; }); }

export function limpaCamadas(c) {
  c = c && typeof c === "object" ? c : {};
  var out = { fundo: tem(FUNDOS, c.fundo) ? c.fundo : "painel", texto: tem(TEXTOS, c.texto) ? c.texto : "" };
  LIGAS.forEach(function (l) { out[l[0]] = c[l[0]] === true; });
  return out;
}

export var PRONTOS = {
  mapa: ["Mapa de gabinetes", { fundo: "painel", texto: "medidas", grade: true, numeros: true }],
  cores: ["Cor por painel", { fundo: "painel", texto: "nome", grade: true }],
  alinhamento: ["Alinhamento", { fundo: "alinhamento", grade: true, geometria: true }],
  cabos: ["Mapa de cabos (sinal)", { fundo: "cabos", grade: true, numeros: true }],
  barras: ["Barras de cor", { fundo: "preto", barras: true }],
  branco: ["Branco sólido", { fundo: "branco" }]
};

// presets salvos pelo usuário: [{ nome, c }]
export function limpaMeus(lista) {
  var por = {};
  (Array.isArray(lista) ? lista : []).forEach(function (p) {
    var nome = p && typeof p.nome === "string" ? p.nome.trim().slice(0, 40) : "";
    if (nome) por[nome] = { nome: nome, c: limpaCamadas(p.c) };
  });
  return Object.keys(por).map(function (n) { return por[n]; });
}

// [chave, nome]: os prontos e depois os meus ("meu:<nome>")
export function listaPresets(meus) {
  return Object.keys(PRONTOS).map(function (k) { return [k, PRONTOS[k][0]]; }).concat((meus || []).map(function (p) { return ["meu:" + p.nome, p.nome]; }));
}

export function camadasDe(chave, meus) {
  if (PRONTOS.hasOwnProperty(chave)) return limpaCamadas(PRONTOS[chave][1]);
  var p = (meus || []).filter(function (m) { return "meu:" + m.nome === chave; })[0];
  return p ? limpaCamadas(p.c) : null;
}

// qual preset tem estas camadas ("" = personalizado); "atual" tem preferência quando dois são iguais
export function chaveDe(camadas, atual, meus) {
  var alvo = JSON.stringify(limpaCamadas(camadas));
  var igual = function (k) { var c = camadasDe(k, meus); return !!c && JSON.stringify(c) === alvo; };
  if (igual(atual)) return atual;
  return listaPresets(meus).map(function (p) { return p[0]; }).filter(igual)[0] || "";
}

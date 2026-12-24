// PDF por folhas e por público (Fase 5 do roadmap). Puro: sem DOM e sem armazenamento, testado em testes/folhas.mjs.
//
// O Caderno é feito de folhas; cada folha começa numa página nova na impressão. O usuário escolhe quais folhas saem e em
// que ordem, ou parte de uma seleção pronta por público (equipe de montagem, cliente, engenheiro de vídeo). A planta
// sai em escala (1:50 a 1:200) no papel escolhido (A4 ou A3, retrato ou paisagem); "automática" usa a maior escala da
// lista que cabe e, se nenhuma cabe, ajusta à folha. O checklist antes de energizar é montado com os números do palco.

export const FOLHAS = [
  { id: "capa", nome: "Capa (projeto e resumo)" },
  { id: "checagem", nome: "Checagem pré-show" },
  { id: "planta", nome: "Planta da frente, em escala" },
  { id: "verso", nome: "Planta de trás, em escala" },
  { id: "cargas", nome: "Cargas e dimensões" },
  { id: "gabinetes", nome: "Gabinetes" },
  { id: "screens", nome: "Screens" },
  { id: "processadores", nome: "Processadores" },
  { id: "entradas", nome: "Entradas de vídeo" },
  { id: "cadeia", nome: "Cadeia de sinal" },
  { id: "msinal", nome: "Mapa de sinal" },
  { id: "menergia", nome: "Mapa de energia" },
  { id: "hub", nome: "Hub do fluxo" },
  { id: "materiais", nome: "Lista de materiais" },
  { id: "cabos", nome: "Lista de cabos" },
  { id: "checklist", nome: "Checklist antes de energizar" },
  { id: "programacao", nome: "Programação do evento" },
  { id: "equipe", nome: "Equipe (hipótese)" },
  { id: "cenarios", nome: "Cenários" },
  { id: "portas", nome: "Portas" },
  { id: "criterios", nome: "Critérios de cálculo" },
  { id: "glossario", nome: "Glossário" }
];

// versões do caderno por competência: as folhas que saem, nesta ordem; as outras ficam no fim, desligadas
export const PUBLICOS = [
  { id: "tudo", nome: "Geral", folhas: FOLHAS.map(function (f) { return f.id; }) },
  { id: "estrutural", nome: "Estrutural", folhas: ["capa", "planta", "verso", "cargas", "gabinetes"] },
  { id: "energia", nome: "Energia", folhas: ["capa", "checagem", "menergia", "cabos", "materiais", "checklist", "criterios"] },
  { id: "video", nome: "Vídeo", folhas: ["capa", "checagem", "screens", "processadores", "entradas", "cadeia", "msinal", "hub", "portas", "cabos", "checklist", "programacao"] },
  { id: "estoque", nome: "Estoque", folhas: ["capa", "materiais", "cabos", "gabinetes"] },
  { id: "montagem", nome: "Montagem", folhas: ["capa", "checagem", "planta", "verso", "cargas", "msinal", "menergia", "cabos", "portas", "checklist", "equipe", "programacao"] }
];
// energia e vídeo levam só o que é da sua área nas listas e conferências ("" = tudo)
export function areaDoPublico(id) { return id === "energia" ? "energia" : id === "video" ? "video" : ""; }

export const PAPEIS = { A4: [210, 297], A3: [297, 420] }; // mm, retrato
export const ESCALAS = [50, 75, 100, 150, 200];
export const MARGEM_MM = 12;   // a margem da página (@page)
export const CARIMBO_MM = 24;  // carimbo no pé de cada folha do relatório
export const CABECALHO_MM = 28; // título da folha e legenda: o que a planta não pode usar na altura
export const MAX_ITENS_CHECK = 20;

function idsValidos() { var o = {}; FOLHAS.forEach(function (f) { o[f.id] = 1; }); return o; }

function ordenar(ids) {
  var ok = idsValidos(), vistos = {}, out = [];
  ids.forEach(function (id) { if (ok[id] && !vistos[id]) { vistos[id] = 1; out.push({ id: id, on: true }); } });
  FOLHAS.forEach(function (f) { if (!vistos[f.id]) out.push({ id: f.id, on: false }); });
  return out;
}

export function publicoPorId(id) { return PUBLICOS.filter(function (p) { return p.id === id; })[0] || null; }
export function nomeFolha(id) { var f = FOLHAS.filter(function (x) { return x.id === id; })[0]; return f ? f.nome : id; }

// c = { publico, folhas: [{ id, on }], papel, orient, escala, checklist: [texto] }
export function limpaPdfCfg(c) {
  c = c && typeof c === "object" ? c : {};
  var ok = idsValidos(), vistos = {}, folhas = [];
  (Array.isArray(c.folhas) ? c.folhas : []).forEach(function (f) {
    if (f && ok[f.id] && !vistos[f.id]) { vistos[f.id] = 1; folhas.push({ id: f.id, on: f.on !== false }); }
  });
  var antes = c.publico === "equipe" ? "montagem" : c.publico; // nome antigo da versão
  var pub = publicoPorId(antes) ? antes : "";
  // seleção pronta segue sempre a lista do público (assim uma folha nova do app entra nela); sem lista: tudo
  if (pub || !folhas.length) { var p0 = publicoPorId(pub) || PUBLICOS[0]; folhas = ordenar(p0.folhas); pub = p0.id; }
  else FOLHAS.forEach(function (f) { if (!vistos[f.id]) folhas.push({ id: f.id, on: false }); }); // folha nova do app entra desligada
  return {
    publico: pub,
    folhas: folhas,
    papel: PAPEIS[c.papel] ? c.papel : "A4",
    orient: c.orient === "retrato" ? "retrato" : "paisagem",
    escala: ESCALAS.indexOf(Number(c.escala)) >= 0 ? Number(c.escala) : 0,
    checklist: (Array.isArray(c.checklist) ? c.checklist : []).filter(function (t) { return typeof t === "string" && t.trim(); }).map(function (t) { return t.trim().slice(0, 160); }).slice(0, MAX_ITENS_CHECK)
  };
}

export function aplicarPublico(cfg, id) {
  var p = publicoPorId(id), c = limpaPdfCfg(cfg);
  if (!p) return c;
  c.publico = p.id; c.folhas = ordenar(p.folhas);
  return c;
}

// liga, desliga ou move uma folha: a seleção deixa de ser a pronta (publico "")
export function ligarFolha(cfg, id, on) {
  var c = limpaPdfCfg(cfg);
  c.folhas = c.folhas.map(function (f) { return f.id === id ? { id: f.id, on: !!on } : f; });
  c.publico = "";
  return c;
}
export function moverFolha(cfg, id, dir) {
  var c = limpaPdfCfg(cfg), i = c.folhas.map(function (f) { return f.id; }).indexOf(id), j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= c.folhas.length) return c;
  var t = c.folhas[i]; c.folhas[i] = c.folhas[j]; c.folhas[j] = t;
  c.publico = "";
  return c;
}

export function folhasLigadas(cfg) { return limpaPdfCfg(cfg).folhas.filter(function (f) { return f.on; }).map(function (f) { return f.id; }); }

// área útil do papel (mm), sem a margem e, na altura, sem o cabeçalho da folha
export function areaUtil(papel, orient) {
  var p = PAPEIS[papel] || PAPEIS.A4, w = orient === "paisagem" ? p[1] : p[0], h = orient === "paisagem" ? p[0] : p[1];
  return { w: w - 2 * MARGEM_MM, h: h - 2 * MARGEM_MM - CABECALHO_MM, papelW: w, papelH: h };
}

// desenho de wM × hM metros: na escala dada (1:escala), quanto ocupa no papel e se cabe; extraW/extraH = margens do
// desenho em mm de papel (cotas e barra de escala), que não mudam com a escala
export function medidaNaFolha(wM, hM, escala, papel, orient, extraW, extraH) {
  var a = areaUtil(papel, orient), w = wM * 1000 / escala + (extraW || 0), h = hM * 1000 / escala + (extraH || 0);
  return { w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10, cabe: w <= a.w + 1e-6 && h <= a.h + 1e-6, area: a };
}

// escala usada: a escolhida, ou (automática) a maior da lista que cabe; nenhuma cabe = ajusta à folha.
// Devolve { escala (1:n, n pode não ser redondo quando ajusta), padrao (da lista), cabe, ajustada }.
export function escalaDaPlanta(wM, hM, cfg, extraW, extraH) {
  var c = limpaPdfCfg(cfg), ew = extraW || 0, eh = extraH || 0;
  if (c.escala) { var m = medidaNaFolha(wM, hM, c.escala, c.papel, c.orient, ew, eh); return { escala: c.escala, padrao: true, cabe: m.cabe, ajustada: false, medida: m }; }
  for (var i = 0; i < ESCALAS.length; i++) {
    var mi = medidaNaFolha(wM, hM, ESCALAS[i], c.papel, c.orient, ew, eh);
    if (mi.cabe) return { escala: ESCALAS[i], padrao: true, cabe: true, ajustada: false, medida: mi };
  }
  var a = areaUtil(c.papel, c.orient), n = Math.max(wM * 1000 / Math.max(1, a.w - ew), hM * 1000 / Math.max(1, a.h - eh));
  n = Math.ceil(n);
  return { escala: n, padrao: false, cabe: true, ajustada: true, medida: medidaNaFolha(wM, hM, n, c.papel, c.orient, ew, eh) };
}

// ---- checklist antes de energizar ----
// d = { erros, alertas, tensao (texto), pico (kVA), gerador (kVA), fases: [{ screen, fases: [{ fase, A }] }],
//   energia: [números E], sinal: [números S], fibras: [números F], conversores, backup, processadores: [nomes], genlock,
//   extras: [texto] }. Devolve [{ grupo, itens: [{ texto, pendente }] }]; pendente = o app já sabe que falta algo.
function faixa(l) { return !l.length ? "" : l.length === 1 ? l[0] : l[0] + " a " + l[l.length - 1]; }
function f1(n) { return String(Math.round(n * 10) / 10).replace(".", ","); }

export function checklistEnergizar(d) {
  d = d || {};
  var g = [];
  var pre = [];
  pre.push({ texto: d.erros ? "Checagem pré-show: resolver " + d.erros + (d.erros === 1 ? " erro" : " erros") + " antes de energizar" + (d.alertas ? " (e conferir " + d.alertas + (d.alertas === 1 ? " alerta)." : " alertas).") : ".") : "Checagem pré-show sem erros" + (d.alertas ? "; " + d.alertas + (d.alertas === 1 ? " alerta conferido." : " alertas conferidos.") : "."), pendente: !!d.erros });
  g.push({ grupo: "Antes de começar", itens: pre });
  var el = [];
  if (d.gerador > 0) el.push({ texto: "Gerador de " + f1(d.gerador) + " kVA (pico de " + f1(d.pico || 0) + " kVA + 25%) ligado e estável, sem carga.", pendente: false });
  if (d.tensao) el.push({ texto: "Rede " + d.tensao + ": tensão medida em cada fase na distro (____ V) e aterramento conferido.", pendente: false });
  (d.fases || []).forEach(function (s) {
    var fs = (s.fases || []).filter(function (f) { return f.fase && f.A > 0; });
    if (fs.length) el.push({ texto: s.screen + ": carga por fase " + fs.map(function (f) { return f.fase + " " + f1(f.A) + " A"; }).join(", ") + ".", pendente: false });
  });
  var en = d.energia || [];
  if (en.length) el.push({ texto: (en.length === 1 ? "Cabo de energia " + en[0] + " ligado" : "Cabos de energia " + faixa(en) + " ligados") + " na fase indicada na lista de cabos, distros ainda desligadas.", pendente: false });
  if (el.length) el.push({ texto: "Energizar por partes (uma linha ou uma fase por vez), para não somar a corrente de partida das fontes. Prática de montagem.", pendente: false });
  if (el.length) g.push({ grupo: "Energia", itens: el });
  var si = [];
  var sn = d.sinal || [], fb = d.fibras || [];
  if (sn.length) si.push({ texto: (sn.length === 1 ? "Cabo de sinal " + sn[0] + " etiquetado nas duas pontas e ligado" : "Cabos de sinal " + faixa(sn) + " etiquetados nas duas pontas e ligados") + " como na lista de cabos.", pendente: false });
  if (fb.length) si.push({ texto: (fb.length === 1 ? "Fibra " : "Fibras ") + faixa(fb) + " com os conectores limpos" + (d.conversores === 1 ? " e o conversor ligado" : d.conversores ? " e os " + d.conversores + " conversores ligados" : "") + " antes das placas.", pendente: false });
  if (d.backup) si.push({ texto: "Backup de porta: o cabo de volta saindo do último gabinete de cada porta.", pendente: false });
  if ((d.processadores || []).length) si.push({ texto: "Configuração da tela (mapeamento e placa receptora) carregada em " + d.processadores.join(", ") + ".", pendente: false });
  if (d.genlock) si.push({ texto: "Genlock: sync comum ligado nos processadores.", pendente: false });
  if (si.length) g.push({ grupo: "Sinal", itens: si });
  g.push({ grupo: "Ao acender", itens: [
    { texto: "Primeira imagem com brilho baixo e um test card; conferir cada porta acendendo os gabinetes na ordem da lista de portas.", pendente: false }
  ] });
  var ex = (d.extras || []).filter(function (t) { return typeof t === "string" && t.trim(); }).map(function (t) { return { texto: t.trim(), pendente: false, extra: true }; });
  if (ex.length) g.push({ grupo: "Da equipe", itens: ex });
  return g;
}

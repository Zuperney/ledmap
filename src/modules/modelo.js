// Modelo do projeto v3 (Fase 2 do roadmap). Puro: sem DOM e sem armazenamento, testado em testes/modelo.mjs.
//
// v3 = { tipo: "ledmap", versao: 3, pinV, exportadoEm, projeto, gabinetes, processadores, palcoAtivo, palcos: [palco] }
// palco = { id: "s1", nome, canvas: { w, h }, extras, telas, paineis, vistaAtual, screens, proximaScreen,
//           eletrica, composicao, cabeamento }
// O que é do evento (dados do projeto, biblioteca de gabinetes usados, processadores) fica em cima; o que é de um palco
// (painéis, canvas do processador, Screens, cabos, composição, elétrica) fica no palco. Screen aponta o processador
// por id ("processador"), quando houver. O app edita um palco por vez: palcoPlano() devolve o palco ativo no formato
// plano (o do v2), que é o que o resto do app sabe aplicar; montarV3() faz o caminho de volta.
export const VERSAO = 3;
export const CANVAS_PADRAO = { w: 6144, h: 2560 };
// "vistas" só existe em arquivos antigos (vistas de montagem de antes do giro): vai junto para a migração do app
export const CAMPOS_PALCO = ["extras", "telas", "paineis", "vistaAtual", "screens", "proximaScreen", "eletrica", "composicao", "cabeamento", "vistas"];

function inteiro(v, lo, hi) { var n = Math.round(Number(v)); return isFinite(n) && n >= lo && n <= hi ? n : null; }

// canvas do processador em px: 256 a 32768 de cada lado; fora disso, o padrão
export function limpaCanvas(c) {
  c = c && typeof c === "object" ? c : {};
  var w = inteiro(c.w, 256, 32768), h = inteiro(c.h, 256, 32768);
  return w && h ? { w: w, h: h } : { w: CANVAS_PADRAO.w, h: CANVAS_PADRAO.h };
}

function limpaId(id, i) { return typeof id === "string" && /^s\d{1,6}$/.test(id) ? id : "s" + (i + 1); }
function limpaNome(n, i) { return typeof n === "string" && n.trim() ? n.trim().slice(0, 40) : "Palco " + (i + 1); }

function limpaPalco(p, i, vistos) {
  var id = limpaId(p.id, i);
  while (vistos[id]) id = "s" + (Number(id.slice(1)) + 1);
  vistos[id] = 1;
  var out = { id: id, nome: limpaNome(p.nome, i), canvas: limpaCanvas(p.canvas) };
  CAMPOS_PALCO.forEach(function (k) { if (p[k] !== undefined) out[k] = p[k]; });
  return out;
}

function limpaProcessadores(l) {
  var vistos = {};
  return (Array.isArray(l) ? l : []).filter(function (p) {
    if (!p || typeof p !== "object" || typeof p.id !== "string" || !p.id || vistos[p.id]) return false;
    vistos[p.id] = 1;
    return true;
  });
}

// qualquer projeto do Led Map (v2 ou v3) no formato v3. Lança erro se não for projeto ou se for de versão mais nova.
// v2 vira um palco só ("Palco 1", canvas padrão de 6144 × 2560, que era o tamanho fixo do app).
export function paraV3(o) {
  if (!o || typeof o !== "object" || o.tipo !== "ledmap") throw new Error("Este arquivo não é um projeto do Led Map.");
  var v = Number(o.versao) || 2;
  if (v > VERSAO) throw new Error("Este projeto é de uma versão mais nova do Led Map (formato " + v + "). Atualize o app para abrir.");
  var topo = { tipo: "ledmap", versao: VERSAO, pinV: o.pinV, exportadoEm: o.exportadoEm, projeto: o.projeto, gabinetes: Array.isArray(o.gabinetes) ? o.gabinetes : [] };
  if (v < 3) {
    var palco = { id: "s1", nome: "Palco 1", canvas: limpaCanvas(o.canvas) };
    CAMPOS_PALCO.forEach(function (k) { if (o[k] !== undefined) palco[k] = o[k]; });
    return Object.assign(topo, { processadores: [], palcoAtivo: "s1", palcos: [palco] });
  }
  var vistos = {}, palcos = (Array.isArray(o.palcos) ? o.palcos : []).filter(function (p) { return p && typeof p === "object"; }).map(function (p, i) { return limpaPalco(p, i, vistos); });
  if (!palcos.length) throw new Error("O projeto não traz nenhum palco.");
  var ativo = palcos.some(function (p) { return p.id === o.palcoAtivo; }) ? o.palcoAtivo : palcos[0].id;
  return Object.assign(topo, { processadores: limpaProcessadores(o.processadores), palcoAtivo: ativo, palcos: palcos });
}

// palco do projeto v3 no formato plano (v2) que o app aplica; id = palco desejado (padrão: o ativo)
export function palcoPlano(o3, id) {
  var p = o3.palcos.filter(function (x) { return x.id === (id || o3.palcoAtivo); })[0] || o3.palcos[0];
  var plano = { tipo: "ledmap", versao: 2, pinV: o3.pinV, projeto: o3.projeto, gabinetes: o3.gabinetes, palco: { id: p.id, nome: p.nome }, canvas: limpaCanvas(p.canvas) };
  CAMPOS_PALCO.forEach(function (k) { if (p[k] !== undefined) plano[k] = p[k]; });
  return plano;
}

// os outros palcos (os que o app não está editando), como vieram
export function outrosPalcos(o3, id) {
  id = id || o3.palcoAtivo;
  return o3.palcos.filter(function (x) { return x.id !== id; });
}

// gabinetes usados no projeto inteiro: os do palco aberto (do app) mais os que os outros palcos trazem, sem repetir id
function juntarGabinetes(listas) {
  var vistos = {}, out = [];
  listas.forEach(function (l) { (l || []).forEach(function (g) { if (g && g.id != null && !vistos[g.id]) { vistos[g.id] = 1; out.push(g); } }); });
  return out;
}

// dos gabinetes guardados, só os que algum dos palcos traz nos painéis (um palco apagado não deixa sobra)
function gabinetesUsados(palcos, gabs) {
  var ids = {};
  palcos.forEach(function (p) { (Array.isArray(p.extras) ? p.extras : []).forEach(function (e) { if (e) ids[String(e.gabinete)] = 1; }); });
  return (gabs || []).filter(function (g) { return g && ids[String(g.id)]; });
}

// projeto v3 a partir do palco aberto (formato plano, com palco: { id, nome } e canvas) e dos outros palcos guardados.
// extra = { outros: [palco], gabinetesOutros: [gabinete], processadores: [], ordem: [id] }.
// Os palcos saem na ordem da lista "ordem" de ids, se vier; senão o aberto primeiro.
export function montarV3(plano, extra) {
  extra = extra || {};
  var info = plano.palco || {}, outros = Array.isArray(extra.outros) ? extra.outros : [];
  var atual = { id: info.id || "s1", nome: info.nome || "Palco 1", canvas: limpaCanvas(plano.canvas) };
  CAMPOS_PALCO.forEach(function (k) { if (plano[k] !== undefined) atual[k] = plano[k]; });
  var todos = [atual].concat(outros.filter(function (p) { return p && p.id !== atual.id; }));
  if (Array.isArray(extra.ordem)) {
    var pos = {};
    extra.ordem.forEach(function (id, i) { pos[id] = i; });
    todos.sort(function (a, b) { return (a.id in pos ? pos[a.id] : 1e9) - (b.id in pos ? pos[b.id] : 1e9); });
  }
  return {
    tipo: "ledmap", versao: VERSAO, pinV: plano.pinV, exportadoEm: plano.exportadoEm, projeto: plano.projeto,
    gabinetes: juntarGabinetes([plano.gabinetes, gabinetesUsados(outros, extra.gabinetesOutros)]),
    processadores: limpaProcessadores(extra.processadores),
    palcoAtivo: atual.id,
    palcos: todos
  };
}

// junta projetos (v2 ou v3) num só, cada palco com id novo e o nome dado (ou o do projeto): para montar um evento com
// vários palcos a partir de projetos separados (ex.: Prime Rock, Igloo e Arena)
export function juntarProjetos(lista) {
  var palcos = [], gabs = [], procs = [], n = 0;
  lista.forEach(function (item) {
    var o3 = paraV3(item.projeto);
    o3.palcos.forEach(function (p) {
      n++;
      palcos.push(Object.assign({}, p, { id: "s" + n, nome: item.nome || p.nome }));
    });
    gabs.push(o3.gabinetes); procs = procs.concat(o3.processadores);
  });
  if (!palcos.length) throw new Error("Nenhum palco para juntar.");
  var primeiro = paraV3(lista[0].projeto);
  return {
    tipo: "ledmap", versao: VERSAO, pinV: primeiro.pinV, projeto: primeiro.projeto, gabinetes: juntarGabinetes(gabs),
    processadores: limpaProcessadores(procs), palcoAtivo: palcos[0].id, palcos: palcos
  };
}

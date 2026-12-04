// Modelo do projeto v3 (Fase 2 do roadmap). Puro: sem DOM e sem armazenamento, testado em testes/modelo.mjs.
//
// v3 = { tipo: "ledmap", versao: 3, pinV, exportadoEm, projeto, gabinetes, processadores, palcoAtivo, palcos: [palco] }
// palco = { id: "s1", nome, canvas: { w, h }, extras, telas, paineis, vistaAtual, screens, proximaScreen,
//           eletrica, composicao, cabeamento }
// O que é do evento (dados do projeto, biblioteca de gabinetes usados, processadores) fica em cima; o que é de um palco
// (painéis, canvas do processador, Screens, cabos, composição, elétrica) fica no palco. Screen aponta o processador
// por id ("processador"), quando houver. O app edita um palco por vez: palcoPlano() devolve o palco ativo no formato
// plano (o do v2), que é o que o resto do app sabe aplicar; montarV3() faz o caminho de volta.
import { limpaProcessadores } from "./processadores.js";
import { limpaCenarios, proximoIdCenario } from "./cenarios.js";
import { limpaProgramacao } from "./programacao.js";
import { remapearHub } from "./hub.js";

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
    return Object.assign(topo, { processadores: [], cenarios: [], programacao: [], palcoAtivo: "s1", palcos: [palco] });
  }
  var vistos = {}, palcos = (Array.isArray(o.palcos) ? o.palcos : []).filter(function (p) { return p && typeof p === "object"; }).map(function (p, i) { return limpaPalco(p, i, vistos); });
  if (!palcos.length) throw new Error("O projeto não traz nenhum palco.");
  var ativo = palcos.some(function (p) { return p.id === o.palcoAtivo; }) ? o.palcoAtivo : palcos[0].id;
  return Object.assign(topo, { processadores: limpaProcessadores(o.processadores), cenarios: limpaCenarios(o.cenarios), programacao: limpaProgramacao(o.programacao), palcoAtivo: ativo, palcos: palcos });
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
// extra = { outros: [palco], gabinetesOutros: [gabinete], processadores: [], cenarios: [], programacao: [], ordem: [id] }.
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
    cenarios: limpaCenarios(extra.cenarios),
    programacao: limpaProgramacao(extra.programacao),
    palcoAtivo: atual.id,
    palcos: todos
  };
}

// ---- vários palcos (Fase 3, F1): operações sobre o projeto v3 inteiro; devolvem um projeto novo, com o palco ativo
// já escolhido, para o app aplicar (applyProject). Nada aqui toca no original. ----

function copia(o) { return JSON.parse(JSON.stringify(o)); }
function numId(id) { return parseInt(String(id).slice(1), 10) || 0; }

export function proximoIdPalco(o3) { return "s" + (o3.palcos.reduce(function (a, p) { return Math.max(a, numId(p.id)); }, 0) + 1); }

// palco sem painéis: a lista vazia de extras é o que faz o app recriar o desenho vazio (sem ela ficariam os painéis do
// palco anterior)
export function palcoVazio(id, nome) { return { id: id, nome: nome, canvas: { w: CANVAS_PADRAO.w, h: CANVAS_PADRAO.h }, extras: [], telas: [], screens: [], paineis: [] }; }

export function comPalcoAtivo(o3, id) {
  if (!o3.palcos.some(function (p) { return p.id === id; })) throw new Error("Esse palco não existe no projeto.");
  return Object.assign({}, o3, { palcoAtivo: id });
}

export function novoPalco(o3, nome) {
  var out = copia(o3), id = proximoIdPalco(out);
  out.palcos.push(palcoVazio(id, limpaNome(nome, out.palcos.length)));
  out.palcoAtivo = id;
  return out;
}

export function duplicarPalco(o3, id) {
  var out = copia(o3), p = out.palcos.filter(function (x) { return x.id === id; })[0];
  if (!p) throw new Error("Esse palco não existe no projeto.");
  var novo = Object.assign(copia(p), { id: proximoIdPalco(out), nome: (p.nome + " (cópia)").slice(0, 40) });
  out.palcos.splice(out.palcos.indexOf(p) + 1, 0, novo);
  out.palcoAtivo = novo.id;
  return out;
}

// tira um palco; o ativo passa a ser o vizinho (o de antes, ou o primeiro). Gabinetes e processadores ficam: a limpeza
// dos gabinetes acontece ao montar (gabinetesUsados) e um processador sem Screen continua na lista do projeto.
export function excluirPalco(o3, id) {
  if (o3.palcos.length < 2) throw new Error("O projeto precisa de pelo menos um palco.");
  var out = copia(o3), i = out.palcos.findIndex(function (x) { return x.id === id; });
  if (i < 0) throw new Error("Esse palco não existe no projeto.");
  out.palcos.splice(i, 1);
  if (out.palcoAtivo === id) out.palcoAtivo = out.palcos[Math.max(0, i - 1)].id;
  return out;
}

// traz os palcos de outro projeto (v2 ou v3) para este: ids novos para os palcos, gabinetes juntados sem repetir id e
// processadores com id novo quando o id já existe aqui (as Screens dos palcos trazidos passam a apontar o id novo).
// Devolve { projeto, novos: [ids dos palcos trazidos] }; o primeiro trazido fica ativo.
export function anexarProjeto(o3, outro, nome) {
  var out = copia(o3), de = paraV3(copia(outro)), mapa = {}, nProc = out.processadores.reduce(function (a, p) { return Math.max(a, numId(p.id)); }, 0);
  var ids = {};
  out.processadores.forEach(function (p) { ids[p.id] = 1; });
  de.processadores.forEach(function (p) {
    var id = p.id;
    if (ids[id]) { nProc++; while (ids["p" + nProc]) nProc++; id = "p" + nProc; }
    else nProc = Math.max(nProc, numId(id));
    ids[id] = 1; mapa[p.id] = id;
    out.processadores.push(Object.assign({}, p, { id: id }));
  });
  var novos = [];
  de.palcos.forEach(function (p) {
    var id = proximoIdPalco(out), q = Object.assign({}, p, { id: id, nome: (de.palcos.length === 1 && nome ? nome : p.nome).slice(0, 40) });
    // processador da Screen e o de backup (backup de porta) seguem o id novo
    if (Array.isArray(q.screens)) q.screens = q.screens.map(function (s) {
      if (!s) return s;
      var n = s;
      if (s.processador && mapa[s.processador]) n = Object.assign({}, n, { processador: mapa[s.processador] });
      if (s.backup && mapa[s.backup]) n = Object.assign({}, n, { backup: mapa[s.backup] });
      return n;
    });
    // e os nós de processador do HUB
    if (q.cabeamento && q.cabeamento.hub) q.cabeamento = Object.assign({}, q.cabeamento, { hub: remapearHub(q.cabeamento.hub, mapa) });
    out.palcos.push(q); novos.push(id);
  });
  // os cenários trazidos vêm junto, com id novo
  out.cenarios = limpaCenarios(out.cenarios);
  de.cenarios.forEach(function (c) { out.cenarios.push(Object.assign({}, c, { id: proximoIdCenario(out.cenarios) })); });
  out.cenarios = limpaCenarios(out.cenarios);
  // a programação trazida soma à daqui (horário repetido entra uma vez)
  out.programacao = limpaProgramacao((out.programacao || []).concat(de.programacao));
  out.gabinetes = juntarGabinetes([out.gabinetes, de.gabinetes]);
  out.processadores = limpaProcessadores(out.processadores);
  out.palcoAtivo = novos[0];
  return { projeto: out, novos: novos };
}

// junta projetos (v2 ou v3) num só, cada palco com id novo e o nome dado (ou o do projeto): para montar um evento com
// vários palcos a partir de projetos separados (ex.: Prime Rock, Igloo e Arena)
export function juntarProjetos(lista) {
  if (!lista.length) throw new Error("Nenhum palco para juntar.");
  var primeiro = paraV3(lista[0].projeto);
  var base = { tipo: "ledmap", versao: VERSAO, pinV: primeiro.pinV, projeto: primeiro.projeto, gabinetes: [], processadores: [], cenarios: [], programacao: [], palcoAtivo: "", palcos: [] };
  lista.forEach(function (item) { base = anexarProjeto(base, item.projeto, item.nome).projeto; });
  base.palcoAtivo = base.palcos[0].id;
  return base;
}

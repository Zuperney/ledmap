import { res, tiles, groups, nf, bbox, el, text, existe, quadro, blocosDe, gabPx } from "./core.js";
import { cabNome, cabDe, corCab } from "./gabinetes.js";
import { histTick } from "./historico.js";
import { chave } from "./projetos.js";
import { makeViewer, caixaPx } from "./visor.js";
import { snakePorTela, esquemaDe, ordemPorPainel, areaRet, cortarPorArea, cabeNaPorta, topologiaLivre, diagnostico, distribuirGrupo, ESTRATEGIAS, avaliarPlano, recomendar, minimoTeorico, numerosLivres, ordemIndiferente } from "./auto-cabos.js";

function m4(v) { return Math.round(v * 10000) / 10000; }
import { SINAL_PADRAO, MAX_PORTAS_PADRAO, limpaSinal, limitePx, limpaMax, estadoCarga } from "./sinal.js";
import { gravarDados } from "./gravacao.js";
import { palcosState, onProcessadores } from "./palcos.js";
import { resolver, usoDosProcessadores, pxPortaDaFicha } from "./processadores.js";
import { limpaTrecho, limpaTrechos, avaliarTrecho, saidaFibra, MEIO_PADRAO } from "./meios.js";
import { limpaBackup, avaliarBackup } from "./backup.js";
import { limpaHub, gerarHub, verificarHub } from "./hub.js";
import { limpaMateriaisCfg } from "./materiais.js";
import { limpaEquipeCfg } from "./equipe.js";
import { limpaPdfCfg } from "./folhas.js";

let trechos = [], trechosHook = null, vj = false, genlock = false, hub = null, hubHook = null, matCfg = limpaMateriaisCfg(null), eqCfg = limpaEquipeCfg(null), pdfCfg = emA3(null);
let sinal, sinalScreens, maxPortas, autoCfg, CSTORE, svgK, ports, routes, nextP, activePort, oc, traceOn, orderOn, cellEl, gK, paint, linesK, viewK, btnTrace, btnOrder, btnOc;

// kmsg(texto): aviso ou erro (vermelho, fica até a próxima ação); kmsg(texto, "ok"): resultado normal, em tom neutro, some em 9 s
var kmsgT = null;
export function kmsg(t, tipo) {
  var el = document.getElementById("k-msg");
  clearTimeout(kmsgT);
  el.textContent = t || "";
  el.classList.toggle("ok", tipo === "ok");
  if (t && tipo === "ok") kmsgT = setTimeout(function () { if (el.textContent === t) el.textContent = ""; }, 9000);
}

export function cfgDe(t) { return (t.grp && sinalScreens[t.grp]) || sinal; }

// Limite de px por porta da tela: o do painel Sinal e, com processador de série H escolhido, no máximo o da ficha do cartão
// (650.000 px a 8 bits, a 60 Hz; proporcional aos Hz como o limite do Sinal). Vale o menor: uma porta entre os dois números
// não aparece mais como OK quando o aparelho não a leva.
export function limiteTela(t) {
  var c = cfgDe(t), lim = limitePx(c), g = t.grp && groups.filter(function (x) { return x.id === t.grp; })[0];
  if (g && g.processador) {
    var inst = palcosState().processadores.filter(function (p) { return p.id === g.processador; })[0], px = pxPortaDaFicha(inst);
    if (px && px[c.bits]) lim = Math.min(lim, Math.max(1, Math.floor(px[c.bits] * 60 / c.hz)));
  }
  return lim;
}

// limite da rota: o menor entre as telas que ela atravessa (conservador)
export function limiteRota(route) {
    var m = Infinity;
    route.forEach(function (k) { m = Math.min(m, limiteTela(cellEl[k].t)); });
    return m === Infinity ? limitePx(sinal) : m;
  }

// margem de carga da rota: a menor entre as telas que ela atravessa (o alerta aparece mais cedo, nunca mais tarde)
export function margemRota(route) {
    var m = Infinity;
    route.forEach(function (k) { m = Math.min(m, cfgDe(cellEl[k].t).margem); });
    return m === Infinity ? sinal.margem : m;
  }

export function limiteTxt() {
    var seen = {}, vals = [];
    tiles.forEach(function (t) { var v = limiteTela(t); if (!seen[v]) { seen[v] = 1; vals.push(v); } });
    return vals.length > 1 ? nf(Math.min.apply(null, vals)) + " a " + nf(Math.max.apply(null, vals)) : nf(vals.length ? vals[0] : limitePx(sinal));
  }

// portas necessárias (mínimo por área), em uso e livres (a reserva do processador), por Screen. Com processador (F2), o
// limite (max) é o dele, portas menos a reserva, e as livres descontam as outras Screens do mesmo processador; sem
// processador, vale o máximo manual. w × h = retângulo dos painéis da Screen no canvas (com os blocos).
// Backup de porta (backup.js): "mesmo" soma as portas de backup no processador da Screen; outro processador recebe as
// portas de backup dele. bkPortas = portas de backup que ficam no próprio processador (ou no máximo manual).
export function resumoScreens(groups) {
    var chaves = groups.map(function (g) { return { id: g.id, nome: g.name.trim() || "Sem nome", proc: g.processador || "", bk: limpaBackup(g.backup) }; }).concat([{ id: "", nome: "Sem screen", proc: "", bk: "" }]);
    var pe = {}, insts = {}, usoProc = {};
    ports.forEach(function (p) { var r = routes[p.id] || []; if (r.length) { var g = cellEl[r[0]].t.grp || ""; (pe[g] = pe[g] || []).push({ nome: pname(p), n: r.length }); } });
    palcosState().processadores.forEach(function (p) { var r = resolver(p); if (r) insts[r.id] = r; });
    var lista = chaves.map(function (c) {
      var px = 0, n = 0, lim = 0, mem = [];
      tiles.forEach(function (t) { if ((t.grp || "") === c.id) { px += res(t).total; n++; lim = limiteTela(t); mem.push(t); } });
      var r = insts[c.proc] || null, b = mem.length ? bbox(mem) : { w: 0, h: 0 }, portas = pe[c.id] || [];
      var av = avaliarBackup(c.id ? c.bk : "", portas, { proc: c.proc, backupNome: insts[c.bk] ? insts[c.bk].nome : "" });
      return { id: c.id, nome: c.nome, telas: n, px: px, limite: lim, min: n ? Math.ceil(px / lim) : 0, usadas: portas.length, max: r ? r.uteis : maxPortas, processador: r ? r.id : "", proc: r, w: b.w, h: b.h,
        backup: av.modo, backupPortas: av.portasExtra, bkPortas: av.modo === "mesmo" ? av.portasExtra : 0, backupTxt: av.texto, apagam: av.apagam };
    }).filter(function (x) { return x.telas; });
    lista.forEach(function (x) {
      if (x.processador) usoProc[x.processador] = (usoProc[x.processador] || 0) + x.usadas + x.bkPortas;
      if (x.backup && x.backup !== "mesmo") usoProc[x.backup] = (usoProc[x.backup] || 0) + x.backupPortas;
    });
    lista.forEach(function (x) { x.livres = Math.max(0, x.max - (x.processador ? usoProc[x.processador] : x.usadas + x.bkPortas)); });
    return lista;
  }

// portas, capacidade, largura e altura de cada processador em uso no palco aberto (checagem e painel Sinal), e as
// entradas (F6): com programação de VJ no palco, cada processador precisa de programa, load-in e preview
// Com backup de porta, o loop no mesmo processador soma as portas de backup e dobra o mínimo; o backup em outro
// processador entra nele como uma Screen a mais (as portas de backup e a imagem inteira, que ele também recebe).
export function usoProcessadores() {
  var telas = [];
  resumoScreens(groups).forEach(function (x) {
    var hz = ((x.id && sinalScreens[x.id]) || sinal).hz, mesmo = x.backup === "mesmo";
    telas.push({ nome: x.nome, processador: x.processador, usadas: x.usadas, backup: x.bkPortas, min: x.min * (mesmo ? 2 : 1), w: x.w, h: x.h, hz: hz });
    if (x.backup && !mesmo) telas.push({ nome: x.nome + " (backup)", processador: x.backup, usadas: 0, backup: x.backupPortas, min: x.min, w: x.w, h: x.h, hz: hz });
  });
  return usoDosProcessadores(palcosState().processadores, telas, { vj: vj });
}

// backup de porta da Screen ("", "mesmo" ou id de outro processador), guardado na Screen (core.js grava groups)
export function setBackup(g, modo) {
  var m = limpaBackup(modo);
  if (m) g.backup = m; else delete g.backup;
}

// palco com programação de VJ (F6), guardado com o cabeamento do palco
export function vjState() { return false; } // VJ e genlock deixaram de ser opções da interface; o dado salvo é mantido
export function loadVJ(b) { vj = b === true; }
export function setVJ(b) { vj = !!b; renderCabling(); ksave(); if (trechosHook) trechosHook(); }
// genlock do palco (verificar fluxo): sync comum na entrada GENLOCK de todos os processadores
export function genlockState() { return false; }
export function loadGenlock(b) { genlock = b === true; }
export function setGenlock(b) { genlock = !!b; renderCabling(); ksave(); if (trechosHook) trechosHook(); }

// meio físico (F3): o trecho do processador até o LED de cada Screen (meios.js), guardado com o cabeamento do palco
export function trechosState() { return trechos; }
// aplicar um projeto (abrir, desfazer, trocar de palco) também avisa: o caderno aberto se refaz
export function loadTrechos(l) { trechos = limpaTrechos(l); if (trechosHook) trechosHook(); }
export function onTrechos(fn) { trechosHook = fn; }
export function trechoDe(para) { return trechos.filter(function (t) { return t.de === "proc" && t.para === para; })[0] || { de: "proc", para: para, meio: MEIO_PADRAO, comprimento: null, conversor: "" }; }
export function setTrecho(para, campos) {
    var t = limpaTrecho(Object.assign({}, trechoDe(para), campos, { de: "proc", para: para }));
    if (!t) return;
    trechos = trechos.filter(function (x) { return !(x.de === "proc" && x.para === para); }).concat([t]);
    ksave();
    if (trechosHook) trechosHook();
  }
// um por Screen com painéis: o trecho, o processador dela e a avaliação (limite do meio, conversor, quantos conversores)
export function avaliarTrechos() {
    return resumoScreens(groups).filter(function (x) { return x.id; }).map(function (x) {
      var t = trechoDe(x.id);
      return { id: x.id, nome: x.nome, trecho: t, proc: x.proc, usadas: x.usadas, av: avaliarTrecho(t, { usadas: x.usadas, fibra: saidaFibra(x.proc), proc: x.proc ? x.proc.nome : "" }) };
    });
  }

// HUB (hub.js): o diagrama do fluxo editado pelo usuário; null = segue o gerado do projeto
export function hubState() { return hub; }
export function loadHub(h) { hub = limpaHub(h); if (hubHook) hubHook(); }
export function setHub(h) { hub = limpaHub(h); ksave(); if (hubHook) hubHook(); if (trechosHook) trechosHook(); }
export function onHub(fn) { hubHook = fn; }
// lista de materiais (F8): reserva por categoria e saídas por distro, guardadas com o palco
export function materiaisState() { return matCfg; }
export function loadMateriais(c) { matCfg = limpaMateriaisCfg(c); }
export function setMateriais(c) { matCfg = limpaMateriaisCfg(c); ksave(); if (trechosHook) trechosHook(); }
// estimativa de equipe (F8): gabinetes por técnico, ajustes por função e funções acrescentadas
export function equipeState() { return eqCfg; }
export function loadEquipe(c) { eqCfg = limpaEquipeCfg(c); }
export function setEquipe(c) { eqCfg = limpaEquipeCfg(c); ksave(); if (trechosHook) trechosHook(); }

// PDF por folhas e público (Fase 5): folhas e ordem, papel, escala da planta e itens a mais do checklist
export function pdfState() { return pdfCfg; }
// o relatório sai sempre em A3 deitado, como as pranchas (projetos antigos guardavam A4)
function emA3(c) { return Object.assign(limpaPdfCfg(c), { papel: "A3", orient: "paisagem" }); }
export function loadPdf(c) { pdfCfg = emA3(c); }
export function setPdf(c) { pdfCfg = emA3(c); ksave(); if (trechosHook) trechosHook(); }
// o que o hub precisa do palco aberto: Screens com painéis (processador, backup e meio físico), processadores do projeto
// (nome, saída de fibra e entradas) e o genlock
export function dadosHub() {
    var P = {};
    palcosState().processadores.forEach(function (p) { var r = resolver(p); if (r) { var f = saidaFibra(r); P[r.id] = { nome: r.nome, fibra: !!(f && f.tem), entradas: r.entradas }; } });
    var screens = resumoScreens(groups).filter(function (x) { return x.id; }).map(function (x) {
      var t = trechoDe(x.id);
      return { id: x.id, nome: x.nome, processador: x.processador, backup: x.backup, meio: t.meio, comprimento: t.comprimento, conversor: t.conversor };
    });
    return { processadores: P, screens: screens, genlock: genlock };
  }
export function hubAtual() { return hub || gerarHub("projeto", dadosHub()); }
export function problemasHub(h) {
    var d = dadosHub(), procs = {}, scr = {};
    Object.keys(d.processadores).forEach(function (id) { procs[id] = d.processadores[id]; });
    groups.forEach(function (g) { scr[g.id] = g.name; });
    return verificarHub(h || hubAtual(), { procs: procs, screens: scr });
  }

let sinalHook = null;
export function onSinal(fn) { sinalHook = fn; }

export function setSinal(grp, cfg) {
    if (!grp) sinal = limpaSinal(cfg);
    else if (cfg) sinalScreens[grp] = limpaSinal(cfg);
    else delete sinalScreens[grp];
    renderCabling();
    ksave();
  }

// Simula o sinal (sem gravar, sem redesenhar): quais portas existentes passariam do limite se o escopo (grp, ""/vazio = padrão)
// usasse cfg. Devolve [{ nome, pct }]. O estado volta exatamente como estava.
export function simularSinal(grp, cfg) {
    var sv = sinal, ss = sinalScreens, lista = [];
    try {
      if (!grp) sinal = limpaSinal(cfg);
      else { sinalScreens = Object.assign({}, sinalScreens); if (cfg) sinalScreens[grp] = limpaSinal(cfg); else delete sinalScreens[grp]; }
      ports.forEach(function (p) {
        var r = routes[p.id] || [];
        if (r.length && portState(r).cls === "bad") lista.push({ nome: pname(p), pct: Math.round(portState(r).load / limiteRota(r) * 100) });
      });
    } finally { sinal = sv; sinalScreens = ss; }
    return lista;
  }

export function setMaxPortas(n) { maxPortas = limpaMax(n); renderCabling(); ksave(); }

export function autoState() { return autoCfg; }
function limpaAuto(c) {
    c = c || {};
    var out = {
      corner: ["bl", "br", "tl", "tr"].indexOf(c.corner) >= 0 ? c.corner : "bl",
      routing: ["updown", "zigzag", "updown-z", "zigzag-z"].indexOf(c.routing) >= 0 ? c.routing : "updown",
      estrategia: ["continuo", "linha", "coluna", "bloco"].indexOf(c.estrategia) >= 0 ? c.estrategia : "continuo",
      ordem: ["row", "row-serp", "col", "col-serp"].indexOf(c.ordem) >= 0 ? c.ordem : "row",
      // canto onde entra o primeiro cabo; "" = o mesmo do caminho do cabo (projetos antigos)
      ordemCanto: ["bl", "br", "tl", "tr"].indexOf(c.ordemCanto) >= 0 ? c.ordemCanto : "",
      // vão máximo (m) que um cabo pode atravessar na mesma linha ou coluna; 0 = só gabinetes que se encostam
      salto: (function (v) { v = Number(v); return isFinite(v) && v > 0 ? Math.min(3, Math.round(v * 20) / 20) : 0; })(c.salto),
      // true = nenhuma porta atravessa a emenda entre dois painéis (cada painel é cabeado sozinho)
      paineis: c.paineis === true,
      livre: c.livre === true
    };
    topologiaLivre(out.livre);
    return out;
  }

export function setAuto(c) { var antes = !!autoCfg.livre; autoCfg = limpaAuto(c); if (antes !== autoCfg.livre) renderCabling(); ksave(); }
function cfg_routing() { return autoCfg.routing; }

// painel em foco no Endereçamento: só ele é cabeado; sem foco, todos ("")
var foco = "";
export function focoState() { return tiles.some(function (t) { return t.id === foco; }) ? foco : ""; }
export function setFoco(id) { foco = id || ""; renderCabling(); }

// Plano da distribuição automática para o escopo ("*" = todos, "_" = sem Screen, "t:<id>" = um painel, ou id da Screen)
// com a configuração cfg (a de autoState(), ou outra estratégia para comparar). Não mexe nas portas: só calcula.
// Portas travadas ficam de fora (os gabinetes delas não entram).
function planoAuto(escopo, cfg) {
    var alvo = {}, cels = [], travado = {};
    tiles.forEach(function (t) { if (escopo === "*" || (escopo === "_" ? !t.grp : escopo.indexOf("t:") === 0 ? "t:" + t.id === escopo : t.grp === escopo)) alvo[t.id] = 1; });
    ports.forEach(function (p) { if (p.fixa) (routes[p.id] || []).forEach(function (k) { travado[k] = 1; }); });
    var qd = {};
    tiles.forEach(function (t) { qd[t.id] = quadro(t); });
    Object.keys(cellEl).forEach(function (k) {
      if (travado[k]) return;
      var c = cellEl[k], q = res(c.t), f = qd[c.t.id];
      // x, y, w, h = montagem (m, y de cima para baixo, no plano do painel): ordem e vizinhança do cabo; ax.. = canvas (px): área da porta
      if (alvo[c.t.id]) cels.push({ key: k, t: c.t, x: m4(f.x + c.c * q.mw), y: m4(f.y + c.r * q.mh), z: f.z, w: q.mw, h: q.mh, ax: gabPx(c.t, c.c, c.r)[0], ay: gabPx(c.t, c.c, c.r)[1], aw: q.cw, ah: q.ch });
    });
    var grupos = {}, ordem = [];
    cels.forEach(function (c) {
      var k = (c.t.grp || "") + "|" + cabDe(c.t).id;
      if (!grupos[k]) { grupos[k] = []; ordem.push(k); }
      grupos[k].push(c);
    });
    var porScreen = {};
    ordem.forEach(function (k) {
      var g = grupos[k], t0 = g[0].t, vistos = {}, telasG = [];
      g.forEach(function (c) {
        if (vistos[c.t.id]) return;
        vistos[c.t.id] = 1;
        var q = res(c.t), f = qd[c.t.id], b = bbox([c.t]);
        telasG.push({ id: c.t.id, x: m4(f.x), y: m4(f.y), z: f.z, w: q.mw * q.cols, h: q.mh * q.rows, k: { x: b.x, y: b.y, w: b.w, h: b.h } });
      });
      distribuirGrupo(g, telasG, limiteTela(t0), oc, Object.assign({}, cfg, { margem: cfgDe(t0).margem })).forEach(function (ch) { (porScreen[t0.grp || ""] = porScreen[t0.grp || ""] || []).push(ch); });
    });
    var gi = {}, final = [], indiferente = true;
    groups.forEach(function (g, i) { gi[g.id] = i; });
    var eixo = cfg.ordem.split("-")[0], serp = cfg.ordem.indexOf("serp") > 0;
    Object.keys(porScreen).sort(function (a, b) { return (a in gi ? gi[a] : 1e9) - (b in gi ? gi[b] : 1e9); }).forEach(function (g) {
      var canto = cfg.ordemCanto || cfg.corner;
      // a ordem vale sobre o mapa que se vê (posição na Screen), não sobre a posição dos painéis no palco
      var noMapa = porScreen[g].map(function (cs) { var p = cs.map(function (c) { return { x: c.ax, y: c.ay, w: c.aw, h: c.ah }; }); p.porta = cs; p.painel = cs[0].t.pn ? "a:" + cs[0].t.pn : "t:" + cs[0].t.id; return p; });
      if (!ordemIndiferente(noMapa, canto)) indiferente = false;
      ordemPorPainel(noMapa, esquemaDe(eixo, serp, canto)).forEach(function (p) { final.push({ grp: g, cells: p.porta }); });
    });
    return { alvo: alvo, cels: cels, final: final, indiferente: indiferente };
  }

// Distribui os gabinetes do escopo em portas automáticas, com a configuração atual.
export function distribuirAuto(escopo) {
    var pl = planoAuto(escopo, autoCfg), alvo = pl.alvo, cels = pl.cels, final = pl.final;
    if (!cels.length) return { portas: 0, gabinetes: 0, aviso: "Não há gabinetes para cabear." };
    // tira os gabinetes do escopo das rotas atuais e descarta portas que ficaram vazias
    ports.forEach(function (p) { if (!p.fixa) routes[p.id] = (routes[p.id] || []).filter(function (k) { return !alvo[cellEl[k] && cellEl[k].t.id]; }); });
    ports = ports.filter(function (p) { if (routes[p.id].length) return true; delete routes[p.id]; return false; });
    var nums = numerosLivres(ports, final.length);
    final.forEach(function (f, i) {
      var p = { id: "p" + nums[i], n: nums[i], name: "" };
      ports.push(p);
      routes[p.id] = f.cells.map(function (c) { return c.key; });
    });
    ports.sort(function (a, b) { return a.n - b.n; });
    nextP = ports.reduce(function (m, p) { return Math.max(m, p.n, Number(p.id.slice(1)) || 0); }, 0) + 1;
    setActivePort(nums.length ? "p" + nums[0] : (ports.length ? ports[0].id : null));
    ksave();
    var estouro = resumoScreens(groups).filter(function (x) { return x.usadas + x.bkPortas > x.max; }), peq = 0, sal = 0;
    final.forEach(function (f) { var d = diagRota(f.cells.map(function (c) { return c.key; })); if (d.pequena) peq++; sal += d.saltos; });
    return { portas: final.length, gabinetes: cels.length, ordemIndiferente: pl.indiferente, pequenas: peq, saltos: sal, travadas: ports.filter(function (p) { return p.fixa; }).length, aviso: estouro.length ? "Passou do limite de portas em: " + estouro.map(function (x) { return x.nome + " (" + (x.usadas + x.bkPortas) + " de " + x.max + ")"; }).join(", ") + ". Passe painéis para outro processador ou escolha um maior." : "" };
  }

// Assistente de distribuição: roda as quatro estratégias no escopo, com o resto da configuração atual, e devolve os
// números de cada uma e a recomendada. Não aplica nada: portas, rotas e configuração ficam como estavam.
export function compararEstrategias(escopo) {
    var limDe = function (t) { return limiteTela(t); }, margemDe = function (t) { return cfgDe(t).margem; }, cels = null;
    var resultados = ESTRATEGIAS.map(function (e) {
      var pl = planoAuto(escopo, Object.assign({}, autoCfg, { estrategia: e }));
      if (!cels) cels = pl.cels;
      return Object.assign({ estrategia: e }, avaliarPlano(pl.final.map(function (f) { return f.cells; }), limDe, margemDe, cfg_routing()));
    });
    if (!cels.length) return { gabinetes: 0, minimo: 0, resultados: [], recomendada: "", motivo: "" };
    var rec = recomendar(resultados);
    return { gabinetes: cels.length, minimo: minimoTeorico(cels, limDe, autoCfg.paineis), resultados: resultados, recomendada: rec.estrategia, motivo: rec.motivo, oc: !!oc };
  }

export function sinalState() { return { sinal: sinal, sinalScreens: sinalScreens, maxPortas: maxPortas }; }

export function loadSinal(sn, ss, mp) {
    sinal = limpaSinal(sn);
    sinalScreens = {};
    if (ss && typeof ss === "object") Object.keys(ss).forEach(function (k) { sinalScreens[k] = limpaSinal(ss[k]); });
    maxPortas = limpaMax(mp);
  }

function cabPx(t) { var q = res(t); return q.cw * q.ch; }

// Gravar o cabeamento a cada gabinete traçado custava um JSON.stringify do projeto inteiro por movimento do dedo:
// agora a gravação espera o traço parar (KSAVE_MS). Quem lê a chave "cabos" do armazenamento chama kflush() antes;
// ao sair da página (recarregar, trocar de projeto, fechar) o pendente é gravado.
const KSAVE_MS = 300;
let ksaveT = null;
export function ksave() {
    histTick();
    clearTimeout(ksaveT);
    ksaveT = setTimeout(kflush, KSAVE_MS);
  }

// grava agora, só se houver gravação pendente
export function kflush() {
    if (ksaveT === null) return;
    clearTimeout(ksaveT); ksaveT = null;
    gravarDados(CSTORE, JSON.stringify({ ports: ports, routes: routes, nextP: nextP, oc: oc, sinal: sinal, sinalScreens: sinalScreens, maxPortas: maxPortas, auto: autoCfg, trechos: trechos, vj: vj, genlock: genlock, hub: hub, materiais: matCfg, equipe: eqCfg, pdf: pdfCfg }));
  }

export function portById(id) { for (var i = 0; i < ports.length; i++) if (ports[i].id === id) return ports[i]; return null; }

// o nome padrão é curto ("P3") para não poluir o desenho; projetos antigos gravaram "Porta 3" e aparecem igual
export function pname(p) { var n = p.name.trim(); return !n || /^Porta \d+$/.test(n) ? "P" + p.n : n; }

export function pcolor(p) { return "hsl(" + Math.round((p.n * 137.508) % 360) + ", 72%, 48%)"; }

export function owners() {
    var o = {};
    ports.forEach(function (p) { (routes[p.id] || []).forEach(function (k, i) { o[k] = { pid: p.id, i: i }; }); });
    return o;
  }

// carga da porta = área do retângulo que envolve os gabinetes dela (o processador reserva o retângulo inteiro)
function cellRet(k) { var c = cellEl[k], q = res(c.t), p = gabPx(c.t, c.c, c.r); return { ax: p[0], ay: p[1], aw: q.cw, ah: q.ch }; }
function routeLoad(route) { return areaRet(route.map(cellRet)); }

// posição do gabinete na montagem (m, y de cima para baixo) e no canvas: para diagnóstico e área
function cellFis(k) {
    var c = cellEl[k], t = c.t, q = res(t), a = cellRet(k), f = quadro(t);
    return { x: f.x + c.c * q.mw, y: f.y + c.r * q.mh, z: f.z, w: q.mw, h: q.mh, ax: a.ax, ay: a.ay, aw: a.aw, ah: a.ah };
  }

// rota com poucos gabinetes ou com cabo atravessando vão (gabinetes seguidos que não se encostam na montagem)
export function diagRota(route) {
    if (!route.length) return { saltos: 0, pequena: false };
    var t = cellEl[route[0]].t, cap = Math.max(1, Math.floor(limiteRota(route) / cabPx(t)));
    return diagnostico(route.map(cellFis), cap, autoCfg.routing);
  }

// junta outra porta na porta ativa, na ordem em que as pontas se encostam (se couber no limite)
export function juntarPortas(outra) {
    var a = routes[activePort] || [], b = routes[outra] || [];
    if (!a.length || !b.length || outra === activePort) return "Escolha uma porta com gabinetes.";
    var opcoes = [a.concat(b), a.concat(b.slice().reverse()), a.slice().reverse().concat(b), b.concat(a)];
    var lim = limiteRota(a.concat(b));
    if (!cabeNaPorta(opcoes[0].map(cellRet), lim, oc)) return "Não cabe: juntas passariam de " + nf(lim) + " px no retângulo.";
    var nota = function (r) { return diagRota(r).saltos; };
    var melhor = opcoes.sort(function (x, y) { return nota(x) - nota(y); })[0];
    routes[activePort] = melhor;
    ports = ports.filter(function (p) { return p.id !== outra; });
    delete routes[outra];
    ksave(); setActivePort(activePort);
    return "";
  }

// leva a cadeia da porta ativa para outra porta; se a outra já tem cabo, as duas trocam. Porta travada não se move.
export function moverCadeia(destino) {
    var o = portById(destino), p = portById(activePort);
    if (!o || !p || o === p) return "Escolha outra porta.";
    if (p.fixa || o.fixa) return "Destrave a porta antes de mover a cadeia.";
    var a = routes[p.id] || [], b = routes[o.id] || [];
    if (!a.length) return "Esta porta não tem cabo para mover.";
    routes[o.id] = a; routes[p.id] = b;
    ksave(); setActivePort(o.id);
    return "";
  }

export function travarPorta() {
    var p = portById(activePort);
    if (!p) return;
    p.fixa = !p.fixa;
    ksave(); setActivePort(activePort);
  }

// OK até a margem de carga, Alerta entre a margem e o limite, Excede acima do limite (OC quando o overclock cobre)
export function portState(route) {
    if (!route.length) return { cls: "", txt: "Vazia", load: 0 };
    var load = routeLoad(route), LIMIT = limiteRota(route), e = estadoCarga(load, LIMIT, margemRota(route));
    if (e === "ok") return { cls: "ok", txt: "OK", load: load };
    if (e === "alerta") return { cls: "alerta", txt: "Alerta", load: load };
    if (route.length > 1 && routeLoad(route.slice(0, -1)) < LIMIT) return oc ? { cls: "oc", txt: "OC", load: load } : { cls: "bad", txt: "Excede, cabe com OC", load: load };
    return { cls: "bad", txt: "Excede", load: load };
  }

// portas em Alerta e acima do limite: para o resumo do Cabeamento e para a checagem pré-show
export function contarEstados() {
    var n = { ok: 0, alerta: 0, oc: 0, bad: 0 };
    ports.forEach(function (p) { var r = routes[p.id] || []; if (r.length) n[portState(r).cls]++; });
    return n;
  }

function center(k) {
    var c = cellEl[k], q = res(c.t), p = gabPx(c.t, c.c, c.r);
    return [p[0] + 0.5 * q.cw, p[1] + 0.5 * q.ch];
  }

function capsText() {
    var seenP = {}, out = [];
    tiles.forEach(function (t) {
      var name = cabNome(t), LIMIT = limiteTela(t), kk = name + "|" + LIMIT;
      if (seenP[kk]) return;
      seenP[kk] = 1;
      var px = cabPx(t), f = Math.floor(LIMIT / px), cc = Math.ceil(LIMIT / px);
      out.push(name + ": " + nf(px) + " px por gabinete, " + f + " gab por porta em retângulo cheio" + (cc !== f ? " (" + cc + " com overclock)" : ""));
    });
    return "Limite de " + limiteTxt() + " px por porta, medido no retângulo que envolve os gabinetes da porta. " + out.join(" · ");
  }

// Redesenho incremental: cada célula guarda o último estado aplicado (só escreve no DOM o que mudou) e cada porta
// guarda a linha e o botão com uma assinatura do que os define; carga e diagnóstico só são refeitos quando a
// assinatura muda. Traçar um gabinete passa a mexer em uma célula, uma linha e um botão, e não no projeto todo.
var linhasK = {}, botoesK = {}, quadroK = 0;

// posições que afetam linhas (canvas) e diagnóstico (montagem, profundidade, vista)
function geoSig() {
    return tiles.map(function (t) { var f = quadro(t); return t.id + "," + t.cx + "," + t.cy + "," + f.x + "," + f.y + "," + f.z; }).join(";");
  }

// agrupa vários redesenhos num quadro só (traçar com o dedo dispara muitos pointermove por quadro)
function agendarRender() {
    if (!quadroK) quadroK = requestAnimationFrame(function () { quadroK = 0; renderCabling(); });
  }

export function renderCabling() {
    if (quadroK) { cancelAnimationFrame(quadroK); quadroK = 0; }
    var bb = tiles.length ? bbox(tiles) : { x: 0, y: 0, w: 2000, h: 1000 }; // projeto sem painel: vista vazia
    svgK.setAttribute("viewBox", [bb.x - 100, bb.y - 100, bb.w + 200, bb.h + 200].join(" "));
    var fc = focoState();
    tiles.forEach(function (t) { gK[t.id].setAttribute("transform", "translate(" + t.cx + " " + t.cy + ")"); gK[t.id].classList.toggle("foco", t.id === fc); gK[t.id].classList.toggle("fora-foco", !!fc && t.id !== fc); });
    var o = owners(), assigned = 0, cores = {};
    ports.forEach(function (p) { cores[p.id] = pcolor(p); });
    Object.keys(cellEl).forEach(function (k) {
      var c = cellEl[k], own = o[k];
      if (own) assigned++;
      var f = own ? cores[own.pid] : "", n = own && orderOn ? String(own.i + 1) : "", a = !!own && own.pid === activePort;
      if (c._f !== f) { c.rect.style.fill = f; c.rect.style.fillOpacity = f ? "0.42" : ""; c._f = f; }
      if (c._n !== n) { c.num.textContent = n; c._n = n; }
      if (c._a !== a) { c.rect.classList.toggle("act", a); c._a = a; }
    });
    var geo = geoSig();
    renderLinhas(geo);
    var totalCab = Object.keys(cellEl).length, ne = contarEstados();
    document.getElementById("k-stat").innerHTML = "<b>" + totalCab + "</b> gabinetes · <b>" + assigned + "</b> com porta · <b>" + (totalCab - assigned) + "</b> sem porta · mínimo de <b>" + resumoScreens(groups).reduce(function (a, x) { return a + x.min; }, 0) + "</b> portas" +
      (ne.alerta ? " · <b class=\"k-alerta\">" + ne.alerta + "</b> em alerta" : "") + (ne.bad ? " · <b class=\"k-excede\">" + ne.bad + "</b> acima do limite" : "");
    renderPorts(geo);
    marcarPassos(totalCab > 0 && assigned === totalCab);
    var vz = document.getElementById("k-vazio"); if (vz) vz.hidden = tiles.length > 0;
    if (sinalHook) sinalHook();
  }

function renderLinhas(geo) {
    var vivas = {};
    ports.forEach(function (p) {
      var route = routes[p.id];
      if (!route.length) return;
      vivas[p.id] = 1;
      var col = pcolor(p), act = p.id === activePort, tag = pname(p).slice(0, 8);
      var pst = portState(route), estoura = pst.cls === "bad";
      if (estoura) tag += " " + Math.round(pst.load / limiteRota(route) * 100) + "%";
      var sig = route.join(",") + "|" + col + "|" + act + "|" + tag + "|" + estoura + "|" + geo, l = linhasK[p.id];
      if (l && l.sig === sig) { linesK.appendChild(l.g); return; } // reanexar mantém a ordem das portas
      var g = el("g", {}, linesK);
      if (l) l.g.remove();
      linhasK[p.id] = { sig: sig, g: g };
      var pts = route.map(center);
      el("polyline", { "class": "kline" + (act ? " act" : "") + (estoura ? " bad" : ""), points: pts.map(function (a) { return a[0] + "," + a[1]; }).join(" "), stroke: col }, g);
      var q0 = res(cellEl[route[0]].t);
      el("circle", { "class": "kdot", cx: pts[0][0], cy: pts[0][1], r: q0.u * 0.22, fill: col }, g);
      if (route.length > 1) {
        var ql = res(cellEl[route[route.length - 1]].t), last = pts[pts.length - 1];
        el("circle", { "class": "kend", cx: last[0], cy: last[1], r: ql.u * 0.2, stroke: col }, g);
      }
      // o nome fica sobre a própria porta: à direita do início ou, se o cabo entra pela direita, à esquerda
      var meio = pts.reduce(function (s, a) { return s + a[0]; }, 0) / pts.length, lado = pts[0][0] > meio + 1 ? -1 : 1;
      var tg = el("text", { "class": "ktag" + (estoura ? " bad" : ""), "text-anchor": lado < 0 ? "end" : "start", x: pts[0][0] + lado * q0.u * 0.3, y: pts[0][1] - q0.u * 0.3, "font-size": q0.u * 0.5, "stroke-width": q0.u * 0.15 }, g);
      tg.textContent = tag;
    });
    Object.keys(linhasK).forEach(function (pid) { if (!vivas[pid]) { linhasK[pid].g.remove(); delete linhasK[pid]; } });
  }

// barra de cima: ✓ no passo do Sinal que já está pronto e o processador do projeto ao lado do Cabear
function marcarPassos(cabeado) {
    var ps = palcosState().processadores, feito = { o: ps.length > 0, k: cabeado };
    Array.prototype.forEach.call(document.querySelectorAll(".modos .btn[data-modo]"), function (b) {
      var m = b.getAttribute("data-modo"), txt = b.textContent.replace(/^(\d · |✓ )/, ""), n = { o: 1, k: 2, c: 3, n: 4 }[m];
      b.textContent = (feito[m] ? "✓ " : n + " · ") + txt;
      b.classList.toggle("feito", !!feito[m]);
    });
    // o da Screen ligada; sem ligação, o primeiro do projeto
    var pid = groups.map(function (g) { return g.processador; }).filter(Boolean)[0];
    var r = ps.length ? resolver(ps.filter(function (p) { return p.id === pid; })[0] || ps[0]) : null;
    document.getElementById("k-proc").textContent = r ? r.nome + " · " + r.uteis + " portas" + (ps.length > 1 ? " · +" + (ps.length - 1) : "") : "";
  }

// barra de portas no pé do desenho: um conector por porta e um "+" no fim
function barraPortas() {
    var barra = document.getElementById("k-pbar");
    if (!barra.mais) {
      barra.mais = document.createElement("button"); barra.mais.type = "button"; barra.mais.className = "kpi mais";
      barra.mais.textContent = "+"; barra.mais.title = "Nova porta"; barra.mais.setAttribute("aria-label", "Nova porta");
      barra.mais.addEventListener("click", function () { document.getElementById("k-new").click(); });
    }
    return barra;
  }

function renderPorts(geo) {
    var box = document.getElementById("ports"), vivas = {}, barra = barraPortas(), fc = focoState();
    // o ícone de cada porta no pé do desenho; as que não passam pelo painel em foco ficam apagadas
    function porIcone(bt, route, act) {
      bt.ic.setAttribute("aria-pressed", String(act));
      bt.ic.classList.toggle("fora", !!fc && route.length > 0 && !route.some(function (k) { return k.indexOf(fc + ":") === 0; }));
      barra.appendChild(bt.ic);
    }
    ports.forEach(function (p) {
      var route = routes[p.id], LIMIT = limiteRota(route), MG = margemRota(route), act = p.id === activePort;
      vivas[p.id] = 1;
      var sig = route.join(",") + "|" + LIMIT + "|" + MG + "|" + oc + "|" + p.n + "|" + pname(p) + "|" + !!p.fixa + "|" + geo, bt = botoesK[p.id];
      if (bt && bt.sig === sig) {
        bt.b.setAttribute("aria-pressed", String(act));
        box.appendChild(bt.b);
        porIcone(bt, route, act);
        return;
      }
      var st = portState(route);
      var b = document.createElement("button");
      b.className = "port";
      b.setAttribute("aria-pressed", String(act));
      var sw = document.createElement("span"); sw.className = "sw"; sw.style.background = pcolor(p);
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = pname(p);
      var pill = document.createElement("span"); pill.className = "pill " + st.cls; pill.textContent = st.txt;
      var mt = document.createElement("span"), dg = diagRota(route); mt.className = "mt";
      mt.textContent = (p.fixa ? "🔒 " : "") + route.length + (route.length === 1 ? " gabinete" : " gabinetes") + " · " + nf(st.load) + " / " + nf(LIMIT) + " px · " + Math.round(st.load / LIMIT * 100) + "%" +
        (dg.saltos ? " · " + dg.saltos + (dg.saltos === 1 ? " salto" : " saltos") : "") + (dg.pequena ? " · poucos gabinetes" : "");
      if (dg.saltos || dg.pequena) b.classList.add("aviso");
      var bar = document.createElement("span"); bar.className = "bar";
      var fill = document.createElement("i");
      fill.style.width = Math.min(100, st.load / LIMIT * 100) + "%";
      fill.style.background = st.cls === "bad" ? "var(--bad)" : st.cls === "alerta" || st.cls === "oc" ? "var(--cpiece)" : pcolor(p);
      bar.appendChild(fill);
      if (MG < 100) { var mk = document.createElement("b"); mk.className = "mg"; mk.style.left = MG + "%"; mk.title = "Margem de carga: " + MG + "%"; bar.appendChild(mk); }
      b.appendChild(sw); b.appendChild(nm); b.appendChild(pill); b.appendChild(mt); b.appendChild(bar);
      var pid = p.id;
      b.addEventListener("click", function () { setActivePort(pid); });
      var ic = document.createElement("button"); ic.type = "button";
      var pct = Math.round(st.load / LIMIT * 100);
      ic.className = "kpi " + st.cls + (route.length ? "" : " vazia");
      ic.style.setProperty("--c", pcolor(p));
      ic.title = pname(p) + " · " + (route.length ? mt.textContent : "vazia");
      ic.setAttribute("aria-label", ic.title);
      ic.innerHTML = '<b></b><s></s><em></em><i><u></u></i>';
      ic.querySelector("b").textContent = p.n;
      ic.querySelector("s").textContent = route.length;
      ic.querySelector("em").textContent = pct + "%";
      ic.querySelector("u").style.width = Math.min(100, pct) + "%";
      ic.addEventListener("click", function () { setActivePort(pid); });
      if (bt) { bt.b.remove(); bt.ic.remove(); }
      botoesK[p.id] = { sig: sig, b: b, ic: ic };
      box.appendChild(b);
      porIcone(botoesK[p.id], route, act);
    });
    Object.keys(botoesK).forEach(function (pid) { if (!vivas[pid]) { botoesK[pid].b.remove(); botoesK[pid].ic.remove(); delete botoesK[pid]; } });
    barra.hidden = !ports.length || !tiles.length;
    barra.appendChild(barra.mais);
  }

export function setActivePort(id) {
    activePort = id;
    var p = portById(id);
    document.getElementById("k-detail").hidden = !p;
    if (p) {
      document.getElementById("k-name").value = pname(p);
      var lk = document.getElementById("k-plock"); // o Travar da porta (o k-lock é o da vista, na faixa de baixo)
      lk.textContent = p.fixa ? "Destravar porta" : "Travar porta"; lk.setAttribute("aria-pressed", String(!!p.fixa));
      var js = document.getElementById("k-join");
      js.textContent = "";
      ports.filter(function (o) { return o.id !== p.id && (routes[o.id] || []).length; }).forEach(function (o) { var op = document.createElement("option"); op.value = o.id; op.textContent = pname(o); js.appendChild(op); });
      document.getElementById("k-join-go").disabled = !js.options.length;
      var ms = document.getElementById("k-move");
      ms.textContent = "";
      ports.filter(function (o) { return o.id !== p.id; }).forEach(function (o) { var op = document.createElement("option"); op.value = o.id; op.textContent = pname(o) + ((routes[o.id] || []).length ? "" : " (vazia)"); ms.appendChild(op); });
      document.getElementById("k-move-go").disabled = !ms.options.length || !(routes[p.id] || []).length;
    }
    kmsg("");
    renderCabling();
  }

function tryAppend(key) {
    var route = routes[activePort];
    var load = routeLoad(route), LIMIT = Math.min(limiteRota(route.concat([key])), 1e12);
    var ok = cabeNaPorta(route.concat([key]).map(cellRet), LIMIT, oc); // retângulo que envolve a rota com o gabinete novo
    if (!ok) {
      if (!oc && load < LIMIT) kmsg("Porta cheia: " + nf(load) + " de " + nf(LIMIT) + " px. Ative o overclock para encaixar mais um gabinete.");
      else if (oc) kmsg("Porta cheia, mesmo com overclock. Use outra porta.");
      else kmsg("Porta cheia. Use outra porta.");
      return false;
    }
    route.push(key);
    kmsg("");
    agendarRender();
    ksave();
    return true;
  }

function keyOf(target) {
    var n = target && target.closest ? target.closest("[data-key]") : null;
    return n ? n.getAttribute("data-key") : null;
  }

// opts (opcional): { skip: () => true roda direto, sem confirmar; ms: quanto tempo o botão fica armado (padrão 3500) }
export function twoStep(btn, idle, confirmTxt, fn, opts) {
    var t = null; opts = opts || {};
    function reset() { clearTimeout(t); btn.removeAttribute("data-arm"); btn.textContent = idle; }
    btn.addEventListener("click", function () {
      if (btn.getAttribute("data-arm") !== "1") {
        if (opts.skip && opts.skip()) { fn(); return; }
        btn.setAttribute("data-arm", "1");
        btn.textContent = confirmTxt;
        t = setTimeout(reset, opts.ms || 3500);
        return;
      }
      reset();
      fn();
    });
  }

function applyTrace() {
    btnTrace.setAttribute("aria-pressed", String(traceOn));
    svgK.style.touchAction = traceOn ? "none" : "";
  }

export function applyOc() { btnOc.setAttribute("aria-pressed", String(oc)); }

export function init() {
  sinal = Object.assign({}, SINAL_PADRAO);
  sinalScreens = {};
  maxPortas = MAX_PORTAS_PADRAO;
  autoCfg = { corner: "bl", routing: "updown", estrategia: "continuo", ordem: "row" };
  CSTORE = chave("cabos");
  onProcessadores(function () { renderCabling(); }); // trocar ou editar processador muda limites e livres
  svgK = document.getElementById("svg-k");
  ports = [];
  routes = {};
  nextP = 1;
  activePort = null;
  oc = false;
  traceOn = false;
  orderOn = true;
  cellEl = {};
  gK = {};
  paint = null;
  try {
      var sk = JSON.parse(localStorage.getItem(CSTORE) || "null");
      if (sk) {
        if (Array.isArray(sk.ports)) ports = sk.ports.filter(function (p) { return p && typeof p.id === "string" && typeof p.name === "string" && Number(p.n) > 0; });
        nextP = Number(sk.nextP) || ports.length + 1;
        oc = !!sk.oc;
        loadSinal(sk.sinal, sk.sinalScreens, sk.maxPortas);
        autoCfg = limpaAuto(sk.auto);
        loadTrechos(sk.trechos);
        loadVJ(sk.vj);
        loadGenlock(sk.genlock);
        loadHub(sk.hub);
        loadMateriais(sk.materiais);
        loadEquipe(sk.equipe);
        loadPdf(sk.pdf);
        routes = (sk.routes && typeof sk.routes === "object") ? sk.routes : {};
      }
    } catch (e) {}
  tiles.forEach(function (t) {
      var q = res(t);
      var g = el("g", { "class": "kt", style: "--cor:" + corCab(t) }, svgK), bls = blocosDe(t);
      // um retângulo por bloco do mapa de pixels (sem divisão, o painel inteiro); posições relativas ao painel
      bls.forEach(function (b, bi) {
        el("rect", { "class": "kbody", x: b.x - t.cx, y: b.y - t.cy, width: b.w, height: b.h }, g);
        text(g, "klabel", b.x - t.cx + b.w / 2, b.y - t.cy + b.h / 2, Math.min(b.w, b.h) * 0.55, bls.length > 1 ? t.id + "·" + (bi + 1) : t.id);
      });
      for (var r = 0; r < q.rows; r++) {
        for (var c = 0; c < q.cols; c++) {
          if (!existe(q, c, r)) continue; // gabinete recortado: não existe, não entra em rota
          var key = t.id + ":" + c + ":" + r;
          var pc = gabPx(t, c, r), lx = pc[0] - t.cx, ly = pc[1] - t.cy;
          var rect = el("rect", { "class": "cell", x: lx, y: ly, width: q.cw, height: q.ch, "data-key": key }, g);
          var num = text(g, "cnum", lx + 0.5 * q.cw, ly + 0.5 * q.ch, q.u * 0.34, "");
          cellEl[key] = { rect: rect, num: num, t: t, c: c, r: r };
        }
      }
      gK[t.id] = g;
    });
  linesK = el("g", {}, svgK);
  (function () {
      var seen = {};
      Object.keys(routes).forEach(function (pid) {
        if (!ports.some(function (p) { return p.id === pid; })) { delete routes[pid]; return; }
        routes[pid] = (Array.isArray(routes[pid]) ? routes[pid] : []).filter(function (k) {
          if (!cellEl[k] || seen[k]) return false;
          seen[k] = true;
          return true;
        });
      });
      if (!ports.length) { ports.push({ id: "p1", n: 1, name: "P1" }); nextP = 2; }
      ports.forEach(function (p) { if (!routes[p.id]) routes[p.id] = []; });
      activePort = ports[0].id;
    })();
  document.getElementById("k-caps").textContent = capsText();
  svgK.addEventListener("pointerdown", function (e) {
      var key = keyOf(e.target);
      if (!traceOn || !key || (e.button && e.button > 0)) return; // sem Traçar, o clique só foca o painel (abaixo)
      if (!activePort) { kmsg("Crie uma porta para começar o cabeamento."); return; }
      paint = { down: key, last: key, moved: false, added: false };
      if (!owners()[key]) paint.added = tryAppend(key);
    });
  svgK.addEventListener("pointermove", function (e) {
      if (!paint || !traceOn) return;
      var key = keyOf(document.elementFromPoint(e.clientX, e.clientY));
      if (!key || key === paint.last) return;
      paint.last = key;
      paint.moved = true;
      if (!owners()[key] && tryAppend(key)) paint.added = true;
    });
  svgK.addEventListener("pointerup", function () {
      var pt = paint;
      paint = null;
      if (!pt || pt.moved || pt.added) return;
      var own = owners()[pt.down];
      if (!own) return;
      if (own.pid !== activePort) { setActivePort(own.pid); return; }
      var route = routes[activePort];
      route.length = own.i === route.length - 1 ? own.i : own.i + 1;
      kmsg("");
      renderCabling();
      ksave();
    });
  svgK.addEventListener("pointercancel", function () { paint = null; });
  // com o Traçar desligado, um clique (sem arrastar) põe o painel em foco; de novo, ou no vazio, tira
  var toque = null;
  svgK.parentNode.addEventListener("pointerdown", function (e) { toque = !traceOn && !e.button ? { x: e.clientX, y: e.clientY } : null; }, true);
  svgK.parentNode.addEventListener("pointerup", function (e) {
      var d = toque; toque = null;
      if (!d || Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 5) return;
      var alvo = document.elementFromPoint(e.clientX, e.clientY), key = keyOf(alvo), own = key && owners()[key];
      var id = key ? cellEl[key].t.id : "";
      setFoco(id && id !== focoState() ? id : "");
      if (own) setActivePort(own.pid);
    }, true);
  viewK = makeViewer(svgK.parentNode, svgK,
    { label: "k-zlabel", lock: "k-lock", zin: "k-zin", zout: "k-zout", zfit: "k-zfit" },
    function () { paint = null; }, undefined,
    function () { return tiles.length ? caixaPx(tiles) : null; });
  document.getElementById("k-new").addEventListener("click", function () {
      var p = { id: "p" + nextP, n: nextP, name: "P" + nextP };
      nextP++;
      ports.push(p);
      routes[p.id] = [];
      if (!traceOn) { traceOn = true; applyTrace(); } // porta nova à mão: já pode traçar
      setActivePort(p.id);
      kmsg("Toque ou arraste sobre os gabinetes, na ordem em que o cabo passa.", "ok");
      ksave();
    });
  document.getElementById("k-name").addEventListener("input", function (e) {
      var p = portById(activePort);
      if (!p) return;
      p.name = e.target.value;
      renderCabling();
      ksave();
    });
  document.getElementById("k-undo").addEventListener("click", function () {
      if (!activePort || !routes[activePort].length) return;
      routes[activePort].pop();
      kmsg("");
      renderCabling();
      ksave();
    });
  document.getElementById("k-reverse").addEventListener("click", function () {
      if (!activePort || routes[activePort].length < 2) return;
      routes[activePort].reverse();
      kmsg("Cadeia invertida: o cabo agora entra pelo outro lado. Ctrl+Z desfaz.", "ok");
      renderCabling();
      ksave();
    });
  document.getElementById("k-move-go").addEventListener("click", function () {
      var de = portById(activePort), m = moverCadeia(document.getElementById("k-move").value);
      if (m) { kmsg(m); return; }
      kmsg("Cadeia de " + pname(de) + " movida para " + pname(portById(activePort)) + ". Ctrl+Z desfaz.", "ok");
    });
  document.getElementById("k-plock").addEventListener("click", travarPorta);
  document.getElementById("k-join-go").addEventListener("click", function () { var m = juntarPortas(document.getElementById("k-join").value); kmsg(m || "Portas juntadas."); });
  twoStep(document.getElementById("k-clear"), "Limpar rota", "Confirmar limpeza", function () {
      if (!activePort) return;
      routes[activePort] = [];
      kmsg("");
      renderCabling();
      ksave();
    });
  twoStep(document.getElementById("k-del"), "Excluir porta", "Confirmar exclusão", function () {
      if (!activePort) return;
      var id = activePort;
      ports = ports.filter(function (p) { return p.id !== id; });
      delete routes[id];
      setActivePort(ports.length ? ports[0].id : null);
      ksave();
    });
  twoStep(document.getElementById("k-clearall"), "Limpar tudo", "Confirmar limpar tudo", function () {
      ports.forEach(function (p) { routes[p.id] = []; });
      kmsg("");
      renderCabling();
      ksave();
    });
  btnTrace = document.getElementById("k-trace");
  btnTrace.addEventListener("click", function () { traceOn = !traceOn; applyTrace(); kmsg(traceOn ? "Traçar ligado: toque ou arraste sobre os gabinetes, na ordem do cabo, para a porta selecionada." : "Traçar desligado: clicar num painel o põe em foco.", "ok"); });
  btnOrder = document.getElementById("k-order");
  btnOrder.addEventListener("click", function () {
      orderOn = !orderOn;
      btnOrder.setAttribute("aria-pressed", String(orderOn));
      renderCabling();
    });
  btnOc = document.getElementById("k-oc");
  btnOc.addEventListener("click", function () { oc = !oc; applyOc(); renderCabling(); ksave(); });
  applyTrace();
  applyOc();
  setActivePort(activePort);
  // grava o cabeamento pendente ao sair (recarregar, trocar de projeto, fechar) ou ir para segundo plano no celular
  window.addEventListener("pagehide", kflush);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") kflush(); });
}

export { cellEl, ports, routes, oc, nextP, activePort, viewK };
export function set_ports(v) { ports = v; return v; }
export function set_routes(v) { routes = v; return v; }
export function set_nextP(v) { nextP = v; return v; }
export function set_oc(v) { oc = v; return v; }
export function set_activePort(v) { activePort = v; return v; }

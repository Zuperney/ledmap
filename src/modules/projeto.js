import { ID_V1, TELAS_V1, projetoAtivo } from "./projetos.js";
import { tiles, EXTRAS, groups, nextG, cleanExtras, mnum, save, set_EXTRAS, set_groups, set_nextG, paineis, set_paineis, limpaPaineis, painelById, podarPaineis, gabsUsados, vistaM, set_vistaM, migrarVistasAntigas, migrarTransformacoes, marcarInicio, PIN_V, CW, CH, set_canvas } from "./core.js";
import { paraV3, palcoPlano, outrosPalcos, montarV3, limpaCanvas, resolverGabinetes } from "./modelo.js";
import { limpaBackup } from "./backup.js";
import { palcosState, guardarPalcos } from "./palcos.js";
import { garantirGabs, GABINETES } from "./gabinetes.js";
import { eletricaState, loadEletrica } from "./eletrica.js";
import { compState, loadComp } from "./composicao.js";
import { autoState, setAuto, sinalState, loadSinal, trechosState, loadTrechos, vjState, loadVJ, genlockState, loadGenlock, hubState, loadHub, materiaisState, loadMateriais, equipeState, loadEquipe, pdfState, loadPdf, oc, nextP, ports, routes, cellEl, activePort, applyOc, setActivePort, ksave, set_ports, set_routes, set_nextP, set_oc, set_activePort } from "./cabeamento.js";
import { commitAndReload } from "./telas.js";
import { tById, pmsg, saveFile } from "./exportar.js";
import { refreshM } from "./rig-edicao.js";
import { setActive } from "./screens.js";
import { refreshSelects } from "./tabela.js";
import { placeC } from "./canvas-edicao.js";
import { renderCabM } from "./rig-cabos.js";

let fileIn;

// Projeto no formato v3 (modelo.js): o palco aberto, montado aqui no formato plano, mais os palcos guardados (palcos.js)
export function buildProject() {
    var ps = palcosState();
    return montarV3(palcoAberto(), { outros: ps.outros, ordem: ps.ordem, gabinetesOutros: ps.gabinetes, processadores: ps.processadores, cenarios: ps.cenarios, programacao: ps.programacao });
  }

function palcoAberto() {
    return {
      tipo: "ledmap",
      versao: 2,
      palco: palcosState().ativo,
      canvas: { w: CW, h: CH },
      pinV: PIN_V, // regras de transformação: pin padrão embaixo no meio, grupos com pin próprio e membros relativos
      exportadoEm: new Date().toISOString(),
      projeto: (function () { var a = projetoAtivo() || {}; return { nome: a.nome || "", cliente: a.cliente || "", local: a.local || "", data: a.data || "", obs: a.obs || "" }; })(),
      telas: tiles.map(function (t) { return { id: t.id, nome: t.name, x: t.cx, y: t.cy, screen: t.grp || "", painel: t.pn || "", mx: t.mx, my: t.my }; }),
      paineis: paineis.map(function (p) { return { id: p.id, nome: p.name, pinoX: p.gx || 0, pinoAltura: p.gy || 0, pinoRecuo: p.gz || 0, pino: p.pv || "b", giroX: p.rx || 0, giroY: p.ry || 0, giroZ: p.rz || 0 }; }),
      vistaAtual: vistaM,
      extras: EXTRAS.map(function (e) { return { id: e.id, nome: e.name, tipo: e.kind, gabinete: e.cab, largura: e.w, altura: e.h, mx: e.mx, my: e.my, cx: e.cx, cy: e.cy, recortes: e.off || [], profundidade: e.z || 0, giroX: e.rx || 0, giroY: e.ry || 0, giroZ: e.rz || 0, pivo: e.pv || "b", oculto: !!e.oc, travado: !!e.tv, blocos: e.bl || null }; }),
      gabinetes: gabsUsados(EXTRAS),
      screens: groups.map(function (g) { var o = { id: g.id, nome: g.name }; if (g.processador) o.processador = g.processador; if (g.backup) o.backup = g.backup; return o; }),
      proximaScreen: nextG,
      eletrica: eletricaState(),
      composicao: compState(),
      cabeamento: {
        sinal: sinalState().sinal,
        sinalScreens: sinalState().sinalScreens,
        maxPortasScreen: sinalState().maxPortas,
        distribuicao: autoState(),
        overclock: oc,
        proximaPorta: nextP,
        portas: ports.map(function (pt) { return { id: pt.id, n: pt.n, nome: pt.name, travada: !!pt.fixa }; }),
        rotas: routes,
        // meio físico do processador até o LED (F3), só das Screens que existem
        genlock: genlockState(), // sync comum nos processadores do palco (verificar fluxo)
        programacaoVJ: vjState(), // palco com VJ (F6): cada processador precisa de programa, load-in e preview
        hub: hubState(), // HUB editado (null = o gerado do projeto)
        materiais: materiaisState(), // lista de materiais (F8): reserva por categoria e saídas por distro
        equipe: equipeState(), // estimativa de equipe (F8), hipótese editável
        pdf: pdfState(), // PDF por folhas e público: folhas, papel, escala e checklist
        trechos: trechosState().filter(function (t) { return t.de !== "proc" || groups.some(function (g) { return g.id === t.para; }); })
      }
    };
  }

function whole(v, lo, hi) {
    var n = Number(v);
    return isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null;
  }

function idNum(id) { return parseInt(id.slice(1), 10) || 0; }

/* formato antigo (v1): as telas fixas tinham ids como "2a"; agora todas são telas comuns, numeradas */
function converterV1(o) {
    var extras = TELAS_V1.map(function (b) { return { id: b.id, nome: b.name, tipo: b.kind, largura: b.w, altura: b.h, mx: b.mx, my: b.my, cx: b.cx, cy: b.cy }; });
    var emap = {}, nid = 10;
    (Array.isArray(o.extras) ? o.extras : []).forEach(function (e) {
      if (!e || typeof e !== "object") return;
      var id = String(nid++); emap[String(e.id)] = id;
      extras.push(Object.assign({}, e, { id: id }));
    });
    function rid(old) { old = String(old); return ID_V1[old] || emap[old] || null; }
    var telas = [];
    (Array.isArray(o.telas) ? o.telas : []).forEach(function (t) { var id = t && rid(t.id); if (id) telas.push(Object.assign({}, t, { id: id })); });
    var cab = o.cabeamento && typeof o.cabeamento === "object" ? o.cabeamento : {}, rotas = {};
    Object.keys(cab.rotas || {}).forEach(function (pid) {
      rotas[pid] = (Array.isArray(cab.rotas[pid]) ? cab.rotas[pid] : []).map(function (k) {
        if (typeof k !== "string") return k;
        var i = k.indexOf(":"), n = i > 0 ? rid(k.slice(0, i)) : null;
        return n ? n + k.slice(i) : "";
      }).filter(Boolean);
    });
    return Object.assign({}, o, { tipo: "ledmap", versao: 2, extras: extras, telas: telas, cabeamento: Object.assign({}, cab, { rotas: rotas }) });
  }

// Aplica um projeto v1, v2 ou v3. Tudo vira v3 (paraV3) e o app abre o palco ativo no formato plano; os outros palcos
// ficam guardados (palcos.js). Painéis ou canvas diferentes exigem recriar o desenho: grava, recarrega e aplica de novo.
// aba: onde reabrir se precisar recarregar (o desfazer passa a aba em que está; importar vai para a Screen)
export function applyProject(o, aba) {
    if (o && typeof o === "object" && o.tipo === "mapa-telas-led") o = converterV1(o);
    var o3 = paraV3(o); // lança erro se não for projeto do Led Map ou se for de versão mais nova
    o = palcoPlano(o3);
    var pend = JSON.stringify(o3), cv = limpaCanvas(o.canvas);
    // os outros palcos só são gravados quando o arquivo é aceito (antes de recarregar ou ao terminar de aplicar)
    var guardar = function () { guardarPalcos({ ativo: o.palco, ordem: o3.palcos.map(function (p) { return p.id; }), outros: outrosPalcos(o3), gabinetes: o3.gabinetes, processadores: o3.processadores, cenarios: o3.cenarios, programacao: o3.programacao }); };
    garantirGabs(o.gabinetes);
    set_vistaM(o.vistaAtual);
    // projetos de antes do giro: painéis em vistas de montagem (paredes, teto...) viram painéis girados no mesmo lugar.
    // A conversão usa a posição final de cada painel (a de "telas") e devolve a posição nova para as duas listas.
    // (o JSON não é alterado: ele volta inteiro depois da recarga e seria convertido de novo em cima do convertido)
    var telasPos = {}, migrados = {}, posMig = {};
    (Array.isArray(o.telas) ? o.telas : []).forEach(function (t) { if (t && typeof t.id === "string") telasPos[t.id] = t; });
    if (Array.isArray(o.extras)) {
      var crus = o.extras.map(function (x) {
        if (!x || typeof x !== "object") return null;
        var tp = telasPos[String(x.id)], c = { id: x.id, name: x.nome, kind: x.tipo, cab: x.gabinete, w: x.largura, h: x.altura, mx: x.mx, my: x.my, cx: x.cx, cy: x.cy, grp: "", off: x.recortes, z: x.profundidade, rx: x.giroX, ry: x.giroY, rz: x.giroZ, pv: x.pivo, oc: x.oculto === true, tv: x.travado === true, bl: x.blocos, pl: x.vista };
        if (x.vista && tp && mnum(tp.mx) !== null && mnum(tp.my) !== null) { c.mx = tp.mx; c.my = tp.my; }
        return c;
      });
      migrados = migrarVistasAntigas(crus.filter(Boolean), o.vistas);
      crus.forEach(function (c) { if (c && migrados[c.id]) posMig[String(c.id)] = { mx: c.mx, my: c.my }; });
      var ne = cleanExtras(crus);
      // estrutura (o que exige recriar o desenho) × campos vivos (recuo, giro e pivô: aplicados no lugar)
      var sig = function (l) { return JSON.stringify(l.map(function (e) { return [e.id, e.name, e.kind, e.cab, e.w, e.h, e.mx, e.my, e.cx, e.cy, (e.off || []).join(","), JSON.stringify(e.bl || null)]; })); };
      if (sig(ne) === sig(EXTRAS)) {
        var vivos = {};
        ne.forEach(function (x) { vivos[x.id] = x; });
        EXTRAS.concat(tiles).forEach(function (t) { var x = vivos[t.id]; if (x) ["z", "rx", "ry", "rz", "pv", "oc", "tv"].forEach(function (k) { t[k] = x[k]; }); });
      } else {
        var prevEx = EXTRAS, prevCv = { w: CW, h: CH };
        set_EXTRAS(ne); set_canvas(cv); guardar();
        if (!commitAndReload(aba || "c", pend)) { set_EXTRAS(prevEx); set_canvas(prevCv); throw new Error("Não consegui criar os painéis neste navegador."); }
        return "recarregando para criar os painéis…";
      }
    }
    if (cv.w !== CW || cv.h !== CH) {
      var antes = { w: CW, h: CH };
      set_canvas(cv); guardar();
      if (!commitAndReload(aba || "c", pend)) { set_canvas(antes); throw new Error("Não consegui mudar o canvas neste navegador."); }
      return "recarregando para mudar o canvas…";
    }
    var ng = [], gseen = {};
    (Array.isArray(o.screens) ? o.screens : []).forEach(function (g) {
      if (g && typeof g.id === "string" && /^g\d{1,6}$/.test(g.id) && typeof g.nome === "string" && !gseen[g.id]) {
        gseen[g.id] = 1;
        var ng1 = { id: g.id, name: g.nome.slice(0, 40) };
        if (typeof g.processador === "string" && /^p\d{1,6}$/.test(g.processador)) ng1.processador = g.processador; // processador do projeto (F2), por id
        if (limpaBackup(g.backup)) ng1.backup = limpaBackup(g.backup); // backup de porta: "mesmo" ou o id de outro processador
        ng.push(ng1);
      }
    });
    var nt = {}, count = 0;
    (Array.isArray(o.telas) ? o.telas : []).forEach(function (t) {
      if (!t || typeof t.id !== "string" || !tById[t.id]) return;
      var x = whole(t.x, -20000, 20000), y = whole(t.y, -20000, 20000);
      if (x === null || y === null) return;
      var pm = posMig[t.id] || t;
      nt[t.id] = { x: x, y: y, grp: (typeof t.screen === "string" && gseen[t.screen]) ? t.screen : "", pn: typeof t.painel === "string" ? t.painel : "", mx: mnum(pm.mx), my: mnum(pm.my) };
      count++;
    });
    if (!count && tiles.length) throw new Error("Nenhum painel reconhecido no arquivo.");
    guardar();
    var cab = (o.cabeamento && typeof o.cabeamento === "object") ? o.cabeamento : {};
    var np = [], pseen = {};
    (Array.isArray(cab.portas) ? cab.portas : []).forEach(function (pt) {
      if (pt && typeof pt.id === "string" && /^p\d{1,6}$/.test(pt.id) && !pseen[pt.id] && typeof pt.nome === "string" && Number(pt.n) >= 1) {
        pseen[pt.id] = 1;
        np.push({ id: pt.id, n: Math.floor(Number(pt.n)), name: pt.nome.slice(0, 24), fixa: !!pt.travada });
      }
    });
    var nr = {}, used = {}, nCab = 0;
    np.forEach(function (pt) {
      var r = (cab.rotas && Array.isArray(cab.rotas[pt.id])) ? cab.rotas[pt.id] : [];
      nr[pt.id] = r.filter(function (k) {
        if (typeof k !== "string" || !cellEl[k] || used[k]) return false;
        used[k] = 1;
        return true;
      });
      nCab += nr[pt.id].length;
    });

    set_paineis(limpaPaineis((Array.isArray(o.paineis) ? o.paineis : []).map(function (p) { return p && { id: p.id, name: p.nome, rx: p.giroX, ry: p.giroY, rz: p.giroZ, gx: p.pinoX, gy: p.pinoAltura, gz: p.pinoRecuo, pv: p.pino }; })));
    tiles.forEach(function (t) {
      var n = nt[t.id];
      if (n) {
        t.cx = n.x; t.cy = n.y; t.grp = n.grp; t.pn = n.pn && painelById(n.pn) ? n.pn : "";
        if (n.mx !== null && n.my !== null) { t.mx = n.mx; t.my = n.my; }
      }
    });
    podarPaineis();
    // arquivo de antes das regras de transformação: grupos ganham pin e o pin padrão vai para baixo, sem mover nada
    migrarTransformacoes(o.pinV !== PIN_V);
    marcarInicio();
    refreshM();
    set_groups(ng);
    set_nextG(Math.max(Number(o.proximaScreen) || 1, ng.reduce(function (a, g) { return Math.max(a, idNum(g.id)); }, 0) + 1));
    set_ports(np);
    set_routes(nr);
    set_nextP(Math.max(Number(cab.proximaPorta) || 1, np.reduce(function (a, pt) { return Math.max(a, idNum(pt.id), pt.n); }, 0) + 1));
    if (!ports.length) {
      ports.push({ id: "p" + nextP, n: nextP, name: "P" + nextP });
      routes["p" + nextP] = [];
      (set_nextP(nextP + 1), nextP - 1);
    }
    loadEletrica(o.eletrica);
    loadComp(o.composicao);
    set_oc(!!cab.overclock);
    loadSinal(cab.sinal, cab.sinalScreens, cab.maxPortasScreen);
    loadVJ(cab.programacaoVJ);
    loadGenlock(cab.genlock);
    loadHub(cab.hub);
    loadMateriais(cab.materiais);
    loadEquipe(cab.equipe);
    loadPdf(cab.pdf);
    loadTrechos(cab.trechos);
    setAuto(cab.distribuicao);
    set_activePort(ports[0].id);
    setActive(null);
    refreshSelects();
    placeC();
    save();
    applyOc();
    setActivePort(activePort);
    ksave();
    renderCabM();
    return "Painéis: " + count + " · screens: " + ng.length + " · portas: " + np.length + " · gabinetes cabeados: " + nCab + ".";
  }

// Texto de um arquivo de fora (Importar, Abrir, colar): gabinete com o id de um da biblioteca e outros dados ganha id
// novo. Só na entrada: desfazer, trocar de palco e recarregar não passam por aqui, para que uma edição feita na
// biblioteca continue valendo no projeto aberto.
export function conciliarGabs(txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { return txt; } // quem aplica avisa que o JSON é inválido
    var r = resolverGabinetes(o, GABINETES);
    return r === o ? txt : JSON.stringify(r);
  }

export function loadText(txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { pmsg("O texto não é um JSON válido."); return; }
    try { pmsg("Projeto carregado: " + applyProject(o)); } catch (e) { pmsg(e.message); }
  }

export function init() {
  document.getElementById("proj-export").addEventListener("click", function () {
      saveFile(((projetoAtivo() || {}).nome || "ledmap").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() + ".json", JSON.stringify(buildProject(), null, 2));
    });
  fileIn = document.getElementById("proj-file");
  var pimp = document.getElementById("proj-import");
  if (pimp) pimp.addEventListener("click", function () { fileIn.click(); });
  fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { pmsg("Arquivo grande demais para ser um projeto."); fileIn.value = ""; return; }
      var rd = new FileReader();
      rd.onload = function () { loadText(conciliarGabs(String(rd.result))); fileIn.value = ""; };
      rd.onerror = function () { pmsg("Não consegui ler o arquivo."); fileIn.value = ""; };
      rd.readAsText(f);
    });
  document.getElementById("json-fill").addEventListener("click", function () {
      document.getElementById("json-text").value = JSON.stringify(buildProject(), null, 2);
      pmsg("JSON atual na caixa de texto. Selecione tudo para copiar.");
    });
  document.getElementById("json-load").addEventListener("click", function () {
      loadText(conciliarGabs(document.getElementById("json-text").value));
    });
}


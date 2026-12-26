import { svgM, rowsEl, tiles, fmt, selected, gM, save, FLOOR, mnum, pnome, membrosPainel, painelById, novoPainel, podarPaineis, res, existe, EXTRAS, vistaM, el, text, gravarVivo, INICIO, set_paineis } from "./core.js";
import { updInsp } from "./gaveta.js";
import { placeM, fitM, guideMV, guideMH, boundsM, statM, desenharPaineis, desenharFurosM, reordenarM, faceM } from "./rig.js";
import { VISTAS, caixa, caixaDe, desprojetar, projetar, pivo, encara, matrizEixo, matriz, multiplicar, noEspacoDe, pai, aplicar, transposta, eixosDaVista } from "./espaco.js";
import { cabOn, renderCabM, viewM } from "./rig-cabos.js";
import { tById, pmsg } from "./exportar.js";
import { select, atualizarTags } from "./tabela.js";
import { renderCartao, grupoAberto, membroAbertoId, aplicarVivoLista } from "./rig-cartao.js";
import { pinGrupo, girarGrupo, formarGrupo, soltarDoGrupo, pinNoPalco } from "./grupos.js";
import { best } from "./canvas-edicao.js";
import { twoStep, routes } from "./cabeamento.js";
import { curTab } from "./abas.js";
import { excluirPaineis, openAdd, duplicarPainel, commitAndReload } from "./telas.js";
import { caixaRig } from "./rig-cartao.js";

let editM, dragM, magnetM, btnMagM;

function toWorldM(e) {
    var pt = svgM.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svgM.getScreenCTM().inverse());
  }

function rowM(t) {
    var c = rowsEl.children[tiles.indexOf(t)];
    if (c) { var P = pinNoPalco(t); c.querySelector(".mpos").textContent = fmt(P[0]) + " , " + fmt(P[1]); } // o pin no palco
    updInsp();
  }

export function refreshM() {
    tiles.forEach(function (t) { rowM(t); });
    fitM();
    syncMPanel();
    if (cabOn) renderCabM();
  }

// o cartão do painel mostra a seleção; aqui só se avisa que ela mudou
export function syncMPanel() {
    syncGrupo();
    desenharPaineis();
    desenharAlca();
  }

// ---- gizmo de giro: em volta do pin, no plano da tela ----
// Ferramenta Girar: anel inteiro em volta do pin (arraste o anel). Ferramenta Selecionar: um puxador acima da seleção,
// como nos programas de desenho. Gira no eixo que aponta para quem olha (Frente → Z, Topo → Y, laterais → X), exato
// em qualquer vista e com qualquer giro anterior; o passo vem de "Giro". Cada passo parte do giro do começo do arrasto
// (sem somar erro). Grupo selecionado: gira o grupo em volta do pin dele (os membros não mudam).
var alca = null, giro = null, ANEL_PX = 64, HASTE_PX = 26;
var alcaLigada = false; // true = ferramenta Girar (anel)
export function setAlcaLigada(on) { alcaLigada = !!on; desenharAlca(); }
function anguloTela(e, px, py) { var w = toWorldM(e); return Math.atan2(-(w.y - py), w.x - px); }
export function desenharAlca() {
    if (!svgM) return;
    if (!alca) {
      alca = el("g", { "class": "alca" }, svgM);
      alca.anel = el("circle", { "class": "alca-anel" }, alca);
      alca.toque = el("circle", { "class": "alca-toque" }, alca);
      alca.linha = el("line", { "class": "alca-l" }, alca);
      alca.piv = el("circle", { "class": "alca-p" }, alca);
      alca.bot = el("circle", { "class": "alca-b" }, alca);
      alca.txt = text(alca, "alca-t", 0, 0, 0.34, "");
      alca.bot.addEventListener("pointerdown", iniciarGiro);
      alca.toque.addEventListener("pointerdown", iniciarGiro);
    }
    var t = selected && tById[selected], on = !!(editM && !dragM && !laco && t && !t.tv && !t.oc && !recorte && mselM.length < 2);
    alca.style.display = on ? "" : "none";
    desenharCruz(); // a cruz de mover vale para o Selecionar
    if (!on) return;
    if (!giro && svgM.lastChild !== alca) svgM.appendChild(alca); // por cima de tudo
    var pn = grupoAberto(), pg = pn && painelById(pn);
    var V = VISTAS[vistaM], P = projetar(vistaM, pg ? pinGrupo(pg) : pivo(t)), px = P[0], py = FLOOR - P[1];
    var k = (grosso ? 1.35 : 1) / pxPorMetro(), a = giro ? giro.a : Math.PI / 2, bx, by, R = ANEL_PX * k;
    alca.anel.style.display = alca.toque.style.display = alcaLigada ? "" : "none";
    if (alcaLigada) {
      bx = px + R * Math.cos(a); by = py - R * Math.sin(a);
      [alca.anel, alca.toque].forEach(function (c) { c.setAttribute("cx", px); c.setAttribute("cy", py); c.setAttribute("r", R); });
      alca.anel.setAttribute("class", "alca-anel eixo-" + V.eixo.slice(1));
      alca.toque.setAttribute("stroke-width", 18 * k);
      alca.linha.setAttribute("x1", px); alca.linha.setAttribute("y1", py);
    } else {
      var c = caixaDe(conjunto(t, false).lista, vistaM), tx = (c.u0 + c.u1) / 2, ty = FLOOR - c.v1;
      if (giro) { bx = px + giro.r * Math.cos(a); by = py - giro.r * Math.sin(a); alca.linha.setAttribute("x1", px); alca.linha.setAttribute("y1", py); }
      else { bx = tx; by = Math.min(ty - HASTE_PX * k, FLOOR - (c.v0 + c.v1) / 2 - (CRUZ_PX + 22) * k); alca.linha.setAttribute("x1", tx); alca.linha.setAttribute("y1", ty); }
    }
    alca.linha.setAttribute("x2", bx); alca.linha.setAttribute("y2", by);
    alca.piv.setAttribute("cx", px); alca.piv.setAttribute("cy", py); alca.piv.setAttribute("r", 4.5 * k); alca.piv.setAttribute("stroke-width", 1.5 * k);
    alca.bot.setAttribute("cx", bx); alca.bot.setAttribute("cy", by); alca.bot.setAttribute("r", 7 * k);
    alca.txt.setAttribute("x", bx + 12 * k); alca.txt.setAttribute("y", by); alca.txt.style.fontSize = 12 * k + "px";
    alca.txt.textContent = giro ? (giro.aplicado > 0 ? "+" : "") + fmt(giro.aplicado) + "°" : !alcaLigada ? "" : (pg ? "Grupo" : V.eixo.slice(1).toUpperCase() + " " + fmt(t[V.eixo] || 0) + "°");
  }
function iniciarGiro(e) {
    var t = selected && tById[selected];
    if (!t) return;
    e.stopPropagation(); e.preventDefault();
    var pn = grupoAberto(), pg = pn && painelById(pn);
    var P = projetar(vistaM, pg ? pinGrupo(pg) : pivo(t)), px = P[0], py = FLOOR - P[1], a = anguloTela(e, px, py), V = VISTAS[vistaM];
    var w0 = toWorldM(e);
    giro = { r: Math.hypot(w0.x - px, w0.y - py), t: t, px: px, py: py, ult: a, acc: 0, a: a, grupo: pg ? pn : null, w: V.w, aplicado: 0 };
    // guarda o giro do começo; cada passo gira a partir daqui (um arredondamento só, sem acumular erro)
    if (pg) giro.gIni = { rx: pg.rx, ry: pg.ry, rz: pg.rz };
    else giro.Mini = matriz(t);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
function moverGiro(e) {
    var a = anguloTela(e, giro.px, giro.py), d = a - giro.ult;
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    giro.ult = a; giro.acc += d; giro.a = a;
    var passo = Number(document.getElementById("m-gpasso").value) || 5;
    // gira em volta do eixo de quem olha: anti-horário na tela = positivo
    var g = Math.round(giro.acc * 180 / Math.PI / passo) * passo;
    if (g !== giro.aplicado) {
      var Rd = matrizEixo(giro.w, g), lista;
      if (giro.grupo) lista = girarGrupo(giro.grupo, Rd, giro.gIni);
      else {
        // giro no palco = Rd · giro do começo; o painel guarda o relativo ao pai (o pin fica)
        var t = giro.t, n = noEspacoDe(pai(t), t, pivo(t), multiplicar(Rd, giro.Mini));
        t.rx = n.rx; t.ry = n.ry; t.rz = n.rz;
        lista = [t];
      }
      giro.aplicado = g;
      lista.forEach(placeM); reordenarM(); statM(); desenharPaineis(); renderCartao();
      if (cabOn) renderCabM();
    }
    desenharAlca();
  }
function fimGiro() {
    if (!giro) return;
    if (!giro.grupo) gravarVivo([giro.t]); // o grupo grava com o save (lista de grupos)
    giro = null; ignorarAte = performance.now() + 350;
    save(); fitM(); desenharAlca();
  }

// ---- cruz de mover: com Selecionar e algo selecionado, uma cruz no meio da caixa do conjunto na vista ----
// Arrastar o braço da horizontal move só na horizontal da vista; o da vertical, só na vertical; o centro, livre.
// É o mesmo arrasto do painel (passo, ímã pelo contorno do conjunto, desfazer), com um eixo travado. Os braços têm a
// cor do eixo do palco que andam (Frente: X e Y; Topo: X e Z; laterais: Z e Y) e tamanho fixo na tela (maior no toque).
var cruz = null, CRUZ_PX = 46;
var grosso = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
function svgEl(tag, cls, pai) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); if (cls) e.setAttribute("class", cls); pai.appendChild(e); return e; }
function criarCruz() {
    cruz = svgEl("g", "cruz", svgM);
    cruz.h = svgEl("path", "cruz-braco", cruz);
    cruz.v = svgEl("path", "cruz-braco", cruz);
    cruz.c = svgEl("circle", "cruz-c", cruz);
    // áreas de toque largas e invisíveis por cima do desenho (o centro por último: ganha do cruzamento dos braços)
    cruz.hh = svgEl("line", "cruz-hit", cruz); cruz.hh.setAttribute("data-eixo", "u");
    cruz.vh = svgEl("line", "cruz-hit", cruz); cruz.vh.setAttribute("data-eixo", "v");
    cruz.ch = svgEl("circle", "cruz-hit", cruz); cruz.ch.setAttribute("data-eixo", ""); cruz.ch.setAttribute("stroke-width", 0); // sem traço: 1 unidade do desenho é 1 m e cobriria os braços
    [cruz.hh, cruz.vh, cruz.ch].forEach(function (h) { svgEl("title", null, h); h.addEventListener("pointerdown", iniciarCruz); });
  }
// quem a cruz arrasta: a seleção de vários ou o painel selecionado (o grupo dele, se aberto como um painel)
function cruzAlvo() {
    if (mselM.length >= 2) { var t0 = tById[mselM[0]]; return t0 ? { t: t0, naSel: true } : null; }
    var t = selected && tById[selected];
    return t ? { t: t, naSel: false } : null;
  }
function pxPorMetro() {
    var r = svgM.getBoundingClientRect(), vb = svgM.viewBox && svgM.viewBox.baseVal;
    return (r.width || 1) / ((vb && vb.width) || (boundsM.x1 - boundsM.x0) || 1);
  }
export function desenharCruz() {
    if (!svgM) return;
    if (!cruz) criarCruz();
    if (dragM && alca) alca.style.display = "none"; // arrastando, o puxador sai e volta no fim
    var a = !giro && !laco && editM && !alcaLigada && !recorte && cruzAlvo(), cj = a && conjunto(a.t, a.naSel);
    var on = !!(cj && cj.lista.length && !cj.lista.some(function (o) { return o.tv; }) && !cj.lista.every(function (o) { return o.oc; }));
    cruz.style.display = on ? "" : "none";
    if (!on) return;
    if (!dragM && svgM.lastChild !== cruz) svgM.appendChild(cruz); // por cima de tudo (no meio do arrasto, sem mexer: perderia o ponteiro)
    var c = caixaDe(cj.lista, vistaM), x = (c.u0 + c.u1) / 2, y = FLOOR - (c.v0 + c.v1) / 2;
    var k = (grosso ? 1.35 : 1) / pxPorMetro(), A = CRUZ_PX * k, P = 12 * k, L = 6.5 * k, R = 7 * k, E = eixosDaVista(vistaM);
    cruz.h.setAttribute("d", "M" + (x - A) + " " + y + "H" + (x + A) + "M" + (x + A) + " " + y + "l" + (-P) + " " + (-L) + "v" + 2 * L + "zM" + (x - A) + " " + y + "l" + P + " " + (-L) + "v" + 2 * L + "z");
    cruz.v.setAttribute("d", "M" + x + " " + (y - A) + "V" + (y + A) + "M" + x + " " + (y - A) + "l" + (-L) + " " + P + "h" + 2 * L + "zM" + x + " " + (y + A) + "l" + (-L) + " " + (-P) + "h" + 2 * L + "z");
    cruz.h.setAttribute("class", "cruz-braco eixo-" + E.h.nome.toLowerCase() + (dragM && dragM.eixo === "u" ? " ativo" : ""));
    cruz.v.setAttribute("class", "cruz-braco eixo-" + E.v.nome.toLowerCase() + (dragM && dragM.eixo === "v" ? " ativo" : ""));
    cruz.h.setAttribute("stroke-width", 2.5 * k); cruz.v.setAttribute("stroke-width", 2.5 * k);
    cruz.c.setAttribute("cx", x); cruz.c.setAttribute("cy", y); cruz.c.setAttribute("r", R); cruz.c.setAttribute("stroke-width", 2 * k);
    cruz.c.setAttribute("class", "cruz-c" + (dragM && dragM.cruz && !dragM.eixo ? " ativo" : ""));
    cruz.hh.setAttribute("x1", x - A - P / 2); cruz.hh.setAttribute("x2", x + A + P / 2); cruz.hh.setAttribute("y1", y); cruz.hh.setAttribute("y2", y);
    cruz.vh.setAttribute("x1", x); cruz.vh.setAttribute("x2", x); cruz.vh.setAttribute("y1", y - A - P / 2); cruz.vh.setAttribute("y2", y + A + P / 2);
    cruz.hh.setAttribute("stroke-width", 22 * k); cruz.vh.setAttribute("stroke-width", 22 * k);
    cruz.ch.setAttribute("cx", x); cruz.ch.setAttribute("cy", y); cruz.ch.setAttribute("r", 15 * k);
    cruz.hh.firstChild.textContent = "Arraste para mover só na horizontal (" + E.h.nome + ")";
    cruz.vh.firstChild.textContent = "Arraste para mover só na vertical (" + E.v.nome + ")";
    cruz.ch.firstChild.textContent = "Arraste para mover livre";
  }
function iniciarCruz(e) {
    if (e.button) return; // botão do meio e direito seguem para a vista e o menu
    var a = cruzAlvo();
    if (!a || !editM) return;
    e.stopPropagation();
    iniciarArrasto(e, a.t, a.naSel, e.currentTarget.getAttribute("data-eixo") || null, cruz);
  }

// multisseleção do Rig (Shift ou Ctrl + clique, ou o modo de seleção do botão Grupo, que serve no celular)
var mselM = [], modoSel = false;

export function modoSelM() { return modoSel; }

export function sairModoSel() { modoSel = false; mselM = []; marcarMsel(); }

export function mselLista() { return mselM.slice(); }

// "Selecionar vários" (no cartão): cada toque marca ou desmarca um painel; o painel aberto já entra
export function iniciarSelecao() {
    modoSel = true;
    mselM = selected && tById[selected] ? [selected] : [];
    marcarMsel();
  }

export function desagrupar(pn) {
    if (!pn) return;
    var m = membrosPainel(pn);
    m.forEach(soltarDoGrupo); // cada painel fica com os valores no palco: nada se move
    gravarVivo(m);
    podarPaineis();
    pmsg("Grupo desfeito.");
    save(); refreshM(); atualizarTags();
  }

function marcarMsel() {
    tiles.forEach(function (t) { gM[t.id].classList.toggle("msel", mselM.indexOf(t.id) >= 0); });
    syncGrupo(); desenharCruz();
  }

export function toggleMselM(id) {
    if (!mselM.length && selected && selected !== id) mselM.push(selected);
    var i = mselM.indexOf(id);
    if (i >= 0) mselM.splice(i, 1); else mselM.push(id);
    marcarMsel();
  }

export function limparMselM() { if (mselM.length) { mselM = []; marcarMsel(); } }

// painéis que o botão Excluir apaga: a multisseleção ou o painel selecionado
export function selecaoM() {
    if (mselM.length) return mselM.slice();
    var pn = grupoAberto(); // o grupo selecionado como um painel: excluir leva o grupo inteiro
    if (pn) return membrosPainel(pn).map(function (t) { return t.id; });
    return selected && tById[selected] ? [selected] : [];
  }

function syncGrupo() { renderCartao(); }

function clicarGrupo() {
    if (mselM.length < 2) return;
    var p = novoPainel();
    formarGrupo(p, mselM.map(function (id) { return tById[id]; }).filter(Boolean)); // pin no meio de baixo da caixa: nada se move
    podarPaineis();
    pmsg(pnome(p) + " criado com " + mselM.length + " painéis. Com Mover ligado, o grupo se move junto.");
    var primeiro = mselM[0];
    modoSel = false; mselM = [];
    marcarMsel(); save(); refreshM(); atualizarTags();
    select(primeiro);
  }

// ---- Recortar: tirar ou devolver gabinetes de um painel (triângulo, escada, vão...) ----
// Cada toque alterna o gabinete; arrastando, repete a mesma ação nos gabinetes por onde passa.
// Ao desligar (ou sair de Editar) grava e recarrega: cabeamento, elétrica e composição passam a ignorar os recortados.
var recorte = false, pintar = null, mudou = false;

// gabinete sob o dedo: o ponto volta para o desenho da frente do painel (desfaz a afim da vista)
function celulaEm(t, e) {
    var f = faceM[t.id], m = f && f.style.display !== "none" && f.getScreenCTM();
    if (!m) return null;
    var pt = svgM.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    var p = pt.matrixTransform(m.inverse()), q = res(t);
    var c = Math.floor(p.x / q.mw), r = Math.floor(p.y / q.mh);
    return c >= 0 && r >= 0 && c < q.cols && r < q.rows ? { c: c, r: r, q: q } : null;
  }

function aplicarRecorte(t, cel, tirar) {
    var k = cel.c + ":" + cel.r, off = Array.isArray(t.off) ? t.off.slice() : [];
    if (tirar === !existe(cel.q, cel.c, cel.r)) return; // já está como o gesto quer
    if (tirar) {
      if (cel.q.n <= 1) { pmsg("O painel precisa de pelo menos um gabinete."); return; }
      off.push(k);
    } else off = off.filter(function (x) { return x !== k; });
    t.off = off;
    EXTRAS.forEach(function (x) { if (x.id === t.id) x.off = off.slice(); });
    desenharFurosM(t);
    mudou = true;
  }

function concluirRecorte() {
    // rotas de cabo não podem passar por gabinete que não existe mais
    Object.keys(routes).forEach(function (pid) {
      routes[pid] = routes[pid].filter(function (k) {
        var p = k.split(":"), t = tById[p[0]];
        return !t || existe(res(t), +p[1], +p[2]);
      });
    });
    try { localStorage.setItem("ledmap-msg", "Recorte salvo."); } catch (e) {}
    if (!commitAndReload((curTab || "m") + (selected ? ":" + selected : ""))) { try { localStorage.removeItem("ledmap-msg"); } catch (e) {} pmsg("Não consegui salvar o recorte neste navegador."); }
  }

var camAntes = null; // a câmera de antes de recortar, para voltar a ela
function setRecorte(on) {
    if (on && !recorte) camAntes = viewM.estado();
    recorte = on;
    var b = document.getElementById("m-rec");
    b.setAttribute("aria-pressed", String(on));
    tiles.forEach(function (t) { gM[t.id].classList.toggle("recorte", on); });
    // recortando, o cartão sai e o desenho fica com a largura toda; a barra fixa no topo diz o que fazer e conclui
    document.body.classList.toggle("recortando", on);
    document.getElementById("m-rec-barra").hidden = !on;
    desenharCruz(); // recortando, a cruz sai (o toque é dos gabinetes)
    if (on) {
      mudou = false;
      document.getElementById("m-rec-txt").textContent = "Recortando" + (selected ? " o painel " + selected : "") + ": toque nos gabinetes para tirar ou devolver; arraste para vários.";
      // o desenho muda de tamanho (o cartão e os outros quadros saem): traz o painel para o meio depois do novo tamanho
      var alvo = selected && tById[selected];
      if (alvo) setTimeout(function () { if (recorte) viewM.enquadrar(caixaRig([alvo])); }, 260);
    } else {
      var cam = camAntes; camAntes = null;
      if (cam) setTimeout(function () { if (!recorte) viewM.restaurar(cam); }, 260);
      if (mudou) { mudou = false; concluirRecorte(); }
    }
  }

// sair da aba Rig (ou do projeto) com o Recortar ligado grava o recorte
export function encerrarRecorte() { if (recorte) setRecorte(false); }

export function setEditM(on) {
    editM = on;
    document.getElementById("m-edit").setAttribute("aria-pressed", String(on));
    document.getElementById("m-edit-panel").hidden = !on;
    tiles.forEach(function (t) { gM[t.id].classList.toggle("edit", on); });
    viewM.setLock(on);
    if (!on) { dragM = null; giro = null; guideMV.classList.add("off"); guideMH.classList.add("off"); }
    syncMPanel();
  }

export function onDownM(e, t) {
    if (recorte) {
      var cel = celulaEm(t, e);
      if (!cel) return;
      if (selected !== t.id) select(t.id);
      pintar = { t: t, tirar: existe(cel.q, cel.c, cel.r) };
      aplicarRecorte(t, cel, pintar.tirar);
      gM[t.id].setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (!editM || e.shiftKey || e.ctrlKey || e.metaKey) return;
    // arrastar um painel que está numa seleção de vários leva a seleção inteira (e os grupos dela)
    var naSel = mselM.length >= 2 && mselM.indexOf(t.id) >= 0;
    if (modoSel && !naSel) return; // no modo de selecionar, tocar marca/desmarca (o clique cuida disso)
    if (!naSel) { limparMselM(); select(t.id); }
    iniciarArrasto(e, t, naSel, null, gM[t.id]);
  }

// quem anda junto com t: grupos inteiros (só o pin do grupo muda) e painéis soltos ou abertos sozinhos (no espaço do pai)
function conjunto(t, naSel) {
    var conj = {}, grs = {};
    (naSel ? mselM.map(function (id) { return tById[id]; }).filter(Boolean) : [t]).forEach(function (o) {
      if (o.pn && painelById(o.pn) && membroAbertoId() !== o.id) { grs[o.pn] = painelById(o.pn); membrosPainel(o.pn).forEach(function (m) { conj[m.id] = m; }); }
      else conj[o.id] = o;
    });
    return { lista: Object.keys(conj).map(function (k) { return conj[k]; }), grs: grs };
  }

// começa o arrasto do conjunto de t (pelo painel ou pela cruz); eixo "u" só na horizontal da vista, "v" só na
// vertical, null livre; alvo recebe o ponteiro até soltar
function iniciarArrasto(e, t, naSel, eixo, alvo) {
    var cj = conjunto(t, naSel), lista = cj.lista, grs = cj.grs;
    if (lista.some(function (o) { return o.tv; })) { pmsg("Tem painel travado nesse conjunto: destrave em Camadas para arrastar."); return; }
    var w = toWorldM(e);
    // arrastar move no plano da vista (Frente: X e altura; Topo: X e recuo; laterais: Z e altura);
    // o ímã e o passo valem para o contorno do conjunto na vista, não só para o painel puxado
    dragM = { t: t, wx: w.x, wy: w.y, sx: e.clientX, sy: e.clientY, moveu: false, eixo: eixo, cruz: alvo === cruz,
      todos: lista.filter(function (o) { return !(o.pn && grs[o.pn]); }).map(function (o) { var p = pai(o); return { t: o, x0: o.mx, y0: o.my, z0: o.z || 0, Mt: p ? transposta(p.M) : null }; }),
      grupos: Object.keys(grs).map(function (k) { var g = grs[k]; return { g: g, x0: g.gx || 0, y0: g.gy || 0, z0: g.gz || 0 }; }),
      lista: lista,
      ids: lista.map(function (o) { return o.id; }),
      cx: caixaDe(lista, vistaM) };
    alvo.setPointerCapture(e.pointerId);
    e.preventDefault();
    if (dragM.cruz) desenharCruz(); // o braço puxado fica em destaque
  }

// depois de arrastar (ou laçar), o clique que o navegador dispara em seguida não deve mexer na seleção
var ignorarAte = 0;
export function ignorarCliqueM() { return performance.now() < ignorarAte; }

function endDragM() {
    pintar = null;
    var was = dragM && dragM.moveu;
    if (was) { ignorarAte = performance.now() + 350; gravarVivo(dragM.lista); } // no Topo e nas laterais o recuo muda
    dragM = null;
    guideMV.classList.add("off");
    guideMH.classList.add("off");
    if (was) { save(); fitM(); }
    desenharAlca(); // puxador e cruz no lugar novo
  }

// ---- laço: com Mover ligado, arrastar no vazio desenha um retângulo e seleciona os painéis que ele toca ----
var laco = null, lacoEl = null;
function iniciarLaco(e) {
    var w = toWorldM(e);
    laco = { x: w.x, y: w.y, sx: e.clientX, sy: e.clientY };
    if (!lacoEl) { lacoEl = document.createElementNS("http://www.w3.org/2000/svg", "rect"); lacoEl.setAttribute("class", "laco"); }
    lacoEl.setAttribute("width", 0); lacoEl.setAttribute("height", 0);
    svgM.appendChild(lacoEl);
    svgM.setPointerCapture(e.pointerId);
  }
function moverLaco(e) {
    var w = toWorldM(e);
    lacoEl.setAttribute("x", Math.min(laco.x, w.x)); lacoEl.setAttribute("y", Math.min(laco.y, w.y));
    lacoEl.setAttribute("width", Math.abs(w.x - laco.x)); lacoEl.setAttribute("height", Math.abs(w.y - laco.y));
    laco.w = w;
  }
function fecharLaco(e) {
    var l = laco; laco = null;
    if (lacoEl && lacoEl.parentNode) lacoEl.parentNode.removeChild(lacoEl);
    if (!l || !l.w || Math.hypot(e.clientX - l.sx, e.clientY - l.sy) < 6) return;
    ignorarAte = performance.now() + 350;
    var x0 = Math.min(l.x, l.w.x), x1 = Math.max(l.x, l.w.x), y0 = Math.min(l.y, l.w.y), y1 = Math.max(l.y, l.w.y);
    var ids = tiles.filter(function (t) { var c = caixa(t, vistaM); return c.u0 < x1 && c.u1 > x0 && FLOOR - c.v1 < y1 && FLOOR - c.v0 > y0; }).map(function (t) { return t.id; });
    if (ids.length >= 2) { modoSel = false; mselM = ids; marcarMsel(); }
    else if (ids.length === 1) { limparMselM(); select(ids[0]); }
  }

export function init() {
  editM = false;
  dragM = null;
  magnetM = true;
  document.getElementById("m-edit").addEventListener("click", function () { setEditM(!editM); });
  svgM.addEventListener("pointermove", function (e) {
      if (pintar) { var cel = celulaEm(pintar.t, e); if (cel) aplicarRecorte(pintar.t, cel, pintar.tirar); return; }
      if (giro) { moverGiro(e); return; }
      if (laco) { moverLaco(e); return; }
      if (!dragM) return;
      if (!dragM.moveu) { if (Math.hypot(e.clientX - dragM.sx, e.clientY - dragM.sy) < 5) return; dragM.moveu = true; }
      var step = Number(document.getElementById("m-snap").value) || 0.5;
      var w = toWorldM(e), c = dragM.cx, bw = c.u1 - c.u0, bh = c.v1 - c.v0;
      // canto do contorno do conjunto na vista (U para a direita, V para cima), no passo; pela cruz, o eixo
      // travado fica onde estava (sem passo nem ímã nele)
      var su = dragM.eixo !== "v", sv = dragM.eixo !== "u";
      var nu = su ? Math.round((c.u0 + (w.x - dragM.wx)) / step) * step : c.u0;
      var nv = sv ? Math.round((c.v0 - (w.y - dragM.wy)) / step) * step : c.v0;
      var hx = null, hy = null;
      if (magnetM) {
        // ímã reforçado: alcance de 20 px na tela, encaixe pelo contorno do conjunto nas bordas e centros dos outros e no 0
        var T = 20 / ((svgM.getBoundingClientRect().width || 1) / (boundsM.x1 - boundsM.x0));
        var mxs = [{ v: nu, k: 0 }, { v: nu + bw, k: 0 }, { v: nu + bw / 2, k: 1 }];
        var mys = [{ v: nv, k: 0 }, { v: nv + bh, k: 0 }, { v: nv + bh / 2, k: 1 }];
        var txs = [{ v: 0, k: 0 }], tys = [{ v: 0, k: 0 }];
        tiles.forEach(function (o) {
          if (dragM.ids.indexOf(o.id) >= 0) return;
          var b = caixa(o, vistaM);
          txs.push({ v: b.u0, k: 0 }, { v: b.u1, k: 0 }, { v: (b.u0 + b.u1) / 2, k: 1 });
          tys.push({ v: b.v0, k: 0 }, { v: b.v1, k: 0 }, { v: (b.v0 + b.v1) / 2, k: 1 });
        });
        hx = su ? best(mxs, txs, T) : null; hy = sv ? best(mys, tys, T) : null;
        if (hx) nu += hx.d;
        if (hy) nv += hy.d;
      }
      var d = desprojetar(vistaM, nu - c.u0, nv - c.v0); // deslocamento no palco
      dragM.grupos.forEach(function (o) {
        o.g.gx = mnum(o.x0 + d[0]); o.g.gy = mnum(o.y0 + d[1]); o.g.gz = mnum(o.z0 - d[2]) || 0; // recuo é para trás (−Z)
      });
      dragM.todos.forEach(function (o) {
        var dl = o.Mt ? aplicar(o.Mt, d) : d; // membro aberto sozinho: o deslocamento no espaço do grupo
        o.t.mx = mnum(o.x0 + dl[0]);
        o.t.my = mnum(o.y0 + dl[1]);
        o.t.z = mnum(o.z0 - dl[2]) || 0;
      });
      dragM.lista.forEach(function (o) { placeM(o); rowM(o); });
      if (hx) { guideMV.setAttribute("x1", hx.line); guideMV.setAttribute("x2", hx.line); }
      if (hy) { guideMH.setAttribute("y1", FLOOR - hy.line); guideMH.setAttribute("y2", FLOOR - hy.line); }
      guideMV.classList.toggle("off", !hx);
      guideMH.classList.toggle("off", !hy);
      if (d[2]) reordenarM();
      syncMPanel(); statM();
      if (cabOn) renderCabM();
    });
  svgM.addEventListener("pointerdown", function (e) {
    if (!editM || recorte || giro || e.button === 2 || (e.target.closest && e.target.closest(".scr, .alca, .cruz"))) return;
    iniciarLaco(e); desenharCruz(); // laçando, a cruz sai do caminho
  });
  svgM.addEventListener("pointerup", function (e) { if (giro) { fimGiro(); return; } if (laco) { fecharLaco(e); desenharCruz(); return; } endDragM(); });
  svgM.addEventListener("pointercancel", function (e) { if (giro) { fimGiro(); return; } if (laco) { fecharLaco(e); desenharCruz(); return; } endDragM(); });
  // a cruz tem tamanho fixo na tela: o zoom muda a largura do desenho, e ela se redesenha
  if (typeof ResizeObserver === "function") new ResizeObserver(function () { desenharCruz(); }).observe(svgM);
  document.getElementById("m-grp").addEventListener("click", clicarGrupo);
  // tocar no vazio do desenho tira a seleção (fora do modo de selecionar vários)
  svgM.addEventListener("click", function (e) {
    if (ignorarCliqueM()) return;
    if (e.target.closest && e.target.closest(".scr, .cruz")) return; // tocar na cruz sem arrastar não tira a seleção
    if (modoSel || recorte) return;
    limparMselM(); if (selected) select(null);
  });
  document.getElementById("m-rec").addEventListener("click", function () { setRecorte(!recorte); });
  document.getElementById("m-rec-ok").addEventListener("click", function () { setRecorte(false); });
  // Esc conclui o recorte e para aí (sem também sair da tela cheia)
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && recorte) { e.preventDefault(); e.stopImmediatePropagation(); setRecorte(false); } }, true);
  document.getElementById("m-dup").addEventListener("click", function () { if (selected && tById[selected]) duplicarPainel(selected); });
  document.getElementById("m-prop").addEventListener("click", function () { if (selected && tById[selected]) openAdd(selected); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modoSel) sairModoSel(); });
  syncGrupo();
  twoStep(document.getElementById("m-del"), "Excluir", "Confirmar?", function () { excluirPaineis(selecaoM()); });
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "Delete" && e.key !== "Backspace") || document.body.getAttribute("data-aba") !== "m") return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || "") || !selecaoM().length) return;
    e.preventDefault();
    document.getElementById("m-del").click();
  });
  btnMagM = document.getElementById("m-magnet");
  btnMagM.addEventListener("click", function () { magnetM = !magnetM; btnMagM.setAttribute("aria-pressed", String(magnetM)); });
  twoStep(document.getElementById("m-reset"), "Restaurar", "Confirmar?", function () {
      // volta posição, recuo, giro, pin e grupos ao que estava quando o projeto abriu
      tiles.forEach(function (t) { var o = INICIO.t[t.id]; if (o) Object.keys(o).forEach(function (k) { t[k] = o[k]; }); });
      set_paineis(INICIO.p.map(function (p) { return Object.assign({}, p); }));
      tiles.forEach(function (t) { if (t.pn && !painelById(t.pn)) t.pn = ""; });
      gravarVivo(tiles); save(); refreshM(); atualizarTags();
    });
}

export { editM };
// o ímã da barra do Palco (vale também para o gizmo do 3D)
export function imaLigado() { return !!magnetM; }

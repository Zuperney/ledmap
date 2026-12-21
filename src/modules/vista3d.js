// Vista 3D: desenhada a partir dos dados do Palco — posição, tamanho, recuo, giro e recortes. Não tem dados próprios.
// Embutida no Palco: abre com a câmera na orientação da vista 2D de onde veio; os ícones das vistas levam a câmera até
// elas (transição suave) e a órbita é livre; ao sair, o Palco volta para a vista 2D mais perto da câmera. O gizmo move
// e gira o painel (ou o grupo) selecionado nos 3 eixos, em volta do pin, nos eixos do palco ou da peça, com o passo do
// Palco; começa em Mover (setas X vermelha, Y verde, Z azul aparecem ao tocar num painel). Arrastando, a peça anda junto;
// nos eixos do palco, passo e ímã seguem o arrasto do 2D (canto da caixa no passo, encaixe nas bordas e centros dos outros
// e no 0); soltar aplica e entra no desfazer. As contas são as mesmas regras do 2D (espaco.js). Carregada sob demanda.
// A frente de cada painel recebe a imagem da Montagem (entrada) com o test card escolhido, como o UV map do disguise.
// Aparece embutida no Palco (a vista "3D"), no lugar do desenho; acompanha as edições ao vivo
// e seleciona o painel tocado (o cartão abre ao lado).
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { tiles, res, selected, painelById, membrosPainel, mnum } from "./core.js";
import { grupoAberto, aplicarVivoLista } from "./rig-cartao.js";
import { caixaGrupo, girarGrupoPara } from "./grupos.js";
import { VISTAS, ORDEM_VISTAS, pai, noEspacoDe, deMatriz, pivoLocal as pinQuadro } from "./espaco.js";
import { imagemMontagem, PRESETS } from "./composicao.js";
import { projetoAtivo } from "./projetos.js";
import { saveFile, pmsg } from "./exportar.js";
import { select } from "./tabela.js";
import { PROF, pivo, pivoLocal, matriz, normal, caixa, caixaDe } from "./espaco.js";
import { imaLigado } from "./rig-edicao.js";
import { best } from "./canvas-edicao.js";

var abertos = []; // 3D abertos: { alvo, api }

function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

// leva o painel sem giro (coordenadas do palco: x = mx…, y = my…, z = −recuo, frente para +Z) ao lugar dele:
// do quadro do painel para o palco, com o grupo (a mesma conta de espaco.js): p → P + M·(p − pin no quadro)
function matrizPainel(t) {
  var M = matriz(t), P = pivo(t), L = pivoLocal(t);
  var tx = P[0] - (M[0][0] * L[0] + M[0][1] * L[1] + M[0][2] * L[2]), ty = P[1] - (M[1][0] * L[0] + M[1][1] * L[1] + M[1][2] * L[2]), tz = P[2] - (M[2][0] * L[0] + M[2][1] * L[1] + M[2][2] * L[2]);
  return new THREE.Matrix4().set(M[0][0], M[0][1], M[0][2], tx, M[1][0], M[1][1], M[1][2], ty, M[2][0], M[2][1], M[2][2], tz, 0, 0, 0, 1);
}

// textura da frente de um painel: o recorte dele na imagem da Montagem, com os gabinetes recortados transparentes
function texturaPainel(img, t) {
  var r = img.rects[t.id], q = res(t);
  if (!r) return null;
  var w = Math.max(2, Math.round(r.w)), h = Math.max(2, Math.round(r.h)), cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  var ctx = cv.getContext("2d");
  ctx.drawImage(img.canvas, r.x, r.y, r.w, r.h, 0, 0, w, h);
  Object.keys(q.fora).forEach(function (k) {
    var p = k.split(":"), cw = w / q.cols, ch = h / q.rows;
    ctx.clearRect(Math.floor(Number(p[0]) * cw), Math.floor(Number(p[1]) * ch), Math.ceil(cw), Math.ceil(ch));
  });
  var tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

// embutida no Rig: ocupa o lugar do desenho 2D ou a prévia 3D da coluna (podem estar as duas abertas);
// acompanha as edições e seleciona pelo toque. Uma por lugar (alvo).
// opcoes.barraEm: onde pôr as opções do 3D (Cor por painel, Frente, 3/4, Topo, Foto); no Palco, a barra de opções de cima
export function abrir3DNoRig(alvo, opcoes) {
  if (abertos.some(function (a) { return a.alvo === alvo; })) return true;
  var api = criar(alvo, { barraEm: opcoes && opcoes.barraEm, vista: opcoes && opcoes.vista, aoFechar: function () { abertos = abertos.filter(function (a) { return a.api !== api; }); } });
  if (!api) return false;
  abertos.push({ alvo: alvo, api: api });
  return true;
}
// fecha a do lugar dado (ou todas, sem alvo)
export function fechar3DNoRig(alvo) { abertos.filter(function (a) { return !alvo || a.alvo === alvo; }).forEach(function (a) { a.api.fechar(); }); }
// algo mudou no Rig (posição, recuo, giro, pivô): as cenas se refazem (agrupado, para não refazer a cada passo)
export function atualizar3D() { abertos.forEach(function (a) { a.api.atualizar(); }); }
// a seleção mudou: o painel selecionado fica destacado
export function marcarSel3D() { abertos.forEach(function (a) { a.api.marcarSel(); }); }
// os ícones das vistas no 3D: a câmera vai até a vista (Frente, Atrás, Esquerda, Direita, Topo)
export function olhar3D(v) { abertos.forEach(function (a) { a.api.olhar(v); }); }
// ao sair do 3D: a vista 2D mais perto de onde a câmera está
export function vistaMaisProxima3D() { var a = abertos[0]; return a ? a.api.maisProxima() : null; }

function criar(alvo, op) {
  var vivo = true, cheia = !!op.telaCheia;
  var box = el("div", "v3d" + (cheia ? "" : " v3d-rig")), barra = el("div", "v3d-bar"), palco = el("div", "v3d-palco");
  barra.appendChild(el("b", "v3d-tit", cheia ? "Vista 3D" : "3D"));
  var sel = el("select"); sel.setAttribute("aria-label", "O que aparece nos painéis");
  Object.keys(PRESETS).forEach(function (k) { var o = el("option", null, PRESETS[k]); o.value = k; sel.appendChild(o); });
  sel.value = "cores";
  barra.appendChild(sel);
  var bFrente = el("button", "btn", "Frente"), b34 = el("button", "btn", "3/4"), bTopo = el("button", "btn", "Topo"), bFoto = el("button", "btn", "Foto (PNG)");
  var botoes = [bFrente, b34, bTopo, bFoto], bFechar = null;
  if (cheia) { bFechar = el("button", "btn", "Fechar"); botoes.push(bFechar); }
  // no Palco a câmera vai pelos ícones das vistas na barra lateral: aqui ficam só a imagem, o gizmo e a foto
  if (op.barraEm) botoes = [bFoto];
  botoes.forEach(function (b) { b.type = "button"; barra.appendChild(b); });
  // gizmo (só embutido): nenhum, mover ou girar; eixos do palco ou da peça
  var gz = { modo: "", local: false }, bGNada = null, bGMover = null, bGGirar = null, bGLocal = null;
  if (!cheia) {
    barra.appendChild(el("span", "v3d-rot", "Gizmo"));
    bGNada = el("button", "btn", "Nenhum"); bGMover = el("button", "btn", "Mover (G)"); bGGirar = el("button", "btn", "Girar (R)"); bGLocal = el("button", "btn", "Eixos: palco (L)");
    [bGNada, bGMover, bGGirar, bGLocal].forEach(function (b) { b.type = "button"; barra.appendChild(b); });
    bGLocal.title = "Palco: setas e anéis nos eixos do palco (com o ímã) · Peça: nos eixos do painel (ou do grupo)";
    bGMover.title = "Setas nos 3 eixos (X vermelho, Y verde, Z azul): arraste uma seta para mover só nela, um quadrado para mover no plano dele, o miolo para mover livre";
    bGGirar.title = "Anéis nos 3 eixos: arraste um anel para girar em volta do pin";
  }
  barra.appendChild(el("span", "v3d-dica", cheia ? "Arraste para girar · pinça ou roda para aproximar · dois dedos ou botão direito para mover · toque no cubo para escolher a vista"
    : "Toque num painel e arraste uma seta (X, Y, Z) para mover só nela · arraste no vazio para girar · pinça ou roda aproxima · botão direito move · cubo escolhe a vista"));
  // as opções vão para fora (a barra de cima do Palco) quando pedido; senão ficam em cima do próprio 3D
  if (op.barraEm) { barra.classList.add("v3d-bar-fora"); op.barraEm.appendChild(barra); } else box.appendChild(barra);
  box.appendChild(palco);
  alvo.appendChild(box);
  if (cheia) document.body.classList.add("com-3d");

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, preserveDrawingBuffer: true });
  } catch (e) {
    box.remove(); barra.remove(); if (cheia) document.body.classList.remove("com-3d");
    pmsg("Este aparelho não conseguiu abrir o 3D (WebGL indisponível).");
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // DPR 3 desenharia 9× mais pixels
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  palco.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  // tema claro: os gabinetes escuros se destacam do fundo e os contornos mostram onde cada um termina
  // o fundo segue o tema do app (--bg); no tema escuro, contornos e grade ficam claros
  var corBg = (getComputedStyle(document.documentElement).getPropertyValue("--bg") || "").trim() || "#eef1f4";
  var fundo = new THREE.Color(corBg), escuroTema = (fundo.r * 0.299 + fundo.g * 0.587 + fundo.b * 0.114) < 0.4;
  scene.background = fundo;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96a3, 1.25));
  var sol = new THREE.DirectionalLight(0xffffff, 1.2); sol.position.set(4, 8, 10); scene.add(sol);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
  var controls = new OrbitControls(camera, renderer.domElement);

  // ---- gizmo: um "marcador" no pin da peça selecionada, com uma caixa transparente do tamanho dela ----
  // Alças grandes (maiores no toque); arrastando, a peça de verdade anda junto (com a imagem), e soltar aplica.
  var tc = null, alvoGz = null, fantasma = null, guias = null, grossoGz = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (!cheia) {
    tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(grossoGz ? 1.6 : 1.2);
    var ajudante = tc.getHelper ? tc.getHelper() : tc;
    scene.add(ajudante);
    alvoGz = new THREE.Object3D(); alvoGz.visible = false; scene.add(alvoGz);
    fantasma = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xe08a1e, transparent: true, opacity: 0.18, depthWrite: false }));
    fantasma.add(new THREE.LineSegments(new THREE.EdgesGeometry(fantasma.geometry), new THREE.LineBasicMaterial({ color: 0xe08a1e })));
    alvoGz.add(fantasma);
    // linhas do ímã (até 3, uma por eixo encaixado), por cima de tudo
    var corGuia = (getComputedStyle(document.documentElement).getPropertyValue("--fg") || "").trim(); // a cor das guias do 2D
    guias = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: /^#[0-9a-f]{3,8}$/i.test(corGuia) ? corGuia : escuroTema ? 0xe6edf2 : 0x14202b, depthTest: false, transparent: true }));
    guias.geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Array(18).fill(0), 3));
    guias.renderOrder = 10; guias.frustumCulled = false; guias.visible = false; scene.add(guias);
    tc.addEventListener("dragging-changed", function (e) {
      controls.enabled = !e.value;
      if (e.value) { iniciarArrasto3(); return; }
      arr3 = null; guias.visible = false;
      aplicarGizmo();
    });
    tc.addEventListener("objectChange", function () { if (arr3) { encaixar3(); moverVivo3(); } });
    tc.addEventListener("change", function () { pedir(); });
  }

  // ---- a montagem (refeita quando o Rig muda): gabinetes, contornos, chão, eixo 0 e frentes ----
  var COR = new THREE.Color(0x3b434d), COR_SEL = new THREE.Color(0xe08a1e);
  var geo = new THREE.Group(), caixas = null, instIds = [], frentes = [], linhas = null, faixas = {}; // faixas: id → [início, fim] no buffer dos contornos
  var L = null, cx = 0, cy = 0, cz = 0, larg = 1, alt = 1, temTeto = false;
  scene.add(geo);

  function limpar() {
    geo.children.slice().forEach(function (o) {
      geo.remove(o);
      if (o.geometry) o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!m) return; if (m.map) m.map.dispose(); m.dispose(); });
    });
    caixas = null; instIds = []; frentes = []; linhas = null; faixas = {};
  }

  function montar() {
    limpar();
    var matrizes = {};
    tiles.forEach(function (t) { matrizes[t.id] = matrizPainel(t); });
    // gabinetes: uma caixa por gabinete existente, todas num único objeto (uma chamada de desenho), já no lugar do palco
    var n = tiles.reduce(function (a, t) { return a + res(t).n; }, 0);
    caixas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.1 }), Math.max(1, n));
    var m = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), esc = new THREE.Vector3(), i = 0;
    // contorno de cada gabinete (as 12 arestas da caixa): deixa claro onde cada um começa e termina
    var arestas = [], v3 = new THREE.Vector3();
    function aresta(mw, a, b) { v3.set(a[0], a[1], a[2]).applyMatrix4(mw); arestas.push(v3.x, v3.y, v3.z); v3.set(b[0], b[1], b[2]).applyMatrix4(mw); arestas.push(v3.x, v3.y, v3.z); }
    tiles.forEach(function (t) {
      var q = res(t), z = -(t.z || 0), mw = matrizes[t.id], z1 = z + 0.003, z0 = z - PROF, ini = arestas.length;
      for (var r = 0; r < q.rows; r++) for (var c = 0; c < q.cols; c++) {
        if (q.fora[c + ":" + r]) continue;
        pos.set(t.mx + (c + 0.5) * q.mw, t.my + (q.rows - 1 - r + 0.5) * q.mh, z - PROF / 2);
        esc.set(q.mw * 0.992, q.mh * 0.992, PROF);
        instIds[i] = t.id;
        caixas.setMatrixAt(i++, m.compose(pos, rot, esc).premultiply(mw));
        var x0 = t.mx + c * q.mw, x1 = x0 + q.mw, y0 = t.my + (q.rows - 1 - r) * q.mh, y1 = y0 + q.mh;
        [z0, z1].forEach(function (zz) { aresta(mw, [x0, y0, zz], [x1, y0, zz]); aresta(mw, [x1, y0, zz], [x1, y1, zz]); aresta(mw, [x1, y1, zz], [x0, y1, zz]); aresta(mw, [x0, y1, zz], [x0, y0, zz]); });
        [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(function (v) { aresta(mw, [v[0], v[1], z0], [v[0], v[1], z1]); });
      }
      faixas[t.id] = [ini, arestas.length];
    });
    caixas.count = i;
    caixas.instanceMatrix.needsUpdate = true;
    geo.add(caixas);
    pintarSel();
    var gArestas = new THREE.BufferGeometry();
    gArestas.setAttribute("position", new THREE.Float32BufferAttribute(arestas.length ? arestas : [0, 0, 0, 0, 0, 0], 3));
    linhas = new THREE.LineSegments(gArestas, new THREE.LineBasicMaterial({ color: escuroTema ? 0x9fb2c4 : 0x141a21, transparent: true, opacity: escuroTema ? 0.35 : 0.45 }));
    geo.add(linhas);

    // limites do conjunto no palco (m): enquadramento e chão
    gArestas.computeBoundingBox();
    L = gArestas.boundingBox; cx = (L.min.x + L.max.x) / 2; cy = (L.min.y + L.max.y) / 2; cz = (L.min.z + L.max.z) / 2;
    larg = Math.max(L.max.x - L.min.x, (L.max.z - L.min.z) * 0.7); alt = L.max.y - L.min.y;
    var lado = Math.ceil(Math.max(L.max.x - L.min.x, L.max.z - L.min.z, alt) / 2 + 6);
    var grade = new THREE.GridHelper(lado * 2, lado * 2, escuroTema ? 0x3d4f5f : 0x9aa5b1, escuroTema ? 0x24323f : 0xd3d9df);
    grade.position.set(Math.round(cx), 0, Math.round(cz));
    geo.add(grade);
    // eixo 0 do Rig (centro do palco), no chão
    geo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.002, cz - lado), new THREE.Vector3(0, 0.002, cz + lado)]), new THREE.LineBasicMaterial({ color: 0x2f7de1, transparent: true, opacity: 0.6 })));

    // frentes: um plano por painel com a imagem da Montagem, no lugar do painel (com o giro)
    var img = tiles.length ? imagemMontagem(sel.value, 4096) : null;
    tiles.forEach(function (t) {
      var q = res(t), w = q.cols * q.mw, h = q.rows * q.mh, tx = img && texturaPainel(img, t);
      var mat = new THREE.MeshBasicMaterial({ map: tx, color: tx ? 0xffffff : 0x445566, transparent: true, alphaTest: 0.5 });
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      pl.matrixAutoUpdate = false;
      pl.matrix.copy(matrizes[t.id]).multiply(new THREE.Matrix4().makeTranslation(t.mx + w / 2, t.my + h / 2, -(t.z || 0) + 0.002));
      pl.userData.id = t.id;
      geo.add(pl); frentes.push(pl);
    });

    // não passa para baixo do chão; com painel virado para baixo (teto), dá para olhar de baixo para cima
    temTeto = tiles.some(function (t) { return normal(t)[1] < -0.5; });
    controls.maxPolarAngle = temTeto ? Math.PI * 0.97 : Math.PI * 0.495;
    pintarSel(); // de novo, agora com as frentes
  }

  // painel selecionado em destaque (só na embutida: lá o toque seleciona): os outros ficam esmaecidos e as caixas dele
  // (laterais e fundo, que a imagem da frente não cobre) ficam laranja
  var ESMAECIDO = new THREE.Color(0x8c8c8c), CHEIO = new THREE.Color(0xffffff);
  function pintarSel() {
    if (!caixas) return;
    var s = !cheia && selected;
    for (var k = 0; k < caixas.count; k++) caixas.setColorAt(k, s && instIds[k] === s ? COR_SEL : COR);
    if (caixas.instanceColor) caixas.instanceColor.needsUpdate = true;
    frentes.forEach(function (f) { if (f.material.map) f.material.color.copy(s && f.userData.id !== s ? ESMAECIDO : CHEIO); });
    pedir();
  }

  function distEnquadrar() {
    return Math.max(larg / (2 * Math.tan(THREE.MathUtils.degToRad(20)) * Math.max(0.6, camera.aspect)), alt / (2 * Math.tan(THREE.MathUtils.degToRad(20)))) * 1.25 + 1;
  }
  function vista(tipo, instantaneo) {
    controls.target.set(cx, cy, cz);
    var d = tipo === "frente" ? new THREE.Vector3(0, 0, 1) : tipo === "topo" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(-0.55, 0.25, 0.85);
    girarPara(d, distEnquadrar(), instantaneo);
  }

  // gira a câmera em volta do alvo até a direção pedida (animado, ~0,35 s); dist opcional
  var anim = null;
  function girarPara(dir, dist, instantaneo) {
    dir = dir.clone().normalize();
    if (Math.abs(dir.y) > 0.999) dir.set(0, Math.sign(dir.y), 0.002).normalize(); // olhar reto de cima (ou de baixo) trava a órbita
    var rel = camera.position.clone().sub(controls.target), r0 = rel.length() || 1, r1 = dist || r0, a = rel.lengthSq() ? rel.normalize() : dir.clone();
    var q = new THREE.Quaternion().setFromUnitVectors(a, dir), id = new THREE.Quaternion(), t0 = performance.now();
    if (anim) cancelAnimationFrame(anim);
    (function passo() {
      var k = instantaneo ? 1 : Math.min(1, (performance.now() - t0) / 350), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var d = a.clone().applyQuaternion(id.clone().slerp(q, e)).multiplyScalar(r0 + (r1 - r0) * e);
      camera.position.copy(controls.target).add(d);
      controls.update(); pedir();
      anim = k < 1 && vivo ? requestAnimationFrame(passo) : null;
    })();
  }

  // ---- cubo de vistas no canto (como nos programas de 3D): acompanha a câmera; tocar numa face, aresta ou canto gira até lá ----
  var CUBO = 112, MARG = 10;
  function medirCubo() { var h = palco.clientHeight || 300; CUBO = h < 260 ? 56 : 112; MARG = h < 260 ? 6 : 10; } // na prévia pequena, cubo menor
  var cenaCubo = new THREE.Scene(), camCubo = new THREE.OrthographicCamera(-0.9, 0.9, 0.9, -0.9, 0.1, 10);
  function face(txt) {
    var cv = document.createElement("canvas"); cv.width = cv.height = 128;
    var x = cv.getContext("2d");
    x.fillStyle = "#f8fafc"; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = "#8a96a3"; x.lineWidth = 6; x.strokeRect(3, 3, 122, 122);
    x.fillStyle = "#1f2933"; x.font = "800 " + (txt.length > 6 ? 22 : 28) + "px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(txt, 64, 66);
    var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: tx });
  }
  // ordem das faces do BoxGeometry: +x, −x, +y, −y, +z, −z
  var cubo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), ["DIREITA", "ESQUERDA", "TOPO", "BAIXO", "FRENTE", "TRÁS"].map(face));
  var bordaCubo = new THREE.LineSegments(new THREE.EdgesGeometry(cubo.geometry), new THREE.LineBasicMaterial({ color: 0x5b6773 }));
  cenaCubo.add(cubo); cenaCubo.add(bordaCubo);
  function desenharCubo() {
    camCubo.position.copy(camera.position).sub(controls.target).normalize().multiplyScalar(3);
    camCubo.up.copy(camera.up); camCubo.lookAt(0, 0, 0);
    var w = palco.clientWidth || 300, h = palco.clientHeight || 300;
    renderer.setScissorTest(true);
    renderer.setScissor(w - CUBO - MARG, h - CUBO - MARG, CUBO, CUBO);
    renderer.setViewport(w - CUBO - MARG, h - CUBO - MARG, CUBO, CUBO);
    renderer.autoClear = false; renderer.clearDepth();
    renderer.render(cenaCubo, camCubo);
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
  }
  // ponto do cubo sob o dedo/mouse (ou null se fora dele)
  var ray = new THREE.Raycaster();
  function noCubo(e) {
    var r = renderer.domElement.getBoundingClientRect(), x = e.clientX - r.left - (r.width - CUBO - MARG), y = e.clientY - r.top - MARG;
    if (x < 0 || y < 0 || x > CUBO || y > CUBO) return null;
    ray.setFromCamera(new THREE.Vector2(x / CUBO * 2 - 1, -(y / CUBO * 2 - 1)), camCubo);
    var hit = ray.intersectObject(cubo)[0];
    return hit ? hit.point : null;
  }
  // painel sob o dedo/mouse (pelas caixas dos gabinetes ou pela frente), ou null
  function painelEm(e) {
    var r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), camera);
    var hit = ray.intersectObjects(frentes.concat(caixas ? [caixas] : []), false)[0];
    if (!hit) return null;
    return hit.object === caixas ? instIds[hit.instanceId] : hit.object.userData.id;
  }
  var toque = null;
  // o gizmo já viu o toque (ouve antes): tocar numa alça sem arrastar não troca a seleção
  renderer.domElement.addEventListener("pointerdown", function (e) { toque = { x: e.clientX, y: e.clientY, gz: !!(tc && tc.axis) }; });
  renderer.domElement.addEventListener("pointerup", function (e) {
    if (!toque || Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 4) { toque = null; return; }
    var naAlca = toque.gz;
    toque = null;
    var p = noCubo(e);
    if (p) {
      // face, aresta ou canto: cada eixo perto da borda do cubo entra na direção
      var d = new THREE.Vector3(Math.abs(p.x) > 0.3 ? Math.sign(p.x) : 0, Math.abs(p.y) > 0.3 ? Math.sign(p.y) : 0, Math.abs(p.z) > 0.3 ? Math.sign(p.z) : 0);
      if (d.y < 0 && !temTeto) d.y = 0; // por baixo só faz sentido com teto
      if (d.lengthSq() > 0) girarPara(d);
      return;
    }
    if (cheia || e.button || naAlca || (tc && tc.axis)) return; // tocou no gizmo
    var id = painelEm(e); // embutida: tocar num painel abre o cartão dele; no vazio, fecha
    select(id && id === selected ? null : id);
  });
  renderer.domElement.addEventListener("pointermove", function (e) { if (!e.buttons) renderer.domElement.style.cursor = noCubo(e) || (!cheia && painelEm(e)) ? "pointer" : ""; });

  var pendente = false;
  function pedir() {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(function () { pendente = false; if (vivo) { renderer.render(scene, camera); desenharCubo(); } });
  }
  controls.addEventListener("change", pedir);

  function medir() {
    var w = palco.clientWidth || 300, h = palco.clientHeight || 300;
    medirCubo();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px";
    camera.aspect = w / h; camera.updateProjectionMatrix(); pedir();
  }
  var ro = new ResizeObserver(medir); ro.observe(palco);

  function fechar() {
    if (!vivo) return;
    vivo = false;
    clearTimeout(refazer);
    ro.disconnect(); controls.dispose();
    if (tc) {
      tc.detach(); tc.dispose(); if (typeof teclaGz === "function") document.removeEventListener("keydown", teclaGz);
      if (typeof passosGz === "function") ["m-snap", "m-gpasso"].forEach(function (id) { var s = document.getElementById(id); if (s) s.removeEventListener("change", passosGz); });
      fantasma.geometry.dispose(); fantasma.material.dispose(); guias.geometry.dispose(); guias.material.dispose();
    }
    limpar();
    cubo.geometry.dispose(); cubo.material.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
    bordaCubo.geometry.dispose(); bordaCubo.material.dispose();
    if (anim) cancelAnimationFrame(anim);
    renderer.dispose();
    if (cheia) { document.removeEventListener("keydown", tecla, true); document.body.classList.remove("com-3d"); }
    box.remove(); barra.remove();
    op.aoFechar();
  }
  function tecla(e) { if (e.key === "Escape") { e.stopImmediatePropagation(); fechar(); } }
  if (cheia) document.addEventListener("keydown", tecla, true);

  // edições em sequência (digitando um ângulo, arrastando no 2D) refazem a cena uma vez só, sem mexer na câmera
  var refazer = null;
  function atualizar() { clearTimeout(refazer); refazer = setTimeout(function () { if (vivo) { montar(); if (!(tc && tc.dragging)) posicionarGizmo(); } }, 120); }

  sel.addEventListener("change", montar);
  bFrente.addEventListener("click", function () { vista("frente"); });
  b34.addEventListener("click", function () { vista("34"); });
  bTopo.addEventListener("click", function () { vista("topo"); });
  if (bFechar) bFechar.addEventListener("click", fechar);
  bFoto.addEventListener("click", function () {
    renderer.render(scene, camera); // a foto sai sem o cubo
    renderer.domElement.toBlob(function (bl) {
      if (!bl) { pmsg("Não consegui gerar a imagem."); return; }
      var nome = ((projetoAtivo() || {}).nome || "ledmap").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
      saveFile(nome + "-3d.png", bl);
    }, "image/png");
  });

  // ---- câmera pelas vistas do Palco ----
  function olhar(v) {
    controls.target.set(cx, cy, cz);
    var V = VISTAS[v];
    if (!V) { vista("34"); return; }
    girarPara(new THREE.Vector3(V.w[0], V.w[1], V.w[2]), distEnquadrar());
  }
  function maisProxima() {
    var d = camera.position.clone().sub(controls.target).normalize(), melhor = "frente", m = -2;
    ORDEM_VISTAS.forEach(function (v) { var w = VISTAS[v].w, k = d.x * w[0] + d.y * w[1] + d.z * w[2]; if (k > m) { m = k; melhor = v; } });
    return melhor;
  }

  // ---- gizmo ----
  function peca() {
    var pn = grupoAberto(), t = selected && tiles.filter(function (x) { return x.id === selected; })[0];
    if (pn && painelById(pn)) { var m = membrosPainel(pn); return m.some(function (x) { return x.tv; }) ? null : { grupo: painelById(pn), membros: m }; }
    return t && !t.tv ? { t: t } : null;
  }
  function M3(M) { return new THREE.Matrix4().set(M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, 0, 0, 0, 1); }
  function posicionarGizmo() {
    if (!tc) return;
    var p = gz.modo && peca();
    if (!p) { tc.detach(); alvoGz.visible = false; pedir(); return; }
    alvoGz.visible = true;
    if (p.grupo) {
      var g = p.grupo, cx0 = caixaGrupo(g.id), lo = cx0.lo, hi = cx0.hi;
      alvoGz.position.set(g.gx || 0, g.gy || 0, -(g.gz || 0));
      alvoGz.quaternion.setFromRotationMatrix(M3(matrizDe3(g)));
      fantasma.position.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2 - PROF / 2);
      fantasma.scale.set(Math.max(0.01, cx0.w), Math.max(0.01, cx0.h), Math.max(PROF, cx0.d + PROF));
    } else {
      var t = p.t, P = pivo(t), L = pinQuadro(t);
      alvoGz.position.set(P[0], P[1], P[2]);
      alvoGz.quaternion.setFromRotationMatrix(M3(matriz(t)));
      fantasma.position.set(t.mx + t.w / 2 - L[0], t.my + t.h / 2 - L[1], -PROF / 2);
      fantasma.scale.set(t.w, t.h, PROF);
    }
    var gp = Number((document.getElementById("m-gpasso") || {}).value) || 5;
    // nos eixos do palco o passo e o ímã são feitos aqui (encaixar3), pelo contorno, como no 2D; nos da peça, o
    // passo é o do próprio gizmo (o quanto anda ao longo da seta)
    tc.setTranslationSnap(gz.local ? passo3() : null); tc.setRotationSnap(THREE.MathUtils.degToRad(gp));
    tc.setMode(gz.modo === "girar" ? "rotate" : "translate");
    tc.setSpace(gz.local ? "local" : "world");
    tc.attach(alvoGz);
    pedir();
  }
  function matrizDe3(g) { return matriz({ rx: g.rx, ry: g.ry, rz: g.rz }); }
  // soltou o gizmo: o pin e o giro novos vão para a peça pelas regras de sempre (relativo ao grupo, mm, centésimos)
  function aplicarGizmo() {
    var p = peca();
    if (!p) return;
    var P = [alvoGz.position.x, alvoGz.position.y, alvoGz.position.z], e = new THREE.Matrix4().makeRotationFromQuaternion(alvoGz.quaternion).elements;
    var Mw = [[e[0], e[4], e[8]], [e[1], e[5], e[9]], [e[2], e[6], e[10]]];
    if (p.grupo) {
      var g = p.grupo, a = deMatriz(Mw);
      g.gx = mnum(P[0]); g.gy = mnum(P[1]); g.gz = mnum(-P[2]) || 0;
      aplicarVivoLista(girarGrupoPara(g.id, a));
    } else {
      var t = p.t, n = noEspacoDe(pai(t), t, P, Mw);
      t.mx = mnum(n.mx); t.my = mnum(n.my); t.z = mnum(n.z) || 0; t.rx = n.rx; t.ry = n.ry; t.rz = n.rz;
      aplicarVivoLista([t]);
    }
  }
  // ---- arrastando o gizmo ----
  // arr3: o começo do arrasto (marcador, caixa da peça no palco, alvos do ímã por eixo) e o que anda ao vivo (caixas
  // dos gabinetes, contornos e frentes da peça); cada passo refaz a partir do começo, sem somar erro
  var arr3 = null, _m = new THREE.Matrix4(), _D = new THREE.Matrix4(), _v = new THREE.Vector3(), UM = new THREE.Vector3(1, 1, 1);
  function passo3() { return Number((document.getElementById("m-snap") || {}).value) || 0.5; }
  function iniciarArrasto3() {
    var p = peca();
    if (!p) { arr3 = null; return; }
    var lista = p.grupo ? p.membros : [p.t], ids = {};
    lista.forEach(function (t) { ids[t.id] = true; });
    // caixa no palco: a vista da Frente dá o x e a altura; a da Esquerda, o z do 3D (−recuo)
    var f = caixaDe(lista, "frente"), l = caixaDe(lista, "esq"), alvos = [[{ v: 0, k: 0 }], [{ v: 0, k: 0 }], [{ v: 0, k: 0 }]];
    // o ímã encaixa bordas com bordas e centro com centro dos outros painéis, e no 0 (centro do palco, chão, frente)
    tiles.forEach(function (o) {
      if (ids[o.id]) return;
      var a = caixa(o, "frente"), b = caixa(o, "esq");
      [[a.u0, a.u1], [a.v0, a.v1], [b.u0, b.u1]].forEach(function (r, k) { alvos[k].push({ v: r[0], k: 0 }, { v: r[1], k: 0 }, { v: (r[0] + r[1]) / 2, k: 1 }); });
    });
    arr3 = { ids: ids, p0: alvoGz.position.clone(), M0inv: new THREE.Matrix4().compose(alvoGz.position, alvoGz.quaternion, UM).invert(),
      lo: [f.u0, f.v0, l.u0], hi: [f.u1, f.v1, l.u1], alvos: alvos, vivo: null };
    capturarVivo3();
  }
  // guarda o lugar de partida do que é da peça (a cena pode se refazer no meio do arrasto: aí guarda de novo)
  function capturarVivo3() {
    if (!arr3 || !caixas || !linhas) return;
    var v = { caixas: caixas, inst: [], frentes: [], faixas: [] }, pos = linhas.geometry.attributes.position.array;
    for (var k = 0; k < caixas.count; k++) if (arr3.ids[instIds[k]]) { caixas.getMatrixAt(k, _m); v.inst.push({ i: k, m: _m.clone() }); }
    frentes.forEach(function (pl) { if (arr3.ids[pl.userData.id]) v.frentes.push({ pl: pl, m: pl.matrix.clone() }); });
    Object.keys(arr3.ids).forEach(function (id) { var f = faixas[id]; if (f && f[1] > f[0]) v.faixas.push({ ini: f[0], base: pos.slice(f[0], f[1]) }); });
    arr3.vivo = v;
  }
  // nos eixos do palco, só nos eixos da alça puxada: o canto da caixa no passo (x e altura pelo lado de baixo e da
  // esquerda; o recuo pela frente, como no Topo) e o ímã pelo contorno, 20 px na tela — as regras do arrasto do 2D
  function encaixar3() {
    if (gz.local || tc.mode !== "translate") return;
    var ax = tc.axis || "", p0 = arr3.p0, pos = alvoGz.position, d = [pos.x - p0.x, pos.y - p0.y, pos.z - p0.z], step = passo3();
    var T = 20 * 2 * camera.position.distanceTo(pos) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (palco.clientHeight || 300);
    var ima = imaLigado(), achou = [];
    for (var k = 0; k < 3; k++) {
      if (ax.indexOf("XYZ"[k]) < 0) { d[k] = 0; continue; }
      var a0 = arr3.lo[k], w = arr3.hi[k] - a0, ref = k === 2 ? w : 0;
      var lo = Math.round((a0 + ref + d[k]) / step) * step - ref;
      if (ima) {
        var h = best([{ v: lo, k: 0 }, { v: lo + w, k: 0 }, { v: lo + w / 2, k: 1 }], arr3.alvos[k], T);
        if (h) { lo += h.d; achou.push([k, h.line]); }
      }
      d[k] = lo - a0;
    }
    pos.set(p0.x + d[0], p0.y + d[1], p0.z + d[2]);
    mostrarGuias3(achou);
  }
  // uma linha por eixo encaixado: em pé no x, deitada na altura, no chão no recuo
  function mostrarGuias3(lst) {
    var at = guias.geometry.attributes.position, arr = at.array, p = alvoGz.position;
    var x0 = (L ? L.min.x : -10) - 1, x1 = (L ? L.max.x : 10) + 1, y1 = (L ? L.max.y : 5) + 1;
    arr.fill(0);
    lst.forEach(function (g, i) {
      var v = g[1], s = g[0] === 0 ? [v, 0, p.z, v, y1, p.z] : g[0] === 1 ? [x0, v, p.z, x1, v, p.z] : [x0, 0.004, v, x1, 0.004, v];
      for (var j = 0; j < 6; j++) arr[i * 6 + j] = s[j];
    });
    at.needsUpdate = true;
    guias.visible = lst.length > 0;
  }
  // a peça de verdade acompanha o marcador: D = agora · começo⁻¹ (anda e gira em volta do pin)
  function moverVivo3() {
    if (!arr3.vivo || arr3.vivo.caixas !== caixas) capturarVivo3();
    var v = arr3.vivo;
    if (!v) return;
    _D.compose(alvoGz.position, alvoGz.quaternion, UM).multiply(arr3.M0inv);
    v.inst.forEach(function (o) { caixas.setMatrixAt(o.i, _m.copy(o.m).premultiply(_D)); });
    if (v.inst.length) { caixas.instanceMatrix.needsUpdate = true; caixas.boundingSphere = null; }
    v.frentes.forEach(function (o) { o.pl.matrix.copy(o.m).premultiply(_D); });
    var arr = linhas.geometry.attributes.position.array;
    v.faixas.forEach(function (o) {
      for (var j = 0; j < o.base.length; j += 3) { _v.set(o.base[j], o.base[j + 1], o.base[j + 2]).applyMatrix4(_D); arr[o.ini + j] = _v.x; arr[o.ini + j + 1] = _v.y; arr[o.ini + j + 2] = _v.z; }
    });
    if (v.faixas.length) { linhas.geometry.attributes.position.needsUpdate = true; linhas.geometry.boundingSphere = null; }
  }

  // modo do gizmo: começa em Mover (as setas aparecem ao tocar num painel); a escolha fica guardada no aparelho
  var CHAVE_GZ = "ledmap-gizmo3d";
  function modoGizmo(m, avisar) {
    gz.modo = m;
    try { localStorage.setItem(CHAVE_GZ, m || "nenhum"); } catch (e) {}
    if (bGNada) { bGNada.setAttribute("aria-pressed", String(!m)); bGMover.setAttribute("aria-pressed", String(m === "mover")); bGGirar.setAttribute("aria-pressed", String(m === "girar")); }
    if (m && avisar && !peca()) pmsg("Selecione um painel ou um grupo (não travado) para usar o gizmo.");
    posicionarGizmo();
  }
  function eixosGizmo(local) { gz.local = local; if (bGLocal) { bGLocal.textContent = local ? "Eixos: peça (L)" : "Eixos: palco (L)"; bGLocal.setAttribute("aria-pressed", String(local)); } posicionarGizmo(); }
  if (bGNada) {
    bGNada.addEventListener("click", function () { modoGizmo("", true); });
    bGMover.addEventListener("click", function () { modoGizmo("mover", true); });
    bGGirar.addEventListener("click", function () { modoGizmo("girar", true); });
    bGLocal.addEventListener("click", function () { eixosGizmo(!gz.local); });
    var teclaGz = function (e) {
      if (!vivo || !document.body.classList.contains("rig-3d") || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || "")) return;
      var k = e.key.toLowerCase();
      if (k === "g") modoGizmo(gz.modo === "mover" ? "" : "mover", true);
      else if (k === "r") modoGizmo(gz.modo === "girar" ? "" : "girar", true);
      else if (k === "l") eixosGizmo(!gz.local);
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", teclaGz);
    // o passo do arrasto e o do giro ficam na barra do Palco; trocar vale na hora
    var passosGz = function () { if (!(tc && tc.dragging)) posicionarGizmo(); };
    ["m-snap", "m-gpasso"].forEach(function (id) { var s = document.getElementById(id); if (s) s.addEventListener("change", passosGz); });
    var m0 = "mover";
    try { var s0 = localStorage.getItem(CHAVE_GZ); if (s0 === "nenhum") m0 = ""; else if (s0 === "girar") m0 = s0; } catch (e) {}
    modoGizmo(m0, false);
    eixosGizmo(false);
  }

  medir();
  montar();
  if (op.vista && VISTAS[op.vista]) { controls.target.set(cx, cy, cz); var V0 = VISTAS[op.vista]; girarPara(new THREE.Vector3(V0.w[0], V0.w[1], V0.w[2]), distEnquadrar(), true); }
  else vista("34", true);
  return { fechar: fechar, atualizar: atualizar, marcarSel: function () { pintarSel(); posicionarGizmo(); }, olhar: olhar, maisProxima: maisProxima };
}

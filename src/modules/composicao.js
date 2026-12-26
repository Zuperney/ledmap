// Composição: os dois lados do mapeamento, como a entrada e a saída do Resolume.
//   Montagem (entrada): os painéis nas posições do Rig, numa escala única (px por metro) — onde o conteúdo é feito.
//   Composição (saída): os painéis nas posições da aba Screen, em px nativos — o que vai para o processador.
// Não tem posição própria: test card por painel, regiões das duas pontas e proporção.
import { tiles, groups, gname, members, res, nf, fmt, painelById, pnome, existe, posMont, blocosDe, gabPx, CW, CH } from "./core.js";
import { guiar, espelhar, sobrepostos } from "./espaco.js";
import { semPaineisNaComposicao } from "./modelo.js";
import { corPainel, casaEscura, arcoIris } from "./cores.js";
import { FUNDOS, TEXTOS, LIGAS, limpaCamadas, camadasDe, limpaMeus, listaPresets, chaveDe, limpaEstilo, FAIXAS } from "./preset-mapa.js";
import { chave, projetoAtivo } from "./projetos.js";
import { cabDe } from "./gabinetes.js";
import { ports, routes, cellEl, owners, pcolor, portById } from "./cabeamento.js";
import { saveFile, csv, pmsg } from "./exportar.js";
import { histTick } from "./historico.js";
import { gravarDados } from "./gravacao.js";
import { pacoteResolume, nomeArquivo } from "./resolume.js";
import { criarZip } from "./zip.js";

var CSTORE, cfg = { preset: "mapa", camadas: camadasDe("mapa"), estilo: limpaEstilo(), escopo: "", modo: "comp", cores: {}, entrada: {} };
var MEUS_KEY = "ledmap-presets-mapa", meus = []; // presets salvos: valem para todos os projetos deste aparelho
var vistaPrevia = null; // { k, b, items } da prévia na tela, para o arrasto na Entrada
var MONO = "IBM Plex Mono, ui-monospace, Menlo, Consolas, monospace";
var DISP = "Barlow Condensed, Arial Narrow, sans-serif";

var CORES = ["#e6194b", "#3cb44b", "#ffe119", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#bcf60c", "#fabebe", "#008080", "#9a6324"];
var FORMATOS = [[16, 9], [4, 3], [1, 1], [21, 9], [32, 9], [9, 16], [3, 1], [4, 1], [5, 4], [2, 1]];

function limpa(c) {
  c = c && typeof c === "object" ? c : {};
  var esc = typeof c.escopo === "string" && groups.some(function (g) { return g.id === c.escopo; }) ? c.escopo : "";
  var cores = {};
  if (c.cores && typeof c.cores === "object") Object.keys(c.cores).forEach(function (k) { if (/^[pa]:[\w-]{1,12}$/.test(k) && /^#[0-9a-f]{6}$/i.test(c.cores[k])) cores[k] = c.cores[k].toLowerCase(); });
  // lugar escolhido à mão na Entrada (m: x à esquerda, y do chão); sem isso vale a posição do palco
  var entrada = {};
  if (c.entrada && typeof c.entrada === "object") Object.keys(c.entrada).forEach(function (k) {
    var p = c.entrada[k];
    if (/^[\w-]{1,12}$/.test(k) && p && isFinite(p.x) && isFinite(p.y)) entrada[k] = { x: Number(p.x), y: Number(p.y) };
  });
  // o arquivo guarda as camadas; sem elas (projeto antigo) valem as do preset escolhido
  var camadas = c.camadas ? limpaCamadas(c.camadas) : camadasDe(c.preset, meus) || camadasDe("mapa");
  return { preset: chaveDe(camadas, c.preset, meus), camadas: camadas, estilo: limpaEstilo(c.estilo), escopo: esc, modo: c.modo === "mont" ? "mont" : "comp", cores: cores, entrada: entrada };
}

export function compState() { return cfg; }
export function presets() { return listaPresets(meus); }
export function esquecerPaineis(ids) { cfg = semPaineisNaComposicao(cfg, ids); salvar(); }
export function loadComp(c) {
  cfg = limpa(c);
  gravarDados(CSTORE, JSON.stringify(cfg));
  if (document.body.getAttribute("data-aba") === "n") renderComp();
}
function salvar() { histTick(); gravarDados(CSTORE, JSON.stringify(cfg)); }

function mdc(a, b) { while (b) { var t = b; b = a % b; a = t; } return a; }

// "16:9", ou "2,37:1 ≈ 21:9" quando a fração não é redonda
export function proporcao(w, h) {
  if (!w || !h) return "";
  var d = mdc(w, h), a = w / d, b = h / d;
  if (a <= 32 && b <= 32) return a + ":" + b;
  var r = w / h, perto = null;
  FORMATOS.forEach(function (f) { var e = Math.abs(r / (f[0] / f[1]) - 1); if (e < 0.02 && (!perto || e < perto.e)) perto = { f: f, e: e }; });
  var txt = r >= 1 ? fmt(Math.round(r * 100) / 100) + ":1" : "1:" + fmt(Math.round(h / w * 100) / 100);
  return perto ? txt + " ≈ " + perto.f[0] + ":" + perto.f[1] : txt;
}

// escala da montagem: a maior densidade entre os painéis (px por metro), para nenhum painel perder resolução
function escalaMont() {
  var s = 0;
  tiles.forEach(function (t) { var q = res(t); s = Math.max(s, q.cw / q.mw, q.ch / q.mh); });
  return s || 1;
}

// lugar do painel na Entrada: o escolhido à mão ou o do palco
// as posições do palco são contadas uma vez por desenho (itensDoEscopo)
var noPalco = {};
function entX(t) { var p = cfg.entrada[t.id]; return p ? p.x : noPalco[t.id].x; }
function entY(t) { var p = cfg.entrada[t.id]; return p ? p.y : noPalco[t.id].y; }

// retângulos de um painel: entrada (montagem, escala única, y do topo) e saída (canvas do Screen, px nativos)
function geo(t, S, minX, topo) {
  var q = res(t);
  return {
    ent: { x: Math.round((entX(t) - minX) * S), y: Math.round((topo - entY(t) - t.h) * S), w: Math.round(q.cols * q.mw * S), h: Math.round(q.rows * q.mh * S) },
    sai: { x: t.cx, y: t.cy, w: q.w, h: q.h }
  };
}

function itensDoEscopo() {
  noPalco = posMont();
  var list = cfg.escopo ? members(cfg.escopo) : tiles.slice(), S = escalaMont(), minX = Infinity, topo = -Infinity;
  tiles.forEach(function (t) { minX = Math.min(minX, entX(t)); topo = Math.max(topo, entY(t) + t.h); });
  var out = [];
  list.forEach(function (t) {
    var q = res(t), g = geo(t, S, minX, topo), r = cfg.modo === "mont" ? g.ent : g.sai, bls = blocosDe(t);
    if (bls.length < 2) { out.push({ t: t, q: q, ent: g.ent, sai: g.sai, x: r.x, y: r.y, w: r.w, h: r.h, sx: r.w / q.w, sy: r.h / q.h }); return; }
    // painel em blocos: um item por bloco. Na saída o painel inteiro é desenhado deslocado e recortado no bloco;
    // na entrada, a parte do painel na montagem que corresponde ao bloco
    var ke = g.ent.w / q.cols, he = g.ent.h / q.rows;
    bls.forEach(function (b, bi) {
      var ent = { x: Math.round(g.ent.x + b.c0 * ke), y: Math.round(g.ent.y + b.r0 * he), w: Math.round((b.c1 - b.c0) * ke), h: Math.round((b.r1 - b.r0) * he) };
      var sai = { x: b.x, y: b.y, w: b.w, h: b.h }, mont = cfg.modo === "mont";
      var ox = mont ? g.ent.x : b.x - b.c0 * q.cw, oy = mont ? g.ent.y : b.y - b.r0 * q.ch, wq = mont ? g.ent.w : q.w, hq = mont ? g.ent.h : q.h;
      out.push({ t: t, q: q, bloco: bi + 1, nBlocos: bls.length, blk: { x: b.c0 * q.cw, y: b.r0 * q.ch, w: (b.c1 - b.c0) * q.cw, h: (b.r1 - b.r0) * q.ch }, ent: ent, sai: sai, x: ox, y: oy, w: wq, h: hq, sx: wq / q.w, sy: hq / q.h, clip: mont ? ent : sai });
    });
  });
  return out;
}

// onde cada painel está na Entrada e o estilo dos cabos: o mapa de energia desenha a mesma planta (do fundo para a frente)
export function plantaEntrada() {
  noPalco = posMont();
  var S = escalaMont(), minX = Infinity, topo = -Infinity;
  tiles.forEach(function (t) { minX = Math.min(minX, entX(t)); topo = Math.max(topo, entY(t) + t.h); });
  var lista = tiles.map(function (t) { return { t: t, z: noPalco[t.id].z, r: geo(t, S, minX, topo).ent }; });
  lista.sort(function (a, b) { return a.z - b.z; });
  return { paineis: lista, caixa: lista.length ? caixa(lista.map(function (o) { return o.r; })) : null, estilo: cfg.estilo };
}

function caixa(rs) {
  var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  rs.forEach(function (r) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// ---- cor por painel: a mesma na entrada e na saída (regra em cores.js) ----
export function corDe(t) { return corPainel(t, cfg.cores); }

function tom(hex, f) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var m = function (v) { return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); };
  return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")";
}

// rótulo grande no centro, com contorno escuro para ler sobre qualquer cor
function rotulo(ctx, linhas, x, y, w, h) {
  // no máximo 80% da largura e 55% da altura: o texto não toma o painel
  ctx.font = "700 100px " + DISP;
  var larg = Math.max.apply(null, linhas.map(function (l, i) { return ctx.measureText(l).width * (i ? 0.5 : 1); }));
  var fat = linhas.map(function (_, i) { return i ? 0.5 : 1; }), soma = fat.reduce(function (a, v) { return a + v * 1.15; }, 0);
  var est = cfg.estilo, fs = Math.min(Math.min(100 * w * 0.8 / larg, h * 0.55 / soma) * est.nomeTam, 100 * w * 0.96 / larg, h * 0.92 / soma);
  if (fs < 6) return;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  var cur = y + (h - fs * soma) / 2;
  linhas.forEach(function (l, i) {
    var s = fs * fat[i], cy = cur + s * 1.15 / 2;
    cur += s * 1.15;
    ctx.font = "700 " + s + "px " + DISP;
    ctx.lineWidth = s * 0.14; ctx.strokeStyle = contorno(est.nomeCor, 0.85); ctx.strokeText(l, x + w / 2, cy);
    ctx.fillStyle = est.nomeCor; ctx.fillText(l, x + w / 2, cy);
  });
}

function textOn(hex) {
  var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#111" : "#fff";
}

function contorno(cor, a) { return textOn(cor) === "#111" ? "rgba(0,0,0," + a + ")" : "rgba(255,255,255," + a + ")"; }

function geometria(ctx, x, y, w, h) {
  var lw = Math.max(2, Math.min(w, h) * 0.006), rr = Math.min(w, h) * 0.08;
  ctx.strokeStyle = "#fff"; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2 - lw, 0, Math.PI * 2); ctx.stroke();
  [[x + rr, y + rr], [x + w - rr, y + rr], [x + rr, y + h - rr], [x + w - rr, y + h - rr]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, Math.PI * 2); ctx.stroke(); });
  ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
}

// semSobre: o painel faz parte de um grupo que vira uma imagem só; geometria e info vão sobre o grupo
function tela(ctx, it, ox, oy, own, semSobre) {
  var t = it.t, q = it.q, x = 0, y = 0, k = cfg.camadas, r, c, n = 1;
  var iGrupo = t.pn && painelById(t.pn) ? tiles.filter(function (o) { return o.pn === t.pn; }).indexOf(t) : -1;
  ctx.save();
  if (it.clip) { ctx.beginPath(); ctx.rect(it.clip.x - ox, it.clip.y - oy, it.clip.w, it.clip.h); ctx.clip(); } // bloco do mapa de pixels
  ctx.translate(it.x - ox, it.y - oy); ctx.scale(it.sx, it.sy);
  ctx.beginPath(); ctx.rect(x, y, q.w, q.h); ctx.clip();
  for (r = 0; r < q.rows; r++) {
    for (c = 0; c < q.cols; c++) {
      var cx = x + c * q.cw, cy = y + r * q.ch, cor, o = null;
      if (!existe(q, c, r)) { ctx.fillStyle = "#000"; ctx.fillRect(cx, cy, q.cw, q.ch); continue; } // recortado: fica preto
      if (k.fundo === "preto") cor = "#000000";
      else if (k.fundo === "alinhamento") cor = CORES[(r + c) % 2 ? 3 : 0];
      else if (k.fundo === "cabos") { o = own[t.id + ":" + c + ":" + r]; cor = o ? pcolor(portById(o.pid)) : "#2a2a2a"; }
      else if (k.fundo === "gabinete") cor = arcoIris(c, r, q.cols, q.rows);
      else cor = tom(corDe(t), casaEscura(r, c, iGrupo) ? -0.28 : 0);
      ctx.fillStyle = cor; ctx.fillRect(cx, cy, q.cw, q.ch);
      if (k.grade) {
        // em fundo preto a linha escura sumiria
        ctx.strokeStyle = k.fundo === "preto" ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.55)";
        ctx.lineWidth = Math.max(1, q.cw * 0.02); ctx.strokeRect(cx, cy, q.cw, q.ch);
      }
      if (k.numeros && (k.fundo !== "cabos" || o)) {
        // nos cabos é a ordem do gabinete no cabo, como na aba Cabeamento; nos outros, a contagem no painel (discreta)
        var num = String(o ? o.i + 1 : n), tx = cx + q.cw * 0.08, ty = cy + q.ch * 0.07;
        var est = cfg.estilo, fn = Math.min(q.ch * (o ? 0.3 : 0.2) * est.numTam, q.cw * 0.88 / (num.length * 0.6)); // não sai do gabinete
        ctx.font = "700 " + fn + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
        ctx.lineWidth = fn * (o ? 0.2 : 0.175); ctx.strokeStyle = contorno(est.numCor, 0.75); ctx.strokeText(num, tx, ty);
        ctx.globalAlpha = o ? 1 : 0.85; ctx.fillStyle = est.numCor; ctx.fillText(num, tx, ty); ctx.globalAlpha = 1;
      }
      n++;
    }
  }
  if (!semSobre) {
    // bloco do mapa de pixels: camadas e rótulo dentro do bloco (a numeração dos gabinetes é a do painel)
    var B = it.blk || { x: x, y: y, w: q.w, h: q.h }, linhas = [];
    if (k.texto) linhas.push(it.blk ? t.name + " · bloco " + it.bloco + "/" + it.nBlocos : t.name);
    if (k.texto === "medidas") linhas.push(nf(q.w) + " × " + nf(q.h) + " px", q.n < q.cols * q.rows ? q.n + " gab. (recortado)" : q.cols + " × " + q.rows + " gab.");
    sobre(ctx, linhas, B.x, B.y, B.w, B.h);
  }
  ctx.restore();
}

// o que vai por cima de um painel (ou grupo): círculos e o texto
function sobre(ctx, linhas, x, y, w, h) {
  var k = cfg.camadas;
  if (k.geometria) geometria(ctx, x, y, w, h);
  if (linhas.length) rotulo(ctx, linhas, x, y, w, h);
}


// na Montagem, cada grupo de painéis (com 2 ou mais no escopo) é uma imagem só
function unidades(items) {
  if (cfg.modo !== "mont") return [];
  var por = {}, out = [];
  items.forEach(function (it) { var pn = it.t.pn; if (pn && painelById(pn)) (por[pn] = por[pn] || []).push(it); });
  Object.keys(por).forEach(function (pn) {
    if (por[pn].length < 2) return;
    var gabs = {}, n = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    por[pn].forEach(function (it) { gabs[it.t.cab] = 1; n += it.q.n; x0 = Math.min(x0, entX(it.t)); x1 = Math.max(x1, entX(it.t) + it.t.w); y0 = Math.min(y0, entY(it.t)); y1 = Math.max(y1, entY(it.t) + it.t.h); });
    out.push({ p: painelById(pn), items: por[pn], r: caixa(por[pn].map(function (it) { return it.ent; })), gab: n, tipos: Object.keys(gabs).length, mw: x1 - x0, mh: y1 - y0 });
  });
  return out;
}

function sobreGrupo(ctx, u, ox, oy) {
  var x = u.r.x - ox, y = u.r.y - oy, w = u.r.w, h = u.r.h, k = cfg.camadas, linhas = [];
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (k.texto) linhas.push(pnome(u.p));
  if (k.texto === "medidas") linhas.push(nf(w) + " × " + nf(h) + " px", u.items.length + " painéis · " + u.gab + " gab.");
  sobre(ctx, linhas, x, y, w, h);
  ctx.restore();
}

function rotasDeCabo(ctx, ox, oy, noEscopo) {
  var inicios = []; // as etiquetas vão por cima de todos os cabos
  ports.forEach(function (pt) {
    var pts = (routes[pt.id] || []).filter(function (k) { return cellEl[k] && noEscopo[cellEl[k].t.id]; }).map(function (k) {
      var e = cellEl[k], it = noEscopo[e.t.id], q = it.q;
      if (cfg.modo !== "mont") { var p = gabPx(e.t, e.c, e.r); return [p[0] - ox + 0.5 * q.cw, p[1] - oy + 0.5 * q.ch, Math.min(q.cw, q.ch)]; } // saída: o gabinete no bloco dele
      return [it.x - ox + (e.c + 0.5) * q.cw * it.sx, it.y - oy + (e.r + 0.5) * q.ch * it.sy, Math.min(q.cw * it.sx, q.ch * it.sy)];
    });
    if (!pts.length) return;
    ctx.strokeStyle = cfg.estilo.caboCor; ctx.lineWidth = Math.max(3, pts[0][2] * 0.06) * cfg.estilo.caboEsp; ctx.lineJoin = "round"; ctx.lineCap = "round";
    tracarCabo(ctx, pts); ctx.stroke();
    inicios.push({ pt: pt, a: pts[0] });
  });
  inicios.forEach(function (o) {
    var est = cfg.estilo, a = o.a, lado = a[2] * est.etqTam, rr = lado * 0.29, aro = Math.max(2, lado * 0.055);
    ctx.fillStyle = est.etqCor; ctx.beginPath(); ctx.arc(a[0], a[1], rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = cfg.estilo.caboCor; ctx.lineWidth = aro; ctx.stroke();
    ctx.strokeStyle = pcolor(o.pt); ctx.beginPath(); ctx.arc(a[0], a[1], rr - aro, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = textOn(est.etqCor); ctx.font = "700 " + (lado * 0.3) + "px " + DISP; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(o.pt.n), a[0], a[1]);
  });
}

// o caminho do cabo com as curvas arredondadas; o raio não passa da metade de nenhum dos dois trechos da curva
function tracarCabo(ctx, pts) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length - 1; i++) {
    var a = pts[i - 1], b = pts[i], c = pts[i + 1];
    var raio = Math.min(b[2] * 0.4, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2);
    ctx.arcTo(b[0], b[1], c[0], c[1], raio);
  }
  if (pts.length > 1) ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

function porProfundidade(items) {
  if (cfg.modo !== "mont") return items;
  return items.map(function (it) { return { it: it, z: noPalco[it.t.id].z }; }).sort(function (a, b) { return a.z - b.z; }).map(function (o) { return o.it; });
}

// ---- Entrada: organizar sozinho, grade e guias ----
var GRADE_KEY = "ledmap-entrada-grade", comGrade = true;
// a grade anda de meio em meio metro da montagem (a largura do gabinete mais comum)
function passoGrade() { return Math.max(1, Math.round(escalaMont() * 0.5)); }

// como: "espelho" faz pares iguais dos dois lados e o resto no centro, "linha" põe lado a lado na ordem do palco, "palco" volta ao desenho do palco.
// Painéis de um mesmo grupo andam juntos, como estão no palco.
export function organizarEntrada(como) {
  noPalco = posMont();
  var lista = cfg.escopo ? members(cfg.escopo) : tiles.slice();
  if (!lista.length) return;
  if (como === "palco") { lista.forEach(function (t) { delete cfg.entrada[t.id]; }); salvar(); renderComp(); return; }
  var us = [], porPn = {};
  lista.forEach(function (t) {
    var pn = t.pn && painelById(t.pn) ? t.pn : "", u = pn && porPn[pn];
    if (!u) { u = { ts: [] }; us.push(u); if (pn) porPn[pn] = u; }
    u.ts.push(t);
  });
  us.forEach(function (u) {
    u.x = Math.min.apply(null, u.ts.map(function (t) { return noPalco[t.id].x; }));
    u.y = Math.min.apply(null, u.ts.map(function (t) { return noPalco[t.id].y; }));
    u.w = Math.max.apply(null, u.ts.map(function (t) { return noPalco[t.id].x + t.w; })) - u.x;
    u.h = Math.max.apply(null, u.ts.map(function (t) { return noPalco[t.id].y + t.h; })) - u.y;
  });
  var pos;
  if (como === "linha") {
    var x = 0;
    us.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    var alto = Math.max.apply(null, us.map(function (u) { return u.h; }));
    pos = us.map(function (u) { var p = { x: x, y: alto - u.h }; x += u.w; return p; });
  } else pos = espelhar(us);
  var teto = Math.max.apply(null, us.map(function (u, i) { return pos[i].y + u.h; }));
  us.forEach(function (u, i) {
    var dx = pos[i].x - u.x, dy = teto - pos[i].y - u.h - u.y; // no palco o y cresce para cima
    u.ts.forEach(function (t) { cfg.entrada[t.id] = { x: noPalco[t.id].x + dx, y: noPalco[t.id].y + dy }; });
  });
  salvar(); renderComp();
}

// grade do fundo (como no Palco), alinhada à imagem; na Entrada também por cima dela, para alinhar
function desenharGrade(cv) {
  var box = cv.parentNode, sobre = box.querySelector(".n-grade"), v = vistaPrevia, mont = cfg.modo === "mont";
  if (!sobre) { sobre = h("div", "n-grade"); box.appendChild(sobre); }
  var liga = comGrade && v && !cv.hidden, passo = liga ? passoGrade() * v.k : 0;
  while (liga && passo < 12) passo *= 2;
  box.classList.toggle("com-grade", !!liga);
  sobre.hidden = !(liga && mont);
  if (!liga) return;
  var x = cv.offsetLeft - v.b.x * v.k, y = cv.offsetTop - v.b.y * v.k;
  box.style.backgroundSize = passo + "px " + passo + "px"; box.style.backgroundPosition = x + "px " + y + "px";
  var s = sobre.style;
  s.left = cv.offsetLeft + "px"; s.top = cv.offsetTop + "px"; s.width = cv.offsetWidth + "px"; s.height = cv.offsetHeight + "px";
  s.backgroundSize = box.style.backgroundSize; s.backgroundPosition = (x - cv.offsetLeft) + "px " + (y - cv.offsetTop) + "px";
}

// aviso de painéis um em cima do outro na imagem: os dois desenhariam os mesmos pixels
function avisarSobrepostos(cv, r) {
  var box = cv.parentNode, aviso = document.getElementById("n-aviso"), mont = cfg.modo === "mont";
  [].slice.call(box.querySelectorAll(".n-choque")).forEach(function (e) { e.remove(); });
  var l = r ? r.telas : [];
  var choques = sobrepostos(l, function (i, j) { return l[i].t === l[j].t || (mont && l[i].t.pn && l[i].t.pn === l[j].t.pn); });
  aviso.hidden = !choques.length;
  if (!choques.length) return;
  var nomes = choques.map(function (c) { return l[c.i].t.name + " × " + l[c.j].t.name; });
  aviso.textContent = (choques.length === 1 ? "Sobrepostos: " + nomes[0] : choques.length + " sobreposições");
  aviso.title = nomes.join("\n");
  choques.forEach(function (c) {
    var m = h("div", "n-choque"), k = vistaPrevia.k;
    m.style.left = (cv.offsetLeft + c.x * k) + "px"; m.style.top = (cv.offsetTop + c.y * k) + "px";
    m.style.width = (c.w * k) + "px"; m.style.height = (c.h * k) + "px";
    box.appendChild(m);
  });
}

// Entrada: arrastar um painel (o grupo vai junto) escolhe o lugar dele na imagem do conteúdo. Durante o arrasto anda só
// o contorno; ao soltar grava e redesenha.
function ligarArrasto(cv) {
  var drag = null;
  function solta() { if (drag) { drag.marca.remove(); drag.linhas.forEach(function (l) { l.remove(); }); drag = null; } }
  function pego(e) {
    var v = vistaPrevia, x = v.b.x + e.offsetX / v.k, y = v.b.y + e.offsetY / v.k;
    return porProfundidade(v.items).filter(function (it) { var r = it.clip || it; return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }).pop();
  }
  cv.addEventListener("pointerdown", function (e) {
    if (cfg.modo !== "mont" || !vistaPrevia || e.button) return;
    var it = pego(e); if (!it) return;
    var pn = it.t.pn && painelById(it.t.pn) ? it.t.pn : "";
    var meus = vistaPrevia.items.filter(function (o) { return o.t.id === it.t.id || (pn && o.t.pn === pn); });
    var outros = vistaPrevia.items.filter(function (o) { return meus.indexOf(o) < 0; }).map(function (o) { return o.ent; });
    var marca = h("div"); marca.style.cssText = "position:absolute;pointer-events:none;border:2px dashed #fff;outline:1px solid #000;";
    cv.parentNode.style.position = "relative"; cv.parentNode.appendChild(marca);
    drag = { x: e.clientX, y: e.clientY, r: caixa(meus.map(function (o) { return o.ent; })), ids: pn ? tiles.filter(function (t) { return t.pn === pn; }) : [it.t], outros: outros.concat([vistaPrevia.b]), marca: marca, linhas: [h("div", "n-guia v"), h("div", "n-guia h")], dx: 0, dy: 0 };
    drag.linhas.forEach(function (l) { l.hidden = true; cv.parentNode.appendChild(l); });
    cv.setPointerCapture(e.pointerId); e.preventDefault();
  });
  cv.addEventListener("pointermove", function (e) {
    if (!drag) { if (cfg.modo === "mont" && vistaPrevia) cv.style.cursor = pego(e) ? "grab" : ""; else cv.style.cursor = ""; return; }
    var v = vistaPrevia, r = drag.r;
    // Alt solta o ímã (guias e grade)
    var p = guiar({ x: r.x + (e.clientX - drag.x) / v.k, y: r.y + (e.clientY - drag.y) / v.k, w: r.w, h: r.h }, e.altKey ? [] : drag.outros, 8 / v.k, e.altKey || !comGrade ? 0 : passoGrade());
    drag.dx = p.x - r.x; drag.dy = p.y - r.y;
    var lv = drag.linhas[0], lh = drag.linhas[1];
    lv.hidden = p.gx == null; lh.hidden = p.gy == null;
    if (p.gx != null) lv.style.left = (cv.offsetLeft + (p.gx - v.b.x) * v.k) + "px";
    if (p.gy != null) lh.style.top = (cv.offsetTop + (p.gy - v.b.y) * v.k) + "px";
    var s = drag.marca.style;
    s.left = (cv.offsetLeft + (p.x - v.b.x) * v.k) + "px"; s.top = (cv.offsetTop + (p.y - v.b.y) * v.k) + "px";
    s.width = r.w * v.k + "px"; s.height = r.h * v.k + "px";
  });
  cv.addEventListener("pointerup", function () {
    if (!drag) return;
    var S = escalaMont(), dx = drag.dx / S, dy = -drag.dy / S, ids = drag.ids, andou = drag.dx || drag.dy;
    solta();
    if (!andou) return;
    var novo = ids.map(function (t) { return { id: t.id, x: entX(t) + dx, y: entY(t) + dy }; });
    novo.forEach(function (n) { cfg.entrada[n.id] = { x: n.x, y: n.y }; });
    salvar(); renderComp();
  });
  cv.addEventListener("pointercancel", solta);
  cv.addEventListener("lostpointercapture", solta);
}

// desenha o escopo inteiro em px reais; k reduz para a prévia
function desenhar(cv, k) {
  var items = itensDoEscopo(), b = caixa(items.map(function (it) { return it.clip || it; })); // painel em blocos: a área é a dos blocos
  cv.width = Math.max(1, Math.round(b.w * k)); cv.height = Math.max(1, Math.round(b.h * k));
  var ctx = cv.getContext("2d");
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, b.w, b.h);
  var own = cfg.camadas.fundo === "cabos" ? owners() : {}, noEscopo = {}, us = unidades(items), emGrupo = {};
  us.forEach(function (u) { u.items.forEach(function (it) { emGrupo[it.t.id] = 1; }); });
  var falta = us.map(function (u) { return u.items.length; });
  var fundo = porProfundidade(items);
  fundo.forEach(function (it) {
    noEscopo[it.t.id] = it; tela(ctx, it, b.x, b.y, own, !!emGrupo[it.t.id]);
    us.forEach(function (u, i) { if (u.items.indexOf(it) >= 0 && !--falta[i]) sobreGrupo(ctx, u, b.x, b.y); });
  });
  if (cfg.camadas.fundo === "cabos") rotasDeCabo(ctx, b.x, b.y, noEscopo);
  return b;
}

// imagem da Montagem (entrada) com um test card, para a Vista 3D colar nos painéis — como o UV map do disguise.
// Cada painel é desenhado no próprio canvas: quem se cruza visto de frente não pinta o outro.
// Não muda a configuração da aba. texturas = { id do painel: canvas }
export function imagemMontagem(preset, maxLado) {
  var salvo = { modo: cfg.modo, escopo: cfg.escopo, camadas: cfg.camadas };
  cfg.modo = "mont"; cfg.escopo = "";
  cfg.camadas = camadasDe(preset, meus) || cfg.camadas;
  try {
    var items = itensDoEscopo();
    if (!items.length) return null;
    var b = caixa(items.map(function (it) { return it.clip || it; })), k = Math.min(1, (maxLado || 4096) / Math.max(b.w, b.h));
    var own = cfg.camadas.fundo === "cabos" ? owners() : {}, us = unidades(items), porId = {}, texturas = {};
    items.forEach(function (it) { (porId[it.t.id] = porId[it.t.id] || []).push(it); });
    Object.keys(porId).forEach(function (id) {
      var meus = porId[id], o = meus[0], cv = document.createElement("canvas");
      cv.width = Math.max(2, Math.round(o.w * k)); cv.height = Math.max(2, Math.round(o.h * k));
      var ctx = cv.getContext("2d"), so = {};
      ctx.setTransform(k, 0, 0, k, 0, 0);
      var meuGrupo = us.filter(function (u) { return u.items.some(function (x) { return x.t.id === id; }); });
      meus.forEach(function (it) { so[id] = it; tela(ctx, it, o.x, o.y, own, meuGrupo.length > 0); });
      meuGrupo.forEach(function (u) { sobreGrupo(ctx, u, o.x, o.y); });
      if (cfg.camadas.fundo === "cabos") rotasDeCabo(ctx, o.x, o.y, so);
      texturas[id] = cv;
    });
    return { texturas: texturas };
  } finally { cfg.modo = salvo.modo; cfg.escopo = salvo.escopo; cfg.camadas = salvo.camadas; }
}

// ---- export para o Resolume (resolume.js): BG, uma imagem por painel no tamanho da região e as duas pontas de cada uma
export function dadosResolume() {
  var salvo = { modo: cfg.modo, escopo: cfg.escopo, camadas: cfg.camadas };
  cfg.modo = "mont"; cfg.escopo = "";
  try {
    var items = itensDoEscopo();
    if (!items.length) return null;
    var b = caixa(items.map(function (it) { return it.ent; })), paineis = [], ids = [], telas = [], porGrupo = {};
    porProfundidade(items).forEach(function (it) {
      if (ids.indexOf(it.t.id) < 0) { ids.push(it.t.id); paineis.push({ nome: it.t.name, x: it.x - b.x, y: it.y - b.y }); }
    });
    // uma lista por coluna (MAPAS de resolume.js): BG e um por painel
    var canvases = ["cores", "cabos"].map(function (preset) {
      var texturas = imagemMontagem(preset, 1e9).texturas, bg = document.createElement("canvas");
      cfg.modo = "mont"; cfg.escopo = ""; cfg.camadas = camadasDe(preset, meus); // imagemMontagem devolveu a configuração da aba
      desenhar(bg, 1);
      return [bg].concat(ids.map(function (id) { return texturas[id]; }));
    });
    paineis.forEach(function (p, i) { p.w = canvases[0][i + 1].width; p.h = canvases[0][i + 1].height; });
    items.forEach(function (it) {
      var g = groups.filter(function (o) { return o.id === it.t.grp; })[0], k = g ? g.id : "";
      if (!porGrupo[k]) telas.push(porGrupo[k] = { nome: g ? gname(g) : "Sem Screen", w: CW, h: CH, fatias: [] });
      porGrupo[k].fatias.push({ nome: it.t.name + (it.bloco ? " - bloco " + it.bloco : ""), ent: { x: it.ent.x - b.x, y: it.ent.y - b.y, w: it.ent.w, h: it.ent.h }, sai: it.sai });
    });
    var nome = (projetoAtivo() || {}).nome || "Led Map";
    return { d: { nome: nome, w: b.w, h: b.h, paineis: paineis, telas: telas }, canvases: canvases };
  } finally { cfg.modo = salvo.modo; cfg.escopo = salvo.escopo; cfg.camadas = salvo.camadas; }
}

function png(cv) {
  return new Promise(function (ok, erro) { cv.toBlob(function (bl) { if (bl) bl.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }, erro); else erro(new Error("imagem")); }, "image/png"); });
}

// o caminho das imagens vai dentro da composição: a pasta onde o zip será aberto é pedida antes e fica guardada
function pastaResolume() {
  var v = "";
  try { v = localStorage.getItem(chave("resolume")) || ""; } catch (e) {}
  return v || "C:\\Resolume\\" + nomeArquivo((projetoAtivo() || {}).nome || "Led Map");
}

function exportarResolume() {
  if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; }
  var pasta = document.getElementById("n-res-pasta").value.trim() || pastaResolume();
  gravarDados(chave("resolume"), pasta);
  var r = dadosResolume();
  Promise.all(r.canvases.map(function (col) { return Promise.all(col.map(png)); })).then(function (pngs) {
    saveFile(nomeArquivo(r.d.nome) + " - Resolume.zip", new Blob([criarZip(pacoteResolume(r.d, pasta, pngs), new Date())], { type: "application/zip" }));
    pmsg("Pacote baixado. Se o Arena não achar as imagens ao abrir, use Relocate e aponte para a pasta imagens e clique em Fix All.");
  }, function () { pmsg("Não consegui gerar as imagens para o Resolume."); });
}

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

// regiões relativas ao canto de cima à esquerda de cada ponta (entrada e saída)
function linhasRegioes() {
  var items = itensDoEscopo(), be = caixa(items.map(function (i) { return i.ent; })), bs = caixa(items.map(function (i) { return i.sai; }));
  var b = cfg.modo === "mont" ? be : bs;
  return { b: b, be: be, bs: bs, items: items, telas: items.map(function (it) {
    var rr = it.clip || it; // bloco do mapa de pixels: a região é o bloco
    return { t: it.t, bloco: it.bloco, x: rr.x - b.x, y: rr.y - b.y, w: rr.w, h: rr.h,
      ent: { x: it.ent.x - be.x, y: it.ent.y - be.y, w: it.ent.w, h: it.ent.h }, sai: { x: it.sai.x - bs.x, y: it.sai.y - bs.y, w: it.sai.w, h: it.sai.h } };
  }) };
}

export function renderComp() {
  var root = document.getElementById("n-root");
  if (!root) return;
  var sel = document.getElementById("n-escopo");
  var opts = [["", "Todos os painéis"]].concat(groups.filter(function (g) { return members(g.id).length; }).map(function (g) { return [g.id, gname(g)]; }));
  if (sel.options.length !== opts.length || opts.some(function (o, i) { return sel.options[i].value !== o[0] || sel.options[i].textContent !== o[1]; })) {
    sel.textContent = "";
    opts.forEach(function (o) { var e = document.createElement("option"); e.value = o[0]; e.textContent = o[1]; sel.appendChild(e); });
  }
  cfg = limpa(cfg);
  sel.value = cfg.escopo;
  desenharMontador();
  var mont = cfg.modo === "mont";
  document.getElementById("n-m-mont").setAttribute("aria-pressed", String(mont));
  document.getElementById("n-m-comp").setAttribute("aria-pressed", String(!mont));
  document.getElementById("n-org").hidden = !mont;
  document.getElementById("n-grade").setAttribute("aria-pressed", String(comGrade));
  root.textContent = "";
  var cv = document.getElementById("n-cv"), stat = document.getElementById("n-stat");
  if (!tiles.length) { cv.hidden = true; vistaPrevia = null; desenharGrade(cv); avisarSobrepostos(cv, null); stat.textContent = ""; root.appendChild(h("p", "empty", "Adicione painéis para montar a composição.")); root.appendChild((function () { var b = h("button", "btn pri", "Ir ao Palco e adicionar o primeiro painel"); b.type = "button"; b.addEventListener("click", function () { document.getElementById("tab-m").click(); }); return b; })()); return; }
  cv.hidden = false;

  var box = cv.parentNode, folga = mont ? 80 : 18, W = Math.max(200, box.clientWidth - folga), r = linhasRegioes(), b = r.b;
  // tela larga: a prévia ocupa a área do desenho (altura fixa da aba); estreita: até metade da tela
  var maxH = window.innerWidth >= 900 && box.clientHeight > 200 ? box.clientHeight - folga : Math.max(160, Math.min(window.innerHeight * 0.55, 520));
  var k = Math.min(W / b.w, maxH / b.h), dpr = Math.min(2, window.devicePixelRatio || 1);
  desenhar(cv, k * dpr);
  vistaPrevia = { k: k, b: b, items: r.items };
  cv.style.touchAction = mont ? "none" : "";
  cv.style.width = Math.round(b.w * k) + "px"; cv.style.height = Math.round(b.h * k) + "px";
  desenharGrade(cv);
  avisarSobrepostos(cv, r);
  stat.textContent = (mont ? "Entrada · " : "Saída · ") + nf(b.w) + " × " + nf(b.h) + " px · " + proporcao(b.w, b.h) + " · " + r.telas.length + (r.telas.length === 1 ? " painel" : " painéis") + (mont ? " · " + fmt(Math.round(escalaMont() * 10) / 10) + " px/m" : "");

  var c = h("div", "card");
  var hd = h("div", "ecab");
  hd.appendChild(h("h2", null, mont ? "Cores dos painéis · entrada" : "Cores dos painéis · saída"));
  hd.appendChild(h("span", "sb", mont
    ? "Como o público vê, a " + fmt(Math.round(escalaMont() * 10) / 10) + " px por metro. Arraste um painel na imagem para mudar o lugar dele."
    : "Onde cada painel está no canvas do processador" + (b.x || b.y ? " (a imagem começa em " + b.x + ", " + b.y + ")" : "") + "."));
  c.appendChild(hd);
  if (mont) {
    if (Object.keys(cfg.entrada).length) {
      var rp = h("button", "btn", "Voltar às posições do palco");
      rp.type = "button";
      rp.addEventListener("click", function () { cfg.entrada = {}; salvar(); renderComp(); });
      c.appendChild(rp);
    }
  }
  var tw = h("div", "tablewrap"), tb = h("table"), th = h("thead"), tr = h("tr");
  tr.appendChild(h("th", null, "Cor"));
  ["Painel", "X", "Y", "L × A"].forEach(function (s, i) { tr.appendChild(h("th", i ? "r" : null, s)); });
  th.appendChild(tr); tb.appendChild(th);
  var bd = h("tbody");
  // quatro colunas cabem sem rolar; proporção, screen e a outra ponta ficam na dica da linha (e no CSV)
  function celulas(l, vals, dica) { vals.forEach(function (s, i) { l.appendChild(h("td", i ? "r" : null, s)); }); l.title = dica; bd.appendChild(l); }
  var outra = mont ? "Saída " : "Entrada ";
  // amostra de cor: toque para trocar
  function amostra(l, t) {
    var td = h("td", "ncor");
    if (t) {
      var inp = document.createElement("input");
      inp.type = "color"; inp.value = corDe(t);
      inp.setAttribute("aria-label", "Cor de " + t.name);
      inp.addEventListener("change", function () { cfg.cores["p:" + t.id] = inp.value.toLowerCase(); salvar(); renderComp(); });
      td.appendChild(inp);
    }
    l.appendChild(td);
    return l;
  }
  if (!cfg.escopo && groups.length) {
    groups.forEach(function (g) {
      var m = r.items.filter(function (it) { return it.t.grp === g.id; }); if (!m.length) return;
      var gb = caixa(m), go = caixa(m.map(function (it) { return mont ? it.sai : it.ent; })), bo = mont ? r.bs : r.be, l = amostra(h("tr", "grow"), null);
      celulas(l, [gname(g) + " (screen)", nf(gb.x - b.x), nf(gb.y - b.y), nf(gb.w) + " × " + nf(gb.h)], proporcao(gb.w, gb.h) + " · " + outra + nf(go.x - bo.x) + ", " + nf(go.y - bo.y) + " · " + nf(go.w) + " × " + nf(go.h));
    });
  }
  // grupos de painel: na Montagem cada um é uma imagem só (uma região de entrada); os painéis dele seguem embaixo
  unidades(r.items).forEach(function (u) {
    var l = amostra(h("tr", "grow"), null);
    celulas(l, [pnome(u.p) + " (grupo)", nf(u.r.x - b.x), nf(u.r.y - b.y), nf(u.r.w) + " × " + nf(u.r.h)], proporcao(u.r.w, u.r.h) + " · painéis " + u.items.map(function (it) { return it.t.id; }).join(", "));
  });
  r.telas.forEach(function (x) {
    var g = x.t.grp ? groups.filter(function (o) { return o.id === x.t.grp; })[0] : null, l = amostra(h("tr"), x.t), o = mont ? x.sai : x.ent;
    celulas(l, [x.t.id + " · " + x.t.name + (x.bloco ? " · bloco " + x.bloco : ""), nf(x.x), nf(x.y), nf(x.w) + " × " + nf(x.h)], (g ? "Screen " + gname(g) + " · " : "") + proporcao(x.w, x.h) + " · " + outra + nf(o.x) + ", " + nf(o.y) + " · " + nf(o.w) + " × " + nf(o.h));
  });
  tb.appendChild(bd); tw.appendChild(tb); c.appendChild(tw);
  if (Object.keys(cfg.cores).length) {
    var rc = h("button", "btn lnk", "Voltar às cores automáticas");
    rc.type = "button";
    rc.addEventListener("click", function () { cfg.cores = {}; salvar(); renderComp(); });
    c.appendChild(rc);
  }
  root.appendChild(c);
}

function nomeArq(ext) {
  var p = ((projetoAtivo() || {}).nome || "ledmap").replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
  var g = cfg.escopo ? groups.filter(function (o) { return o.id === cfg.escopo; })[0] : null;
  var s = g ? "-" + gname(g).replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() : "";
  return p + (cfg.modo === "mont" ? "-montagem" : "-composicao") + s + "-" + (ext === "csv" ? "regioes" : (cfg.preset || "personalizado").replace(/[^\w\-]+/g, "-")) + "." + ext;
}

// as duas pontas de cada região, como uma fatia do Resolume: entrada (conteúdo) → saída (processador)
function textoRegioes() {
  var r = linhasRegioes(), modo = cfg.modo;
  cfg.modo = "mont"; var us = unidades(r.items); cfg.modo = modo;
  return ["Entrada (montagem) " + r.be.w + "×" + r.be.h + " px · Saída (composição) " + r.bs.w + "×" + r.bs.h + " px"].concat(us.map(function (u) {
    return pnome(u.p) + " (imagem única na entrada): x " + (u.r.x - r.be.x) + " · y " + (u.r.y - r.be.y) + " · " + u.r.w + "×" + u.r.h + " · painéis " + u.items.map(function (it) { return it.t.id; }).join(", ");
  }), r.telas.map(function (x) {
    return x.t.name + (x.bloco ? " (bloco " + x.bloco + ")" : "") + ": entrada x " + x.ent.x + " · y " + x.ent.y + " · " + x.ent.w + "×" + x.ent.h + "  →  saída x " + x.sai.x + " · y " + x.sai.y + " · " + x.sai.w + "×" + x.sai.h;
  })).join("\n");
}

function csvRegioes() {
  var r = linhasRegioes(), rows = [["painel", "nome", "screen", "grupo", "entrada_x_px", "entrada_y_px", "entrada_largura_px", "entrada_altura_px", "saida_x_px", "saida_y_px", "saida_largura_px", "saida_altura_px", "proporcao", "x_canvas_px", "y_canvas_px"]];
  r.telas.forEach(function (x) {
    var g = x.t.grp ? groups.filter(function (o) { return o.id === x.t.grp; })[0] : null;
    var pg = x.t.pn && painelById(x.t.pn);
    rows.push([x.t.id, x.t.name + (x.bloco ? " · bloco " + x.bloco : ""), g ? gname(g) : "", pg ? pnome(pg) : "", x.ent.x, x.ent.y, x.ent.w, x.ent.h, x.sai.x, x.sai.y, x.sai.w, x.sai.h, proporcao(x.sai.w, x.sai.h), x.t.cx, x.t.cy]);
  });
  return csv(rows);
}

// opções do preset e do montador, com o que está em uso
function desenharMontador() {
  var ps = document.getElementById("n-preset"), lista = listaPresets(meus);
  if (!cfg.preset) lista = lista.concat([["", "Personalizado"]]);
  ps.textContent = "";
  lista.forEach(function (p) { var o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; ps.appendChild(o); });
  ps.value = cfg.preset;
  document.getElementById("n-fundo").value = cfg.camadas.fundo;
  document.getElementById("n-texto").value = cfg.camadas.texto;
  LIGAS.forEach(function (l) { document.getElementById("n-c-" + l[0]).checked = cfg.camadas[l[0]]; });
  document.getElementById("n-excluir").hidden = cfg.preset.indexOf("meu:") !== 0;
  CAMPOS_ESTILO.forEach(function (c) { var el = document.getElementById(c[0]); el.value = String(cfg.estilo[c[1]]); mostrarPct(el); });
}

// cada mudança vale na hora; o nome do preset acompanha (vira "Personalizado" quando não bate com nenhum)
function mudarCamadas(c) {
  cfg.camadas = limpaCamadas(c);
  cfg.preset = chaveDe(cfg.camadas, cfg.preset, meus);
  salvar(); renderComp();
}

function gravarMeus(lista) {
  meus = limpaMeus(lista);
  gravarDados(MEUS_KEY, JSON.stringify(meus));
}

// menu Estilo: aparência do mapa, à parte do preset
var CAMPOS_ESTILO = [["n-cabo-cor", "caboCor"], ["n-cabo-esp", "caboEsp"], ["n-num-cor", "numCor"], ["n-num-tam", "numTam"], ["n-nome-cor", "nomeCor"], ["n-nome-tam", "nomeTam"], ["n-etq-cor", "etqCor"], ["n-etq-tam", "etqTam"]];
var quadroEstilo = 0;
// o slider mostra quanto é do padrão
function mostrarPct(el) {
  if (el.type !== "range") return;
  el.title = el.nextElementSibling.textContent = Math.round(el.value * 100) + "%";
  el.style.setProperty("--p", (el.value - el.min) / ((el.max - el.min) || 1) * 100 + "%"); // o trecho preenchido do trilho
}
function mudarEstilo(e) { cfg.estilo = limpaEstilo(Object.assign({}, cfg.estilo, e)); salvar(); renderComp(); }
function ligarEstilo() {
  CAMPOS_ESTILO.forEach(function (c) {
    var el = document.getElementById(c[0]), f = FAIXAS[c[1]];
    var novo = function () { var e = {}; e[c[1]] = el.value; return e; };
    if (f) {
      el.min = f[0]; el.max = f[1]; el.step = 0.05;
      // arrastando: só redesenha, um quadro por vez; ao soltar grava (um passo só no desfazer)
      el.addEventListener("input", function () {
        cfg.estilo = limpaEstilo(Object.assign({}, cfg.estilo, novo())); mostrarPct(el);
        if (!quadroEstilo) quadroEstilo = requestAnimationFrame(function () { quadroEstilo = 0; renderComp(); });
      });
    }
    el.addEventListener("change", function () { mudarEstilo(novo()); });
  });
  document.getElementById("n-estilo-padrao").addEventListener("click", function () { cfg.estilo = limpaEstilo(); salvar(); renderComp(); });
}

function ligarMontador() {
  var ps = document.getElementById("n-preset"), fundo = document.getElementById("n-fundo"), texto = document.getElementById("n-texto"), ligas = document.getElementById("n-ligas");
  [[fundo, FUNDOS], [texto, TEXTOS]].forEach(function (par) { par[1].forEach(function (v) { var o = document.createElement("option"); o.value = v[0]; o.textContent = v[1]; par[0].appendChild(o); }); });
  LIGAS.forEach(function (l) {
    var lb = h("label", "n-liga"), i = document.createElement("input");
    i.type = "checkbox"; i.id = "n-c-" + l[0];
    i.addEventListener("change", function () { var c = Object.assign({}, cfg.camadas); c[l[0]] = i.checked; mudarCamadas(c); });
    lb.appendChild(i); lb.appendChild(document.createTextNode(l[1])); ligas.appendChild(lb);
  });
  ps.addEventListener("change", function () { var c = camadasDe(ps.value, meus); if (c) { cfg.preset = ps.value; mudarCamadas(c); } });
  fundo.addEventListener("change", function () { mudarCamadas(Object.assign({}, cfg.camadas, { fundo: fundo.value })); });
  texto.addEventListener("change", function () { mudarCamadas(Object.assign({}, cfg.camadas, { texto: texto.value })); });
  document.getElementById("n-salvar").addEventListener("click", function () {
    var campo = document.getElementById("n-nome"), nome = campo.value.trim().slice(0, 40);
    if (!nome) { pmsg("Dê um nome ao preset antes de salvar."); campo.focus(); return; }
    gravarMeus(meus.concat([{ nome: nome, c: cfg.camadas }]));
    campo.value = ""; cfg.preset = "meu:" + nome; salvar(); renderComp(); pmsg("Preset salvo: " + nome);
  });
  document.getElementById("n-excluir").addEventListener("click", function () {
    var chaveAtual = cfg.preset;
    gravarMeus(meus.filter(function (p) { return "meu:" + p.nome !== chaveAtual; }));
    cfg.preset = chaveDe(cfg.camadas, "", meus); salvar(); renderComp();
  });
}

export function init() {
  try { comGrade = localStorage.getItem(GRADE_KEY) !== "0"; } catch (e) {}
  document.getElementById("n-grade").addEventListener("click", function () { comGrade = !comGrade; try { localStorage.setItem(GRADE_KEY, comGrade ? "1" : "0"); } catch (e) {} renderComp(); });
  ["espelho", "linha", "palco"].forEach(function (c) { document.getElementById("n-org-" + c).addEventListener("click", function () { organizarEntrada(c); }); });
  CSTORE = chave("comp");
  var sv = null;
  try { sv = JSON.parse(localStorage.getItem(CSTORE) || "null"); } catch (e) {}
  try { meus = limpaMeus(JSON.parse(localStorage.getItem(MEUS_KEY) || "[]")); } catch (e) {}
  cfg = limpa(sv);
  ligarArrasto(document.getElementById("n-cv"));
  ligarMontador();
  ligarEstilo();
  document.getElementById("n-res-pasta").value = pastaResolume();
  document.getElementById("n-resolume").addEventListener("click", exportarResolume);
  [["n-m-mont", "mont"], ["n-m-comp", "comp"]].forEach(function (m) {
    document.getElementById(m[0]).addEventListener("click", function () { if (cfg.modo !== m[1]) { cfg.modo = m[1]; salvar(); renderComp(); } });
  });
  // o painel da direita tem duas abas: a imagem e as cores dos painéis
  [["n-t-img", "n-img"], ["n-t-cor", "n-root"]].forEach(function (m) {
    document.getElementById(m[0]).addEventListener("click", function () {
      [["n-t-img", "n-img"], ["n-t-cor", "n-root"]].forEach(function (o) {
        document.getElementById(o[0]).setAttribute("aria-pressed", String(o[0] === m[0]));
        document.getElementById(o[1]).hidden = o[0] !== m[0];
      });
    });
  });
  var es = document.getElementById("n-escopo");
  es.addEventListener("change", function () { cfg.escopo = limpa({ escopo: es.value }).escopo; salvar(); renderComp(); });
  document.getElementById("n-png").addEventListener("click", function () {
    if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; }
    var cv = document.createElement("canvas");
    desenhar(cv, 1);
    cv.toBlob(function (bl) { if (!bl) { pmsg("Não consegui gerar a imagem."); return; } saveFile(nomeArq("png"), bl); }, "image/png");
  });
  document.getElementById("n-csv").addEventListener("click", function () {
    if (!tiles.length) { pmsg("Adicione painéis antes de exportar."); return; }
    saveFile(nomeArq("csv"), csvRegioes());
  });
  document.getElementById("n-copy").addEventListener("click", function () {
    if (!tiles.length) { pmsg("Adicione painéis antes de copiar."); return; }
    var t = textoRegioes();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { pmsg("Regiões copiadas."); }, function () { pmsg("Não consegui copiar."); });
    else pmsg("Copiar não está disponível neste navegador.");
  });
  var rt = null;
  window.addEventListener("resize", function () {
    if (document.body.getAttribute("data-aba") !== "n") return;
    clearTimeout(rt); rt = setTimeout(renderComp, 150);
  });
}

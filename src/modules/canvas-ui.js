// Tamanho do canvas do processador do palco aberto (modelo v3: cada palco tem o seu). Fica no card "Canvas" da aba Screen.
// Mudar grava e recarrega, porque a grade do canvas é desenhada uma vez ao abrir. Painéis não mudam de lugar: os que
// ficarem fora do novo canvas ganham o aviso de sempre (e o botão Trazer para dentro) e entram na checagem pré-show.
import { CW, CH, set_canvas, tiles, blocosDe, nf } from "./core.js";
import { commitAndReload } from "./telas.js";
import { CANVAS_PADRAO } from "./modelo.js";
import { pmsg } from "./exportar.js";
import { usoProcessadores } from "./cabeamento.js";

// saídas comuns de processador e de servidor de mídia; 6144 × 2560 é o tamanho que o app usava fixo
const PRESETS = [[1920, 1080], [3840, 1080], [3840, 2160], [4096, 2160], [6144, 2560], [7680, 2160], [7680, 4320]];

function $(id) { return document.getElementById(id); }
function valido(v) { v = Number(v); return isFinite(v) && v >= 256 && v <= 32768 && Math.round(v) === v; }

// quantos painéis ficariam (ao menos em parte) fora de um canvas w × h
function foraDe(w, h) {
  return tiles.filter(function (t) { return blocosDe(t).some(function (b) { return b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h; }); }).length;
}

function info() {
  var n = foraDe(CW, CH);
  $("cv-info").textContent = nf(CW * CH) + " px no canvas." + (n ? " " + n + (n === 1 ? " painel está fora." : " painéis estão fora.") : "");
}

// taxa máxima que o processador aguenta com o retângulo das Screens dele (o que o Unico mostra como Max Frame Rate)
export function atualizarTaxa() {
  var pior = null;
  usoProcessadores().forEach(function (u) {
    if (!u.hzMax) return;
    if (!pior || u.hzMax < pior.hzMax) pior = u;
  });
  var p = $("cv-hz"); p.hidden = !pior;
  if (!pior) return;
  var estoura = pior.hzMax < pior.hz;
  p.classList.toggle("alerta", estoura);
  p.textContent = pior.nome + ": taxa máxima " + pior.hzMax + " Hz" + (estoura ? ", o sinal está em " + pior.hz + " Hz." : ".");
}

function mudar(w, h, aba) {
  w = Number(w); h = Number(h);
  if (!valido(w) || !valido(h)) { pmsg("Canvas: use de 256 a 32768 px em cada lado."); return; }
  if (w === CW && h === CH) return;
  var antes = { w: CW, h: CH };
  set_canvas({ w: w, h: h });
  if (!commitAndReload(aba || "k")) { set_canvas(antes); pmsg("Não consegui gravar o canvas neste navegador."); }
}

// Match Screen: o canvas passa a terminar onde terminam os painéis (mínimo de 256 px), sem mexer neles
function matchScreen(aba) {
  var w = 0, h = 0;
  tiles.forEach(function (t) { blocosDe(t).forEach(function (b) { w = Math.max(w, b.x + b.w); h = Math.max(h, b.y + b.h); }); });
  if (!w || !h) { pmsg("Ainda não há painéis no canvas."); return; }
  var lado = function (v) { return Math.min(32768, Math.max(256, Math.ceil(v))); };
  mudar(lado(w), lado(h), aba);
}

export function init() {
  $("cv-w").value = CW; $("cv-h").value = CH;
  var sel = $("cv-pre");
  PRESETS.forEach(function (p) { sel.add(new Option(p[0] + " × " + p[1], p[0] + "x" + p[1])); });
  sel.add(new Option("Personalizado", ""));
  sel.value = PRESETS.some(function (p) { return p[0] === CW && p[1] === CH; }) ? CW + "x" + CH : "";
  sel.addEventListener("change", function () { if (!sel.value) return; var v = sel.value.split("x"); mudar(v[0], v[1], "c"); });
  // digitar e sair do campo já aplica, aqui e no card do Endereçamento
  ["cv-w", "cv-h"].forEach(function (id) { $(id).addEventListener("change", function () { mudar($("cv-w").value, $("cv-h").value, "c"); }); });
  $("cv-reset").addEventListener("click", function () { mudar(CANVAS_PADRAO.w, CANVAS_PADRAO.h, "c"); });
  $("cvk-w").value = CW; $("cvk-h").value = CH;
  ["cvk-w", "cvk-h"].forEach(function (id) { $(id).addEventListener("change", function () { mudar($("cvk-w").value, $("cvk-h").value); }); });
  $("cvk-reset").addEventListener("click", function () { mudar(CANVAS_PADRAO.w, CANVAS_PADRAO.h); });
  $("cvk-match").addEventListener("click", function () { matchScreen("k"); });
  $("cv-match").addEventListener("click", function () { matchScreen("c"); });
  info();
}

// Tamanho do canvas do processador do palco aberto (modelo v3: cada palco tem o seu). Fica no menu "Canvas" da aba Screen.
// Mudar grava e recarrega, porque a grade do canvas é desenhada uma vez ao abrir. Painéis não mudam de lugar: os que
// ficarem fora do novo canvas ganham o aviso de sempre (e o botão Trazer para dentro) e entram na checagem pré-show.
import { CW, CH, set_canvas, tiles, blocosDe, nf } from "./core.js";
import { commitAndReload } from "./telas.js";
import { pmsg } from "./exportar.js";

// saídas comuns de processador e de servidor de mídia; 6144 × 2560 é o tamanho que o app usava fixo
const PRESETS = [[1920, 1080], [3840, 1080], [3840, 2160], [4096, 2160], [6144, 2560], [7680, 2160], [7680, 4320]];

function $(id) { return document.getElementById(id); }
function valido(v) { v = Number(v); return isFinite(v) && v >= 256 && v <= 32768 && Math.round(v) === v; }

// quantos painéis ficariam (ao menos em parte) fora de um canvas w × h
function foraDe(w, h) {
  return tiles.filter(function (t) { return blocosDe(t).some(function (b) { return b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h; }); }).length;
}

function info() {
  var w = Number($("cv-w").value), h = Number($("cv-h").value);
  if (!valido(w) || !valido(h)) { $("cv-info").textContent = "Use de 256 a 32768 px em cada lado."; return; }
  var n = foraDe(w, h), px = w * h;
  $("cv-info").textContent = nf(px) + " px no canvas." + (w === CW && h === CH ? " É o tamanho atual." : n ? " " + n + (n === 1 ? " painel ficaria fora: ele não se move, ganha o aviso." : " painéis ficariam fora: eles não se movem, ganham o aviso.") : " Todos os painéis cabem.");
}

function aplicar() {
  var w = Number($("cv-w").value), h = Number($("cv-h").value);
  if (!valido(w) || !valido(h)) { info(); return; }
  if (w === CW && h === CH) { pmsg("O canvas já é " + w + " × " + h + "."); return; }
  var antes = { w: CW, h: CH };
  set_canvas({ w: w, h: h });
  if (!commitAndReload("c")) { set_canvas(antes); pmsg("Não consegui gravar o canvas neste navegador."); }
}

export function init() {
  $("cv-b").textContent = "Canvas " + CW + " × " + CH + " ▾";
  $("cv-w").value = CW; $("cv-h").value = CH;
  var box = $("cv-pre");
  PRESETS.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn"; b.textContent = p[0] + " × " + p[1];
    b.setAttribute("aria-pressed", String(p[0] === CW && p[1] === CH));
    b.addEventListener("click", function () { $("cv-w").value = p[0]; $("cv-h").value = p[1]; info(); });
    box.appendChild(b);
  });
  ["cv-w", "cv-h"].forEach(function (id) { $(id).addEventListener("input", info); });
  $("cv-ok").addEventListener("click", aplicar);
  info();
}

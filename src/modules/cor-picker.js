// Seletor de cor do app, no lugar da janela do sistema: amostras prontas, mapa de saturação e brilho, barra de matiz,
// HEX ou RGB, conta-gotas e as cores do usuário. Desenho inspirado no "Color Picker" de Dario Corsi (CodePen WwOWPE).
// Vale para todo <input type="color">: a cor escolhida volta para o próprio campo, que dispara "change" como antes.

var PRONTAS = ["#ffffff", "#ffff00", "#0033ff", "#ff9500", "#00ff1a", "#ff2600", "#000000", "#6b6b6b", "#ef5564", "#d678ef", "#5aa7c7", "#e64aa9"];
var CHAVE = "ledmap-cores-usuario";
var caixa = null, campo = null, achar = null, el = {}, hsv = { h: 0, s: 0, v: 1 }, modoRgb = false, gravada = "";

function hexParaRgb(x) { var n = parseInt(x.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbParaHex(c) { return "#" + c.map(function (n) { return ("0" + Math.max(0, Math.min(255, Math.round(n))).toString(16)).slice(-2); }).join(""); }
function hexParaHsv(x) {
  var c = hexParaRgb(x).map(function (n) { return n / 255; }), max = Math.max.apply(null, c), d = max - Math.min.apply(null, c), h = 0;
  if (d) h = max === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : max === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max };
}
function hsvParaHex(o) {
  function f(n) { var k = (n + o.h / 60) % 6; return (o.v - o.v * o.s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; }
  return rgbParaHex([f(5), f(3), f(1)]);
}
function minhas() {
  try { var a = JSON.parse(localStorage.getItem(CHAVE)); return Array.isArray(a) ? a.filter(function (c) { return /^#[0-9a-f]{6}$/.test(c); }).slice(0, 12) : []; }
  catch (e) { return []; }
}

function no(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
function botao(cls, txt, fn) { var b = no("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }
function amostras(dentro, cores) {
  dentro.textContent = "";
  cores.forEach(function (c) {
    var b = botao("cp-am", "", function () { escolher(c); aplicar(); });
    b.style.background = c; b.title = c; b.setAttribute("aria-label", "Cor " + c);
    dentro.appendChild(b);
  });
}

// arrastar no mapa ou na barra; as setas fazem o mesmo pelo teclado. A cor só é gravada ao soltar.
function arrasto(alvo, mover, tecla) {
  function em(e) {
    var r = alvo.getBoundingClientRect();
    mover(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
    pintar();
  }
  alvo.addEventListener("pointerdown", function (e) { e.preventDefault(); alvo.focus(); alvo.setPointerCapture(e.pointerId); em(e); });
  alvo.addEventListener("pointermove", function (e) { if (alvo.hasPointerCapture(e.pointerId)) em(e); });
  alvo.addEventListener("pointerup", aplicar);
  alvo.addEventListener("keydown", function (e) {
    var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault(); e.stopPropagation(); tecla(d[0], d[1]); pintar(); aplicar();
  });
}

function montar() {
  caixa = no("div", "cp"); caixa.hidden = true; caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-label", "Escolher cor");
  var prontas = no("div", "cp-ams"), meio = no("div", "cp-meio");
  amostras(prontas, PRONTAS);
  el.mapa = no("div", "cp-mapa"); el.mapa.tabIndex = 0; el.mapa.setAttribute("aria-label", "Saturação e brilho"); el.mapa.appendChild(el.pm = no("i", "cp-pt"));
  el.matiz = no("div", "cp-matiz"); el.matiz.tabIndex = 0; el.matiz.setAttribute("aria-label", "Matiz"); el.matiz.appendChild(el.ph = no("i", "cp-pt"));
  meio.appendChild(el.mapa); meio.appendChild(el.matiz);
  arrasto(el.mapa, function (x, y) { hsv.s = x; hsv.v = 1 - y; }, function (x, y) { hsv.s = Math.max(0, Math.min(1, hsv.s + x * 0.02)); hsv.v = Math.max(0, Math.min(1, hsv.v - y * 0.02)); });
  arrasto(el.matiz, function (x, y) { hsv.h = y * 359.9; }, function (x, y) { hsv.h = (hsv.h + (x + y) * 3 + 360) % 360; });

  el.campos = no("div", "cp-campos");
  el.hex = no("input", "cp-hex"); el.hex.type = "text"; el.hex.maxLength = 7; el.hex.spellcheck = false; el.hex.setAttribute("aria-label", "Cor em HEX");
  el.hex.addEventListener("change", function () { var v = "#" + el.hex.value.replace(/[^0-9a-f]/gi, "").toLowerCase(); if (v.length === 7) { escolher(v); aplicar(); } else pintar(); });
  el.rgb = ["R", "G", "B"].map(function (n) {
    var i = no("input", "cp-num"); i.type = "text"; i.inputMode = "numeric"; i.maxLength = 3; i.setAttribute("aria-label", n);
    i.addEventListener("change", function () { escolher(rgbParaHex(el.rgb.map(function (c) { return Number(c.value) || 0; }))); aplicar(); });
    return i;
  });
  el.modo = botao("btn", "", function () { modoRgb = !modoRgb; pintar(); });
  el.campos.appendChild(el.hex); el.rgb.forEach(function (i) { el.campos.appendChild(i); }); el.campos.appendChild(el.modo);

  var pe = no("div", "cp-pe");
  if (window.EyeDropper) pe.appendChild(botao("btn", "Conta-gotas", function () {
    new window.EyeDropper().open().then(function (r) { escolher(r.sRGBHex.toLowerCase()); aplicar(); }, function () {});
  }));
  pe.appendChild(botao("btn", "Guardar cor", function () {
    var atual = hsvParaHex(hsv), lista = [atual].concat(minhas().filter(function (c) { return c !== atual; })).slice(0, 12);
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) {}
    amostras(el.minhas, lista);
  }));
  el.minhas = no("div", "cp-ams cp-minhas");

  [prontas, meio, el.campos, pe, el.minhas].forEach(function (p) { caixa.appendChild(p); });
  document.body.appendChild(caixa);
}

function escolher(hex) { var o = hexParaHsv(hex); if (!o.s) o.h = hsv.h; if (!o.v) o.s = hsv.s; hsv = o; pintar(); }
function pintar() {
  var hex = hsvParaHex(hsv), c = hexParaRgb(hex);
  el.mapa.style.setProperty("--h", hsv.h);
  el.pm.style.left = hsv.s * 100 + "%"; el.pm.style.top = (1 - hsv.v) * 100 + "%"; el.pm.style.background = hex;
  el.ph.style.top = hsv.h / 360 * 100 + "%"; el.ph.style.background = "hsl(" + hsv.h + " 100% 50%)";
  el.hex.value = hex; el.hex.hidden = modoRgb;
  el.rgb.forEach(function (i, k) { i.value = c[k]; i.hidden = !modoRgb; });
  el.modo.textContent = modoRgb ? "RGB" : "HEX";
  if (campo) campo.value = hex;
}
// grava: o campo avisa como se a janela do sistema tivesse fechado. A tela pode redesenhar e trocar o campo.
function aplicar() {
  var hex = hsvParaHex(hsv);
  if (!campo || hex === gravada) return;
  gravada = campo.value = hex;
  campo.dispatchEvent(new Event("input", { bubbles: true }));
  campo.dispatchEvent(new Event("change", { bubbles: true }));
  var novo = achar(); if (novo) campo = novo;
}

function fechar(voltarFoco) {
  if (!caixa || caixa.hidden) return;
  caixa.hidden = true;
  if (voltarFoco && campo && campo.isConnected) campo.focus();
  campo = null;
}

function abrir(input) {
  if (!caixa) montar();
  var id = input.id, rotulo = input.getAttribute("aria-label");
  campo = input;
  achar = function () {
    return id ? document.getElementById(id) : Array.prototype.filter.call(document.querySelectorAll('input[type="color"]'), function (i) { return i.getAttribute("aria-label") === rotulo; })[0];
  };
  gravada = input.value;
  escolher(input.value);
  amostras(el.minhas, minhas());
  caixa.hidden = false;
  var r = input.getBoundingClientRect(), w = caixa.offsetWidth, h = caixa.offsetHeight;
  // à esquerda do campo (os campos moram no painel da direita); sem espaço, à direita
  var x = r.left - w - 12; if (x < 8) x = Math.min(window.innerWidth - w - 8, r.right + 12);
  caixa.style.left = Math.max(8, x) + "px";
  caixa.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, r.top - 40)) + "px";
  el.mapa.focus();
}

export function init() {
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.tagName === "INPUT" && t.type === "color" && !t.disabled) { e.preventDefault(); abrir(t); }
  });
  document.addEventListener("pointerdown", function (e) {
    if (caixa && !caixa.hidden && !caixa.contains(e.target) && e.target !== campo) fechar();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && caixa && !caixa.hidden) { e.stopPropagation(); e.preventDefault(); fechar(true); }
  }, true);
  window.addEventListener("resize", function () { fechar(); });
}

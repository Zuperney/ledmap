// Entrega · Relatório no modelo do LED Lab Core: capa com sumário, folhas numeradas com carimbo e seções coloridas por
// área. Recebe as seções já montadas pelo caderno.js e as distribui em folhas do tamanho do papel (a tela mostra o que
// a impressão vai sair). Folhas pequenas dividem a página; mapas e plantas abrem a própria.
import { PAPEIS } from "./folhas.js";

var AREA = { video: "#1d4ed8", elec: "#c2410c", prod: "#475569" };
var DE_AREA = { screens: "video", processadores: "video", entradas: "video", cadeia: "video", hub: "video", msinal: "video", portas: "video", menergia: "elec", cabos: "elec", checklist: "elec" };
var SOZINHA = { planta: 1, verso: 1, msinal: 1, menergia: 1, checklist: 1, criterios: 1 };

function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

export function tamanhoFolha(cfg) {
  var p = PAPEIS[cfg.papel] || PAPEIS.A4;
  return cfg.orient === "paisagem" ? [p[1], p[0]] : [p[0], p[1]];
}

// blocos de uma seção: os recipientes são desfeitos (cada filho leva a classe do pai, para o estilo continuar valendo)
// no papel não vão controles de edição nem avisos de "nada aqui"; bloco que fica vazio não entra
function temAlgo(f) { return !!f.textContent.trim() || f.matches("svg") || !!f.querySelector("svg, table, input"); }

function blocos(el, cls) {
  var out = [];
  Array.prototype.forEach.call(el.querySelectorAll(".r-edit, .r-res, .p-nada"), function (x) { x.remove(); });
  Array.prototype.slice.call(el.children).forEach(function (f) {
    if (f.tagName === "H3" || f.classList.contains("r-folha-n") || !temAlgo(f)) return;
    if (f.tagName === "DIV" && /(^| )(r-meio|r-check)( |$)/.test(f.className) && !f.dataset.inteiro) { out = out.concat(blocos(f, f.className)); return; }
    var w = h("div", "lm-bloco " + (cls || ""));
    if (f.dataset && f.dataset.nova) w.dataset.nova = "1";
    w.appendChild(f); out.push(w);
  });
  return out;
}

function listaDe(b) {
  var t = b.querySelector("table");
  if (t) return t.tBodies[0];
  return b.querySelector("ul, ol");
}

function carimbo(info) {
  var c = h("footer", "lm-carimbo");
  var col = function (cls, pares) {
    var d = h("div", cls);
    pares.forEach(function (p) { var l = h("p"); l.appendChild(h("span", "", p[0])); l.appendChild(h("b", "", p[1])); d.appendChild(l); });
    c.appendChild(d);
    return d;
  };
  var m = h("div", "lm-marca"); m.appendChild(h("b", "", "LED MAP")); m.appendChild(h("span", "", "Caderno técnico")); c.appendChild(m);
  col("lm-dados", [["Projeto", info.projeto], ["Cliente", info.cliente || "—"], ["Local", info.local || "—"]]);
  col("lm-ass", [["Responsável", ""], ["ART / RRT / TRT", ""], ["Aprovação", ""]]);
  col("lm-rev", [["Gerado", info.gerado], ["Revisão", "00"], ["Palco", info.palco]]);
  var f = h("div", "lm-num"); f.appendChild(h("span", "", "Folha")); f.appendChild(h("b")); c.appendChild(f);
  return c;
}

export function paginar(raiz, secoes, info, cfg) {
  var tam = tamanhoFolha(cfg), folhas = [], sumario = [], corpo = null;
  raiz.style.setProperty("--obra-zoom", "1");
  var nova = function () {
    var f = h("div", "obra-folha lm-folha");
    f.style.width = tam[0] + "mm"; f.style.height = (tam[1] - 0.6) + "mm";
    corpo = h("div", "lm-corpo"); f.appendChild(corpo); f.appendChild(carimbo(info));
    raiz.appendChild(f); folhas.push(f);
  };
  var estoura = function () { return corpo.scrollHeight > corpo.clientHeight + 1; };
  var temConteudo = function () { return Array.prototype.some.call(corpo.children, function (e) { return !e.classList.contains("lm-h"); }); };
  // passa para a folha seguinte levando o título que ficaria sozinho no pé
  var virar = function (titulo, area) {
    var levar = [];
    while (corpo.lastElementChild && corpo.lastElementChild.classList.contains("lm-h")) { levar.unshift(corpo.lastElementChild); corpo.removeChild(corpo.lastElementChild); }
    nova();
    if (levar.length) levar.forEach(function (e) { corpo.appendChild(e); });
    else if (titulo) corpo.appendChild(tituloDe("", titulo + " (continuação)", area));
  };
  var tituloDe = function (n, texto, area) {
    var t = h("h3", "lm-h"), num = h("i", "", n);
    t.style.setProperty("--area", AREA[area]);
    if (n) t.appendChild(num);
    t.appendChild(h("span", "", texto));
    return t;
  };
  var colocar = function (b, titulo, area) {
    corpo.appendChild(b);
    if (!estoura()) return;
    var lista = listaDe(b);
    if (lista && lista.children.length > 1) {
      var todos = Array.prototype.slice.call(lista.children), i = 0;
      todos.forEach(function (x) { lista.removeChild(x); });
      for (; i < todos.length; i++) { lista.appendChild(todos[i]); if (estoura()) { lista.removeChild(todos[i]); break; } }
      if (i >= 2) {
        var resto = b.cloneNode(true), l2 = listaDe(resto);
        l2.textContent = "";
        todos.slice(i).forEach(function (x) { l2.appendChild(x); });
        virar(titulo, area);
        colocar(resto, titulo, area);
        return;
      }
      lista.textContent = "";
      todos.forEach(function (x) { lista.appendChild(x); });
    }
    corpo.removeChild(b);
    if (temConteudo()) { virar(titulo, area); colocar(b, titulo, area); return; }
    corpo.appendChild(b); // maior que uma folha: encolhe para caber
    if (estoura()) b.style.zoom = String(Math.max(0.4, (corpo.clientHeight - (corpo.scrollHeight - b.offsetHeight)) / b.offsetHeight));
  };

  // capa com o resumo e o sumário
  nova();
  var capa = folhas[0];
  capa.classList.add("lm-capa");
  capa.removeChild(capa.lastElementChild);
  corpo.appendChild(h("span", "lm-tag", "Caderno técnico · " + info.publico));
  corpo.appendChild(h("h2", "", info.projeto));
  if (info.meta) corpo.appendChild(h("p", "lm-meta", info.meta));
  if (info.obs) corpo.appendChild(h("p", "lm-obs", info.obs));
  var nums = h("div", "lm-nums");
  info.numeros.forEach(function (n) { var d = h("div"); d.appendChild(h("span", "", n[0])); d.appendChild(h("b", "", n[1])); nums.appendChild(d); });
  corpo.appendChild(nums);
  var idx = h("ol", "lm-sumario");
  corpo.appendChild(idx);
  secoes = secoes.map(function (s) { return { id: s.id, titulo: s.titulo, blocos: blocos(s.el) }; }).filter(function (s) { return s.blocos.length; });
  secoes.forEach(function (s) { var li = h("li"); li.appendChild(h("span", "", s.titulo)); li.appendChild(h("b", "", "")); idx.appendChild(li); sumario.push(li); });
  corpo.appendChild(h("p", "lm-rodape", info.aviso + " Gerado em " + info.gerado + " · revisão 00 · LED Map."));

  var anteriorSozinha = true;
  secoes.forEach(function (s, i) {
    var area = DE_AREA[s.id] || "prod", bs = s.blocos;
    if (anteriorSozinha || SOZINHA[s.id]) nova();
    corpo.appendChild(tituloDe(String(i + 1).padStart(2, "0"), s.titulo, area));
    bs.forEach(function (b, j) {
      if (b.dataset.nova && j) { nova(); corpo.appendChild(tituloDe(String(i + 1).padStart(2, "0"), s.titulo, area)); }
      colocar(b, s.titulo, area);
      if (!j) sumario[i].lastChild.textContent = String(folhas.indexOf(corpo.parentNode) + 1);
    });
    anteriorSozinha = !!SOZINHA[s.id];
  });
  folhas.forEach(function (f, i) { var n = f.querySelector(".lm-num b"); if (n) n.textContent = (i + 1) + "/" + folhas.length; });
  return folhas.length;
}

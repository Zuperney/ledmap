// Desenho do Montador da série H na janela de processadores (proc-ui.js): o painel traseiro do chassi com os slots, a
// biblioteca de cartões e as listas de conectores, como no artefato "Montador série H · NovaStar". Arrastar pelo ⋮⋮ ou
// tocar num cartão e depois nos slots destacados (o cartão continua escolhido para os próximos slots).
// As regras e as contas ficam em serie-h.js; aqui só se desenha e se devolve os slots novos por aoMudar(slots).
import { CARTOES_H, cartaoH, tipoCartao, layout, motivo, colocar, tirar, derivar, extensoes } from "./serie-h.js";
import { cartaoPorId } from "./processadores.js";

var DE_ENTRADA = ["entrada", "audio", "io_auxiliar"], DE_SAIDA = ["saida_led", "saida_video"];
var COR = { entrada: "#378add", audio: "#7f77dd", io_auxiliar: "#888780", saida_led: "#1d9e75", saida_video: "#d85a30", preview: "#ba7517" };
var TAM = { hdmi: [22, 11], dp: [22, 11], minidp: [18, 9], dvi: [32, 11], vga: [28, 12], bnc: [14, 14], cvbs: [14, 14], rj45: [13, 13], sfp: [12, 16], "sfp+": [12, 16], sfp28: [12, 16], lc: [12, 16], sc: [12, 16], phoenix: [20, 11] };
// slots vazios mostrados depois do último ocupado, nos chassis sem desenho físico (H9, H15, H20)
var VAZIOS_A_MAIS = 2;

var st = null; // { raiz, m, L, slots, aoMudar, flt, qry, pick, els }
var drag = null;

function fmt(n) { return Math.round(n).toLocaleString("pt-BR"); }
function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

// ---- frente do cartão em SVG (conectores desenhados por tipo) ----
function sym(f, x, y) {
  var z = TAM[f] || [16, 10], w = z[0], h = z[1], y0 = y - h / 2, k = 'stroke="#c8c9cf" stroke-width="1" fill="#0d0e10"';
  if (f === "hdmi") return '<path d="M' + x + "," + y0 + "h" + w + "v" + (h * 0.6) + "l-3," + (h * 0.4) + "h" + (-(w - 6)) + "l-3," + (-h * 0.4) + 'z" ' + k + "/>";
  if (f === "dp" || f === "minidp") return '<path d="M' + x + "," + y0 + "h" + w + "v" + h + "h" + (-(w - 3)) + "l-3," + (-h * 0.4) + 'z" ' + k + "/>";
  if (f === "dvi") return '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="1.5" ' + k + '/><path d="M' + (x + 4) + "," + y + " h" + (w - 12) + '" stroke="#c8c9cf" stroke-dasharray="1.5 1.5"/><rect x="' + (x + w - 6) + '" y="' + (y - 3) + '" width="4" height="6" fill="#c8c9cf"/>';
  if (f === "vga") return '<path d="M' + x + "," + y0 + "h" + w + "l-3," + h + "h" + (-(w - 6)) + 'z" stroke="#c8c9cf" fill="#2f5fbf"/>';
  if (f === "bnc" || f === "cvbs") return '<circle cx="' + (x + 7) + '" cy="' + y + '" r="6.5" ' + k + '/><circle cx="' + (x + 7) + '" cy="' + y + '" r="2.6" fill="#c8c9cf"/>';
  if (f === "rj45") return '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="1.5" ' + k + '/><rect x="' + (x + 3.5) + '" y="' + (y0 + h - 4) + '" width="6" height="2.5" fill="#c8c9cf"/>';
  if (f === "sfp" || f === "sfp+" || f === "sfp28" || f === "lc" || f === "sc") return '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="1.5" ' + k + '/><rect x="' + (x + 2) + '" y="' + (y0 + 3) + '" width="' + (w - 4) + '" height="' + (h - 6) + '" fill="#2a2b30"/>';
  if (f === "phoenix") return [0, 1, 2].map(function (i) { return '<rect x="' + (x + i * 7) + '" y="' + y0 + '" width="6" height="' + h + '" rx="1" ' + k + "/>"; }).join("");
  return '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="1.5" ' + k + "/>";
}
function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
function lab(t, x, y) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="7.5" fill="#aeb0b8" font-family="system-ui,sans-serif">' + esc(t) + "</text>"; }

function face(d) {
  var u2 = d.u === 2, H = u2 ? 102 : 48, W = 260, s = '<svg class="mh-fp" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(d.n) + '"><rect x="0" y="0" width="5" height="' + H + '" fill="' + (COR[d.t] || "#888") + '"/>';
  if (u2) {
    var rj = d.p.filter(function (p) { return p.f === "rj45"; })[0], op = d.p.filter(function (p) { return p.f === "sfp" || p.f === "lc" || p.f === "sfp+"; });
    var n = rj.q, c = n / 2, sp = 15, x0 = 18;
    for (var r = 0; r < 2; r++) for (var i = 0; i < c; i++) s += sym("rj45", x0 + i * sp + (i >= c / 2 ? 9 : 0), 30 + r * 18);
    s += lab("RJ45 1–" + n, x0 + (c * sp + 9) / 2, 84);
    if (op.length) { var ox = x0 + c * sp + 9 + 16; op.forEach(function (p, j) { s += sym("sfp", ox, 24 + j * 26) + '<text x="' + (ox + 16) + '" y="' + (24 + j * 26 + 3) + '" font-size="7.5" fill="#aeb0b8" font-family="system-ui,sans-serif">OPT ' + (j + 1) + "</text>"; }); }
  } else {
    var gs = d.p.map(function (p) { var z = TAM[p.f] || [16, 10], q = Math.min(p.q, 8), cw = q * (z[0] + 5) - 5, lb = p.r.replace(/^(\D+?)\s*1[–-]\d+$/, "$1"); return { p: p, z: z, q: q, lb: lb, gw: Math.max(cw, lb.length * 3.9) }; });
    var tot = gs.reduce(function (a, g) { return a + g.gw; }, 0) + (gs.length - 1) * 14, k = Math.min(1, (W - 26) / tot), x = 16;
    gs.forEach(function (g) {
      var cw = g.q * (g.z[0] + 5) - 5, sx = (g.gw - cw) / 2, inner = "";
      for (var i = 0; i < g.q; i++) inner += sym(g.p.f, sx + i * (g.z[0] + 5), 17);
      inner += lab(g.lb, g.gw / 2, 38);
      s += '<g transform="translate(' + x + ',0) scale(' + k + ')">' + inner + "</g>";
      x += (g.gw + 14) * k;
    });
  }
  return s + "</svg>";
}
function faceEl(d) { var w = el("div", "mh-face"); w.innerHTML = face(d); w.appendChild(el("span", "mh-nm", d.n)); return w; }

// ---- estado ----
function temPreview() { return st.L.slots.some(function (s) { return s.aceita.indexOf("preview") >= 0; }); }
function visivel(d) {
  if (d.led && st.m.cartoesAceitos.indexOf(d.led) < 0) return false; // o chassi não leva (H5 sem fibra)
  if (d.t === "preview" && !temPreview()) return false;
  var f = st.flt, ok = f === "todas" || (f === "entrada" && DE_ENTRADA.indexOf(d.t) >= 0) || (f === "saida" && DE_SAIDA.indexOf(d.t) >= 0) || (f === "preview" && d.t === "preview");
  return ok && (!st.qry || (d.n + " " + tipoCartao(d.t).nome).toLowerCase().indexOf(st.qry) >= 0);
}
function aviso(t) {
  var m = st.els.msg;
  m.textContent = t;
  m.hidden = !t;
  clearTimeout(aviso.h);
  if (t) aviso.h = setTimeout(function () { if (st) st.els.msg.hidden = true; }, 3500);
}
function mudar(novos) { st.slots = novos; if (st.aoMudar) st.aoMudar(novos); desenhar(); }
function por(sid, cid, de) {
  var r = colocar(st.m, st.slots, sid, cid, de);
  if (r.motivo) { aviso(r.motivo); return false; }
  aviso("");
  mudar(r.slots);
  return true;
}

// ---- rack ----
function slotsVisiveis(list) {
  if (st.L.fisico) return list;
  var ult = -1;
  list.forEach(function (s, i) { if (st.slots[s.id]) ult = i; });
  return list.slice(0, Math.min(list.length, ult + 1 + VAZIOS_A_MAIS));
}
function desenharRack() {
  var box = st.els.rack, ext = extensoes(st.m, st.slots);
  box.textContent = "";
  box.classList.toggle("mh-num", !st.L.fisico);
  st.L.grupos.forEach(function (g) {
    var col = el("div", "mh-grp"), vis = slotsVisiveis(g[1]);
    col.appendChild(el("div", "mh-sub", g[0]));
    vis.forEach(function (s) {
      var v = st.slots[s.id], d = cartaoH(v), row = el("div", "mh-slot" + (!st.L.fisico && d && d.u === 2 ? " alto" : ""));
      row.appendChild(el("div", "mh-lb", s.rot));
      var z = el("div", "mh-dz");
      z.setAttribute("data-slot", s.id);
      if (s.k === "ext") { if (ext[s.id]) z.classList.add("hid"); else { z.classList.add("ext"); z.textContent = "extensão"; } }
      else if (ext[s.id]) z.classList.add("hid");
      else if (d) {
        z.classList.add("full");
        if (d.u === 2 && st.L.fisico) z.classList.add("two");
        z.title = d.n + " · " + tipoCartao(d.t).nome;
        z.appendChild(faceEl(d));
        var ov = el("div", "mh-over"), gr = el("div", "mh-grip", "⋮⋮"), x = el("button", "mh-x", "×");
        gr.setAttribute("aria-hidden", "true");
        gr.addEventListener("pointerdown", function (e) { comecarArrasto(e, v, s.id); });
        gr.addEventListener("click", function (e) { e.stopPropagation(); }); // o fim do arrasto não conta como toque no slot
        x.type = "button"; x.setAttribute("aria-label", "Tirar " + d.n + " de " + s.rot);
        x.addEventListener("click", function (e) { e.stopPropagation(); aviso(""); mudar(tirar(st.m, st.slots, s.id)); });
        ov.appendChild(gr); ov.appendChild(x); z.appendChild(ov);
        if (d.u === 2) z.appendChild(el("span", "mh-tg", "2 slots"));
      } else z.textContent = s.k === "pv" ? "preview" : "vazio";
      if (st.pick && s.k !== "ext" && !ext[s.id] && !motivo(st.m, st.slots, s.id, st.pick)) z.classList.add("can");
      if (s.k !== "ext" && !ext[s.id]) {
        z.tabIndex = st.pick ? 0 : -1;
        z.addEventListener("click", function () { if (st.pick) por(s.id, st.pick, null); });
        z.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && st.pick) { e.preventDefault(); por(s.id, st.pick, null); } });
      }
      row.appendChild(z); col.appendChild(row);
    });
    var livres = g[1].length - vis.length;
    if (livres > 0) col.appendChild(el("div", "mh-mais", "+ " + livres + (livres === 1 ? " slot livre" : " slots livres")));
    box.appendChild(col);
  });
}

// ---- números, avisos e listas ----
function desenharNumeros() {
  var d = derivar(st.m, st.slots), c = d.cartao && cartaoPorId(d.cartao), box = st.els.met;
  box.textContent = "";
  function m(t, v, ruim) { var b = el("div"); b.appendChild(el("span", "", t)); b.appendChild(el("b", ruim ? "er" : "", v)); box.appendChild(b); }
  m("Slots de entrada", d.entradasUsadas + " / " + d.entradasMax);
  m("Cartões de saída", d.saidasUsadas + " / " + d.saidasMax);
  m("Portas LED", c ? d.cartoes * c.portas + " · " + (d.cartoes * c.capacidade / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " M px" : "nenhuma", !c);
  m("Consumo dos cartões", String(d.consumo).replace(".", ",") + (d.pot ? " / " + d.pot : "") + " W", d.pot && d.consumo > d.pot);
  var ws = st.els.ws;
  ws.textContent = "";
  if (!d.cartoes) ws.appendChild(el("div", "er", "Sem cartão de saída LED: é dele que saem as portas. Coloque pelo menos um."));
  d.avisos.forEach(function (a) { ws.appendChild(el("div", /acima/.test(a) ? "er" : "", a)); });
  desenharListas(d);
}
function melhor(p) { var b = null; (p.l || []).forEach(function (l) { if (l[1] && (!b || l[1] * l[2] > b[1] * b[2] || (l[1] * l[2] === b[1] * b[2] && l[3] > b[3]))) b = l; }); return b; }
function maisLargo(p) { var b = null; (p.l || []).forEach(function (l) { if (l[1] && (!b || l[1] > b[1])) b = l; }); return b; }
function conector(p) { return String(p.p || p.f.toUpperCase()) + (p.v ? " " + p.v : ""); }
function desenharListas(d) {
  var ent = [], sai = [];
  d.itens.forEach(function (it) { it.cartao.p.forEach(function (p) { (p.d === "entrada" ? ent : sai).push({ rot: it.rot, d: it.cartao, p: p }); }); });
  function encher(box, cont, lista) {
    box.textContent = "";
    var tot = 0;
    if (!lista.length) box.appendChild(el("div", "mh-vazio", "Nenhum cartão colocado."));
    lista.forEach(function (o) {
      var p = o.p, r = el("div", "mh-li"), dd = el("div", "mh-d"), t = o.d.n + " · " + p.s.replace("_", " ") + (p.d !== "entrada" && p.d !== "saida" ? " · " + p.d : "");
      tot += p.q;
      r.appendChild(el("div", "mh-s", o.rot));
      dd.appendChild(el("b", "", p.q + "× " + conector(p) + " · " + p.r));
      if (p.s === "led_saida" && p.d === "saida" && o.d.led) { var c = cartaoPorId(o.d.led); t += " · " + c.portas + " portas" + (o.d.led === "H_4xfiber" ? " equivalentes" : "") + (p.tw ? " · tela até " + fmt(p.tw) + "×" + fmt(p.th) : ""); }
      else { var bw = melhor(p); if (bw) { var wd = maisLargo(p); t += " · até " + fmt(bw[1]) + "×" + fmt(bw[2]) + "@" + String(bw[3]).replace(".", ",") + (bw[0] === "custom" ? " (personalizada)" : ""); if (wd && wd[1] > bw[1]) t += " · largura até " + fmt(wd[1]); } }
      dd.appendChild(el("div", "", t));
      r.appendChild(dd); box.appendChild(r);
    });
    cont.textContent = tot + (tot === 1 ? " conector" : " conectores");
  }
  encher(st.els.lin, st.els.nin, ent);
  encher(st.els.lout, st.els.nout, sai);
}

// ---- biblioteca ----
function desenharBiblioteca() {
  var box = st.els.lib, l = CARTOES_H.filter(visivel);
  box.textContent = "";
  l.forEach(function (d) {
    var r = el("div", "mh-pc" + (d.u === 2 ? " u2" : "") + (st.pick === d.id ? " sel" : ""));
    r.title = d.n + " · " + tipoCartao(d.t).nome + " · " + String(d.w).replace(".", ",") + " W";
    r.tabIndex = 0;
    r.setAttribute("role", "button");
    r.setAttribute("aria-pressed", st.pick === d.id ? "true" : "false");
    r.setAttribute("aria-label", d.n + ", " + tipoCartao(d.t).nome);
    r.appendChild(faceEl(d));
    var ov = el("div", "mh-over"), gr = el("div", "mh-grip", "⋮⋮");
    gr.setAttribute("aria-hidden", "true");
    gr.addEventListener("pointerdown", function (e) { comecarArrasto(e, d.id, null); });
    gr.addEventListener("click", function (e) { e.stopPropagation(); }); // arrastar não escolhe o cartão
    ov.appendChild(gr); r.appendChild(ov);
    if (d.u === 2) r.appendChild(el("span", "mh-tg", "2 slots"));
    function escolher() {
      st.pick = st.pick === d.id ? null : d.id;
      desenharBiblioteca(); desenharRack();
      aviso(st.pick ? "Toque nos slots destacados; toque no cartão de novo para soltar." : "");
    }
    r.addEventListener("click", escolher);
    r.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(); } });
    box.appendChild(r);
  });
  if (!l.length) box.appendChild(el("div", "mh-vazio", "Nada encontrado."));
}

function desenhar() { desenharRack(); desenharNumeros(); }

// ---- arrastar ----
function sob(e) { var n = document.elementFromPoint(e.clientX, e.clientY); return n && n.closest ? n.closest(".mh-dz") : null; }
function comecarArrasto(e, cid, de) {
  e.preventDefault(); e.stopPropagation();
  var d = cartaoH(cid), g = el("div", "mh-ghost" + (d.u === 2 ? " u2" : "")), alvo = e.currentTarget;
  g.appendChild(faceEl(d));
  document.body.appendChild(g);
  drag = { cid: cid, de: de, g: g, alvo: alvo };
  try { alvo.setPointerCapture(e.pointerId); } catch (x) {}
  mover(e);
  alvo.addEventListener("pointermove", mover);
  alvo.addEventListener("pointerup", soltar);
  alvo.addEventListener("pointercancel", soltar);
}
function limparDestaque() { Array.prototype.forEach.call(document.querySelectorAll(".mh-dz.hot, .mh-dz.bad"), function (z) { z.classList.remove("hot", "bad"); }); }
function mover(e) {
  if (!drag) return;
  drag.g.style.left = (e.clientX - 30) + "px";
  drag.g.style.top = (e.clientY - 20) + "px";
  limparDestaque();
  var z = sob(e), sid = z && z.getAttribute("data-slot");
  if (sid && sid !== drag.de) z.classList.add(motivo(st.m, st.slots, sid, drag.cid, drag.de) ? "bad" : "hot");
}
function fimArrasto() {
  if (!drag) return null;
  var d = drag;
  d.alvo.removeEventListener("pointermove", mover);
  d.alvo.removeEventListener("pointerup", soltar);
  d.alvo.removeEventListener("pointercancel", soltar);
  d.g.remove();
  limparDestaque();
  drag = null;
  return d;
}
function soltar(e) {
  var z = sob(e), d = fimArrasto(), sid = z && z.getAttribute("data-slot");
  if (d && sid && sid !== d.de && st) por(sid, d.cid, d.de);
}

// ---- abrir e fechar ----
// raiz: elemento onde desenhar; m: modelo do catálogo (série H); slots: os do formulário; aoMudar(slots) a cada mudança
export function abrirMontador(raiz, m, slots, aoMudar) {
  fimArrasto();
  var L = layout(m);
  st = { raiz: raiz, m: m, L: L, slots: Object.assign({}, slots || {}), aoMudar: aoMudar, flt: "entrada", qry: "", pick: null, els: {} };
  raiz.textContent = "";
  raiz.className = "mh";
  var libCol = el("div", "mh-col mh-libcol"), rackCol = el("div", "mh-col mh-rackcol");
  libCol.appendChild(el("h3", "", "Cartões"));
  var pal = el("div", "mh-pal");
  pal.setAttribute("role", "group"); pal.setAttribute("aria-label", "Filtrar cartões");
  [["entrada", "Entrada"], ["saida", "Saída"], ["preview", "Preview"], ["todas", "Todos"]].forEach(function (f) {
    if (f[0] === "preview" && !temPreview()) return;
    var b = el("button", "", f[1]);
    b.type = "button";
    b.setAttribute("aria-pressed", f[0] === st.flt ? "true" : "false");
    b.addEventListener("click", function () { st.flt = f[0]; Array.prototype.forEach.call(pal.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); desenharBiblioteca(); });
    pal.appendChild(b);
  });
  var q = el("input", "mh-q");
  q.type = "search"; q.placeholder = "Buscar: HDMI, SDI, RJ45…"; q.setAttribute("aria-label", "Buscar cartão"); q.autocomplete = "off";
  q.addEventListener("input", function () { st.qry = q.value.trim().toLowerCase(); desenharBiblioteca(); });
  st.els.lib = el("div", "mh-lib");
  libCol.appendChild(pal); libCol.appendChild(q); libCol.appendChild(st.els.lib);

  st.els.rack = el("div", "mh-rack");
  st.els.met = el("div", "mh-m");
  st.els.ws = el("div", "mh-ws");
  st.els.msg = el("div", "mh-msg");
  st.els.msg.setAttribute("role", "status"); st.els.msg.hidden = true;
  var dica = el("p", "sub", "Arraste pelo ⋮⋮ ou toque num cartão e depois nos slots destacados; o cartão continua escolhido para os próximos." +
    (L.fisico ? " As RJ45 de saída ocupam 2 slots (o de saída e a extensão acima)." : " Slots numerados em ordem: a ficha do " + m.modelo + " diz quantos cartões cabem, não onde fica cada slot."));
  var ls = el("div", "mh-ls"), h1 = el("h3", "", "Entradas "), h2 = el("h3", "", "Saídas ");
  st.els.nin = el("em"); st.els.nout = el("em");
  h1.appendChild(st.els.nin); h2.appendChild(st.els.nout);
  st.els.lin = el("div"); st.els.lout = el("div");
  ls.appendChild(h1); ls.appendChild(st.els.lin); ls.appendChild(h2); ls.appendChild(st.els.lout);
  [st.els.rack, st.els.met, st.els.ws, st.els.msg, dica, ls].forEach(function (x) { rackCol.appendChild(x); });
  raiz.appendChild(libCol); raiz.appendChild(rackCol);
  desenharBiblioteca(); desenhar();
}

// Esc: solta o cartão escolhido (true) ou não havia nenhum (false)
export function soltarEscolha() {
  if (!st || !st.pick) return false;
  st.pick = null; aviso(""); desenharBiblioteca(); desenharRack();
  return true;
}

export function mostrarAviso(t) { if (st) aviso(t); }

export function fecharMontador() { fimArrasto(); if (st) clearTimeout(aviso.h); st = null; }

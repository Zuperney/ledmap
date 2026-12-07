// Moldura dos equipamentos na interface: cabeçalho (ponto de estado, nome do modelo e ⓘ com a origem do desenho), o painel
// traseiro (equip-paineis.js) e a legenda dos estados que aparecem nele. Reaproveitável em qualquer janela; o Montador da
// série H usa o cabeçalho (cabecalhoEquip) em volta do rack dele.
import { painelDoModelo } from "./equip-paineis.js";

var LEGENDA = [["uso", "Em uso"], ["backup", "Backup"], ["reserva", "Reserva"], ["livre", "Livre"], ["ligado", "Entrada com fonte"]];
var ORIGEM = {
  foto: "Painel traseiro desenhado da foto do aparelho.",
  gerado: "Desenho gerado dos números da ficha: a quantidade de conectores é a da ficha, as posições são ilustrativas.",
  h: "Chassi com os cartões do Montador. Do H9, do H15 e do H20 a ficha não dá o desenho: os slots são numerados em ordem."
};

function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

// Cabeçalho: { titulo, alerta (ponto vermelho), info (texto do ⓘ) }. Devolve { top, info } (info vai logo abaixo do top).
export function cabecalhoEquip(o) {
  var top = el("div", "eq-top"), dot = el("span", "eq-dot" + (o.alerta ? " er" : ""));
  dot.title = o.alerta ? "Há problema neste processador (veja os avisos)" : "Sem problema encontrado";
  top.appendChild(dot);
  top.appendChild(el("b", "", o.titulo));
  var info = el("p", "eq-info", o.info || "");
  info.hidden = true;
  if (o.info) {
    var bi = el("button", "eq-i", "i");
    bi.type = "button";
    bi.setAttribute("aria-label", "Sobre este desenho");
    bi.setAttribute("aria-expanded", "false");
    bi.addEventListener("click", function () { info.hidden = !info.hidden; bi.setAttribute("aria-expanded", String(!info.hidden)); });
    top.appendChild(bi);
  }
  return { top: top, info: info };
}

// Moldura com o painel: { titulo, svg, tipo ("foto" | "gerado" | "h"), fonte, alerta }
export function molduraEquip(o) {
  var box = el("div", "eq-dev"), cab = cabecalhoEquip({ titulo: o.titulo, alerta: o.alerta, info: [ORIGEM[o.tipo], o.fonte ? "Ficha: " + o.fonte + "." : ""].filter(Boolean).join(" ") });
  var corpo = el("div", "eq-corpo" + (o.tipo === "h" ? " eq-corpo-h" : ""));
  corpo.innerHTML = o.svg;
  box.appendChild(cab.top); box.appendChild(cab.info); box.appendChild(corpo);
  var usados = LEGENDA.filter(function (l) { return o.svg.indexOf('"eq-c eq-' + l[0] + '"') >= 0; });
  if (usados.length) {
    var lg = el("div", "eq-leg");
    usados.forEach(function (l) { lg.appendChild(el("span", "eq-li eq-l-" + l[0], l[1])); });
    box.appendChild(lg);
  }
  return box;
}

// O modelo do catálogo já na moldura (slots: os cartões, na série H; estado: equip-paineis.js). null fora do catálogo.
export function equipDoModelo(m, slots, estado, alerta) {
  var p = painelDoModelo(m, slots, estado);
  return p ? molduraEquip({ titulo: m.modelo, svg: p.svg, tipo: p.tipo, fonte: m.fonte, alerta: alerta }) : null;
}

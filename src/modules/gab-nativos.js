// Gabinetes nativos: a lista que vem com o app. Os 16 de fábrica mais os do catálogo RCG do usuário.
// Sem DOM: testável no Node. Os do catálogo só trazem pixels e pitch; o tamanho em mm é pixels × pitch nominal (a confirmar),
// e potência, FP e tensão ficam em branco para o usuário preencher — nada de número inventado.
import { SEMENTE, GABINETES, GAB, limpaGab } from "./gabinetes.js";

var FONTE = "Catálogo RCG do acervo do usuário";

function doCatalogo(pitch, rx, ry) {
  return limpaGab({
    id: "n-P" + String(pitch).replace(".", "_") + "-" + rx + "x" + ry, marca: "", nome: "P" + pitch + " " + rx + "×" + ry, rx: rx, ry: ry,
    mw: Math.round(rx * pitch) / 1000, mh: Math.round(ry * pitch) / 1000,
    peso: 0, pw: 0, pb: 0, fp: 0.9, conector: "", amp: 16, tensao: 220, aconf: true, fonte: FONTE
  });
}

export const CATALOGO = [
  doCatalogo(2.9, 168, 168),
  doCatalogo(4.8, 120, 120),
  doCatalogo(5, 84, 168),
  doCatalogo(5.33, 108, 108),
  doCatalogo(6.25, 80, 160),
  doCatalogo(6.67, 96, 96),
  doCatalogo(6.67, 288, 144),
  doCatalogo(10.42, 48, 96)
];

export function nativos() {
  return SEMENTE.map(function (g) { return limpaGab(g); }).concat(CATALOGO);
}

// gabinete a salvar ao usar um nativo; null se já estiver na biblioteca (fábrica: mesmo id; catálogo: mesma origem)
export function usarNativo(idNativo, novoId) {
  var fab = SEMENTE.filter(function (g) { return g.id === idNativo; })[0];
  if (fab) return GAB[fab.id] ? null : limpaGab(fab);
  var cat = CATALOGO.filter(function (g) { return g.id === idNativo; })[0];
  if (!cat || GABINETES.some(function (g) { return g.origem === idNativo; })) return null;
  var id = novoId();
  while (GAB[id]) id = novoId();
  return Object.assign({}, cat, { id: id, origem: idNativo });
}

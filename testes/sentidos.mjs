// Sentidos em Z (cada linha ou coluna começa sempre do mesmo lado), além das serpentinas.
import * as A from "../src/modules/auto-cabos.js";

let falhas = 0;
function igual(nome, deu, quer) {
  const ok = JSON.stringify(deu) === JSON.stringify(quer);
  if (!ok) falhas++;
  console.log((ok ? "ok   " : "FALHOU ") + nome + (ok ? "" : "  deu " + JSON.stringify(deu) + " queria " + JSON.stringify(quer)));
}
// grade cols×rows de gabinetes 0,5 m / 128 px; y de cima para baixo
function grade(cols, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ key: c + "," + r, t: { id: "1" }, x: c * 0.5, y: r * 0.5, z: 0, w: 0.5, h: 0.5, ax: c * 128, ay: r * 128, aw: 128, ah: 128 });
  return out;
}
const chaves = (l) => l.map((c) => c.key);

igual("Z horizontal: de baixo para cima, sempre da esquerda", chaves(A.snake(grade(3, 2), "zigzag-z", "bl")), ["0,1", "1,1", "2,1", "0,0", "1,0", "2,0"]);
igual("Z vertical: da esquerda para a direita, sempre de baixo", chaves(A.snake(grade(2, 3), "updown-z", "bl")), ["0,2", "0,1", "0,0", "1,2", "1,1", "1,0"]);
const bl = A.portasPorBloco(grade(3, 2), 0.5, 0.5, 6, "bloco", "zigzag-z", "bl");
igual("bloco em Z", bl.map(chaves), [["0,1", "1,1", "2,1", "0,0", "1,0", "2,0"]]);
// Menos portas (contínuo) obedece o Z e corta em linhas inteiras: 4×4 com 8 por porta
const cfg = { estrategia: "continuo", routing: "zigzag-z", corner: "bl", salto: 0 };
const portas = A.distribuirGrupo(grade(4, 4), [], 8 * 128 * 128, false, cfg);
igual("contínuo em Z, linhas inteiras", portas.map(chaves), [["0,3", "1,3", "2,3", "3,3", "0,2", "1,2", "2,2", "3,2"], ["0,1", "1,1", "2,1", "3,1", "0,0", "1,0", "2,0", "3,0"]]);
igual("volta de linha no Z não é salto de vão", A.diagnostico(portas[0], 8, "zigzag-z").saltos, 0);
igual("na serpentina a mesma volta conta como salto", A.diagnostico(portas[0], 8, "zigzag").saltos, 1);

// "Onde entra o próximo cabo": posições (coluna,linha) dos cabos 1 a 4 num bloco 3 × 3, como nos ícones da tela
const bloco3 = [];
for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) bloco3.push([{ x, y }]);
const quatro = (eixo, serp, canto) => A.ordemPortas(bloco3, A.esquemaDe(eixo, serp, canto)).slice(0, 4).map((p) => p[0].x + "," + p[0].y);
igual("embaixo à esquerda, sobe e volta", quatro("col", true, "bl"), ["0,2", "0,1", "0,0", "1,0"]);
igual("embaixo à esquerda, direita e volta", quatro("row", true, "bl"), ["0,2", "1,2", "2,2", "2,1"]);
igual("em cima à esquerda, direita e volta", quatro("row", true, "tl"), ["0,0", "1,0", "2,0", "2,1"]);
igual("em cima à esquerda, desce e volta", quatro("col", true, "tl"), ["0,0", "0,1", "0,2", "1,2"]);
igual("embaixo à esquerda, sempre para a direita", quatro("row", false, "bl"), ["0,2", "1,2", "2,2", "0,1"]);
igual("embaixo à direita, sempre subindo", quatro("col", false, "br"), ["2,2", "2,1", "2,0", "1,2"]);

// portas em fila: as quatro ordens dão na mesma, e a tela avisa em vez de parecer que o clique não funcionou
const fila = (n, empilhada) => Array.from({ length: n }, (_, i) => [{ x: empilhada ? 0 : i, y: empilhada ? i : 0 }]);
igual("5 portas lado a lado: a ordem não muda nada", A.ordemIndiferente(fila(5), "tr"), true);
igual("3 portas empilhadas: também não", A.ordemIndiferente(fila(3, true), "bl"), true);
igual("nenhuma porta ou uma só: também não", [A.ordemIndiferente([], "bl"), A.ordemIndiferente(fila(1), "bl")], [true, true]);
igual("bloco 3 × 3: muda", A.ordemIndiferente(bloco3, "bl"), false);
igual("2 linhas de 2: muda", A.ordemIndiferente([[{ x: 0, y: 0 }], [{ x: 1, y: 0 }], [{ x: 0, y: 1 }], [{ x: 1, y: 1 }]], "tl"), false);


// o ícone vale no cabo: toda porta começa no canto, segue linha ou coluna, e não pula vão
{
  const seguir = (telas, lim, oc, extra) => A.distribuirGrupo(telas, [], lim, oc, Object.assign({ estrategia: "continuo", routing: "zigzag", corner: "br", salto: 0 }, extra));
  const emLinha = (p) => p.length < 2 || p[1].y === p[0].y;
  const parede = grade(20, 8), telas = [{ id: "1", x: 0, y: 0, z: 0, w: 10, h: 4, k: { x: 0, y: 0, w: 2560, h: 1024 } }];
  // overclock com limite quebrado (35,7 gabinetes): antes o bloco era trocado em silêncio por colunas
  const oc = A.distribuirGrupo(parede, telas, 35.7 * 128 * 128, true, { estrategia: "bloco", routing: "zigzag", corner: "br", salto: 0 });
  igual("bloco com overclock segue a linha", oc.every(emLinha), true);
  igual("bloco com overclock começa no canto", oc[0][0].key, "19,7");
  igual("menos portas segue a linha escolhida", seguir(parede, 36 * 128 * 128, false).every(emLinha), true);
  const furado = grade(3, 1).filter((c) => c.key !== "1,0");
  igual("o cabo não pula vão", seguir(furado, 3 * 128 * 128, false).map(chaves).sort(), [["0,0"], ["2,0"]]);
  igual("o cabo não pula vão no Z", seguir(furado, 3 * 128 * 128, false, { routing: "zigzag-z" }).map(chaves).sort(), [["0,0"], ["2,0"]]);
  const canto = grade(2, 2).filter((c) => c.key !== "0,0");
  igual("coluna incompleta: o cabo entra no canto e segue sem pular", seguir(canto, 4 * 128 * 128, false, { routing: "updown", corner: "tl" }).map(chaves), [["0,1", "1,1", "1,0"]]);
  const portas = A.portasPorBloco(grade(3, 2), 0.5, 0.5, 2, "linha", "updown", "bl");
  igual("ordem das portas parte do canto mesmo com porta mais alta", A.ordemPortas(portas, A.esquemaDe("row", false, "bl"))[0].some((c) => c.key === "0,1"), true);
  const moldura = grade(20, 12).filter((c) => { const [x, y] = c.key.split(",").map(Number); return x === 0 || y === 0 || x === 19 || y === 11; });
  igual("moldura não vira uma porta por coluna", seguir(moldura, 40 * 128 * 128, false, { routing: "updown", corner: "bl" }).length, 4);
}

if (falhas) { console.log(falhas + " FALHOU"); process.exit(1); }

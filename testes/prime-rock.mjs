// Regressão do caso Prime Rock CWB (node testes/prime-rock.mjs): os dois palcos de exemplo em exemplos/
// precisam continuar dando os números validados no evento. Qualquer mudança no cálculo de porta ou na
// distribuição automática que mude estes números é uma regressão (ou uma melhoria que precisa ser explicada aqui).
import * as A from "../src/modules/auto-cabos.js";
import { limitePx } from "../src/modules/sinal.js";
import { lerProjeto, celulasDoProjeto, pixelsTotais, bancada } from "./util-projeto.mjs";

const b = bancada("Prime Rock");

function rodar(arquivo) {
  const o = lerProjeto("../exemplos/" + arquivo);
  const cells = celulasDoProjeto(o);
  const lim = limitePx(o.cabeamento.sinal);
  const portas = A.planejar(cells, lim, false, { routing: "updown", corner: "bl", salto: 0 });
  const cargas = portas.map(p => A.areaRet(p) / lim);
  return { o, cells, lim, portas, cargas, px: pixelsTotais(cells) };
}

// a regra fixa do usuário: 655.360 px por porta a 8 bits e 60 Hz
const igloo = rodar("prime-rock-igloo-vx2000.json");
b.igual(igloo.lim, 655360, "limite da porta a 8 bits e 60 Hz");

// Igloo: INFiLED ER5.9 (84×84) num VX2000; IMAG E 4×6, Centro 12×5, IMAG D 4×6
b.igual(igloo.cells.length, 432, "Igloo: 96 + 240 + 96 gabinetes");
b.igual(igloo.px, 3048192, "Igloo: pixels totais");
b.igual(Math.ceil(igloo.px / igloo.lim), 5, "Igloo: mínimo teórico por área");
b.igual(igloo.portas.length, 7, "Igloo: 7 portas no Contínuo (2 + 3 + 2, painéis separados)");
b.ok(igloo.cargas.every(c => c <= 1), "Igloo: nenhuma porta acima do limite");
b.igual(new Set(igloo.portas.flat().map(c => c.key)).size, igloo.cells.length, "Igloo: todo gabinete numa porta, sem repetir");

// Arena: Absen PL3.9 Pro (128×128) num H9; Centro 14×5, Lateral E 5×8, Lateral D 5×8
const arena = rodar("prime-rock-arena-h9.json");
b.igual(arena.cells.length, 600, "Arena: 280 + 160 + 160 gabinetes");
b.igual(arena.px, 9830400, "Arena: pixels totais");
b.igual(Math.ceil(arena.px / arena.lim), 15, "Arena: mínimo teórico por área");
b.igual(arena.portas.length, 15, "Arena: 15 portas no Contínuo");
b.ok(arena.cargas.every(c => c === 1), "Arena: todas as 15 portas a 100% (40 gabinetes × 16.384 px)");
b.igual(new Set(arena.portas.flat().map(c => c.key)).size, arena.cells.length, "Arena: todo gabinete numa porta, sem repetir");

// os dois palcos num canvas só: a Arena ocupa 6144 px de largura e o Igloo não cabe embaixo (o motivo da F1)
b.igual(Math.max(...arena.o.extras.map(e => e.cx + e.largura / 0.5 * 128)), 6144, "Arena: largura do canvas usada");

b.fim();

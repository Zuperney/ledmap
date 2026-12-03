// Assistente de distribuição (node testes/assistente.mjs): as quatro estratégias rodam sem aplicar nada, cada uma com
// seus números (portas, carga máxima e mínima, portas abaixo de 50%), e a recomendada segue a regra fixa.
import * as A from "../src/modules/auto-cabos.js";
import { limitePx } from "../src/modules/sinal.js";
import { lerProjeto, gruposDoProjeto, bancada } from "./util-projeto.mjs";

const b = bancada("Assistente de distribuição");
const CFG = { routing: "updown", corner: "bl", salto: 0, ordem: "row" };

function comparar(arquivo) {
  const o = lerProjeto("../exemplos/" + arquivo), lim = limitePx(o.cabeamento.sinal);
  const { cells, grupos, telas } = gruposDoProjeto(o);
  const antes = JSON.stringify(cells);
  const resultados = A.ESTRATEGIAS.map(e => {
    const portas = [];
    grupos.forEach(g => { const ids = new Set(g.map(c => c.t.id)); A.distribuirGrupo(g, telas.filter(t => ids.has(t.id)), lim, false, { ...CFG, estrategia: e }).forEach(p => portas.push(p)); });
    const cobertos = new Set(portas.flat().map(c => c.key));
    return { estrategia: e, cobertos: cobertos.size, ...A.avaliarPlano(portas, () => lim, () => 90) };
  });
  return { cells, resultados, minimo: A.minimoTeorico(cells, () => lim), rec: A.recomendar(resultados), intacto: JSON.stringify(cells) === antes };
}

// Arena H9: Contínuo fecha 15 portas cheias (o mínimo); a recomendação tem de ser o Contínuo
const arena = comparar("prime-rock-arena-h9.json");
const cont = arena.resultados.find(r => r.estrategia === "continuo");
b.igual(arena.minimo, 15, "Arena: mínimo teórico");
b.igual(cont.portas, 15, "Arena: Contínuo com 15 portas");
b.igual(Math.round(cont.cargaMax * 100), 100, "Arena: Contínuo com carga máxima 100%");
b.igual(Math.round(cont.cargaMin * 100), 100, "Arena: Contínuo com carga mínima 100%");
b.igual(cont.abaixo50, 0, "Arena: Contínuo sem porta abaixo de 50%");
b.igual(cont.alerta, 15, "Arena: as 15 em Alerta (margem 90%)");
b.igual(arena.rec.estrategia, "continuo", "Arena: recomenda o Contínuo");
b.ok(arena.rec.motivo.length > 0, "Arena: a recomendação diz o motivo");
b.ok(arena.intacto, "Arena: comparar não altera as células");
arena.resultados.forEach(r => {
  b.igual(r.cobertos, arena.cells.length, "Arena: " + r.estrategia + " cobre todos os gabinetes");
  b.igual(r.excede, 0, "Arena: " + r.estrategia + " sem porta acima do limite");
  b.ok(r.portas >= arena.minimo, "Arena: " + r.estrategia + " não fica abaixo do mínimo teórico");
});

// Igloo VX2000: nenhuma estratégia passa do limite; o Contínuo dá 7 e a recomendada nunca usa mais portas que ele
const igloo = comparar("prime-rock-igloo-vx2000.json");
const ic = igloo.resultados.find(r => r.estrategia === "continuo");
b.igual(igloo.minimo, 5, "Igloo: mínimo teórico");
b.igual(ic.portas, 7, "Igloo: Contínuo com 7 portas");
const irec = igloo.resultados.find(r => r.estrategia === igloo.rec.estrategia);
b.ok(irec && irec.portas <= ic.portas, "Igloo: a recomendada não usa mais portas que o Contínuo");
igloo.resultados.forEach(r => {
  b.igual(r.cobertos, igloo.cells.length, "Igloo: " + r.estrategia + " cobre todos os gabinetes");
  b.igual(r.excede, 0, "Igloo: " + r.estrategia + " sem porta acima do limite");
});

// regra da recomendação: portas acima do limite pesam antes de tudo; depois menos portas; empate fica com o Contínuo
const base = { saltos: 0, abaixo50: 0, cargaMax: 1, cargaMin: 1, alerta: 0, pequenas: 0 };
b.igual(A.recomendar([{ ...base, estrategia: "continuo", portas: 5, excede: 1 }, { ...base, estrategia: "bloco", portas: 6, excede: 0 }]).estrategia, "bloco", "porta acima do limite perde para mais portas");
b.igual(A.recomendar([{ ...base, estrategia: "continuo", portas: 7, excede: 0 }, { ...base, estrategia: "linha", portas: 6, excede: 0 }]).estrategia, "linha", "menos portas ganha");
b.igual(A.recomendar([{ ...base, estrategia: "coluna", portas: 6, excede: 0 }, { ...base, estrategia: "continuo", portas: 6, excede: 0 }]).estrategia, "continuo", "empate: o Contínuo é a referência");
b.igual(A.recomendar([{ ...base, estrategia: "continuo", portas: 6, excede: 0, abaixo50: 2 }, { ...base, estrategia: "bloco", portas: 6, excede: 0, abaixo50: 0 }]).estrategia, "bloco", "mesmas portas: menos portas abaixo de 50% ganha");
b.igual(A.recomendar([]).estrategia, "", "sem gabinetes: sem recomendação");

b.fim();

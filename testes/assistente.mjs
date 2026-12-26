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

// Arena H9: seguindo só as colunas seriam 17 portas; "Menos portas" também experimenta linhas, colunas e blocos e fica
// com as 15 do mínimo pela área. Aqui não há margem no plano, então elas saem cheias (no app a margem entra no plano)
const arena = comparar("prime-rock-arena-h9.json");
const cont = arena.resultados.find(r => r.estrategia === "continuo");
b.igual(arena.minimo, 15, "Arena: mínimo teórico");
b.igual(cont.portas, 15, "Arena: Menos portas chega ao mínimo pela área");
b.igual(Math.round(cont.cargaMax * 100), 100, "Arena: Contínuo com carga máxima 100%");
b.igual(Math.round(cont.cargaMin * 100), 100, "Arena: Contínuo com todas as portas cheias");
b.igual(cont.abaixo50, 0, "Arena: Contínuo sem porta abaixo de 50%");
b.igual(cont.alerta, 15, "Arena: cheias, as 15 ficam em Alerta (margem 90%)");
b.igual(arena.rec.estrategia, "coluna", "Arena: sem planejar com margem, a recomendação vai para quem tem menos Alerta");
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

// margem: planejando com margem 90%, nenhuma porta fica em Alerta e nenhuma passa do limite
{
  const o = lerProjeto("../exemplos/prime-rock-arena-h9.json"), lim = limitePx(o.cabeamento.sinal);
  const { cells, grupos, telas } = gruposDoProjeto(o);
  const avals = [];
  A.ESTRATEGIAS.forEach(e => {
    const portas = [];
    grupos.forEach(g => { const ids = new Set(g.map(c => c.t.id)); A.distribuirGrupo(g, telas.filter(t => ids.has(t.id)), lim, false, { ...CFG, estrategia: e, margem: 90 }).forEach(p => portas.push(p)); });
    const av = A.avaliarPlano(portas, () => lim, () => 90);
    b.igual(av.alerta, 0, "margem 90: " + e + " sem porta em Alerta");
    b.igual(av.excede, 0, "margem 90: " + e + " sem porta acima do limite");
    b.igual(new Set(portas.flat().map(c => c.key)).size, cells.length, "margem 90: " + e + " cobre todos os gabinetes");
    avals.push({ estrategia: e, ...av });
  });
  const rec = A.recomendar(avals), recAv = avals.find(x => x.estrategia === rec.estrategia);
  b.ok(recAv.portas === Math.min(...avals.map(x => x.portas)), "margem 90: a recomendada é a de menos portas, já que nenhuma tem Alerta");
}

// recomendação conta o Alerta: com as mesmas portas, quem não tem Alerta ganha
b.igual(A.recomendar([{ ...base, estrategia: "continuo", portas: 6, excede: 0, alerta: 6 }, { ...base, estrategia: "linha", portas: 6, excede: 0, alerta: 0 }]).estrategia, "linha", "mesmas portas: menos Alerta ganha");
b.igual(A.recomendar([{ ...base, estrategia: "continuo", portas: 5, excede: 0, alerta: 5 }, { ...base, estrategia: "linha", portas: 6, excede: 0, alerta: 0 }]).estrategia, "linha", "Alerta pesa mais que uma porta a mais");

// respeitar painéis: dois painéis de 10x4 gabinetes encostados, 30 gabinetes por porta
{
  const cells = [], telas = [];
  [0, 10].forEach((x0, ti) => {
    const t = { id: "t" + ti, grp: "g" };
    telas.push({ id: t.id, x: x0 * 0.5, y: 0, z: 0, w: 5, h: 2, k: { x: x0 * 128, y: 0, w: 1280, h: 1024 } });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) cells.push({ key: t.id + ":" + c + ":" + r, t, x: (x0 + c) * 0.5, y: r * 0.5, z: 0, w: 0.5, h: 0.5, ax: (x0 + c) * 128, ay: r * 256, aw: 128, ah: 256 });
  });
  const lim = 30 * 128 * 256;
  A.ESTRATEGIAS.forEach(e => {
    const livre = A.distribuirGrupo(cells, telas, lim, false, { ...CFG, estrategia: e });
    const por = A.distribuirGrupo(cells, telas, lim, false, { ...CFG, estrategia: e, paineis: true });
    b.ok(livre.some(p => new Set(p.map(c => c.t.id)).size > 1), "painéis: " + e + " sem a opção, uma porta cruza a emenda");
    b.ok(por.every(p => new Set(p.map(c => c.t.id)).size === 1), "painéis: " + e + " com a opção, nenhuma porta cruza painel");
    b.igual(new Set(por.flat().map(c => c.key)).size, 80, "painéis: " + e + " cobre todos os gabinetes");
  });
  b.igual(A.minimoTeorico(cells, () => lim), 3, "painéis: mínimo da Screen = 3 portas");
  b.igual(A.minimoTeorico(cells, () => lim, true), 4, "painéis: mínimo por painel = 4 portas");
}

b.fim();

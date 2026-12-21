// Margem de carga (node testes/margem.mjs): OK até a margem, Alerta entre a margem e o limite, Excede acima do limite.
import * as A from "../src/modules/auto-cabos.js";
import { estadoCarga, limpaSinal, limitePx, MARGEM_PADRAO } from "../src/modules/sinal.js";
import { lerProjeto, celulasDoProjeto, bancada } from "./util-projeto.mjs";

const b = bancada("Margem de carga");
const LIM = 655360;
const pct = p => Math.round(LIM * p / 100);

// margem padrão de 90%
b.igual(MARGEM_PADRAO, 90, "margem padrão");
b.igual(estadoCarga(pct(100), LIM, 90), "alerta", "100% da porta: Alerta (sem folga)");
b.igual(estadoCarga(pct(91), LIM, 90), "alerta", "91%: Alerta");
b.igual(estadoCarga(pct(90), LIM, 90), "ok", "90% exatos: OK (o alerta é acima da margem)");
b.igual(estadoCarga(pct(40), LIM, 90), "ok", "40%: OK");
b.igual(estadoCarga(pct(101), LIM, 90), "excede", "101%: Excede");
b.igual(estadoCarga(LIM + 1, LIM, 90), "excede", "um pixel acima do limite: Excede");
b.igual(estadoCarga(0, LIM, 90), "vazia", "porta sem gabinete: Vazia");

// margem em 100% desliga o alerta; margem inválida volta ao padrão
b.igual(estadoCarga(LIM, LIM, 100), "ok", "margem 100%: porta cheia é OK");
b.igual(estadoCarga(pct(95), LIM, 85), "alerta", "margem 85%: 95% é Alerta");
b.igual(estadoCarga(pct(91), LIM, undefined), "alerta", "margem ausente usa o padrão (90%)");

// o campo é opcional no projeto: sem ele fica o padrão, fora da faixa 50–100 também
b.igual(limpaSinal({ bits: 8, hz: 60, cap: 0 }).margem, 90, "projeto antigo sem margem: 90%");
b.igual(limpaSinal({ margem: 85 }).margem, 85, "margem gravada é lida");
b.igual(limpaSinal({ margem: 30 }).margem, 90, "margem abaixo de 50% é recusada");
b.igual(limpaSinal({ margem: 120 }).margem, 90, "margem acima de 100% é recusada");
b.igual(limitePx(limpaSinal({ margem: 85 })), LIM, "a margem não muda o limite da porta");

// Prime Rock: a Arena enche as 15 portas a 100% (todas em Alerta com a margem padrão); no Igloo nenhuma passa do limite
function estados(arquivo, margem) {
  const o = lerProjeto("../exemplos/" + arquivo), cells = celulasDoProjeto(o);
  const lim = limitePx(o.cabeamento.sinal);
  return A.planejar(cells, lim, false, { routing: "updown", corner: "bl", salto: 0 }).map(p => estadoCarga(A.areaRet(p), lim, margem));
}
const arena = estados("prime-rock-arena-h9.json", 90);
b.igual(arena.filter(e => e === "alerta").length, 15, "Arena: as 15 portas em Alerta a 90%");
b.igual(estados("prime-rock-arena-h9.json", 100).filter(e => e === "ok").length, 15, "Arena: com margem 100% as 15 são OK");
b.ok(estados("prime-rock-igloo-vx2000.json", 90).every(e => e !== "excede"), "Igloo: nenhuma porta acima do limite");

b.fim();

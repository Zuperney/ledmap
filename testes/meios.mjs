// Meio físico (node testes/meios.mjs): o trecho do processador até o LED, os limites das fichas por meio, o conversor de
// fibra e quantos conversores entram, com os processadores do catálogo.
import { MEIOS, CONVERSORES, meioPorId, limpaTrecho, limpaTrechos, saidaFibra, avaliarTrecho } from "../src/modules/meios.js";
import { resolver } from "../src/modules/processadores.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Meio físico");

// ---- tabela de limites: cada meio diz de onde veio ----
b.igual(MEIOS.map(m => [m.id, m.limite]), [["cat6", 100], ["sm", 10000], ["mm", 300]], "limites: rede 100 m, monomodo 10 km, multimodo 300 m");
MEIOS.forEach(m => b.ok(/V\d+\.\d+\.\d+/.test(m.fonte), m.id + ": fonte com versão da ficha"));
CONVERSORES.forEach(c => b.ok(meioPorId(c.meio) && meioPorId(c.meio).fibra && c.portas === 10, c.nome + ": conversor de fibra com 10 portas"));

// ---- limpeza ----
b.igual(limpaTrecho({ de: "proc", para: "g1" }), { de: "proc", para: "g1", meio: "cat6", comprimento: null, conversor: "" }, "trecho mínimo: cabo de rede, sem comprimento");
b.igual(limpaTrecho({ de: "proc", para: "g1", meio: "sm", comprimento: "120.46", conversor: "cvt10pro-s" }), { de: "proc", para: "g1", meio: "sm", comprimento: 120.5, conversor: "cvt10pro-s" }, "comprimento em metros, com uma casa");
b.igual(limpaTrecho({ de: "proc", para: "g1", meio: "cat6", conversor: "cvt10pro-s" }).conversor, "", "cabo de rede não leva conversor");
b.igual(limpaTrecho({ de: "proc", para: "g1", meio: "xx", comprimento: -3 }), { de: "proc", para: "g1", meio: "cat6", comprimento: null, conversor: "" }, "meio desconhecido e comprimento negativo caem no padrão");
b.igual(limpaTrecho({ de: "proc", para: "<script>" }), null, "ponto com caractere estranho não entra");
b.igual(limpaTrechos([{ de: "proc", para: "g1", comprimento: 10 }, { de: "proc", para: "g2" }, { de: "proc", para: "g1", comprimento: 20 }]).map(t => t.para + ":" + t.comprimento), ["g1:20", "g2:null"], "um trecho por par (o último ganha)");

// ---- saída de fibra dos processadores ----
b.igual(saidaFibra(resolver({ id: "p1", modelo: "vx1000" })), { tem: true, soFibra: false, porConversor: 10 }, "VX1000: OPT copia as 10 portas");
b.igual(saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 2 })), { tem: false, soFibra: false, porConversor: 10 }, "H9 com H_20xRJ45: sem fibra");
b.igual(saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_16xRJ45+2xfiber" })).porConversor, 8, "H_16xRJ45+2xfiber: 8 portas por OPT");
b.igual(saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_4xfiber" })).soFibra, true, "H_4xfiber: só fibra");
b.igual(saidaFibra(null), null, "sem processador: não dá para saber");

// ---- avaliação ----
const vx2000 = saidaFibra(resolver({ id: "p1", modelo: "vx2000pro" }));
let r = avaliarTrecho({ de: "proc", para: "g1", meio: "cat6", comprimento: 80 }, { usadas: 7, fibra: vx2000 });
b.igual([r.problemas.length, r.noLed, r.noProc], [0, 0, 0], "80 m de cabo de rede: tudo certo, sem conversor");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "cat6", comprimento: 140 }, { usadas: 7, fibra: vx2000 });
b.igual(r.problemas.map(p => p.nivel), ["erro"], "140 m de cabo de rede: erro");
b.ok(/140 m passa do limite de 100 m do cabo de rede\. Use fibra/.test(r.problemas[0].texto), "o texto diz o limite e o que fazer");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "mm", comprimento: 450, conversor: "cvt10pro-m" }, { usadas: 15, fibra: vx2000 });
b.ok(/450 m passa do limite de 300 m da fibra multimodo\. Use fibra monomodo/.test(r.problemas[0].texto), "450 m de multimodo: sugere monomodo");
b.igual([r.noLed, r.noProc], [2, 0], "15 portas no VX2000 Pro: 2 conversores no LED, nenhum no processador (sai pelo OPT)");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", comprimento: 2500 }, { usadas: 7, fibra: vx2000 });
b.ok(r.problemas.length === 1 && /sem conversor/.test(r.problemas[0].texto), "fibra sem conversor: erro");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", comprimento: 2500, conversor: "cvt10pro-m" }, { usadas: 7, fibra: vx2000 });
b.ok(/CVT10 Pro-M é de fibra multimodo e o trecho é de fibra monomodo/.test(r.problemas[0].texto), "conversor de outro tipo de fibra: erro");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", comprimento: 2500, conversor: "cvt10pro-s" }, { usadas: 25, fibra: saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 2 })) });
b.igual([r.problemas.length, r.noLed, r.noProc], [0, 3, 3], "H9 sem fibra, 25 portas: 3 conversores no LED e 3 no processador");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", conversor: "cvt10pro-s" }, { usadas: 16, fibra: saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_16xRJ45+2xfiber" })) });
b.igual([r.noLed, r.noProc], [2, 0], "H_16xRJ45+2xfiber com 16 portas: 2 conversores (8 portas cada)");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "cat6", comprimento: 30 }, { usadas: 4, fibra: saidaFibra(resolver({ id: "p1", modelo: "h9", cartao: "H_4xfiber" })), proc: "H9 Fibra" });
b.ok(/H9 Fibra só tem saída de fibra/.test(r.problemas[0].texto), "H_4xfiber com cabo de rede: erro");
r = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", conversor: "cvt10pro-s" }, { usadas: 4, fibra: null });
b.igual([r.noLed, r.noProc], [1, null], "sem processador: conversores no processador ficam em aberto");
b.igual(avaliarTrecho(null, {}).problemas, [], "trecho vazio: nada a apontar");


// conversores do backup não dividem os do principal
const vxBk = resolver({ id: "p1", modelo: "vx1000" });
const semBk = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", conversor: "cvt10pro-s", comprimento: 100 }, { usadas: 10, fibra: saidaFibra(vxBk) });
const comBk = avaliarTrecho({ de: "proc", para: "g1", meio: "sm", conversor: "cvt10pro-s", comprimento: 100 }, { usadas: 10, backup: 10, fibra: saidaFibra(vxBk) });
b.igual([semBk.noLed, comBk.noLed], [1, 2], "10 portas + 10 de backup: dois conversores no LED, não um");

b.fim();

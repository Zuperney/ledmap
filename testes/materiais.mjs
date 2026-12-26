// Lista de materiais (node testes/materiais.mjs): o que cada parte do palco soma, a reserva por categoria e o CSV.
import { listaDeMateriais, limpaMateriaisCfg, reservaDe, materiaisCsv, CATEGORIAS, agruparMateriais } from "../src/modules/materiais.js";
import { estimarEquipe, limpaEquipeCfg } from "../src/modules/equipe.js";
import { limpaCenario, limpaCenarios, montarCenario, compararCenarios, proximoIdCenario, MAX_CENARIOS } from "../src/modules/cenarios.js";
import { listaDeCabos, cabosCsv, textoComprimento } from "../src/modules/lista-cabos.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Lista de materiais");

b.igual([reservaDe(432, 5), reservaDe(7, 10), reservaDe(10, 10), reservaDe(0, 50), reservaDe(3, 0)], [22, 1, 1, 0, 0], "reserva arredonda para cima; 10% de 10 é 1, sem sobra de vírgula");
const cfg0 = limpaMateriaisCfg({ reservas: { gabinete: "8", sinal: -1, jumperDados: 250 }, saidasDistro: 0 });
b.igual([cfg0.reservas.gabinete, cfg0.reservas.sinal, cfg0.reservas.jumperDados, cfg0.saidasDistro], [8, 10, 10, 6], "configuração: valores fora da faixa voltam ao padrão");
b.igual(Object.keys(limpaMateriaisCfg(null).reservas), CATEGORIAS.map(c => c.id), "todas as categorias com reserva");

const MEIO = { cat6: { id: "cat6", curto: "Cat6", fibra: false }, sm: { id: "sm", curto: "Fibra SM", fibra: true } };
const d = {
  gabinetes: [{ nome: "INFiLED ER5.9", n: 432, placa: "A8s-N", placas: 1 }, { nome: "Absen PL3.9 Pro", n: 100, placa: "A8s-N", placas: 2 }],
  jumpersDados: [{ gabinete: "INFiLED ER5.9", n: 425 }],
  processadores: [{ descricao: "VX2000 Pro", nome: "Igloo" }, { descricao: "VX1000", nome: "Reserva", backup: true }],
  trechos: [
    { screen: "Igloo", meio: MEIO.sm, comprimento: 140, conversor: "CVT10 Pro-S", portas: 14, noLed: 2, noProc: 0 },
    { screen: "Lateral", meio: MEIO.cat6, comprimento: 60, portas: 4 },
    { screen: "Delay", meio: MEIO.cat6, comprimento: 60, portas: 2 },
    { screen: "Fundo", meio: MEIO.cat6, comprimento: null, portas: 3 },
    { screen: "Vazia", meio: MEIO.cat6, comprimento: 10, portas: 0 }
  ],
  energia: { cabos: [{ conector: "powerCON TRUE1", gabinetes: 10 }, { conector: "powerCON TRUE1", gabinetes: 8 }, { conector: "", gabinetes: 1 }], gerKVA: 360.04 }
};
const l = listaDeMateriais(d, { reservas: { gabinete: 5 }, saidasDistro: 2 });
const t = l.linhas.map(x => [x.cat, x.item, x.qtd, x.reserva, x.total]);
b.igual(t, [
  ["gabinete", "INFiLED ER5.9", 432, 22, 454],
  ["gabinete", "Absen PL3.9 Pro", 100, 5, 105],
  ["placa", "A8s-N", 632, 32, 664],
  ["processador", "VX2000 Pro", 1, 0, 1],
  ["processador", "VX1000", 1, 0, 1],
  ["conversor", "CVT10 Pro-S", 2, 0, 2],
  ["sinal", "Fibra SM duplex · 140 m", 2, 1, 3],
  ["sinal", "Cabo de rede curto (conversor → gabinete)", 14, 2, 16],
  ["sinal", "Cabo de rede (Cat6) · 60 m", 6, 1, 7],
  ["sinal", "Cabo de rede (Cat6) · a medir", 3, 1, 4],
  ["jumperDados", "Jumper de dados · INFiLED ER5.9", 425, 43, 468],
  ["energia", "Cabo de alimentação · powerCON TRUE1", 2, 1, 3],
  ["energia", "Cabo de alimentação · conector do gabinete", 1, 1, 2],
  ["jumperEnergia", "Jumper de energia · powerCON TRUE1", 16, 2, 18],
  ["distro", "Distro de 2 saídas", 2, 0, 2],
  ["gerador", "Gerador de 360,1 kVA (pico + 25%)", 1, 0, 1]
], "soma por item, na ordem das categorias; cabos iguais de Screens diferentes juntos; porta zero não conta; jumper de 1 gabinete é zero");
b.igual(l.linhas.find(x => x.item === "Cabo de rede (Cat6) · 60 m").obs, "Lateral; Delay", "a observação diz de onde vem");
b.igual(l.linhas.find(x => x.cat === "placa").obs, "INFiLED ER5.9; Absen PL3.9 Pro", "placas somadas dos dois gabinetes (2 por gabinete no Absen)");
b.igual(l.linhas.find(x => x.cat === "processador" && x.item === "VX1000").obs, "Reserva (backup)", "processador de backup marcado");
b.igual(l.circuitos, 3, "um circuito por cabo de alimentação");

// série H montada (Montador): os cartões de entrada, saída de vídeo e preview entram junto do processador
const hm = listaDeMateriais({ processadores: [
  { descricao: "H9 com 3× H_20xRJ45", nome: "Arena", cartoes: [{ nome: "Cartão de entrada 2xHDMI2.0", n: 2 }, { nome: "Cartão de saída de vídeo 4xDVI", n: 1 }] },
  { descricao: "H2 com 1× H_20xRJ45", nome: "Lateral", cartoes: [{ nome: "Cartão de entrada 2xHDMI2.0", n: 1 }] }
] }, null);
b.igual(hm.linhas.map(x => [x.item, x.qtd, x.obs]), [
  ["H9 com 3× H_20xRJ45", 1, "Arena"],
  ["Cartão de entrada 2xHDMI2.0", 3, "Arena; Lateral"],
  ["Cartão de saída de vídeo 4xDVI", 1, "Arena"],
  ["H2 com 1× H_20xRJ45", 1, "Lateral"]
], "cartões da série H somados entre processadores, com o dono na observação");

// fibra sem saída no processador: conversor também do lado dele
const h = listaDeMateriais({ trechos: [{ screen: "Arena", meio: MEIO.sm, comprimento: 300, conversor: "", portas: 15, noLed: 2, noProc: 2 }] }, null);
b.igual(h.linhas.map(x => [x.item, x.qtd, x.obs]), [
  ["Conversor de fibra (escolha o modelo)", 4, "Arena: 2 no LED, 2 no processador"],
  ["Fibra SM duplex · 300 m", 2, "Arena"],
  ["Cabo de rede curto (conversor → gabinete)", 15, "Arena"],
  ["Cabo de rede curto (processador → conversor)", 15, "Arena"]
], "série H sem fibra: conversores dos dois lados e os cabos curtos dos dois lados");

b.igual(listaDeMateriais({}, null).linhas, [], "palco vazio: nada");
const csv = materiaisCsv(l);
b.igual(csv[0], ["Categoria", "Item", "Quantidade", "Reserva", "Total", "Observação"], "cabeçalho do CSV");
b.igual(csv[1], ["Gabinetes", "INFiLED ER5.9", 432, 22, 454, ""], "linha do CSV com o nome da categoria");

// ---- equipe (hipótese editável) ----
let e = estimarEquipe({ gabinetes: 432, processadores: 2, vj: true, fibra: true, gerador: true }, null);
b.igual(e.linhas.map(x => [x.id, x.sugerido, x.qtd]), [["montagem", 9, 9], ["sistema", 1, 1], ["midia", 1, 1], ["sinal", 1, 1], ["eletrica", 1, 1]], "Igloo com VJ, fibra e gerador: 432 ÷ 50 = 9 técnicos e um de cada");
b.igual(e.total, 13, "total da equipe");
e = estimarEquipe({ gabinetes: 432, processadores: 1 }, { gabPorTecnico: 100, ajustes: { sistema: 2, montagem: "x" }, extras: [{ nome: " Câmera ", n: 3 }, { nome: "", n: 1 }] });
b.igual(e.linhas.map(x => [x.nome, x.qtd, x.ajustado]), [["Técnicos de montagem de LED", 5, false], ["Operador de sistema (processadores)", 2, true], ["VJ / operador de mídia", 0, false], ["Técnico de sinal (cabos e fibra)", 0, false], ["Eletricista", 0, false], ["Câmera", 3, true]], "parâmetro, ajuste por função e função acrescentada; ajuste inválido e função sem nome saem");
b.igual(e.linhas[0].regra, "432 gabinetes ÷ 100 por técnico", "a regra fica à vista");
b.igual(estimarEquipe({ gabinetes: 3 }, null).linhas[0].qtd, 1, "pelo menos um técnico com algum gabinete");
b.igual(limpaEquipeCfg({ gabPorTecnico: 0 }).gabPorTecnico, 50, "parâmetro inválido volta ao padrão");

// ---- cenários lado a lado ----
const base = { palco: "Igloo", data: "2026-12-03", gabinetes: 432, pixels: 4320000, portas: 14, processadores: "1× VX2000 Pro", kva: 120.46, gerador: 150.57, pessoas: 13, erros: 0, alertas: 2 };
const cA = montarCenario("c1", Object.assign({ nome: "Produção" }, base, { materiais: l.linhas }));
b.igual([cA.resumo.conversores, cA.resumo.kva, cA.materiais.length], [2, 120.5, 16], "retrato: conversores somados dos materiais, número com uma casa e os itens da lista");
const cB = montarCenario("c2", Object.assign({ nome: "Locadora" }, base, { portas: 16, processadores: "1× H9", materiais: h.linhas }));
const cmp = compararCenarios([cA, cB]);
b.igual(cmp.colunas.map(c => c.nome), ["Produção", "Locadora"], "colunas na ordem");
const lin = r => cmp.linhas.find(x => x.rotulo === r);
b.igual([lin("Gabinetes").difere, lin("Portas (com backup)").difere, lin("Processadores").valores], [[false, false], [false, true], ["1× VX2000 Pro", "1× H9"]], "marca só o que difere da primeira coluna");
b.igual(lin("Checagem (erros · alertas)").valores, ["0 · 2", "0 · 2"], "checagem em erros e alertas");
b.igual([lin("INFiLED ER5.9").valores, lin("Cabo de rede curto (processador → conversor)").valores], [[454, "—"], ["—", 17]], "item que só um cenário tem: traço no outro (total com reserva)");
b.igual(cmp.linhas.filter(x => x.grupo === "materiais").length, 19, "materiais dos dois cenários, sem repetir o item comum");
b.igual(limpaCenario({ id: "x1" }), null, "id inválido: fora");
b.igual(limpaCenario({ id: "c3", nome: " ", data: "ontem", resumo: { gabinetes: -4, pixels: "12" }, materiais: [null, { item: "A", total: 2 }] }), { id: "c3", nome: "Cenário 3", palco: "", data: "", resumo: { gabinetes: 0, pixels: 12, portas: 0, processadores: "", conversores: 0, kva: 0, gerador: 0, pessoas: 0, erros: 0, alertas: 0 }, materiais: [{ cat: "", item: "A", total: 2 }] }, "limpeza: nome padrão, data inválida e número negativo saem");
b.igual(limpaCenarios([cA, cA, cB, null]).map(c => c.id), ["c1", "c2"], "sem id repetido");
b.igual(limpaCenarios(Array.from({ length: 20 }, (_, i) => ({ id: "c" + (i + 1) }))).length, MAX_CENARIOS, "até 12 cenários");
b.igual(proximoIdCenario([cA, { id: "c9" }]), "c10", "id do próximo cenário");

// ---- lista de cabos (loomex) numerada ----
const P = n => ({ nome: "Porta " + n, primeiro: "Painel 1 · col " + n + ", lin 4", ultimo: "Painel 1 · col " + n + ", lin 1" });
let lc = listaDeCabos({
  screens: [
    { nome: "Lateral", proc: "Igloo", meio: MEIO.cat6, comprimento: 60, portas: [P(1), P(2)], backup: "mesmo" },
    { nome: "Delay", proc: "Igloo", meio: MEIO.cat6, comprimento: null, portas: [P(3)], backup: "outro", backupProc: "Reserva" },
    { nome: "Vazia", proc: "Igloo", meio: MEIO.cat6, comprimento: 10, portas: [] }
  ],
  energia: [{ screen: "Lateral", n: 1, conector: "powerCON TRUE1", fase: "R", primeiro: "Painel 1 · col 1, lin 4", gabinetes: 8 }, { screen: "Lateral", n: 2, conector: "", fase: null, primeiro: "Painel 1 · col 5, lin 4", gabinetes: 1 }]
});
b.igual(lc.linhas.map(x => [x.num, x.de, x.para, x.comprimento, x.obs]), [
  ["S01", "Igloo · Porta 1", "Painel 1 · col 1, lin 4", 60, ""],
  ["S02", "Igloo · Porta 2", "Painel 1 · col 2, lin 4", 60, ""],
  ["S03", "Igloo · backup de Porta 1", "Painel 1 · col 1, lin 1", 60, "backup (loop)"],
  ["S04", "Igloo · backup de Porta 2", "Painel 1 · col 2, lin 1", 60, "backup (loop)"],
  ["S05", "Igloo · Porta 3", "Painel 1 · col 3, lin 4", null, ""],
  ["S06", "Reserva · backup de Porta 3", "Painel 1 · col 3, lin 1", null, "backup (loop)"],
  ["E01", "Distro (fase R)", "Painel 1 · col 1, lin 4", null, "linha 1 · 8 gabinetes"],
  ["E02", "Distro", "Painel 1 · col 5, lin 4", null, "linha 2 · 1 gabinete"]
], "cabo de rede: um por porta com o comprimento do trecho; o backup volta do último gabinete ao processador de backup; energia da distro");
b.igual([lc.totais, lc.linhas[7].tipo], [{ sinal: 6, fibra: 0, energia: 2 }, "Cabo de alimentação · conector do gabinete"], "totais por tipo");
// fibra com saída no processador (VX): uma fibra por conversor e cabos curtos no LED
const portas12 = Array.from({ length: 12 }, (_, i) => P(i + 1));
lc = listaDeCabos({ screens: [{ nome: "Igloo", proc: "VX", meio: MEIO.sm, comprimento: 140, conversor: "CVT10 Pro-S", porConversor: 10, portas: portas12 }] });
b.igual(lc.linhas.filter(x => x.num[0] === "F").map(x => [x.num, x.de, x.para, x.comprimento, x.obs]), [["F01", "VX · saída de fibra 1", "CVT10 Pro-S 1 no LED", 140, "10 portas"], ["F02", "VX · saída de fibra 2", "CVT10 Pro-S 2 no LED", 140, "2 portas"]], "12 portas: duas fibras, 10 e 2 portas");
b.igual([lc.linhas.length, lc.linhas[10].de, lc.linhas[10].para, lc.linhas[10].comprimento, lc.linhas[11].num], [14, "CVT10 Pro-S 1 no LED · porta 10", "Painel 1 · col 10, lin 4", "curto", "F02"], "cabos curtos do conversor ao gabinete; a numeração de S segue entre as fibras");
// processador sem saída de fibra: conversor também do lado dele
lc = listaDeCabos({ screens: [{ nome: "Arena", proc: "H9", meio: MEIO.sm, comprimento: 300, conversor: "", porConversor: 10, semFibraNoProc: true, portas: [P(1)] }] });
b.igual(lc.linhas.map(x => [x.num, x.de, x.para]), [["S01", "H9 · Porta 1", "Conversor 1 no processador · porta 1"], ["F01", "Conversor 1 no processador", "Conversor 1 no LED"], ["S02", "Conversor 1 no LED · porta 1", "Painel 1 · col 1, lin 4"]], "série H sem fibra: processador → conversor → fibra → conversor → gabinete");
b.igual([textoComprimento(60), textoComprimento(12.5), textoComprimento(null), textoComprimento("curto")], ["60 m", "12,5 m", "a medir", "curto"], "texto do comprimento");
b.igual(cabosCsv(lc)[0], ["Nº", "Tipo", "De", "Para", "Comprimento (m)", "Screen", "Observação"], "cabeçalho do CSV");
b.igual(cabosCsv(lc)[2][4], 300, "comprimento no CSV em número");
const muitos = listaDeCabos({ energia: Array.from({ length: 120 }, (_, i) => ({ screen: "A", n: i + 1, conector: "", primeiro: "x", gabinetes: 2 })) });
b.igual([muitos.linhas[0].num, muitos.linhas[119].num], ["E001", "E120"], "com 100 ou mais cabos, três dígitos");
b.igual(listaDeCabos({}).linhas, [], "nada traçado: lista vazia");


// fibra com backup: principal e backup em fibras e conversores separados (um corte não derruba os dois)
lc = listaDeCabos({ screens: [{ nome: "Igloo", proc: "VX", meio: MEIO.sm, comprimento: 140, conversor: "CVT10 Pro-S", porConversor: 10, backup: "mesmo", portas: [P(1), P(2)] }] });
b.igual(lc.linhas.filter(x => x.num[0] === "F").map(x => [x.de, x.para, x.obs]), [["VX · saída de fibra 1", "CVT10 Pro-S 1 no LED", "2 portas"], ["VX · saída de fibra 1 (backup)", "CVT10 Pro-S 2 no LED", "backup · 2 portas"]], "backup em fibra própria, com conversor próprio");
lc = listaDeCabos({ screens: [{ nome: "Delay", proc: "VX", meio: MEIO.sm, comprimento: 140, conversor: "CVT10 Pro-S", porConversor: 10, backup: "outro", backupProc: "Reserva", portas: [P(1)] }] });
b.igual(lc.linhas.find(x => x.num === "F02").de, "Reserva · saída de fibra 1 (backup)", "backup em outro processador: a fibra sai dele");

// por competência: fibra só com conversor no Hub
const misto = [{ cat: "gerador", item: "Gerador", qtd: 1 }, { cat: "gabinete", item: "G", qtd: 4 }, { cat: "sinal", item: "Cabo de rede (Cat6) · a medir", qtd: 2 }, { cat: "sinal", item: "SM duplex · 300 m", qtd: 1 }, { cat: "conversor", item: "CVT10", qtd: 2 }, { cat: "processador", item: "VX1000", qtd: 1 }];
const sem = agruparMateriais(misto, 0, []);
b.igual(sem.map(g => [g.id, g.linhas.map(l => l.item)]), [["gabinetes", ["G"]], ["cabos", ["Cabo de rede (Cat6) · a medir"]], ["processadores", ["VX1000"]], ["mainpower", ["Gerador"]]], "sem conversor no Hub: nada de fibra");
const com = agruparMateriais(misto.filter(l => l.cat !== "conversor"), 2, [{ item: "Fonte de vídeo", qtd: 1 }]);
b.igual(com.map(g => g.id), ["gabinetes", "cabos", "processadores", "mainpower", "perifericos"], "os cinco grupos, nesta ordem");
b.igual(com[1].linhas.map(l => [l.cat, l.qtd]), [["sinal", 2], ["sinal", 1], ["conversor", 2]], "com conversor no Hub: a fibra fica e o conversor entra");
b.fim();

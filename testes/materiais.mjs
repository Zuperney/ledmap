// Lista de materiais (node testes/materiais.mjs): o que cada parte do palco soma, a reserva por categoria e o CSV.
import { listaDeMateriais, limpaMateriaisCfg, reservaDe, materiaisCsv, CATEGORIAS } from "../src/modules/materiais.js";
import { estimarEquipe, limpaEquipeCfg } from "../src/modules/equipe.js";
import { limpaCenario, limpaCenarios, montarCenario, compararCenarios, proximoIdCenario, MAX_CENARIOS } from "../src/modules/cenarios.js";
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

b.fim();

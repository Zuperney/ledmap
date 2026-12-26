// Montador da série H (node testes/serie-h.mjs): o catálogo de cartões do Montador, as regras dos slots do H2 e do H5,
// os slots numerados do H9/H15/H20, a limpeza de um arquivo e o que a montagem dá ao processador (portas de saída LED,
// conectores de entrada conferidos como os dos VX).
import { CARTOES_H, TIPOS_CARTAO, cartaoH, layout, motivo, colocar, limpaSlots, slotsIniciais, migrarSlots, derivar, cartoesExtras, textoMontagem, extensoes } from "../src/modules/serie-h.js";
import { modeloPorId, cartaoPorId, limpaProcessador, resolver, usoDosProcessadores } from "../src/modules/processadores.js";
import { TIPOS, tipoPorId, verificarEntradas } from "../src/modules/entradas.js";
import { fluxoDasEntradas } from "../src/modules/fluxo.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Série H");
const H2 = modeloPorId("h2"), H5 = modeloPorId("h5"), H9 = modeloPorId("h9"), H20 = modeloPorId("h20");

// ---- catálogo do Montador ----
b.igual(CARTOES_H.length, 31, "31 cartões no catálogo do Montador");
b.igual(new Set(CARTOES_H.map(c => c.id)).size, CARTOES_H.length, "ids únicos");
b.ok(CARTOES_H.every(c => TIPOS_CARTAO.some(t => t.id === c.t)), "todo cartão tem um tipo conhecido");
b.igual(CARTOES_H.filter(c => c.led).map(c => [c.id, c.led, c.u]), [["h_16xrj45_2xfiber", "H_16xRJ45+2xfiber", 2], ["h_20xrj45", "H_20xRJ45", 2], ["h_4xfiber_enh", "H_4xfiber", 1]], "os 3 cartões de saída LED apontam o catálogo; as RJ45 ocupam 2 slots");
b.ok(CARTOES_H.filter(c => c.led).every(c => cartaoPorId(c.led)), "saída LED existe em processadores.js");
// cada conector de vídeo de um cartão de entrada vira um tipo de entrada do app
const semTipo = [];
CARTOES_H.filter(c => c.t === "entrada").forEach(c => {
  const d = derivar(H20, { "I-1": c.id });
  if (!d.portasEntrada.length) semTipo.push(c.id);
  d.portasEntrada.forEach(p => { if (!tipoPorId(p.tipo)) semTipo.push(c.id + ":" + p.tipo); });
});
b.igual(semTipo, [], "todo cartão de entrada dá conectores de tipos conhecidos");
b.igual(TIPOS.length, 10, "dez tipos de entrada (HDBaseT, VGA e CVBS dos cartões)");

// ---- desenho dos slots ----
b.igual(layout(H2).slots.map(s => s.id), ["I-1", "I-2", "I-3", "I-4", "O-5", "EXT-1", "O-6"], "H2: painel traseiro do Montador");
b.igual(layout(H5).slots.filter(s => s.k === "in").length, 10, "H5: 10 slots de entrada");
b.igual(layout(H5).slots.filter(s => s.k === "out").map(s => s.id), ["O-11", "O-12", "O-13"], "H5: 3 slots de saída");
b.ok(layout(H2).fisico && layout(H5).fisico && layout(H9).fisico && layout(H20).fisico, "todos os chassis com desenho físico");
b.igual([layout(H9).slots.filter(s => s.k === "in").length, layout(H9).slots.filter(s => s.k === "out").length], [15, 5], "H9: 15 de entrada e 5 de saída, pela ficha");
b.igual([layout(H20).slots.filter(s => s.k === "in").length, layout(H20).slots.filter(s => s.k === "out").length], [40, 20], "H20: 40 e 20");
b.igual(layout(modeloPorId("vx1000")), null, "VX não tem slots");

// ---- regras ----
b.igual(motivo(H2, {}, "O-5", "h_20xrj45"), null, "RJ45 entra no O/5 com o I/4 livre");
b.igual(motivo(H2, { "I-4": "h_2xhdmi20" }, "O-5", "h_20xrj45"), "Libere I/4 primeiro: a RJ45 ocupa esse slot.", "RJ45 no O/5 pede o I/4 livre");
b.igual(motivo(H2, { "O-5": "h_20xrj45" }, "I-4", "h_2xhdmi20"), "I/4 está ocupado pela RJ45 de O/5.", "I/4 tomado pela extensão");
b.igual(extensoes(H2, { "O-5": "h_20xrj45", "O-6": "h_20xrj45" }), { "I-4": "O-5", "EXT-1": "O-6" }, "extensões das duas RJ45 do H2");
b.igual(motivo(H2, { "O-5": "h_4xfiber_enh" }, "I-4", "h_2xhdmi20"), null, "o cartão de fibra ocupa 1 slot: o I/4 fica livre");
b.igual(motivo(H2, {}, "I-1", "h_20xrj45"), "Esse slot é de entrada.", "saída não entra em slot de entrada");
b.igual(motivo(H2, {}, "O-5", "h_2xhdmi20"), "Esse slot é de saída.", "entrada não entra em slot de saída");
b.igual(motivo(H2, {}, "EXT-1", "h_2xhdmi20"), "Esse slot só recebe a extensão de uma RJ45.", "extensão não recebe cartão");
b.igual(motivo(H2, {}, "I-3", "h_2xrj45_1xhdmi13_preview"), null, "H2: preview no I-3/MVR");
b.igual(motivo(H2, {}, "I-1", "h_2xrj45_1xhdmi13_preview"), "Preview só entra em I-3/MVR.", "H2: preview só no I-3");
b.igual(motivo(H5, {}, "MVR", "h_2xhdmi20"), "MVR é só para preview.", "H5: MVR só para preview");
b.igual(motivo(H9, {}, "I-1", "h_2xrj45_1xhdmi13_preview"), "Preview só entra em MVR.", "H9: preview só no MVR");
b.igual(motivo(H5, {}, "O-11", "h_4xfiber_enh"), "O H5 não aceita o H_4xfiber (ficha).", "H5 não aceita o cartão de fibra");
b.ok(/mesmo tipo/.test(motivo(H9, { "O-11": "h_20xrj45" }, "O-13", "h_16xrj45_2xfiber")), "cartões de saída LED do mesmo tipo");
b.igual(motivo(H9, { "O-11": "h_20xrj45" }, "O-11", "h_16xrj45_2xfiber"), null, "trocar o único cartão de saída por outro tipo pode");
b.igual(motivo(H9, {}, "O-11", "h_20xrj45"), null, "H9: RJ45 no O-11 com o I-12 livre");
b.igual(motivo(H9, { "O-11": "h_4xdvi_out" }, "O-13", "h_20xrj45"), null, "saída de vídeo convive com saída LED");
// arrastar: o slot de origem fica livre
const mv = colocar(H2, { "O-5": "h_20xrj45" }, "O-6", "h_20xrj45", "O-5");
b.igual(mv, { slots: { "O-6": "h_20xrj45" }, motivo: null }, "arrastar a RJ45 do O/5 para o O/6");
b.igual(colocar(H2, mv.slots, "I-4", "h_1x12gsdi").slots, { "I-4": "h_1x12gsdi", "O-6": "h_20xrj45" }, "I/4 livre de novo depois do arrasto");
const ruim = colocar(H5, {}, "I-1", "h_20xrj45");
b.ok(ruim.motivo && JSON.stringify(ruim.slots) === "{}", "colocar recusado não muda os slots");

// ---- limpeza (arquivo) ----
b.igual(limpaSlots(H2, { "I-4": "h_2xhdmi20", "O-5": "h_20xrj45", "Z-9": "h_2xhdmi20", "I-1": "nada", "O-6": "h_16xrj45_2xfiber" }), { "O-5": "h_20xrj45" },
  "saída LED primeiro: a RJ45 fica, o I/4 sai; slot e cartão desconhecidos saem; tipo de saída misturado sai");
b.igual(limpaSlots(H2, { "I-1": "x" }), null, "nada válido: null");
b.igual(limpaSlots(H2, "slots"), null, "slots que não são objeto: null");

// ---- chassi novo e troca de chassi ----
b.igual(slotsIniciais(H2, "H_20xRJ45", 2), { "O-5": "h_20xrj45", "O-6": "h_20xrj45" }, "H2 com 2 cartões de 20 portas");
b.igual(slotsIniciais(H9, "H_4xfiber", 3), { "O-11": "h_4xfiber_enh", "O-13": "h_4xfiber_enh", "O-15": "h_4xfiber_enh" }, "H9 com 3 de fibra");
b.igual(slotsIniciais(H5, "H_4xfiber", 1), { "O-11": "h_20xrj45" }, "H5 não aceita fibra: entra o primeiro aceito");
const mg = migrarSlots(H2, { "I-1": "h_2xhdmi20", "I-2": "h_1x12gsdi", "O-11": "h_20xrj45", "O-12": "h_20xrj45", "O-13": "h_20xrj45", "MVR": "h_2xrj45_1xhdmi13_preview" });
b.igual(mg.slots, { "I-1": "h_2xhdmi20", "I-2": "h_1x12gsdi", "I-3": "h_2xrj45_1xhdmi13_preview", "O-5": "h_20xrj45", "O-6": "h_20xrj45" }, "H5 → H2: duas RJ45 cabem, entradas e preview seguem");
b.igual(mg.fora.map(c => c.id), ["h_20xrj45"], "H5 → H2: a terceira RJ45 não coube");
b.igual(migrarSlots(H5, { "O-1": "h_4xfiber_enh" }).slots, { "O-11": "h_20xrj45" }, "H9 → H5: fibra vira o cartão de 20 portas");
b.igual(migrarSlots(H9, { "I-1": "h_2xhdmi20" }).slots, { "I-1": "h_2xhdmi20", "O-11": "h_20xrj45" }, "sem saída LED: entra uma");

// ---- H9: painel traseiro da ficha (20 slots em pé e MVR) ----
b.igual(layout(H9).slots.map(s => s.id).join(" "), "I-1 I-2 I-3 I-4 I-5 I-6 I-7 I-8 I-9 I-10 O-11 I-12 O-13 I-14 O-15 I-16 O-17 I-18 O-19 I-20 MVR", "H9: ordem dos slots");
b.ok(layout(H9).vertical && !layout(H2).vertical, "só o H9 é desenhado em pé");
b.igual(motivo(H9, { "O-11": "h_20xrj45" }, "I-12", "h_2xhdmi20"), "I-12 está ocupado pela RJ45 de O-11.", "a RJ45 cobre o slot de entrada à direita");
const cinco = slotsIniciais(H9, "H_20xRJ45", 5), entradas = migrarSlots(H9, Object.assign({}, cinco));
for (let i = 1; i <= 20; i++) { const r = colocar(H9, entradas.slots, "I-" + i, "h_2xhdmi20"); entradas.slots = r.slots; }
b.igual(Object.values(entradas.slots).filter(c => c === "h_2xhdmi20").length, 10, "com 5 RJ45 sobram 10 slots de entrada");
// projeto de antes (O-1 a O-5, I-1 a I-15)
b.igual(limpaSlots(H9, { "I-1": "h_2xhdmi20", "I-11": "h_4xhdmi", "I-13": "h_1x12gsdi", "O-1": "h_4xfiber_enh", "O-2": "h_4xfiber_enh" }),
  { "I-1": "h_2xhdmi20", "O-11": "h_4xfiber_enh", "I-12": "h_4xhdmi", "O-13": "h_4xfiber_enh", "I-16": "h_1x12gsdi" }, "slots antigos passam para os do painel traseiro");
b.igual(limpaSlots(H9, { "I-2": "h_4xhdmi", "I-11": "h_2xhdmi20", "O-1": "h_20xrj45" }), { "I-1": "h_2xhdmi20", "I-2": "h_4xhdmi", "O-11": "h_20xrj45" }, "entrada antiga em slot tomado vai para o primeiro livre");

// ---- H15 e H20: mesmas filas das fichas (V1.6.0 e V1.3.0) ----
const H15 = modeloPorId("h15");
const conta = (m, k) => layout(m).slots.filter(s => s.k === k).length;
b.igual([conta(H15, "in"), conta(H15, "out"), conta(H20, "in"), conta(H20, "out")], [30, 10, 40, 20], "H15 e H20: entradas e saídas como a ficha");
b.igual(layout(H15).grupos.map(g => g[1][0].id + ".." + g[1][g[1].length - 1].id), ["I-1..I-20", "O-21..MVR"], "H15: duas filas");
b.igual(layout(H20).grupos.map(g => g[1][0].id + ".." + g[1][g[1].length - 1].id), ["I-1..I-20", "O-21..I-40", "O-41..MVR"], "H20: três filas");
b.igual(motivo(H20, { "O-41": "h_20xrj45" }, "I-42", "h_2xhdmi20"), "I-42 está ocupado pela RJ45 de O-41.", "H20: a RJ45 cobre o slot à direita");
b.igual(limpaSlots(H15, { "I-1": "h_2xhdmi20", "I-21": "h_4xhdmi", "I-23": "h_1x12gsdi", "O-2": "h_4xfiber_enh" }),
  { "I-1": "h_2xhdmi20", "I-22": "h_4xhdmi", "O-23": "h_4xfiber_enh", "I-26": "h_1x12gsdi" }, "H15: slots antigos passam para os das filas");

// só entradas, sem saída para denunciar o formato antigo: nenhum cartão pode sumir
const soEntradas = {};
for (let i = 1; i <= 22; i++) soEntradas["I-" + i] = "h_4xhdmi";
b.igual(Object.keys(limpaSlots(H15, soEntradas)).length, 22, "H15: 22 entradas antigas continuam as 22");
b.igual(limpaSlots(H9, { "I-11": "h_4xhdmi" }), { "I-12": "h_4xhdmi" }, "H9: a 11ª entrada antiga vai para I-12");

// ---- o que a montagem dá ----
const arena = { "I-1": "h_2xhdmi20", "I-2": "h_4xhdmi", "I-3": "h_1x12gsdi", "O-11": "h_20xrj45", "O-13": "h_20xrj45", "O-15": "h_20xrj45", "O-17": "h_4xdvi_out" };
const d = derivar(H9, arena);
b.igual([d.cartao, d.cartoes, d.entradasUsadas, d.entradasMax, d.saidasUsadas, d.saidasMax], ["H_20xRJ45", 3, 6, 15, 4, 5], "H9: 3 cartões de 20 portas, 6 de 15 entradas (3 cartões + 3 tomados pelas RJ45), 4 de 5 saídas");
b.igual(d.conectores, { hdmi: 6, sdi: 1 }, "conectores: 2 HDMI 2.0 + 4 HDMI e 1 12G-SDI (o LOOP não conta)");
b.igual(d.portasEntrada.map(c => [c.nome, c.qtd, c.w, c.h, c.hz, c.maxW, c.maxH]),
  [["HDMI 2.0 · I-1", 2, 4096, 2160, 60, 8192, 8188], ["HDMI · I-2", 4, 2048, 1152, 60, 4096, 4096], ["12G-SDI · I-3", 1, 4096, 2160, 60, 4096, 2160]], "conectores no formato dos VX, com o slot no nome");
b.igual(d.consumo, 174.1, "consumo: soma dos cartões (9,6 + 9,3 + 12 + 3 × 40,1 + 22,9 W)");
b.igual(cartoesExtras(H9, arena), [{ nome: "Cartão de entrada 2xHDMI2.0", n: 1 }, { nome: "Cartão de entrada 4xHDMI", n: 1 }, { nome: "Cartão de entrada 1x12G SDI", n: 1 }, { nome: "Cartão de saída de vídeo 4xDVI", n: 1 }], "cartões para a lista de materiais (saída LED fica na descrição do processador)");
b.igual(textoMontagem(H9, arena), "2xHDMI2.0 (I-1) · 4xHDMI (I-2) · 1x12G SDI (I-3) · 3× 20xRJ45 (O-11, O-13, O-15) · 4xDVI (O-17)", "texto da montagem");
b.igual(textoMontagem(H20, slotsIniciais(H20, "H_20xRJ45", 20)), "20× 20xRJ45 (O-21 a O-59)", "texto encurta mais de 3 slots");
b.igual(derivar(H2, { "I-3": "h_2xrj45_1xhdmi13_preview", "O-5": "h_20xrj45" }).avisos,
  ["I-3 usado como preview: sobram 3 slots de entrada.", "RJ45 de 2 slots em O/5 ocupa o I/4: no máximo 3 cartões de entrada."], "avisos do H2 vindos do Montador");
const cheio = {}; for (let i = 1; i <= 10; i++) cheio["I-" + i] = "h_1xndi"; cheio["O-11"] = "h_20xrj45";
b.ok(derivar(H5, cheio).avisos.some(a => /acima dos 400 W que o H5 fornece/.test(a)), "H5 com 10 cartões NDI passa do consumo do chassi");

// ---- processador montado ----
const p = limpaProcessador({ id: "p1", modelo: "h9", cartao: "H_4xfiber", cartoes: 1, slots: arena, reserva: 2 });
b.igual([p.cartao, p.cartoes, Object.keys(p.slots).length], ["H_20xRJ45", 3, 7], "slots mandam: cartão e quantidade saem deles");
b.igual(limpaProcessador({ id: "p1", modelo: "h9", cartao: "H_4xfiber", cartoes: 2, slots: { "I-1": "h_2xhdmi20" } }), { id: "p1", nome: "", modelo: "h9", cartao: "H_4xfiber", cartoes: 2, reserva: 0 }, "slots sem saída LED saem: volta cartão × quantidade");
b.igual(limpaProcessador({ id: "p1", modelo: "h99", slots: { "S-1": "novo" } }).slots, { "S-1": "novo" }, "modelo de versão futura: slots guardados como vieram");
b.ok(!("slots" in limpaProcessador({ id: "p1", modelo: "vx600", slots: { "I-1": "h_2xhdmi20" } })), "VX não guarda slots");
const r = resolver(p);
b.igual([r.portas, r.uteis, r.capacidade, r.descricao], [60, 58, 39e6, "H9 com 3× H_20xRJ45"], "H9 montado: 60 portas, 2 de reserva, 39 milhões de px");
b.ok(r.cartoesEntrada && r.conectores.hdmi === 6, "conectores de entrada no processador resolvido");
b.igual(resolver({ id: "p2", modelo: "h9", cartao: "H_20xRJ45", cartoes: 2 }).conectores, null, "H9 sem montagem: entradas sem conferência, como antes");

// as entradas marcadas passam a ser conferidas contra os cartões
const marcadas = (lista) => resolver(Object.assign({}, p, { entradas: lista }));
const e7 = Array.from({ length: 7 }, (_, i) => ({ id: "e" + (i + 1), tipo: "hdmi" }));
b.igual(verificarEntradas(marcadas(e7)).map(x => x.texto), ["7 entradas HDMI marcadas; os cartões de entrada dão 6."], "7 HDMI marcadas com 6 nos cartões");
b.igual(verificarEntradas(marcadas([{ id: "e1", tipo: "dp" }])).map(x => x.texto), ["Sem entrada DisplayPort nos cartões de entrada, e uma está marcada."], "DisplayPort sem cartão");
// fluxo: o sinal 4K60 vai para o HDMI 2.0; um segundo 4K60 não cabe no 4xHDMI
const fx = fluxoDasEntradas(marcadas([{ id: "e1", tipo: "hdmi", w: 3840, h: 2160, hz: 60 }, { id: "e2", tipo: "hdmi", w: 3840, h: 2160, hz: 60 }, { id: "e3", tipo: "hdmi", w: 3840, h: 2160, hz: 60 }]), {});
b.igual([fx.porEntrada.e1.conector, fx.porEntrada.e2.conector], ["HDMI 2.0 · I-1", "HDMI 2.0 · I-1"], "dois 4K60 nos dois HDMI 2.0 do I-1");
b.ok(fx.problemas.some(x => /as entradas HDMI que levam esse sinal já estão ocupadas/.test(x.texto)), "terceiro 4K60: o 4xHDMI não leva");
// uso no palco: portas da montagem contra as Screens
const u = usoDosProcessadores([p], [{ nome: "Arena", processador: "p1", usadas: 59, min: 50, w: 6000, h: 2000 }]);
b.ok(u[0].problemas.some(x => /59 portas em uso, o processador tem 58 \(2 de reserva\)/.test(x.texto)), "Arena com 59 portas no H9 de 3 cartões e 2 de reserva");

b.fim();

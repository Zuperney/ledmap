// Painéis traseiros dos equipamentos (node testes/equip.mjs): as peças (conectores, chassi) e os painéis dos processadores
// batem com a ficha: portas de saída numeradas uma vez cada, os conectores de entrada na quantidade do catálogo, os slots
// e os cartões da série H; as portas e as entradas acendem pelo estado.
import { conector, chassi, tipoDaPeca, TAMANHO, ESTADOS, esc } from "../src/modules/equip-pecas.js";
import { painelVX, desenharPainel, estadoPorta, estadoDoProcessador, painelH, faceCartao, faceCartaoSVG, alturaFace, painelDoProcessador, painelDoModelo } from "../src/modules/equip-paineis.js";
import { CATALOGO, modeloPorId, resolver } from "../src/modules/processadores.js";
import { CARTOES_H } from "../src/modules/serie-h.js";
import { fluxoDasEntradas } from "../src/modules/fluxo.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Painéis dos equipamentos");
const limpo = s => typeof s === "string" && s.startsWith("<svg") && s.endsWith("</svg>") && !/NaN|undefined|null/.test(s);
const conta = (s, re) => (s.match(re) || []).length;

// ---- peças ----
Object.keys(TAMANHO).forEach(t => b.ok(limpo(chassi(conector(t, 10, 10), { x: 0, y: 0, w: 100, h: 60 })), "peça " + t + " desenha sem NaN"));
b.igual(["sfp+", "sfp28", "lc", "cvbs", "minidp", "xlr"].map(tipoDaPeca), ["sfp", "sfp", "sfp", "bnc", "dp", "outro"], "conectores do Montador viram peças (desconhecido = genérico)");
ESTADOS.forEach(e => b.ok(conector("rj45", 0, 0, { estado: e }).includes(e ? 'class="eq-c eq-' + e + '"' : 'class="eq-c"'), "estado " + (e || "neutro") + " marcado na classe"));
b.ok(conector("rj45", 0, 0, { estado: "livre" }).includes('opacity="0.32"'), "porta livre fica apagada");
b.ok(conector("hdmi", 0, 0, { estado: "ligado" }).includes('stroke="#ffffff"'), "entrada ligada ganha contorno branco");
b.igual(conector("rj45", 0, 0, { estado: "xyz" }).includes("eq-xyz"), false, "estado desconhecido vira neutro");
b.ok(conector("rj45", 0, 0, { titulo: '<b>"A&B"</b>' }).includes("<title>&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;</title>"), "dica com o texto escapado");
b.igual(esc("a<b"), "a&lt;b", "esc");

// ---- VX: cada painel bate com a ficha ----
CATALOGO.filter(m => m.grupo === "vx").forEach(m => {
  const d = painelVX(m), it = d.itens.filter(i => i.k === "c");
  const portas = it.filter(i => i.saida).map(i => i.saida).sort((a, c) => a - c);
  b.igual(portas, Array.from({ length: m.portas }, (_, i) => i + 1), m.modelo + ": portas de saída 1 a " + m.portas + ", uma vez cada");
  m.portasEntrada.forEach(c => {
    if (c.tipo === "usb") return; // USB de mídia: no VX400 Pro fica na frente (U-DISK); nos gerados a ficha não diz onde
    b.igual(it.filter(i => i.ent === c.nome).length, c.qtd, m.modelo + ": " + c.qtd + "× " + c.nome + " no painel");
  });
  b.ok(it.every(i => !i.ent || m.portasEntrada.some(c => c.nome === i.ent)), m.modelo + ": todo conector de entrada do painel é um da ficha");
  b.ok(limpo(desenharPainel(d, null, m.modelo)), m.modelo + ": SVG sem NaN");
});
b.igual(CATALOGO.filter(m => m.grupo === "vx").map(m => [m.id, painelVX(m).foto]), [["vx400pro", true], ["vx600pro", false], ["vx600", false], ["vx1000", false], ["vx2000pro", true]], "VX400 Pro e VX2000 Pro da foto; os outros gerados da ficha");
const v2 = painelVX(modeloPorId("vx2000pro")).itens.filter(i => i.k === "c");
b.igual(v2.filter(i => i.tipo === "sfp").map(i => i.opt), [1, 3, 2, 4], "VX2000 Pro: 4 OPT (OPT 3 e 4 com a marca laranja)");
b.igual(v2.filter(i => i.laranja).map(i => i.opt), [3, 4], "VX2000 Pro: laranja nas OPT de cópia");
b.igual(v2.filter(i => i.loop).length, 2, "VX2000 Pro: loops do Genlock e do 12G-SDI");
const v4 = painelVX(modeloPorId("vx400pro")).itens.filter(i => i.k === "c");
b.igual(v4.filter(i => i.tipo === "hdmi").length, 5, "VX400 Pro: HDMI 2.0 + loop, 2× HDMI 1.3 e o MONITOR");
b.igual(v4.filter(i => i.tipo === "sfp").length, 2, "VX400 Pro: OPT 1 e OPT 2");

// ---- estado das portas ----
const pt = { usadas: 6, backup: 2, reserva: 2, total: 10 };
b.igual([1, 4, 5, 6, 7, 8, 9, 10].map(n => estadoPorta(pt, n)), ["uso", "uso", "backup", "backup", "livre", "livre", "reserva", "reserva"], "uso, backup, livre e reserva no fim");
b.igual([1, 9].map(n => estadoPorta({ usadas: 0, backup: 0, reserva: 2, total: 10 }, n)), ["", "reserva"], "sem uso: só a reserva se marca");
b.igual(estadoPorta(null, 1), "", "sem estado: neutro");
const sv = desenharPainel(painelVX(modeloPorId("vx2000pro")), { portas: { usadas: 12, backup: 2, reserva: 2, total: 20 } });
b.igual([conta(sv, /"eq-c eq-uso"/g), conta(sv, /"eq-c eq-backup"/g), conta(sv, /"eq-c eq-livre"/g), conta(sv, /"eq-c eq-reserva"/g)], [10, 2, 6, 2], "VX2000 Pro: 10 em uso, 2 de backup, 6 livres, 2 de reserva");
b.ok(sv.includes("<title>Porta 11 · backup</title>"), "dica da porta diz o estado");

// ---- entradas: cada uma acende o conector que o fluxo escolheu ----
const ent = (id, tipo, w, h, rotulo) => ({ id, tipo, rotulo, origem: "sala", papel: "", w, h, hz: 60 });
const r = resolver({ id: "p1", modelo: "vx2000pro", entradas: [ent("e1", "hdmi", 3840, 2160, "PGM"), ent("e2", "hdmi", 1920, 1080, "Load-in"), ent("e3", "sdi", 1920, 1080, "Câmera")] });
const est = estadoDoProcessador(r, { usadas: 4, backup: 0 }, fluxoDasEntradas(r, {}));
b.igual(est.entradas.map(e => e.conector), ["HDMI 2.0", "HDMI 2.0", "12G-SDI"], "entradas nos conectores do fluxo (HDMI de mais banda primeiro)");
b.igual(est.portas, { usadas: 4, backup: 0, reserva: 0, total: 20 }, "portas do estado: uso da Screen, reserva e total do processador");
const se = painelDoProcessador(r, est).svg;
b.igual(conta(se, /"eq-c eq-ligado"/g), 3, "três entradas acesas");
b.ok(se.includes("<title>HDMI 2.0: PGM</title>") && se.includes("<title>12G-SDI: Câmera</title>"), "dica da entrada diz o nome da fonte");
b.igual(estadoDoProcessador(null), {}, "sem processador: sem estado");
b.igual(painelDoModelo(null), null, "sem modelo: sem painel");
b.igual(painelDoProcessador(resolver({ id: "p1", modelo: "vx400pro" })).tipo, "foto", "VX400 Pro: desenho da foto");

// ---- série H ----
CARTOES_H.forEach(d => {
  const s = faceCartaoSVG(d);
  b.ok(limpo(s) && s.includes('viewBox="0 0 260 ' + alturaFace(d) + '"'), d.n + ": frente do cartão sem NaN");
});
const f20 = faceCartao(CARTOES_H.find(d => d.id === "h_20xrj45")), f16 = faceCartao(CARTOES_H.find(d => d.id === "h_16xrj45_2xfiber"));
b.igual([conta(f20, /<path d="M6,5h20v13h-5v4h-10v-4h-5z"/g), conta(f16, /<path d="M6,5h20v13h-5v4h-10v-4h-5z"/g)], [20, 16], "frentes: 20 e 16 RJ45");
const H2 = modeloPorId("h2"), sl2 = { "I-1": "h_2xhdmi20", "O-5": "h_20xrj45", "O-6": "h_20xrj45" };
const ph = painelH(H2, sl2, { portas: { usadas: 23, backup: 3, reserva: 0, total: 40 }, entradas: [{ conector: "HDMI 2.0 · I-1", titulo: "PGM" }] });
b.ok(limpo(ph), "H2: SVG sem NaN");
b.igual([conta(ph, /<title>Porta \d+/g), conta(ph, /"eq-c eq-uso"/g), conta(ph, /"eq-c eq-backup"/g), conta(ph, /"eq-c eq-livre"/g)], [40, 20, 3, 17], "H2 com 2× 20xRJ45: 40 portas, 20 em uso, 3 de backup (no segundo cartão), 17 livres");
b.ok(ph.includes("<title>Porta 40 · livre</title>"), "portas numeradas pela ordem dos cartões");
b.igual(conta(ph, /"eq-c eq-ligado"/g), 1, "H2: a entrada acende o HDMI 2.0 do I-1");
b.ok(!ph.includes(">I/4<") && !ph.includes(">ext.<"), "H2: I/4 e a extensão cobertos pelas RJ45 de 2 slots");
const H9 = modeloPorId("h9"), p9 = painelH(H9, { "I-1": "h_1x12gsdi", "O-11": "h_4xfiber_enh", "O-13": "h_4xfiber_enh" }, { portas: { usadas: 20, backup: 0, reserva: 0, total: 64 } });
b.ok(limpo(p9) && conta(p9, /rotate\(90\)/g) === 3 && p9.includes(">I-20<") && p9.includes(">MVR<"), "H9: cartões em pé, com todos os slots do painel traseiro");
b.ok(p9.includes("<title>OPT 3 · portas 17–24 · em uso</title>") && p9.includes("<title>OPT 4 · portas 25–32 · livre</title>"), "4xFiber: cada OPT vale 8 portas");
b.ok(limpo(painelH(modeloPorId("h20"), {})), "H20 vazio desenha");
b.igual(painelH(modeloPorId("vx1000"), {}), "", "VX não tem painel de chassi H");
b.igual(painelDoProcessador(resolver({ id: "p1", modelo: "h2", slots: sl2 })).tipo, "h", "processador H: chassi");

b.fim();

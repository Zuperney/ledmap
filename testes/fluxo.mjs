// Verificar o fluxo (node testes/fluxo.mjs): resolução da fonte × conector de entrada (números das fichas dos VX),
// adaptador entre a saída da fonte e a entrada, Hz da fonte × tela e genlock com mais de um processador.
import { bandaConector, cabeNoConector, compatSaida, fluxoDasEntradas, verificarGenlock, sinalTxt } from "../src/modules/fluxo.js";
import { CATALOGO, modeloPorId, resolver, usoDosProcessadores } from "../src/modules/processadores.js";
import { limpaEntrada } from "../src/modules/entradas.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Fluxo de sinal");

// ---- dados das fichas ----
CATALOGO.filter(m => m.grupo === "vx").forEach(m => {
  m.portasEntrada.filter(c => c.exemplos).forEach(c => {
    b.ok(c.exemplos.some(x => x[0] === c.w && x[1] === c.h && x[2] === c.hz), m.modelo + " " + c.nome + ": a resolução padrão está nos exemplos");
    b.ok(c.exemplos.every(x => x[0] <= c.maxW && x[1] <= c.maxH), m.modelo + " " + c.nome + ": exemplos dentro da largura e altura máximas");
  });
});
b.igual(modeloPorId("vx2000pro").conectores, { dp: 1, hdmi: 6, sdi: 1, opt: 2 }, "VX2000 Pro: conectores somados dos conectores de entrada");
const hdmi20 = modeloPorId("vx2000pro").portasEntrada[1], hdmi13 = modeloPorId("vx2000pro").portasEntrada[2];
b.igual(bandaConector(hdmi20), 4096 * 2160 * 60, "HDMI 2.0: banda de 4096×2160@60");
b.igual(bandaConector(hdmi13), 2048 * 1080 * 60, "HDMI 1.3: banda do exemplo personalizado 2048×1080@60");
b.igual(bandaConector({ nome: "OPT" }), null, "sem número na ficha: sem banda");

// ---- cabe no conector ----
b.ok(cabeNoConector(hdmi20, { w: 3840, h: 2160, hz: 60 }).cabe, "4K60 cabe no HDMI 2.0");
b.igual(cabeNoConector(hdmi13, { w: 3840, h: 2160, hz: 60 }).motivo, "largura de 3840 px passa de 2048", "4K no HDMI 1.3: largura");
b.igual(cabeNoConector(hdmi13, { w: 2048, h: 2048, hz: 60 }).motivo, "banda acima do conector", "2048×2048@60 no HDMI 1.3: banda");
b.ok(cabeNoConector(hdmi13, { w: 1920, h: 1080, hz: 50 }).cabe, "1080p50 no HDMI 1.3");
b.igual(cabeNoConector(hdmi13, { w: 1920, h: 1080, hz: 144 }).motivo, "banda acima do conector", "1080p144 no HDMI 1.3 do VX2000 Pro: banda");
b.igual(cabeNoConector(hdmi20, { w: 1920, h: 1080, hz: 65 }).motivo, "65 Hz não está nas taxas aceitas", "taxa fora da lista da ficha");
b.ok(cabeNoConector(hdmi20, { w: 0, h: 0 }).cabe, "sem resolução na entrada: nada a conferir");
const vx1000hdmi = modeloPorId("vx1000").portasEntrada[0];
b.ok(cabeNoConector(vx1000hdmi, { w: 3840, h: 2160, hz: 30 }).cabe && !cabeNoConector(vx1000hdmi, { w: 3840, h: 2160, hz: 60 }).cabe, "VX1000 HDMI 1.4: 4K30 sim, 4K60 não");

// ---- adaptador ----
b.igual(compatSaida("", "hdmi").nivel, null, "mesma saída: nada");
b.ok(compatSaida("dvi", "hdmi").nivel === null && /passivo/.test(compatSaida("dvi", "hdmi").nota), "DVI → HDMI: passivo, sem problema");
b.igual(compatSaida("dp", "hdmi").nivel, "alerta", "DisplayPort → HDMI passivo: alerta (DP++)");
b.igual(compatSaida("sdi", "hdmi").nivel, "erro", "SDI → HDMI sem conversor: erro");
b.ok(compatSaida("sdi", "hdmi", true).nivel === null && /conversor ativo/.test(compatSaida("sdi", "hdmi", true).nota), "SDI → HDMI com conversor ativo: certo");
b.igual(compatSaida("hdmi", "dp").nivel, "erro", "HDMI → DisplayPort: conversor ativo");

// ---- limpeza dos campos novos da entrada ----
b.igual(limpaEntrada({ id: "e1", tipo: "hdmi", w: "3840", h: 2160, hz: "59.94", saida: "hdmi", ativo: "sim" }), { id: "e1", tipo: "hdmi", rotulo: "", origem: "sala", papel: "", w: 3840, h: 2160, hz: 59.94 }, "sinal da fonte guardado; saída igual e ativo inválido saem");
b.igual(limpaEntrada({ id: "e1", tipo: "hdmi", w: 1920, saida: "sdi", ativo: true }), { id: "e1", tipo: "hdmi", rotulo: "", origem: "sala", papel: "", saida: "sdi", ativo: true }, "resolução pela metade não entra");

// ---- distribuição pelos conectores ----
const ent = (id, tipo, w, h, hz, extra) => Object.assign({ id, tipo, rotulo: "", origem: "sala", papel: "", w, h, hz }, extra || {});
let r = resolver({ id: "p1", modelo: "vx2000pro", entradas: [ent("e1", "hdmi", 1920, 1080, 60), ent("e2", "hdmi", 3840, 2160, 60), ent("e3", "hdmi", 3840, 2160, 60)] });
let f = fluxoDasEntradas(r, { hzTelas: [60] });
b.igual([f.porEntrada.e1.conector, f.porEntrada.e2.conector, f.porEntrada.e3.conector], ["HDMI 1.3", "HDMI 2.0", "HDMI 2.0"], "os dois 4K vão para os HDMI 2.0 e o 1080p para o HDMI 1.3");
b.igual(f.problemas, [], "VX2000 Pro com dois 4K60 e um 1080p60: tudo certo");
r = resolver({ id: "p1", modelo: "vx2000pro", entradas: [ent("e1", "hdmi", 3840, 2160, 60), ent("e2", "hdmi", 3840, 2160, 60), ent("e3", "hdmi", 3840, 2160, 60, { rotulo: "Câmera" })] });
f = fluxoDasEntradas(r, { hzTelas: [60] });
b.igual(f.problemas.length, 1, "três 4K60: um sobra");
b.ok(/^Câmera \(3840×2160@60 Hz\): as entradas HDMI que levam esse sinal já estão ocupadas; sobrou HDMI 1\.3/.test(f.problemas[0].texto), "o texto diz o que sobrou");
r = resolver({ id: "p1", modelo: "vx600", entradas: [ent("e1", "hdmi", 3840, 2160, 60, { rotulo: "PGM" })] });
f = fluxoDasEntradas(r, {});
b.ok(/^PGM \(3840×2160@60 Hz\) não cabe em nenhuma entrada HDMI do VX600: banda acima do conector na HDMI 1\.3 \(até 1920×1200@60 Hz; largura até 3840, altura até 3840\)\./.test(f.problemas[0].texto), "4K60 no VX600: não cabe, com o limite da ficha");
r = resolver({ id: "p1", modelo: "vx1000", entradas: [ent("e1", "sdi", 1920, 1080, 60), ent("e2", "sdi", 1920, 1080, 60)] });
b.igual(fluxoDasEntradas(r, {}).problemas, [], "mais entradas que conectores: quem aponta é a contagem, não o fluxo");
r = resolver({ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 1, entradas: [ent("e1", "hdmi", 7680, 4320, 60)] });
b.igual(fluxoDasEntradas(r, {}).problemas, [], "série H: cartões de entrada variam, sem conferência de resolução");

// ---- Hz da fonte × tela ----
r = resolver({ id: "p1", modelo: "vx1000", entradas: [ent("e1", "hdmi", 1920, 1080, 50, { rotulo: "PGM" }), ent("e2", "hdmi", 1920, 1080, 59.94, { rotulo: "Load-in" })] });
f = fluxoDasEntradas(r, { hzTelas: [60, 60] });
b.igual(f.problemas.map(p => p.nivel), ["alerta", "alerta"], "50 Hz e 59,94 Hz numa tela de 60 Hz: alertas");
b.ok(/PGM a 50 Hz e a tela a 60 Hz: o processador converte/.test(f.problemas[0].texto), "taxa bem diferente: conversão");
b.ok(/Load-in a 59,94 Hz e a tela a 60 Hz: um quadro repetido ou perdido a cada 17 s/.test(f.problemas[1].texto), "59,94 × 60: um quadro a cada 17 s");
b.igual(fluxoDasEntradas(r, { hzTelas: [50] }).problemas.length, 1, "tela a 50 Hz: só o Load-in");

// ---- adaptador no fluxo ----
r = resolver({ id: "p1", modelo: "vx1000", entradas: [ent("e1", "hdmi", 1920, 1080, 60, { rotulo: "Câmera", saida: "sdi" }), ent("e2", "dvi", 1920, 1080, 60, { saida: "hdmi" })] });
f = fluxoDasEntradas(r, { hzTelas: [60] });
b.igual(f.problemas.map(p => p.texto), ["Câmera: SDI para HDMI precisa de conversor ativo (marque na entrada quando houver)."], "SDI na entrada HDMI sem conversor");
b.ok(/passivo HDMI → DVI/.test(f.porEntrada.e2.adaptador), "HDMI → DVI: nota de adaptador passivo");

// ---- genlock ----
b.igual(verificarGenlock(1, false), [], "um processador: sem genlock tudo bem");
b.igual(verificarGenlock(2, true), [], "dois com genlock: certo");
b.ok(verificarGenlock(3, false)[0].nivel === "alerta" && /^3 processadores no palco sem genlock/.test(verificarGenlock(3, false)[0].texto), "três sem genlock: alerta");

// ---- pelo uso dos processadores ----
const u = usoDosProcessadores([{ id: "p1", nome: "Igloo", modelo: "vx600", entradas: [ent("e1", "hdmi", 3840, 2160, 60)] }], [{ nome: "Igloo", processador: "p1", usadas: 2, min: 2, w: 1000, h: 1000, hz: 60 }]);
b.igual(u[0].problemas.length, 1, "o fluxo entra nos problemas do processador");
b.igual(sinalTxt({ w: 1920, h: 1080, hz: 59.94 }), "1920×1080@59,94 Hz", "texto do sinal");

b.fim();

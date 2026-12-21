// Entradas e fontes (node testes/entradas.mjs): a lista de entradas do processador, os conectores da ficha dos VX e a
// regra do palco com VJ (programa, load-in e preview), também pelo uso dos processadores.
import { TIPOS, ORIGENS, limpaEntrada, limpaEntradas, proximoIdEntrada, nomeEntrada, contarPorTipo, verificarEntradas } from "../src/modules/entradas.js";
import { CATALOGO, limpaProcessador, resolver, usoDosProcessadores } from "../src/modules/processadores.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Entradas");

// ---- conectores do catálogo: batem com as linhas "N× tipo" de cada ficha ----
const TIPO_DA_LINHA = [[/HDMI/, "hdmi"], [/\bDP\b/, "dp"], [/DVI/, "dvi"], [/SDI/, "sdi"], [/USB/, "usb"]];
CATALOGO.filter(m => m.grupo === "vx").forEach(m => {
  const soma = {};
  m.entradas.forEach(l => {
    const opt = /^OPT 1 e 2/.test(l) ? 2 : /^OPT 1/.test(l) ? 1 : 0;
    if (opt) { soma.opt = (soma.opt || 0) + opt; return; }
    const q = Number((l.match(/^(\d+)×/) || [])[1]), t = TIPO_DA_LINHA.find(x => x[0].test(l));
    if (q && t) soma[t[1]] = (soma[t[1]] || 0) + q;
  });
  b.igual(m.conectores, soma, m.modelo + ": conectores = soma das linhas da ficha");
});
b.ok(CATALOGO.filter(m => m.grupo === "h").every(m => !m.conectores), "série H: sem conectores fixos (cartões de entrada variam)");
b.igual(ORIGENS.map(o => o.id), ["sala", "house", "palco", "um"], "origens: sala de vídeo, house, palco e UM");

// ---- limpeza ----
b.igual(limpaEntrada({ id: "e1" }), { id: "e1", tipo: "hdmi", rotulo: "", origem: "sala", papel: "" }, "entrada mínima: HDMI da sala de vídeo");
b.igual(limpaEntrada({ id: "e2", tipo: "sdi", rotulo: "  Câmera IMAG ", origem: "um", papel: "outro" }), { id: "e2", tipo: "sdi", rotulo: "Câmera IMAG", origem: "um", papel: "" }, "papel desconhecido vira Outra");
b.igual(limpaEntrada({ id: "x1" }), null, "id fora do padrão e<n> não entra");
b.igual(limpaEntradas([{ id: "e1" }, { id: "e1", tipo: "sdi" }, null]).length, 1, "sem id repetido");
b.igual(limpaEntradas(Array.from({ length: 40 }, (_, i) => ({ id: "e" + (i + 1) }))).length, 32, "no máximo 32 entradas");
b.igual(proximoIdEntrada([{ id: "e1" }, { id: "e7" }]), "e8", "próximo id");
b.igual([nomeEntrada({ id: "e3", rotulo: "PGM", papel: "programa" }), nomeEntrada({ id: "e3", rotulo: "", papel: "loadin" }), nomeEntrada({ id: "e3", rotulo: "", papel: "" })], ["PGM", "Load-in", "Entrada 3"], "nome: rótulo, papel ou número");
b.igual(contarPorTipo([{ tipo: "hdmi" }, { tipo: "hdmi" }, { tipo: "sdi" }]), { hdmi: 2, sdi: 1 }, "conta por tipo");

// ---- no processador ----
const vj = [{ id: "e1", rotulo: "Programa", papel: "programa" }, { id: "e2", rotulo: "Load-in", papel: "loadin" }];
b.igual(limpaProcessador({ id: "p1", modelo: "vx1000" }), { id: "p1", nome: "", modelo: "vx1000", reserva: 0 }, "sem entradas: o processador fica como antes");
b.igual(limpaProcessador({ id: "p1", modelo: "vx1000", entradas: vj, preview: "e2" }).preview, "e2", "preview aponta uma entrada");
b.igual(limpaProcessador({ id: "p1", modelo: "vx1000", entradas: vj, preview: "e9" }).preview, undefined, "preview de entrada que não existe sai");
b.igual(limpaProcessador({ id: "p1", modelo: "vx1000", entradas: [], preview: "e1" }).preview, undefined, "sem entradas não há preview");
const r = resolver({ id: "p1", modelo: "vx1000", entradas: vj, preview: "e2" });
b.igual([r.entradas.length, r.preview, r.conectores.sdi], [2, "e2", 1], "resolver traz entradas, preview e conectores da ficha");

// ---- conferência ----
b.igual(verificarEntradas(r, { vj: true }), [], "VX1000 com programa, load-in e preview: tudo certo");
b.igual(verificarEntradas(r, {}), [], "sem VJ não pede nada");
let p = verificarEntradas(resolver({ id: "p1", modelo: "vx1000", entradas: [{ id: "e1", tipo: "sdi" }, { id: "e2", tipo: "sdi" }, { id: "e3", tipo: "dp" }] }), {});
b.igual(p.map(x => x.texto), ["Sem entrada DisplayPort na ficha, e uma está marcada.", "2 entradas SDI marcadas; a ficha dá 1."], "passa dos conectores da ficha");
p = verificarEntradas(resolver({ id: "p1", modelo: "vx2000pro", entradas: [{ id: "e1", tipo: "dp" }] }), {});
b.igual(p, [], "VX2000 Pro tem DisplayPort");
p = verificarEntradas(resolver({ id: "p1", modelo: "h9", entradas: Array.from({ length: 9 }, (_, i) => ({ id: "e" + (i + 1), tipo: "sdi" })) }), {});
b.igual(p, [], "série H: sem limite de conectores (depende dos cartões)");
p = verificarEntradas(resolver({ id: "p1", modelo: "vx1000", entradas: [{ id: "e1", papel: "programa" }] }), { vj: true });
b.ok(p.length === 1 && /pelo menos duas entradas .* só há uma/.test(p[0].texto), "VJ com uma entrada: erro");
p = verificarEntradas(resolver({ id: "p1", modelo: "vx1000" }), { vj: true });
b.ok(/nenhuma está marcada/.test(p[0].texto), "VJ sem entradas: erro");
p = verificarEntradas(resolver({ id: "p1", modelo: "vx1000", entradas: [{ id: "e1" }, { id: "e2" }] }), { vj: true });
b.igual(p.map(x => x.texto), ["Palco com VJ: faltam a entrada de programa, a entrada de load-in e o preview."], "VJ com duas entradas sem papel nem preview");
p = verificarEntradas(resolver({ id: "p1", modelo: "vx1000", entradas: vj }), { vj: true });
b.igual(p.map(x => x.texto), ["Palco com VJ: falta o preview."], "VJ sem preview");

// ---- pelo uso dos processadores (vai para o painel Sinal, a checagem e o Caderno) ----
const insts = [{ id: "p1", nome: "Igloo", modelo: "vx2000pro", entradas: vj, preview: "e2" }, { id: "p2", nome: "Arena", modelo: "h9", cartao: "H_20xRJ45", cartoes: 1 }];
const telas = [{ nome: "Igloo", processador: "p1", usadas: 7, min: 5, w: 2016, h: 1848 }, { nome: "Arena", processador: "p2", usadas: 15, min: 15, w: 3000, h: 2000 }];
let u = usoDosProcessadores(insts, telas, { vj: true });
b.igual(u.map(x => x.problemas.length), [0, 1], "palco com VJ: o processador sem entradas ganha o erro");
u = usoDosProcessadores(insts, telas);
b.igual(u.map(x => x.problemas.length), [0, 0], "sem VJ: nada");
b.ok(TIPOS.length === 10, "dez tipos de entrada (HDBaseT, VGA e CVBS dos cartões da série H)");

b.fim();

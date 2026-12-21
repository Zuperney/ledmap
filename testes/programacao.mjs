// Programação do evento, F7 (node testes/programacao.mjs): ler a grade, viradas de palco, fontes e operadores por horário.
import { hora, lerGrade, limpaProgramacao, linhaDoTempo, viradas, conflitos, porHorario, palcosDaGrade, fmtHora } from "../src/modules/programacao.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Programação");

b.igual(["11:00", "9h", "11h30", "11.30", "24:00", " 7:05 "].map(hora), ["11:00", "09:00", "11:30", "11:30", "00:00", "07:05"], "horários aceitos");
b.igual(["25:00", "11:7", "11:60", "", "meio-dia", "24:30"].map(hora), [null, null, null, null, null, null], "horários recusados");

// trecho da grade do Prime Rock, no formato do app de grade ({ s, a, b, n, t, li, o })
const grade = [
  { s: "Arena", a: "11:00", b: "12:00", n: "DJ", t: "dj", li: "10:30–10:45" },
  { s: "Igloo", a: "11:00", b: "12:00", n: "DJ", t: "dj" },
  { s: "Igloo", a: "12:00", b: "12:50", n: "Banda de abertura", t: "show", li: "10:00–11:00" },
  { s: "Arena", a: "13:00", b: "14:00", n: "Biquini", t: "show", li: "09:00–10:00" },
  { s: "Arena", a: "14:00", b: "14:10", n: "DJ", t: "dj" },
  { s: "Igloo", a: "14:10", b: "15:10", n: "Supla", t: "show", o: "Load-in no dia anterior" },
  { s: "Arena", a: "15:20", b: "16:20", n: "Samuel Rosa", t: "show" },
  { s: "Igloo", a: "23:30", b: "00:30", n: "Ira!", t: "show" }
];
const lido = lerGrade(JSON.stringify(grade));
b.igual([lido.itens.length, lido.avisos], [8, []], "JSON do app de grade: os 8 blocos, sem aviso");
b.igual(lido.itens[0], { palco: "Arena", inicio: "11:00", fim: "12:00", tipo: "dj", atracao: "DJ", loadin: "10:30–10:45", obs: "" }, "campos curtos viram os do projeto");
b.igual(lido.itens[5].obs, "Load-in no dia anterior", "observação");
b.igual(lerGrade(JSON.stringify({ programacao: [{ palco: "Arena", inicio: "20:00", fim: "21:00", tipo: "show", atracao: "Paralamas" }] })).itens.map(x => x.atracao), ["Paralamas"], "formato do projeto, dentro de { programacao }");

const vs = viradas(lido.itens);
b.igual(vs.map(v => [v.palco, v.inicio, v.fim, v.min, v.proxima]), [
  ["Arena", "12:00", "13:00", 60, "Biquini"],
  ["Arena", "14:10", "15:20", 70, "Samuel Rosa"],
  ["Igloo", "12:50", "14:10", 80, "Supla"],
  ["Igloo", "15:10", "23:30", 500, "Ira!"]
], "virada: do fim de um bloco ao início do próximo no mesmo palco");
const ira = linhaDoTempo(lido.itens).find(x => x.atracao === "Ira!");
b.igual([ira.sm, ira.em, fmtHora(ira.em)], [1410, 1470, "00:30"], "passa da meia-noite: 23:30 a 00:30");
const madrugada = linhaDoTempo([{ palco: "A", inicio: "23:00", fim: "00:20" }, { palco: "A", inicio: "00:40", fim: "01:30" }]);
b.igual(madrugada.map(x => [x.sm, x.em]), [[1380, 1460], [1480, 1530]], "o que começa antes das 06:00 é da madrugada seguinte");
b.igual(viradas(madrugada.map(({ sm, em, ...x }) => x)).map(v => [v.inicio, v.fim, v.min]), [["00:20", "00:40", 20]], "virada depois da meia-noite");
b.igual(palcosDaGrade(lido.itens), ["Arena", "Igloo"], "palcos na ordem em que aparecem");

// CSV: separador ;, acentos no cabeçalho, aspas, coluna Horário única, linha de virada e linha inválida
const csv = "﻿Palco;Horário;Tipo;Atração;Observação\nArena;20:00–21:00;Show;Paralamas do Sucesso;\"Som; luz\"\nArena;21:00 - 21:10;DJ;;\nArena;21:10–22:20;Virada;;\nIgloo;xx;Show;Erro;\n";
const lc = lerGrade(csv);
b.igual(lc.itens.map(x => [x.palco, x.inicio, x.fim, x.tipo, x.atracao, x.obs]), [["Arena", "20:00", "21:00", "show", "Paralamas do Sucesso", "Som; luz"], ["Arena", "21:00", "21:10", "dj", "DJ", ""]], "CSV com ; e coluna Horário");
b.igual(lc.avisos, ["1 linha de virada ignorada: o app calcula as viradas pelos horários.", "1 linha sem palco, horário válido ou repetida ficou de fora."], "avisos do CSV");
b.igual(lerGrade("Palco,Inicio,Fim,Atracao\nArena,13:00,14:00,Biquini").itens.map(x => x.atracao), ["Biquini"], "CSV com vírgula");
b.ok(/cabeçalho/.test(lerGrade("a;b\n1;2").avisos[0]), "CSV sem cabeçalho de grade: recusa e diz por quê");
b.ok(/não abriu/.test(lerGrade("{ quebrado").avisos[0]), "JSON quebrado: diz o erro");
b.igual(limpaProgramacao([grade[0], grade[0]].map(x => ({ palco: x.s, inicio: x.a, fim: x.b, tipo: x.t, atracao: x.n }))).length, 1, "bloco repetido entra uma vez");
b.igual(conflitos([{ palco: "A", inicio: "20:00", fim: "21:00", atracao: "X" }, { palco: "a", inicio: "20:30", fim: "21:30", atracao: "Y" }]).map(c => [c.a, c.b, c.inicio]), [["X", "Y", "20:30"]], "dois blocos ao mesmo tempo no mesmo palco");

// fontes e operadores por horário: Arena no projeto com VJ e entradas; Igloo fora do projeto
const ph = porHorario(lido.itens, { arena: { vj: true, sistema: true, programa: ["HDMI 1"], loadin: ["HDMI 2"] } });
b.igual(ph.faixas.slice(0, 4).map(f => [f.inicio, f.fim, f.celulas.map(c => c.estado), f.operadores]), [
  ["11:00", "12:00", ["dj", "dj"], 2],
  ["12:00", "12:50", ["virada", "show"], 2],
  ["12:50", "13:00", ["virada", "virada"], 2],
  ["13:00", "14:00", ["show", "virada"], 2]
], "faixas de horário com o estado de cada palco; o Igloo (fora do projeto) não conta operador");
const f2 = ph.faixas[1].celulas[0];
b.igual([f2.atracao, f2.fontes, f2.operadores], ["Biquini", ["HDMI 2"], ["VJ (load-in)", "sistema"]], "na virada: load-in da próxima atração");
b.igual([ph.faixas[3].celulas[0].fontes, ph.faixas[3].celulas[1].noProjeto], [["HDMI 1"], true], "no show: entrada de programa; palco fora do projeto marcado");
b.igual(porHorario(lido.itens, { arena: { vj: true, sistema: true, programa: [], loadin: [] } }).faixas[0].celulas[0].faltaFonte, true, "palco com VJ sem entrada de programa: falta fonte");
const dois = porHorario(lido.itens, { arena: { vj: true, sistema: true, programa: ["A"], loadin: ["B"] }, igloo: { vj: false, sistema: true, programa: [], loadin: [] } });
b.igual([dois.pico.n, dois.pico.inicio, dois.pico.fim, dois.pico.continuo, dois.pico.ate], [3, "11:00", "12:00", true, "16:20"], "pico de operadores ao mesmo tempo: começa às 11:00 e vai sem parar até 16:20");
b.igual(porHorario([{ palco: "A", inicio: "10:00", fim: "11:00" }, { palco: "A", inicio: "12:00", fim: "13:00" }, { palco: "B", inicio: "10:30", fim: "10:40" }, { palco: "C", inicio: "12:30", fim: "12:40" }], { a: { sistema: true }, b: { sistema: true }, c: { sistema: true } }).pico.continuo, false, "pico em dois trechos separados: não é contínuo");

b.fim();

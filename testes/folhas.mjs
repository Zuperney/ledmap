// PDF por folhas e público (node testes/folhas.mjs): seleção de folhas, papel, escala da planta e checklist.
import { FOLHAS, PUBLICOS, limpaPdfCfg, aplicarPublico, ligarFolha, moverFolha, folhasLigadas, areaUtil, medidaNaFolha, escalaDaPlanta, checklistEnergizar } from "../src/modules/folhas.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Folhas do PDF");

const c0 = limpaPdfCfg(null);
b.igual([c0.publico, c0.papel, c0.orient, c0.escala, folhasLigadas(c0).length], ["tudo", "A4", "paisagem", 0, FOLHAS.length], "padrão: tudo, A4 deitado (o modelo do caderno), escala automática");
b.igual(PUBLICOS.map(p => p.nome), ["Geral", "Estrutural", "Energia", "Vídeo", "Estoque", "Montagem"], "as seis versões do caderno");
b.igual(limpaPdfCfg({ publico: "equipe" }).publico, "montagem", "a antiga Equipe de montagem vira Montagem");
b.igual(folhasLigadas(limpaPdfCfg({ publico: "estoque" })), PUBLICOS.find(p => p.id === "estoque").folhas, "só o público, sem lista: as folhas dele");
b.igual(folhasLigadas(limpaPdfCfg({ publico: "montagem", folhas: [{ id: "capa", on: true }] })), PUBLICOS.find(p => p.id === "montagem").folhas, "seleção pronta gravada antes de uma folha nova: segue a lista atual do público");
const eq = aplicarPublico(c0, "montagem");
b.igual(folhasLigadas(eq), PUBLICOS.find(p => p.id === "montagem").folhas, "montagem: as folhas da seleção, na ordem dela");
b.igual([eq.publico, eq.folhas.length, eq.folhas[eq.folhas.length - 1].on], ["montagem", FOLHAS.length, false], "as outras folhas ficam no fim, desligadas");
b.igual(folhasLigadas(aplicarPublico(c0, "estrutural")).indexOf("cabos"), -1, "estrutural não recebe a lista de cabos");
const mv = moverFolha(eq, "planta", -1);
b.igual([folhasLigadas(mv).slice(0, 3), mv.publico], [["capa", "planta", "checagem"], ""], "mover sobe a folha e a seleção deixa de ser a pronta");
b.igual(folhasLigadas(moverFolha(eq, "capa", -1)).slice(0, 2), ["capa", "checagem"], "a primeira não sobe mais");
b.igual(folhasLigadas(ligarFolha(eq, "verso", false)).indexOf("verso"), -1, "desligar tira a folha");
// configuração gravada antes de uma folha nova existir: a nova entra no fim, desligada
const velha = limpaPdfCfg({ folhas: [{ id: "portas", on: true }, { id: "capa", on: true }, { id: "xyz", on: true }, { id: "capa", on: false }], papel: "A5", orient: "torto", escala: 120, checklist: ["  Conferir talhas ", "", 3] });
b.igual([folhasLigadas(velha), velha.folhas.length, velha.papel, velha.orient, velha.escala, velha.checklist], [["portas", "capa"], FOLHAS.length, "A4", "paisagem", 0, ["Conferir talhas"]], "limpeza: folha desconhecida e repetida saem, papel e escala inválidos voltam ao padrão");

// papel e escala
b.igual(areaUtil("A4", "retrato"), { w: 186, h: 245, papelW: 210, papelH: 297 }, "A4 retrato: 210 − 24 de largura, 297 − 24 − 28 de altura");
b.igual(areaUtil("A3", "paisagem"), { w: 396, h: 245, papelW: 420, papelH: 297 }, "A3 paisagem");
const m = medidaNaFolha(19.2, 6.5, 100, "A4", "paisagem");
b.igual([m.w, m.h, m.cabe], [192, 65, true], "19,2 × 6,5 m em 1:100: 192 × 65 mm, cabe no A4 deitado (273 mm)");
b.igual(medidaNaFolha(19.2, 6.5, 50, "A4", "paisagem").cabe, false, "em 1:50 (384 mm) não cabe no A4");
b.igual(escalaDaPlanta(19.2, 6.5, { papel: "A3", orient: "paisagem" }).escala, 50, "automática: a maior escala que cabe (1:50 no A3 deitado)");
b.igual(escalaDaPlanta(19.2, 6.5, { papel: "A4", orient: "retrato" }).escala, 150, "automática no A4 em pé: 1:150 (128 mm de 186)");
const aj = escalaDaPlanta(60, 12, { papel: "A4", orient: "retrato" });
b.igual([aj.escala, aj.padrao, aj.ajustada, aj.cabe], [323, false, true, true], "60 m não cabem nem em 1:200 no A4: ajusta à folha (1:323)");
const comMargem = escalaDaPlanta(19.2, 6.5, { papel: "A4", orient: "paisagem" }, 22, 27);
b.igual([comMargem.escala, comMargem.medida.w, comMargem.medida.h], [100, 214, 92], "com as margens do desenho (22 × 27 mm): em 1:75 seriam 256 + 22 = 278 mm, mais que 273; fica 1:100");
const fixa = escalaDaPlanta(19.2, 6.5, { escala: 50, papel: "A4", orient: "retrato" });
b.igual([fixa.escala, fixa.cabe], [50, false], "escala escolhida que não cabe: avisa");

// checklist
const ck = checklistEnergizar({ erros: 2, alertas: 1, tensao: "220 V · Trifásico (F+F+F)", pico: 288, gerador: 360, fases: [{ screen: "VX2000", fases: [{ fase: "RS", A: 120.04 }, { fase: "ST", A: 118 }, { fase: null, A: 3 }] }], energia: ["E01", "E02", "E88"], sinal: ["S01", "S07"], fibras: ["F01"], conversores: 1, backup: true, processadores: ["Igloo"], genlock: false, extras: ["Conferir talhas", " "] });
b.igual(ck.map(g => g.grupo), ["Antes de começar", "Energia", "Sinal", "Ao acender", "Da equipe"], "grupos do checklist");
b.igual([ck[0].itens[0].pendente, ck[0].itens[0].texto], [true, "Checagem pré-show: resolver 2 erros antes de energizar (e conferir 1 alerta)."], "erro da checagem fica pendente");
b.igual(ck[1].itens.map(i => i.texto), [
  "Gerador de 360 kVA (pico de 288 kVA + 25%) ligado e estável, sem carga.",
  "Rede 220 V · Trifásico (F+F+F): tensão medida em cada fase na distro (____ V) e aterramento conferido.",
  "VX2000: carga por fase RS 120 A, ST 118 A.",
  "Cabos de energia E01 a E88 ligados na fase indicada na lista de cabos, distros ainda desligadas.",
  "Energizar por partes (uma linha ou uma fase por vez), para não somar a corrente de partida das fontes. Prática de montagem."
], "energia com os números do palco");
b.igual(ck[2].itens[1].texto, "Fibra F01 com os conectores limpos e o conversor ligado antes das placas.", "uma fibra e um conversor: no singular");
b.igual(checklistEnergizar({ sinal: ["S01"], energia: ["E01"] }).map(g => g.itens[0].texto.slice(0, 26)).slice(1, 3), ["Cabo de energia E01 ligado", "Cabo de sinal S01 etiqueta"], "um cabo só: no singular");
b.igual(ck[2].itens.map(i => i.texto.slice(0, 30)), ["Cabos de sinal S01 a S07 etiqu", "Fibra F01 com os conectores li", "Backup de porta: o cabo de vol", "Configuração da tela (mapeamen"], "sinal: cabos, fibras, backup e processador");
b.igual(ck[4].itens.map(i => i.texto), ["Conferir talhas"], "itens da equipe");
const vazio = checklistEnergizar({ erros: 0 });
b.igual([vazio.map(g => g.grupo), vazio[0].itens[0].texto], [["Antes de começar", "Ao acender"], "Checagem pré-show sem erros."], "palco sem dados: só o básico");

b.fim();

// Modelo v3 e migração v2 → v3 (node testes/modelo.mjs).
import * as A from "../src/modules/auto-cabos.js";
import { limitePx } from "../src/modules/sinal.js";
import { paraV3, palcoPlano, outrosPalcos, montarV3, juntarProjetos, limpaCanvas, CANVAS_PADRAO, CAMPOS_PALCO, VERSAO, novoPalco, duplicarPalco, excluirPalco, anexarProjeto, comPalcoAtivo, proximoIdPalco } from "../src/modules/modelo.js";
import { lerProjeto, celulasDoProjeto, bancada } from "./util-projeto.mjs";

const b = bancada("Modelo v3");
const igloo = lerProjeto("../exemplos/prime-rock-igloo-vx2000.json");
const arena = lerProjeto("../exemplos/prime-rock-arena-h9.json");

// v2 → v3: um palco, canvas padrão, tudo do palco dentro dele e o resto em cima
const v3 = paraV3(igloo);
b.igual(v3.versao, VERSAO, "versão 3");
b.igual(v3.palcos.length, 1, "um palco");
b.igual(v3.palcoAtivo, "s1", "palco ativo s1");
b.igual(v3.palcos[0].canvas, CANVAS_PADRAO, "canvas padrão 6144 × 2560 (o tamanho fixo do v2)");
b.igual(v3.processadores, [], "sem processadores ainda");
b.igual(v3.cenarios, [], "sem cenários ainda");
b.igual(v3.gabinetes, igloo.gabinetes, "gabinetes ficam no projeto");
b.igual(v3.projeto, igloo.projeto, "dados do projeto ficam no projeto");
CAMPOS_PALCO.forEach(k => { if (igloo[k] !== undefined) b.igual(v3.palcos[0][k], igloo[k], "campo " + k + " vai para o palco"); });
b.ok(!("extras" in v3) && !("cabeamento" in v3), "nada do palco sobra em cima");

// v3 → plano (o que o app aplica) devolve o v2 de antes, com o canvas e o palco
const plano = palcoPlano(v3);
CAMPOS_PALCO.forEach(k => { if (igloo[k] !== undefined) b.igual(plano[k], igloo[k], "plano: " + k + " igual ao v2"); });
b.igual(plano.canvas, CANVAS_PADRAO, "plano traz o canvas");
b.igual(plano.palco, { id: "s1", nome: "Palco 1" }, "plano traz id e nome do palco");

// ida e volta: montarV3(palcoPlano(x)) = x
const volta = montarV3(plano, { outros: outrosPalcos(v3) });
b.igual(volta.palcos, v3.palcos, "ida e volta mantém o palco");
b.igual(paraV3(volta), volta, "v3 já limpo não muda ao passar de novo");

// Prime Rock num projeto só: dois palcos, cada um com o seu canvas, e os números do evento continuam
const pr = juntarProjetos([{ projeto: igloo, nome: "Igloo" }, { projeto: arena, nome: "Arena" }]);
b.igual(pr.palcos.map(p => [p.id, p.nome]), [["s1", "Igloo"], ["s2", "Arena"]], "Prime Rock: dois palcos");
b.igual(pr.gabinetes.map(g => g.id).sort(), ["5", "6"], "Prime Rock: os dois gabinetes, sem repetir");
function portas(o3, id) {
  const p = palcoPlano(o3, id), lim = limitePx(p.cabeamento.sinal);
  return A.planejar(celulasDoProjeto(p), lim, false, { routing: "updown", corner: "bl", salto: 0 }).length;
}
b.igual(portas(pr, "s1"), 7, "Prime Rock: Igloo continua com 7 portas");
b.igual(portas(pr, "s2"), 15, "Prime Rock: Arena continua com 15 portas");
b.igual(outrosPalcos(pr, "s2").map(p => p.id), ["s1"], "com a Arena aberta, o Igloo fica guardado");
const comArena = montarV3(palcoPlano(pr, "s2"), { outros: outrosPalcos(pr, "s2"), ordem: ["s1", "s2"], gabinetesOutros: pr.gabinetes });
b.igual(comArena.palcoAtivo, "s2", "salvar com a Arena aberta marca a Arena como ativa");
b.igual(comArena.palcos.map(p => p.id), ["s1", "s2"], "a ordem dos palcos se mantém");
b.igual(comArena.gabinetes.map(g => g.id).sort(), ["5", "6"], "os gabinetes do palco guardado não se perdem");

// vários palcos (F1): novo, duplicar, excluir, trocar e trazer de outro arquivo, sem mexer no original
const antes = JSON.stringify(pr);
const n3 = novoPalco(pr, "Palco B");
b.igual([n3.palcoAtivo, n3.palcos.map(p => p.nome)], ["s3", ["Igloo", "Arena", "Palco B"]], "novo palco entra no fim e fica ativo");
b.igual([palcoPlano(n3).extras, palcoPlano(n3).canvas], [[], CANVAS_PADRAO], "palco novo: sem painéis (lista vazia) e canvas padrão");
const d3 = duplicarPalco(pr, "s1");
b.igual(d3.palcos.map(p => [p.id, p.nome]), [["s1", "Igloo"], ["s3", "Igloo (cópia)"], ["s2", "Arena"]], "cópia logo depois do original, com id novo");
b.igual(palcoPlano(d3).extras, palcoPlano(pr, "s1").extras, "a cópia traz os mesmos painéis");
b.igual([excluirPalco(pr, "s2").palcos.map(p => p.id), excluirPalco(comPalcoAtivo(pr, "s2"), "s2").palcoAtivo], [["s1"], "s1"], "excluir a Arena aberta volta para o Igloo");
b.ok(/pelo menos um palco/.test((() => { try { excluirPalco(paraV3(igloo), "s1"); return ""; } catch (e) { return e.message; } })()), "o último palco não sai");
b.igual(JSON.stringify(pr), antes, "as operações não mexem no projeto original");
b.igual(proximoIdPalco({ palcos: [{ id: "s1" }, { id: "s7" }] }), "s8", "id do próximo palco");
// trazer de outro arquivo: o processador p1 que chega colide com o p1 daqui e vira p2, e a Screen passa a apontar o p2
const comProc = Object.assign(paraV3(igloo), { processadores: [{ id: "p1", modelo: "vx2000pro", nome: "Igloo" }] });
comProc.palcos[0].screens = [{ id: "g1", nome: "VX2000", processador: "p1" }];
const arenaProc = Object.assign(paraV3(arena), { processadores: [{ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 1 }] });
arenaProc.palcos[0].cabeamento = { hub: { nos: [{ id: "n1", tipo: "processador", rotulo: "H9", proc: "p1" }], ligacoes: [] } };
arenaProc.palcos[0].screens = [{ id: "g1", nome: "H9", processador: "p1", backup: "mesmo" }, { id: "g2", nome: "Lateral", backup: "p1" }];
const an = anexarProjeto(comProc, arenaProc, "Arena");
b.igual([an.novos, an.projeto.palcoAtivo, an.projeto.palcos.map(p => p.nome)], [["s2"], "s2", ["Palco 1", "Arena"]], "palco trazido entra com id novo e fica ativo");
b.igual(an.projeto.processadores.map(p => [p.id, p.modelo]), [["p1", "vx2000pro"], ["p2", "h9"]], "processador com id repetido ganha id novo");
b.igual([an.projeto.palcos[0].screens[0].processador, an.projeto.palcos[1].screens[0].processador], ["p1", "p2"], "cada Screen continua no seu processador");
b.igual(an.projeto.palcos[1].screens.map(s => s.backup), ["mesmo", "p2"], "o backup em outro processador segue o id novo; loop no mesmo fica");
b.igual(an.projeto.palcos[1].cabeamento.hub.nos[0].proc, "p2", "o nó do HUB também segue o id novo");
b.igual(an.projeto.gabinetes.map(g => g.id).sort(), ["5", "6"], "gabinetes juntados sem repetir");
// cenários (F8): ficam em cima, passam pelo montarV3 e os trazidos de outro arquivo ganham id novo
const cen = { id: "c1", nome: "Produção", palco: "Igloo", data: "2026-12-03", resumo: { gabinetes: 432 }, materiais: [{ cat: "gabinete", item: "INFiLED ER5.9", total: 454 }] };
const comCen = Object.assign(paraV3(igloo), { cenarios: [cen] });
b.igual(montarV3(palcoPlano(comCen), { cenarios: comCen.cenarios }).cenarios.map(c => [c.id, c.nome, c.resumo.gabinetes]), [["c1", "Produção", 432]], "cenário passa pelo montarV3");
b.igual(paraV3(comCen).cenarios[0].materiais, cen.materiais, "cenário sobrevive ao paraV3");
const anCen = anexarProjeto(comCen, Object.assign(paraV3(arena), { cenarios: [Object.assign({}, cen, { nome: "Locadora" })] }), "Arena");
b.igual(anCen.projeto.cenarios.map(c => [c.id, c.nome]), [["c1", "Produção"], ["c2", "Locadora"]], "cenário trazido ganha id novo");
b.igual(juntarProjetos([{ projeto: igloo, nome: "Igloo" }]).cenarios, [], "juntar projetos v2: sem cenários");
// programação (F7): fica em cima e a trazida soma à daqui, sem repetir horário
const prog = [{ palco: "Igloo", inicio: "23:30", fim: "00:30", tipo: "show", atracao: "Ira!", loadin: "", obs: "" }];
const comProg = Object.assign(paraV3(igloo), { programacao: prog });
b.igual([paraV3(comProg).programacao, montarV3(palcoPlano(comProg), { programacao: prog }).programacao, v3.programacao], [prog, prog, []], "programação passa pelo paraV3 e pelo montarV3");
const progArena = [{ palco: "Arena", inicio: "22:20", fim: "23:20", tipo: "show", atracao: "Titãs", loadin: "", obs: "" }];
b.igual(anexarProjeto(comProg, Object.assign(paraV3(arena), { programacao: prog.concat(progArena) }), "Arena").projeto.programacao.map(x => x.atracao), ["Ira!", "Titãs"], "programação trazida soma, sem repetir");

// canvas: cada palco tem o seu; valores fora da faixa voltam ao padrão
b.igual(limpaCanvas({ w: 3840, h: 2160 }), { w: 3840, h: 2160 }, "canvas 4K");
b.igual(limpaCanvas({ w: 100, h: 2160 }), CANVAS_PADRAO, "largura abaixo de 256: padrão");
b.igual(limpaCanvas({ w: 40000, h: 2160 }), CANVAS_PADRAO, "largura acima de 32768: padrão");
b.igual(limpaCanvas(null), CANVAS_PADRAO, "sem canvas: padrão");
const doisCanvas = paraV3({ tipo: "ledmap", versao: 3, palcos: [{ id: "s1", canvas: { w: 3840, h: 2160 } }, { id: "s1", nome: "Outro", canvas: { w: 1920, h: 1080 } }] });
b.igual(doisCanvas.palcos.map(p => p.id), ["s1", "s2"], "id de palco repetido ganha id novo");
b.igual(doisCanvas.palcos.map(p => p.canvas.w), [3840, 1920], "cada palco com o seu canvas");
b.igual(doisCanvas.palcos[0].nome, "Palco 1", "palco sem nome ganha nome");
b.igual(paraV3({ tipo: "ledmap", versao: 3, palcoAtivo: "s9", palcos: [{ id: "s1" }] }).palcoAtivo, "s1", "palco ativo que não existe: o primeiro");

// arquivos que não servem
const erro = f => { try { f(); return ""; } catch (e) { return e.message; } };
b.ok(/mais nova/.test(erro(() => paraV3({ tipo: "ledmap", versao: 4, palcos: [] }))), "versão 4: pede para atualizar o app");
b.ok(/não é um projeto/.test(erro(() => paraV3({ tipo: "outro" }))), "tipo errado: recusa");
b.ok(/nenhum palco/.test(erro(() => paraV3({ tipo: "ledmap", versao: 3, palcos: [] }))), "v3 sem palcos: recusa");
b.igual(paraV3({ tipo: "ledmap", versao: 3, processadores: [{ id: "p1", modelo: "vx1000" }, { id: "p1" }, { id: "x" }, null], palcos: [{}] }).processadores, [{ id: "p1", nome: "", modelo: "vx1000", reserva: 0 }], "processadores limpos, sem id repetido nem inválido");

b.fim();

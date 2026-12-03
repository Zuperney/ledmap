// Modelo v3 e migração v2 → v3 (node testes/modelo.mjs).
import * as A from "../src/modules/auto-cabos.js";
import { limitePx } from "../src/modules/sinal.js";
import { paraV3, palcoPlano, outrosPalcos, montarV3, juntarProjetos, limpaCanvas, CANVAS_PADRAO, CAMPOS_PALCO, VERSAO } from "../src/modules/modelo.js";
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

import { arcoIris } from "../src/modules/cores.js";
// Cor por painel (Entrada, Saída e 3D): node testes/cores.mjs
import { corPainel, casaEscura } from "../src/modules/cores.js";
import { semPaineisNaComposicao } from "../src/modules/modelo.js";

var falhas = 0;
function ok(c, msg) { if (!c) { falhas++; console.log("FALHOU:", msg); } }

var a = { id: "2", pn: "1" }, b = { id: "3", pn: "1" };
ok(corPainel(a, {}) !== corPainel(b, {}), "dois painéis do mesmo grupo têm cores diferentes");
ok(corPainel(a, { "a:1": "#112233" }) === "#112233", "cor de grupo escolhida antes continua valendo");
ok(corPainel(a, { "a:1": "#112233", "p:2": "#445566" }) === "#445566", "cor escolhida no painel ganha da do grupo");
ok(casaEscura(0, 0, 0) !== casaEscura(0, 0, 1), "o vizinho no grupo tem o xadrez invertido");
ok(casaEscura(0, 0, 0) !== casaEscura(0, 1, 0), "xadrez alterna por coluna");
ok(!casaEscura(0, 0, -1), "fora de grupo: começa claro");

// painel apagado: o lugar na Entrada e a cor dele saem junto (o número é reaproveitado pelo próximo painel)
var comp = semPaineisNaComposicao({ preset: "mapa", entrada: { "2": { x: 1, y: 0 }, "3": { x: 5, y: 0 } }, cores: { "p:2": "#111111", "p:3": "#222222" } }, ["3"]);
ok(JSON.stringify(comp) === JSON.stringify({ preset: "mapa", entrada: { "2": { x: 1, y: 0 } }, cores: { "p:2": "#111111" } }), "apagar o painel 3 tira só o que era dele");

// uma cor por gabinete: arco-íris gradual na diagonal do painel, do vermelho ao violeta
ok(arcoIris(0, 0, 8, 6) === "hsl(0, 85%, 50%)" && arcoIris(7, 5, 8, 6) === "hsl(300, 85%, 50%)", "começa no vermelho e termina no violeta");
ok(arcoIris(1, 0, 8, 6) === arcoIris(0, 1, 8, 6) && arcoIris(1, 0, 8, 6) === "hsl(25, 85%, 50%)", "vizinhos mudam pouco, na diagonal");
ok(arcoIris(0, 0, 1, 1) === "hsl(0, 85%, 50%)", "painel de um gabinete");

console.log(falhas ? falhas + " falha(s)." : "Cores: tudo certo.");
process.exitCode = falhas ? 1 : 0;

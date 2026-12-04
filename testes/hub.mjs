// HUB (node testes/hub.mjs): limpeza do grafo, os modelos prontos e o gerado do projeto, a disposição em colunas e a
// conferência (limite do meio, fibra sem conversor, nós soltos ou apontando o que não existe mais).
import { limpaHub, gerarHub, verificarHub, remapearHub, proximoId, nomeNo, LIN_H, NO_W } from "../src/modules/hub.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("HUB");

// ---- limpeza ----
b.igual(limpaHub(null), null, "sem hub: null (o palco usa o gerado do projeto)");
b.igual(limpaHub({ nos: [] }), { nos: [], ligacoes: [] }, "hub vazio é válido");
const sujo = limpaHub({
  nos: [
    { id: "n1", tipo: "fonte", rotulo: "  Servidor  ", x: 10.4, y: -5 },
    { id: "n2", tipo: "processador", rotulo: "VX", x: 9000, y: 40, proc: "p1", screen: "g1" },
    { id: "n2", tipo: "screen" },
    { id: "n3", tipo: "xyz", rotulo: "?" },
    { id: "n4", tipo: "nota", rotulo: "Lembrar do DA" },
    { id: "z9", tipo: "fonte" }
  ],
  ligacoes: [
    { id: "l1", de: "n1", para: "n2", sinal: "hdmi", comprimento: "15" },
    { id: "l2", de: "n1", para: "n2", sinal: "hdmi" },
    { id: "l3", de: "n2", para: "n2", sinal: "cat6" },
    { id: "l4", de: "n1", para: "n9", sinal: "cat6" },
    { id: "l5", de: "n4", para: "n2", sinal: "cat6" },
    { id: "l6", de: "n1", para: "n2", sinal: "hdmi", papel: "backup", comprimento: -3 },
    { id: "l7", de: "n2", para: "n3", sinal: "laser" }
  ]
});
b.igual(sujo.nos.map(n => [n.id, n.tipo, n.rotulo, n.x, n.y, n.proc || "", n.screen || ""]),
  [["n1", "fonte", "Servidor", 10, 0, "", ""], ["n2", "processador", "VX", 4000, 40, "p1", ""], ["n3", "fonte", "?", 0, 0, "", ""], ["n4", "nota", "Lembrar do DA", 0, 0, "", ""]],
  "nós: id repetido e inválido saem, tipo desconhecido vira fonte, coordenadas presas, proc só no processador");
b.igual(sujo.ligacoes.map(l => [l.id, l.sinal, l.papel, l.comprimento]), [["l1", "hdmi", "", 15], ["l6", "hdmi", "backup", undefined], ["l7", "hdmi", "", undefined]],
  "ligações: repetida, para si, para nó que não existe e de nota saem; backup é outra ligação; comprimento inválido sai");
b.igual(proximoId(sujo.nos, "n"), "n5", "próximo id");
b.igual([nomeNo({ tipo: "distribuidor", rotulo: "" }), nomeNo({ tipo: "fonte", rotulo: "Câmera" })], ["Distribuidor (DA)", "Câmera"], "nome do nó");

// ---- do projeto ----
const P = {
  p1: { nome: "Igloo", fibra: true, entradas: [{ tipo: "hdmi", origem: "sala" }, { tipo: "sdi", origem: "um" }, { tipo: "usb", origem: "sala" }] },
  p2: { nome: "Reserva", fibra: false, entradas: [] },
  p3: { nome: "H9", fibra: false, entradas: [{ tipo: "hdmi", origem: "house" }] }
};
const nome = (h, id) => nomeNo(h.nos.filter(n => n.id === id)[0]);
const arestas = h => h.ligacoes.map(l => nome(h, l.de) + " > " + nome(h, l.para) + " " + l.sinal + (l.papel ? " bk" : "") + (l.comprimento ? " " + l.comprimento + "m" : ""));
let h = gerarHub("projeto", { processadores: P, screens: [{ id: "g1", nome: "Igloo LED", processador: "p1", backup: "mesmo", meio: "sm", comprimento: 140, conversor: "cvt10pro-s" }] });
b.igual(arestas(h).sort(), [
  "CVT10 Pro-S · Igloo LED > Igloo LED cat6",
  "CVT10 Pro-S · Igloo LED > Igloo LED cat6 bk",
  "Igloo > CVT10 Pro-S · Igloo LED sm 140m",
  "Sala de vídeo > Igloo hdmi",
  "Unidade móvel (UM) > Igloo sdi"
], "VX com fibra: direto até o conversor no LED, loop no mesmo pelo mesmo caminho, uma fonte por origem (USB não tem cabo)");
b.igual(h.nos.filter(n => n.tipo === "processador")[0].proc, "p1", "o nó aponta o processador do projeto");
b.igual(h.nos.filter(n => n.tipo === "screen")[0].screen, "g1", "e a Screen");
b.igual(verificarHub(h, { procs: { p1: { nome: "Igloo", fibra: true } }, screens: { g1: "Igloo LED" } }), [], "gerado do projeto, sem problemas");

h = gerarHub("projeto", { processadores: P, genlock: true, screens: [
  { id: "g1", nome: "Centro", processador: "p3", backup: "p2", meio: "mm", comprimento: 200, conversor: "" },
  { id: "g2", nome: "Lateral", processador: "p3", backup: "", meio: "cat6", comprimento: 60, conversor: "" }
] });
b.igual(arestas(h).sort(), [
  "Conversor de fibra · Centro (backup) > Centro cat6 bk",
  "Conversor de fibra · Centro > Centro cat6",
  "Conversor de fibra · H9 > Conversor de fibra · Centro mm 200m",
  "Conversor de fibra · Reserva > Conversor de fibra · Centro (backup) mm bk 200m",
  "Fonte de vídeo > Reserva hdmi bk",
  "Gerador de sync > H9 sync",
  "Gerador de sync > Reserva sync",
  "H9 > Conversor de fibra · H9 cat6",
  "H9 > Lateral cat6 60m",
  "House (FOH) > H9 hdmi",
  "Reserva > Conversor de fibra · Reserva cat6 bk"
], "série H sem fibra: conversor dos dois lados; backup no Reserva com caminho próprio; genlock com dois processadores");
b.igual(h.nos.filter(n => n.tipo === "conversor").length, 4, "um conversor por processador e um por caminho no LED");

// ---- disposição ----
const colunas = {};
h.nos.forEach(n => (colunas[n.x] = colunas[n.x] || []).push(n.y));
b.ok(Object.values(colunas).every(ys => ys.sort((a, c) => a - c).every((y, i) => !i || y - ys[i - 1] >= LIN_H)), "nós da mesma coluna não se encostam");
b.ok(Math.min(...h.nos.map(n => n.y)) === 24 && h.nos.every(n => n.x >= 24), "começa na margem");
const xs = t => [...new Set(h.nos.filter(n => n.tipo === t).map(n => n.x))];
b.ok(xs("fonte")[0] < xs("processador")[0] && xs("processador")[0] < Math.min(...xs("screen")), "fontes à esquerda, Screens à direita");
b.ok(Math.max(...h.nos.map(n => n.x)) + NO_W < 1200, "cabe em 1200 px de largura");

// ---- modelos prontos ----
h = gerarHub("backup-fibra", {});
b.igual(h.nos.map(n => n.tipo).sort(), ["conversor", "conversor", "conversor", "conversor", "distribuidor", "fonte", "processador", "processador", "screen"].sort(), "principal + backup com fibra, sem projeto: genérico");
b.igual(h.ligacoes.filter(l => l.papel === "backup").length, 4, "o caminho do backup inteiro tracejado (DA → processador → conversor → fibra → conversor → Screen)");
h = gerarHub("backup", { processadores: P, screens: [{ id: "g1", nome: "Centro", processador: "p1", backup: "p2" }, { id: "g2", nome: "Lateral", processador: "p1", backup: "" }] });
b.igual(h.nos.filter(n => n.tipo === "processador").map(n => [n.rotulo, n.proc]), [["Igloo", "p1"], ["Reserva", "p2"]], "principal + backup usa os processadores do projeto");
b.igual(arestas(h).filter(a => / bk/.test(a)).sort(), ["Distribuidor (DA) > Reserva hdmi bk", "Reserva > Centro cat6 bk", "Reserva > Lateral cat6 bk"], "o backup alimenta todas as Screens");
h = gerarHub("fibra", { processadores: P, screens: [{ id: "g1", nome: "Centro", processador: "p1", meio: "cat6" }] });
b.igual(arestas(h).sort(), ["CVT · Centro > Centro cat6".replace("CVT", "Conversor de fibra"), "Fonte de vídeo > Igloo hdmi", "Igloo > Conversor de fibra · Centro sm"], "com fibra: o VX vai direto em fibra");
h = gerarHub("simples", {});
b.igual(arestas(h), ["Fonte de vídeo > Processador hdmi", "Processador > Screen cat6"], "simples, sem projeto");

// ---- conferência ----
const base = { nos: [
  { id: "n1", tipo: "fonte", rotulo: "Servidor", x: 0, y: 0 },
  { id: "n2", tipo: "processador", rotulo: "H9", x: 0, y: 0, proc: "p3" },
  { id: "n3", tipo: "screen", rotulo: "Centro", x: 0, y: 0, screen: "g1" },
  { id: "n4", tipo: "processador", rotulo: "Velho", x: 0, y: 0, proc: "p9" },
  { id: "n5", tipo: "screen", rotulo: "Solta", x: 0, y: 0 }
], ligacoes: [
  { id: "l1", de: "n1", para: "n2", sinal: "hdmi" },
  { id: "l2", de: "n2", para: "n3", sinal: "cat6", comprimento: 120 },
  { id: "l3", de: "n2", para: "n3", sinal: "sm", comprimento: 500, papel: "backup" },
  { id: "l4", de: "n4", para: "n5", sinal: "mm", comprimento: 400, papel: "backup" }
] };
const pr = verificarHub(limpaHub(base), { procs: { p3: { nome: "H9", fibra: false } }, screens: { g1: "Centro" } });
b.igual(pr.map(p => p.nivel + ": " + p.texto), [
  "alerta: Velho: o processador ligado a este nó não existe mais no projeto.",
  "alerta: Velho: nenhuma fonte ligada neste processador.",
  "alerta: Solta: nenhuma ligação principal chega nesta Screen.",
  "erro: H9 → Centro: 120 m passa do limite de 100 m do cabo de rede.",
  "erro: H9 → Centro: o H9 não tem saída de fibra; ponha um conversor no meio.",
  "erro: H9 → Centro: a fibra chega em Centro sem conversor; as placas receptoras só recebem cabo de rede.",
  "erro: Velho → Solta: 400 m passa do limite de 300 m da fibra multimodo.",
  "erro: Velho → Solta: a fibra chega em Solta sem conversor; as placas receptoras só recebem cabo de rede."
], "limite do meio, fibra sem conversor, nó apontando processador apagado, Screen sem sinal, processador sem fonte");

b.igual(verificarHub(limpaHub({ nos: [{ id: "n1", tipo: "fonte" }, { id: "n2", tipo: "processador", proc: "p1" }], ligacoes: [{ id: "l1", de: "n1", para: "n2", sinal: "sm" }] }), { procs: { p1: { nome: "VX", fibra: true } } }), [], "fonte em fibra direto no OPT do VX: sem problema (a fonte pode ter módulo de fibra)");
const comOpt = gerarHub("projeto", { processadores: { p1: { nome: "VX", fibra: true, entradas: [{ tipo: "opt", origem: "um" }] } }, screens: [{ id: "g1", nome: "LED", processador: "p1", meio: "cat6" }] });
b.igual(verificarHub(comOpt, { procs: { p1: { nome: "VX", fibra: true } }, screens: { g1: "LED" } }), [], "entrada OPT no gerado do projeto: sem problema");

// ---- juntar projetos ----
b.igual(remapearHub({ nos: [{ id: "n1", tipo: "processador", proc: "p1" }, { id: "n2", tipo: "processador", proc: "p3" }], ligacoes: [] }, { p1: "p4" }).nos.map(n => n.proc), ["p4", "p3"], "processador com id novo: o nó segue");

b.fim();

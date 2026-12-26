// Catálogo de processadores (node testes/processadores.mjs): os números das fichas da NovaStar, a instância do projeto,
// o uso por Screen (portas, capacidade, largura e altura) e a escolha automática, com os dois palcos do Prime Rock.
import { CATALOGO, CARTOES, modeloPorId, cartaoPorId, limpaProcessador, limpaProcessadores, resolver, usoDosProcessadores, sugerirProcessador, pxPortaDaFicha } from "../src/modules/processadores.js";
import { lerProjeto, celulasDoProjeto, pixelsTotais, bancada } from "./util-projeto.mjs";

const b = bancada("Processadores");

// ---- catálogo: cada modelo diz de onde veio; os totais por chassi batem com a tabela de capacidade de cada ficha ----
CATALOGO.forEach(m => {
  b.ok(/Specifications V\d+\.\d+\.\d+ \(\d\d\/\d\d\/\d{4}\)$/.test(m.fonte), m.modelo + ": fonte com versão e data da ficha");
  if (m.grupo === "vx") b.ok(m.portas > 0 && m.capacidade > 0 && m.maxW > 0 && m.maxH > 0, m.modelo + ": portas, capacidade e máximos");
  else b.ok(m.cartoesMax > 0 && m.cartoesAceitos.every(c => cartaoPorId(c)), m.modelo + ": cartões de saída conhecidos");
});
b.igual(new Set(CATALOGO.map(m => m.id)).size, CATALOGO.length, "ids únicos no catálogo");
const total = (id, cartao) => modeloPorId(id).cartoesMax * cartaoPorId(cartao).capacidade;
// "Max. Loading Capacity" das fichas H2 V1.14.0, H5 V1.6.0, H9 V1.12.0, H15 V1.6.0 e H20 V1.3.0
b.igual([total("h2", "H_20xRJ45"), total("h2", "H_16xRJ45+2xfiber"), total("h2", "H_4xfiber")], [26e6, 20.8e6, 41.6e6], "H2: 26, 20,8 e 41,6 milhões de px");
b.igual(total("h5", "H_20xRJ45"), 39e6, "H5: 39 milhões de px");
b.igual([total("h9", "H_20xRJ45"), total("h9", "H_16xRJ45+2xfiber"), total("h9", "H_4xfiber")], [65e6, 52e6, 104e6], "H9: 65, 52 e 104 milhões de px");
b.igual([total("h15", "H_20xRJ45"), total("h15", "H_4xfiber")], [130e6, 208e6], "H15: 130 e 208 milhões de px");
b.igual([total("h20", "H_20xRJ45"), total("h20", "H_16xRJ45+2xfiber"), total("h20", "H_4xfiber")], [260e6, 208e6, 416e6], "H20: 260, 208 e 416 milhões de px");
b.igual(CARTOES.map(c => c.portas), [20, 16, 32], "portas por cartão (o de fibra: 4 OPT × 8 portas)");

// ---- instância do projeto ----
b.igual(limpaProcessador({ id: "x1", modelo: "vx1000" }), null, "id fora do padrão p<n> não entra");
b.igual(limpaProcessador({ id: "p1", modelo: "h9", cartoes: 9, reserva: 2 }), { id: "p1", nome: "", modelo: "h9", cartao: "H_20xRJ45", cartoes: 5, reserva: 2 }, "H9: cartão padrão e no máximo 5 cartões");
b.igual(limpaProcessador({ id: "p2", modelo: "h5", cartao: "H_4xfiber" }).cartao, "H_20xRJ45", "H5 não aceita o cartão de fibra (ficha de 2022)");
b.igual(limpaProcessador({ id: "p3", modelo: "vx9000", cartao: "Z", cartoes: 3, nome: " Futuro " }), { id: "p3", nome: "Futuro", modelo: "vx9000", cartao: "Z", cartoes: 3, reserva: 0 }, "modelo desconhecido é mantido como veio");
b.igual(resolver({ id: "p3", modelo: "vx9000" }), null, "modelo desconhecido não resolve (Screen volta ao limite manual)");
b.igual(limpaProcessadores([{ id: "p1", modelo: "vx600" }, { id: "p1", modelo: "vx1000" }, null]).map(p => p.modelo), ["vx600"], "sem id repetido");
const h9 = resolver({ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 1, reserva: 2 });
b.igual([h9.portas, h9.uteis, h9.capacidade, h9.maxW, h9.nome], [20, 18, 13e6, null, "H9 com 1× H_20xRJ45"], "H9 com um cartão de 20 portas e 2 de reserva");
const vx = resolver({ id: "p2", modelo: "vx2000pro", nome: "Igloo" });
b.igual([vx.portas, vx.uteis, vx.capacidade, vx.maxW, vx.maxH, vx.nome], [20, 20, 13e6, 16384, 8192, "Igloo"], "VX2000 Pro: 20 portas, 13 milhões, 16384 × 8192");

// ---- uso: portas somadas entre Screens do mesmo processador, retângulo contra a capacidade, largura e altura ----
const procs = [{ id: "p1", modelo: "vx1000" }, { id: "p2", modelo: "vx2000pro" }];
const u = usoDosProcessadores(procs, [
  { nome: "A", processador: "p1", usadas: 6, min: 5, w: 1920, h: 1080 },
  { nome: "B", processador: "p1", usadas: 5, min: 5, w: 1920, h: 1080 },
  { nome: "C", processador: "p2", usadas: 10, min: 9, w: 17000, h: 300 },
  { nome: "D", processador: "", usadas: 3, min: 3, w: 100, h: 100 },
  { nome: "E", processador: "p9", usadas: 3, min: 3, w: 100, h: 100 }
]);
b.igual(u.map(x => [x.id, x.screens, x.usadas, x.livres]), [["p1", ["A", "B"], 11, 0], ["p2", ["C"], 10, 10]], "uso por processador; sem processador ou id perdido fica de fora");
b.ok(u[0].problemas.some(p => /11 portas em uso, o processador tem 10/.test(p.texto)), "duas Screens passam das 10 portas do VX1000");
b.ok(u[1].problemas.length === 1 && /Largura de 17000/.test(u[1].problemas[0].texto), "largura acima de 16384 no VX2000 Pro");
const cap = usoDosProcessadores([{ id: "p1", modelo: "vx600" }], [{ nome: "A", processador: "p1", usadas: 6, min: 6, w: 3000, h: 1400 }]);
b.ok(cap[0].problemas.some(p => /4200000 px, acima da capacidade de 3900000/.test(p.texto)), "retângulo acima de 3,9 milhões no VX600");
const res = usoDosProcessadores([{ id: "p1", modelo: "vx1000", reserva: 2 }], [{ nome: "A", processador: "p1", usadas: 9, min: 7, w: 100, h: 100 }]);
b.ok(/9 portas em uso, o processador tem 8 \(2 de reserva\)/.test(res[0].problemas[0].texto), "reserva tira portas do limite");

// ---- Prime Rock: cada palco no processador do evento ----
function retangulo(cells) {
  const x0 = Math.min(...cells.map(c => c.ax)), y0 = Math.min(...cells.map(c => c.ay));
  return { w: Math.max(...cells.map(c => c.ax + c.aw)) - x0, h: Math.max(...cells.map(c => c.ay + c.ah)) - y0 };
}
const igloo = celulasDoProjeto(lerProjeto("../exemplos/prime-rock-igloo-vx2000.json"));
const arena = celulasDoProjeto(lerProjeto("../exemplos/prime-rock-arena-h9.json"));
const ri = retangulo(igloo), ra = retangulo(arena);
const minI = Math.ceil(pixelsTotais(igloo) / 655360), minA = Math.ceil(pixelsTotais(arena) / 655360);
b.igual([minI, minA], [5, 15], "mínimo pela área: Igloo 5 portas, Arena 15");
const ui = usoDosProcessadores([{ id: "p1", modelo: "vx2000pro" }], [{ nome: "Igloo", processador: "p1", usadas: 7, min: minI, w: ri.w, h: ri.h }]);
b.igual(ui[0].problemas, [], "Igloo cabe no VX2000 Pro com 7 portas");
const ua = usoDosProcessadores([{ id: "p1", modelo: "h9", cartao: "H_20xRJ45", cartoes: 1 }], [{ nome: "Arena", processador: "p1", usadas: 15, min: minA, w: ra.w, h: ra.h }]);
b.igual([ua[0].problemas, ua[0].livres], [[], 5], "Arena cabe no H9 com um cartão de 20 portas, 5 livres");
const ua2 = usoDosProcessadores([{ id: "p1", modelo: "vx1000" }], [{ nome: "Arena", processador: "p1", usadas: 15, min: minA, w: ra.w, h: ra.h }]);
b.ok(ua2[0].problemas.some(p => /15 portas em uso, o processador tem 10/.test(p.texto)), "Arena não cabe num VX1000");

// ---- escolha automática ----
const s = p => { const r = sugerirProcessador(p); return r && (r.modelo + (r.cartoes ? "×" + r.cartoes : "")); };
b.igual(s({ portas: 4, w: 1920, h: 1080 }), "vx400pro", "4 portas em 1920 × 1080: VX400 Pro");
b.igual(s({ portas: 4, w: 2016, h: 1848 }), "vx600pro", "4 portas e 3,7 milhões de px passam dos 2,6 milhões do VX400 Pro: VX600 Pro");
b.igual(s({ portas: 5, w: 1920, h: 1080 }), "vx600pro", "5 portas: VX600 Pro");
b.igual([ri.w, ri.h], [2016, 1848], "retângulo do Igloo no canvas: 2016 × 1848 (3.725.568 px)");
b.igual(s({ portas: minI, w: ri.w, h: ri.h }), "vx600pro", "Igloo pelo mínimo de área (5 portas, 3,7 milhões): VX600 Pro");
b.igual(s({ portas: 7, w: ri.w, h: ri.h }), "vx1000", "Igloo pelas 7 portas do Contínuo: VX1000 (o app usa o maior entre mínimo e em uso)");
b.igual(s({ portas: minA, w: ra.w, h: ra.h }), "vx2000pro", "Arena (15 portas): VX2000 Pro");
b.igual(s({ portas: 5, reserva: 2, w: 1920, h: 1080 }), "vx1000", "5 portas + 2 de reserva: VX1000");
b.igual(s({ portas: 4, w: 11000, h: 300 }), "vx2000pro", "largura de 11000 px passa dos VX de 10240: VX2000 Pro");
b.igual(s({ portas: 25, w: 3840, h: 2160 }), "h2×2", "25 portas: H2 com 2 cartões de 20");
b.igual(s({ portas: 10, w: 7000, h: 4300 }), "h5×3", "30 milhões de px: H5 com 3 cartões");
b.igual(s({ portas: 101, w: 3840, h: 2160 }), "h15×6", "101 portas: H15 com 6 cartões");
b.igual(s({ portas: 401, w: 3840, h: 2160 }), null, "acima do maior chassi: sem sugestão");


// px por porta da ficha, para o limite do cabeamento (o menor entre ele e o do painel Sinal)
b.igual([pxPortaDaFicha({ modelo: "h9", cartao: "H_20xRJ45" }), pxPortaDaFicha({ modelo: "vx1000" }), pxPortaDaFicha(null)], [{ 8: 650000, 10: 320000 }, null, null], "ficha dá px por porta só na série H com cartão de RJ45");

// capacidade da VX2000 Pro acompanha a taxa (layout conferido no Unico)
const tx = (hz) => usoDosProcessadores([{ id: "p1", modelo: "vx2000pro" }], [{ nome: "Palco", processador: "p1", usadas: 17, min: 16, w: 5120, h: 2688, hz }])[0].problemas;
b.igual(tx(50).length, 0, "a 50 Hz o retângulo de 13,7 M cabe");
b.ok(tx(60).length === 1 && tx(60)[0].texto.includes("56 Hz ou menos"), "a 60 Hz o erro fica e diz a taxa que cabe");

b.fim();

// Biblioteca de gabinetes em arquivo (node testes/gabinetes.mjs): exportar, conferir e mesclar sem perder nada.
import { GABINETES, limpaGab } from "../src/modules/gabinetes.js";
import { arquivoGabinetes, lerArquivoGabinetes, conferirGab, planejarMescla, TIPO_ARQ } from "../src/modules/gab-arquivo.js";
import { nativos, CATALOGO, usarNativo } from "../src/modules/gab-nativos.js";
import { salvarGab, pitchMm } from "../src/modules/gabinetes.js";
import { lerProjeto, bancada } from "./util-projeto.mjs";

const b = bancada("Biblioteca de gabinetes");
const ids = (() => { let n = 0; return () => "t" + (n++); })();
const biblio = GABINETES.map(g => ({ ...g }));

// exportar e importar de volta: tudo igual, nada muda
const arq = JSON.parse(JSON.stringify(arquivoGabinetes(biblio, "2026-12-03T00:00:00Z")));
b.igual(arq.tipo, TIPO_ARQ, "tipo do arquivo");
b.igual(arq.gabinetes.length, 16, "16 gabinetes de fábrica no arquivo");
b.igual(arq.gabinetes.find(g => g.id === "5").pitch, 3.91, "pitch do Absen PL3.9 Pro no arquivo");
const lido = lerArquivoGabinetes(arq);
b.igual(lido.erro, "", "arquivo exportado é aceito");
b.igual(lido.recusados.length, 0, "nenhum gabinete de fábrica recusado");
const volta = planejarMescla(biblio, lido.itens, {}, ids);
b.igual(volta.n, { novo: 0, atualiza: 0, copia: 0, igual: 16 }, "reimportar a própria biblioteca não muda nada");

// validação: pitch declarado contra tamanho ÷ pixels, faixa plausível, dados mínimos
b.igual(conferirGab({ id: "a", nome: "P3.9", rx: 128, ry: 128, mw: 0.5, mh: 0.5, pitch: 3.9 }).motivo, "", "pitch 3,9 declarado para 500 mm ÷ 128 px (3,91): aceito");
b.ok(conferirGab({ id: "a", nome: "Errado", rx: 128, ry: 128, mw: 0.5, mh: 0.5, pitch: 2.6 }).motivo.indexOf("não bate") >= 0, "pitch 2,6 declarado para 3,91 calculado: recusado");
b.ok(conferirGab({ id: "a", nome: "Pixels trocados", rx: 16, ry: 16, mw: 1, mh: 1 }).motivo.indexOf("faixa") >= 0, "pitch de 62,5 mm (16 px em 1 m): recusado");
b.igual(conferirGab({ id: "a", nome: "Outdoor grande", rx: 128, ry: 128, mw: 5, mh: 5 }).motivo, "", "pitch de 39 mm (128 px em 5 m): aceito");
b.ok(conferirGab({ id: "a", nome: "Micro", rx: 4096, ry: 4096, mw: 0.05, mh: 0.05 }).motivo.indexOf("faixa") >= 0, "pitch de 0,01 mm: recusado");
b.ok(conferirGab({ id: "a", nome: "", rx: 128, ry: 128, mw: 0.5, mh: 0.5 }).motivo.length > 0, "sem nome: recusado");
b.ok(conferirGab({ id: "a", nome: "Retangular", rx: 128, ry: 64, mw: 0.5, mh: 0.5 }).aviso.indexOf("não quadrado") >= 0, "pixel não quadrado: aceito com aviso");
b.ok(conferirGab({ id: "a", nome: "Preto alto", rx: 128, ry: 128, mw: 0.5, mh: 0.5, pw: 100, pb: 200 }).aviso.indexOf("preto") >= 0, "preto acima do máximo: aceito com aviso");

// arquivo errado ou vazio
b.ok(lerArquivoGabinetes({ tipo: "outra-coisa" }).erro.length > 0, "tipo desconhecido: erro");
b.ok(lerArquivoGabinetes({ tipo: TIPO_ARQ, versao: 2, gabinetes: [] }).erro.indexOf("mais nova") >= 0, "versão mais nova: erro");
b.ok(lerArquivoGabinetes({ tipo: TIPO_ARQ, versao: 1, gabinetes: [] }).erro.length > 0, "sem gabinetes: erro");
const dup = lerArquivoGabinetes({ tipo: TIPO_ARQ, versao: 1, gabinetes: [{ id: "x", nome: "A", rx: 128, ry: 128, mw: 0.5, mh: 0.5 }, { id: "x", nome: "B", rx: 128, ry: 128, mw: 0.5, mh: 0.5 }] });
b.igual([dup.itens.length, dup.recusados.length], [1, 1], "id repetido no arquivo: o segundo é recusado");

// o "5" e o "6" de fábrica nunca são trocados por gabinetes de outra biblioteca que usaram o mesmo número
const estranho = lerArquivoGabinetes({ tipo: TIPO_ARQ, versao: 1, gabinetes: [
  { id: "5", marca: "Outra", nome: "Outra marca P5", rx: 96, ry: 96, mw: 0.48, mh: 0.48 },
  { id: "6", marca: "INFiLED", nome: "INFiLED ER5.9", rx: 84, ry: 84, mw: 0.5, mh: 0.5, peso: 11.5, pw: 600, pb: 90, fp: 0.9, conector: "PowerCON Azul/Branco", amp: 20, fonte: "datasheet ER5.9 rev C" },
  { id: "99", marca: "Nova", nome: "Nova P2.6", rx: 192, ry: 192, mw: 0.5, mh: 0.5, pitch: 2.6 }
] });
const m = planejarMescla(biblio, estranho.itens, { "6": true }, ids);
const a5 = m.acoes.find(a => a.de === "5"), a6 = m.acoes.find(a => a.gab.id === "6"), a99 = m.acoes.find(a => a.gab.id === "99");
b.igual(a5 && a5.tipo, "copia", "id 5 com outro nome entra como cópia");
b.ok(a5 && a5.gab.id !== "5" && a5.gab.nome === "Outra marca P5", "a cópia ganha id novo e mantém o nome");
b.igual(a6 && a6.tipo, "atualiza", "id 6 com o mesmo nome e mesma geometria: atualiza (peso e fonte)");
b.igual(a6 && a6.emUso, true, "atualizar um gabinete em uso é avisado (o app recarrega)");
b.igual(a99 && a99.tipo, "novo", "id que a biblioteca não tem: novo");
b.ok(!m.acoes.some(a => a.tipo !== "copia" && a.gab.id === "5"), "nada sobrescreve o 5");

// gabinete em uso com outro tamanho não mexe nos painéis do projeto: vira cópia
const outroTam = lerArquivoGabinetes([{ id: "6", nome: "INFiLED ER5.9", rx: 168, ry: 168, mw: 1, mh: 1 }]);
const m2 = planejarMescla(biblio, outroTam.itens, { "6": true }, ids);
b.igual(m2.acoes[0].tipo, "copia", "em uso e com outro tamanho: cópia");
b.igual(m2.acoes[0].gab.nome, "INFiLED ER5.9 (importado)", "a cópia avisa no nome que veio do arquivo");
const m3 = planejarMescla(biblio, outroTam.itens, {}, ids);
b.igual(m3.acoes[0].tipo, "atualiza", "fora de uso e com outro tamanho: atualiza");

// um projeto do Led Map também serve de fonte: importa os gabinetes que ele guarda
const proj = lerArquivoGabinetes(lerProjeto("../exemplos/prime-rock-arena-h9.json"));
b.igual(proj.erro, "", "projeto do Led Map é aceito");
b.igual(proj.itens.map(i => i.gab.id), ["5"], "o projeto da Arena traz o Absen PL3.9 Pro");


// placa receptora: modelo e quantidade por gabinete; sem modelo a quantidade é 0, com modelo vai de 1 a 16
const base = { id: "9", nome: "Teste", rx: 128, ry: 128, mw: 0.5, mh: 0.5 };
b.igual([limpaGab(base).placa, limpaGab(base).placas], ["", 0], "sem placa receptora: quantidade 0");
b.igual([limpaGab({ ...base, placa: " A8s ", placas: 2 }).placa, limpaGab({ ...base, placa: "A8s", placas: 2 }).placas], ["A8s", 2], "A8s, duas por gabinete");
b.igual(limpaGab({ ...base, placa: "A8s", placas: 99 }).placas, 1, "quantidade fora de 1 a 16 volta a 1");
b.igual(limpaGab({ ...base, placas: 3 }).placas, 0, "quantidade sem modelo não conta");
const mescla = planejarMescla([limpaGab(base)], [{ gab: limpaGab({ ...base, placa: "A8s" }) }], {}, () => "x");
b.igual(mescla.acoes[0].tipo, "atualiza", "importar o mesmo gabinete com a placa preenchida atualiza");

// tensão, ano, lotes, a confirmar e origem (aba Gabinetes)
const n0 = limpaGab(base);
b.igual([n0.tensao, n0.ano, n0.lotes, n0.aconf, n0.origem], [220, 0, [], false, ""], "ficha sem os campos novos: 220 V, ano 0, sem lotes, sem pendência");
b.igual(limpaGab({ ...base, tensao: 5 }).tensao, 220, "tensão fora de 12 a 480 V volta a 220");
b.igual(limpaGab({ ...base, tensao: 380 }).tensao, 380, "tensão de 380 V é mantida");
const l3 = limpaGab({ ...base, lotes: [{ nome: "Lote 3", ano: 2018, obs: "MBI5252" }, { nome: "", ano: 2019 }, { nome: "Velho", ano: 1800 }] }).lotes;
b.igual(l3, [{ nome: "Lote 3", ano: 2018, obs: "MBI5252" }, { nome: "Velho", ano: 0, obs: "" }], "lote sem nome sai; ano absurdo vira 0");
b.igual(limpaGab({ ...base, lotes: Array.from({ length: 25 }, (_, i) => ({ nome: "L" + i, ano: 2020 })) }).lotes.length, 20, "no máximo 20 lotes");
b.igual(limpaGab({ ...base, ano: 2019, aconf: true, origem: "n-P4_8-120x120" }).ano, 2019, "ano do gabinete");
b.igual([limpaGab({ ...base, aconf: "sim" }).aconf, limpaGab({ ...base, aconf: true }).aconf], [false, true], "a confirmar só com true");
const ida = lerArquivoGabinetes(JSON.parse(JSON.stringify(arquivoGabinetes([limpaGab({ ...base, tensao: 380, ano: 2020, lotes: [{ nome: "A", ano: 2020 }] })], "2026-12-18T00:00:00Z"))));
b.igual([ida.itens[0].gab.tensao, ida.itens[0].gab.ano, ida.itens[0].gab.lotes.length], [380, 2020, 1], "exportar e importar mantém tensão, ano e lotes");
b.igual(lerArquivoGabinetes({ tipo: TIPO_ARQ, versao: 1, gabinetes: [{ id: "a", nome: "Antigo", rx: 128, ry: 128, mw: 0.5, mh: 0.5 }] }).recusados.length, 0, "arquivo antigo, sem campos novos, é aceito");
b.ok(conferirGab({ ...base, aconf: true }).aviso.indexOf("a confirmar") >= 0, "gabinete a confirmar entra com aviso");
b.igual(planejarMescla([limpaGab(base)], [{ gab: limpaGab({ ...base, lotes: [{ nome: "X", ano: 2021 }] }) }], {}, () => "x").acoes[0].tipo, "atualiza", "só os lotes mudaram: atualiza");

// lista nativa (aba Gabinetes)
const nat = nativos();
b.igual(nat.length, 24, "24 nativos: 16 de fábrica e 8 do catálogo");
b.igual(new Set(nat.map(g => g.id)).size, 24, "ids dos nativos são únicos");
b.ok(CATALOGO.every(g => conferirGab(g).motivo === "" && g.aconf === true && g.pw === 0), "catálogo passa na conferência, a confirmar e sem potência inventada");
const p48 = CATALOGO.find(g => g.id === "n-P4_8-120x120");
b.igual([p48.mw, p48.mh, pitchMm(p48)], [0.576, 0.576, 4.8], "P4.8 120x120: 576 mm, pitch 4,8");
b.igual(CATALOGO.find(g => g.id === "n-P6_67-288x144").mw, 1.921, "P6.67 288x144: 1921 mm");
const u1 = usarNativo("n-P4_8-120x120", ids);
b.igual([u1.origem, u1.aconf, u1.id === "n-P4_8-120x120"], ["n-P4_8-120x120", true, false], "usar nativo: id novo, origem e a confirmar");
salvarGab(u1);
b.igual(usarNativo("n-P4_8-120x120", ids), null, "usar o mesmo nativo duas vezes não duplica");
b.igual(usarNativo("6", ids), null, "nativo de fábrica já na biblioteca: nada a copiar");

b.fim();

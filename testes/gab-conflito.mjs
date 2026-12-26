// Gabinete do arquivo com o mesmo id de um da biblioteca (node testes/gab-conflito.mjs): o projeto importado usa o
// que veio no arquivo, com outro id, e o cadastro local não muda.
import { GAB, limpaGab, garantirGabs, cabDe } from "../src/modules/gabinetes.js";
import { resolverGabinetes, anexarProjeto, paraV3 } from "../src/modules/modelo.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Conflito de id de gabinete");
const copia = o => JSON.parse(JSON.stringify(o));
const local5 = copia(GAB["5"]);
const doArquivo = { id: "5", marca: "GENERICO", nome: "3.9 50X100", rx: 128, ry: 256, mw: 0.5, mh: 1, peso: 14, pw: 400 };
const painel = (id, gabinete) => ({ id, nome: "P" + id, tipo: "c", gabinete, largura: 2, altura: 2 });
const v2 = { tipo: "ledmap", versao: 2, gabinetes: [doArquivo], extras: [painel("1", "5"), painel("2", "5")] };
const original = copia(v2);

// como o app importa: concilia com a biblioteca e depois acrescenta o que falta
const imp = resolverGabinetes(v2, Object.values(GAB));
garantirGabs(imp.gabinetes);
const usado = cabDe({ cab: imp.extras[0].gabinete, kind: "c" });
b.igual([usado.marca, usado.nome, usado.ry], ["GENERICO", "3.9 50X100", 256], "o painel usa o gabinete do arquivo");
b.ok(imp.extras[0].gabinete !== "5" && imp.extras[1].gabinete === imp.extras[0].gabinete, "os painéis apontam o id novo");
b.ok(limpaGab({ ...imp.gabinetes[0] }) !== null, "o id novo é válido");
b.igual(copia(GAB["5"]), local5, "o cadastro local não muda");
b.igual(v2, original, "o objeto de entrada não muda");

// importar o mesmo arquivo de novo reaproveita a cópia
const de_novo = resolverGabinetes(v2, Object.values(GAB));
b.igual(de_novo.extras[0].gabinete, imp.extras[0].gabinete, "reimportar não cria outra cópia");

// mesmos dados (ou id livre): nada muda
const igual = { tipo: "ledmap", versao: 2, gabinetes: [local5], extras: [painel("1", "5")] };
b.ok(resolverGabinetes(igual, Object.values(GAB)) === igual, "gabinete idêntico: arquivo como veio");

// mesmo nome e dados diferentes: a cópia se distingue pelo nome, e reimportar também a reaproveita
const revisado = { tipo: "ledmap", versao: 2, gabinetes: [{ ...local5, peso: 99 }], extras: [painel("1", "5")] };
const rev = resolverGabinetes(revisado, Object.values(GAB));
b.igual(rev.gabinetes[0].nome, local5.nome + " (importado)", "cópia de mesmo nome leva (importado)");
garantirGabs(rev.gabinetes);
b.igual(resolverGabinetes(revisado, Object.values(GAB)).extras[0].gabinete, rev.extras[0].gabinete, "reimportar a cópia renomeada não duplica");

// v3: todos os palcos são remapeados
const v3 = { tipo: "ledmap", versao: 3, gabinetes: [{ ...doArquivo, peso: 15 }], palcos: [
  { id: "s1", extras: [painel("1", "5")] }, { id: "s2", extras: [painel("2", "5"), painel("3", "6")] }] };
const r3 = resolverGabinetes(v3, Object.values(GAB));
const novo = r3.gabinetes[0].id;
b.igual(r3.palcos.map(p => p.extras.map(e => e.gabinete)), [[novo], [novo, "6"]], "v3: os dois palcos apontam o id novo");

// trazer palco de outro arquivo: conflito com o projeto aberto e com a biblioteca
const aberto = paraV3({ tipo: "ledmap", versao: 2, gabinetes: [{ ...doArquivo, id: "u1", nome: "Do aberto" }], extras: [painel("1", "u1")] });
const outro = { tipo: "ledmap", versao: 2, gabinetes: [{ ...doArquivo, id: "u1", nome: "Do outro" }, { ...doArquivo, peso: 16 }], extras: [painel("1", "u1"), painel("2", "5")] };
const an = anexarProjeto(aberto, outro, "Outro", Object.values(GAB)).projeto;
const porId = Object.fromEntries(an.gabinetes.map(g => [g.id, g]));
b.igual(an.palcos.map(p => p.extras.map(e => porId[e.gabinete] && porId[e.gabinete].nome)), [["Do aberto"], ["Do outro", "3.9 50X100"]], "cada palco fica com o seu gabinete");
b.ok(an.palcos[1].extras[1].gabinete !== "5", "o 5 trazido não toma o lugar do 5 da biblioteca");

b.fim();

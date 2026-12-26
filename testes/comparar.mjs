// Comparativo de tensões (node testes/comparar.mjs): corrente por fio, neutro, gerador e o 220 V trifásico.
import * as E from "../src/modules/eletrica-calc.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Comparativo de tensões");
const S = 149565, n = (l) => l.map(Math.round), igual3 = [1 / 3, 1 / 3, 1 / 3];
const atual = (vk, partes) => n(E.correntes(vk, S, partes).linhas);

b.igual(atual("380_tri", igual3), [227, 227, 227], "380 trifásico equilibrado");
b.igual(atual("220_tri", igual3), [393, 393, 393], "220 trifásico equilibrado (S / 220√3)");
b.igual(atual("380_bi", [0.5, 0.5]), [340, 340], "380 bifásico");
b.igual(atual("220_bi", [1]), [680], "220 bifásico: um circuito só");
b.igual(Math.round(E.correntes("380_tri", S, igual3).neutro), 0, "neutro zero no equilíbrio");
b.igual(Math.round(E.correntes("380_bi", S, [0.5, 0.5]).neutro), 340, "no bifásico o neutro carrega como a fase");
b.igual(Math.round(E.geradorMin("380_tri", E.correntes("380_tri", S, igual3))), 187, "gerador equilibrado = S × 1,25");
b.igual(Math.round(E.geradorMin("380_tri", E.correntes("380_tri", S, [0.6, 0.2, 0.2]))), 337, "uma fase com 60% puxa o gerador");

const cabos = [1, 2, 3, 4, 5, 6].map((i) => ({ n: i, A: 10 }));
const com = (vk) => cabos.map((c, i) => ({ ...c, fase: E.phaseOf(i + 1, E.VOLT[vk]) }));
b.igual(E.phaseBalance(com("220_tri"), E.VOLT["220_tri"]).map((f) => f.A), [34.6, 34.6, 34.6], "220 trifásico: 20 + 20 A com 60° dão 34,6 A no fio");
b.igual(E.phaseBalance(com("380_tri"), E.VOLT["380_tri"]).map((f) => f.A), [20, 20, 20], "380 trifásico soma direto");
b.igual(E.partesDoPalco(cabos.slice(0, 4), "380_tri").map((v) => v * 100), [50, 25, 25], "partes do palco seguem o rodízio");
b.fim();

import { PRONTOS, limpaCamadas, camadasDe, listaPresets, limpaMeus, chaveDe } from "../src/modules/preset-mapa.js";
let falhas = 0;
const ok = (c, m) => { if (!c) { falhas++; console.log("FALHOU: " + m); } };
const igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " → " + JSON.stringify(a) + " esperado " + JSON.stringify(b));

igual(camadasDe("mapa"), { fundo: "painel", texto: "medidas", grade: true, numeros: true, geometria: false, barras: false }, "mapa de gabinetes: cor por painel, sem ficha sobre ficha");
igual(limpaCamadas({ fundo: "xx", texto: 3, grade: "s", barras: true }), { fundo: "painel", texto: "", grade: false, numeros: false, geometria: false, barras: true }, "valor estranho cai no padrão");
igual(limpaMeus([{ nome: "  Show  ", c: { fundo: "preto" } }, { nome: "", c: {} }, null, { nome: "Show", c: { fundo: "branco" } }]).map(p => [p.nome, p.c.fundo]), [["Show", "branco"]], "nome repetido fica o último; sem nome sai");
const meus = [{ nome: "Show", c: limpaCamadas({ fundo: "preto", texto: "nome" }) }];
ok(listaPresets(meus).length === Object.keys(PRONTOS).length + 1 && listaPresets(meus).pop().join() === "meu:Show,Show", "os meus vêm depois dos prontos");
igual(camadasDe("meu:Show", meus), meus[0].c, "camadas de um preset meu");
ok(camadasDe("meu:Outro", meus) === null, "preset que não existe");
ok(chaveDe(camadasDe("cabos"), "", meus) === "cabos" && chaveDe(meus[0].c, "meu:Show", meus) === "meu:Show", "reconhece o preset pelas camadas");
ok(chaveDe(limpaCamadas({ fundo: "branco", grade: true }), "branco", meus) === "", "mexido vira personalizado");

console.log(falhas ? falhas + " falha(s)." : "Preset de mapa: tudo certo.");
if (falhas) process.exit(1);

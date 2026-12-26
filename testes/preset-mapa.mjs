import { PRONTOS, limpaCamadas, camadasDe, listaPresets, limpaMeus, chaveDe, limpaEstilo, FAIXAS } from "../src/modules/preset-mapa.js";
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

igual(limpaEstilo(), { caboCor: "#ffffff", caboEsp: 1, numCor: "#ffffff", numTam: 1, nomeCor: "#ffffff", nomeTam: 1, etqCor: "#0b0d10", etqTam: 1 }, "estilo padrão: tudo branco e médio, etiqueta escura");
igual(limpaEstilo({ caboCor: "#FF8800", caboEsp: "1.8", numCor: "#000000", numTam: "1.3", nomeCor: "#00FF00", nomeTam: 0.75, etqCor: "#FFFFFF", etqTam: 1.6 }), { caboCor: "#ff8800", caboEsp: 1.8, numCor: "#000000", numTam: 1.3, nomeCor: "#00ff00", nomeTam: 0.75, etqCor: "#ffffff", etqTam: 1.6 }, "cores e tamanhos escolhidos");
igual(limpaEstilo({ caboCor: "vermelho", caboEsp: "x", numTam: null }), limpaEstilo(), "valor estranho cai no padrão");
igual([limpaEstilo({ numTam: 9, caboEsp: 0.01 }).numTam, limpaEstilo({ caboEsp: 0.01 }).caboEsp], [FAIXAS.numTam[1], FAIXAS.caboEsp[0]], "fora da faixa fica no limite");
ok(limpaEstilo({ nomeTam: "2.35" }).nomeTam === 2.35, "qualquer valor dentro da faixa vale (slider)");

console.log(falhas ? falhas + " falha(s)." : "Preset de mapa: tudo certo.");
if (falhas) process.exit(1);

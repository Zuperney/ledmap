// Checagem pré-show (node testes/checagem.mjs): erros antes de alertas, um item por assunto.
import * as A from "../src/modules/auto-cabos.js";
import { estadoCarga, limitePx } from "../src/modules/sinal.js";
import { checagemPreShow, FASES_LIMITE } from "../src/modules/checagem.js";
import { lerProjeto, celulasDoProjeto, bancada } from "./util-projeto.mjs";

const b = bancada("Checagem pré-show");

// projeto limpo: nada a apontar
const limpo = checagemPreShow({ margem: 90, portas: [{ nome: "Porta 1", estado: "ok", pct: 80, saltos: 0 }], semPorta: 0, screens: [{ nome: "S", usadas: 1, min: 1, max: 20 }], telas: [{ nome: "A" }], fases: [{ screen: "S", fases: [{ fase: "R", A: 10 }, { fase: "S", A: 9 }, { fase: "T", A: 9 }] }], cabosEnergia: [{ nome: "Cabo 1", pct: 50 }] });
b.igual([limpo.erros, limpo.alertas], [0, 0], "projeto em ordem: nenhum erro nem alerta");

// nada cabeado: conta como erro nos Documentos, marcado como etapa por fazer; cabeado pela metade é erro comum
b.igual(checagemPreShow({ semPorta: 16, portas: [] }).itens.map(i => [i.nivel, !!i.falta]), [["erro", true]], "nada cabeado: falta fazer");
b.igual(checagemPreShow({ semPorta: 3, portas: [{ nome: "Porta 1", estado: "ok", pct: 50, saltos: 0 }] }).itens.map(i => !!i.falta), [false], "cabeado pela metade: erro comum");

// cada assunto vira um item, erros primeiro
const r = checagemPreShow({
  margem: 90,
  portas: [
    { nome: "P1", estado: "bad", pct: 104, saltos: 0 }, { nome: "P2", estado: "alerta", pct: 95, saltos: 0 },
    { nome: "P3", estado: "alerta", pct: 100, saltos: 1 }, { nome: "P4", estado: "oc", pct: 101, saltos: 0 }, { nome: "P5", estado: "ok", pct: 50, saltos: 2 }
  ],
  semPorta: 3,
  screens: [{ nome: "Centro", usadas: 22, min: 15, max: 20 }],
  telas: [{ nome: "IMAG E", fora: true }, { nome: "Centro", sobreposta: true }, { nome: "IMAG D", sobreposta: true }],
  fases: [{ screen: "Centro", fases: [{ fase: "R", A: 30 }, { fase: "S", A: 20 }, { fase: "T", A: 10 }] }],
  cabosEnergia: [{ nome: "Cabo 1", pct: 110 }, { nome: "Cabo 2", pct: 85 }, { nome: "Cabo 3", pct: 60 }]
});
b.igual(r.erros, 6, "erros: porta acima do limite, sem porta, portas a mais, fora do canvas, sobreposição, cabo de energia");
b.igual(r.alertas, 5, "alertas: overclock, margem, saltos, cabo acima de 80%, fases");
b.ok(r.itens.slice(0, r.erros).every(i => i.nivel === "erro"), "erros vêm antes dos alertas");
const margem = r.itens.find(i => /margem/.test(i.texto));
b.igual(margem && margem.nomes, ["P2", "P3"], "as portas em alerta viram um item só, com os nomes");
b.ok(/P5 \(2 saltos\)/.test(r.itens.find(i => /vão/.test(i.texto)).texto), "saltos contados por porta");
b.ok(/diferença de 67%/.test(r.itens.find(i => /fases/.test(i.texto)).texto), "desequilíbrio de fases medido sobre a fase mais carregada");
b.ok(/22 de 20/.test(r.itens.find(i => /processador tem/.test(i.texto)).texto), "Screen com mais portas que o máximo");

// processador escolhido (F2): cada problema do processador vira um erro, com as Screens que ele leva
const pr = checagemPreShow({ processadores: [
  { nome: "VX1000", screens: ["A", "B"], problemas: [{ nivel: "erro", texto: "11 portas em uso, o processador tem 10." }, { nivel: "erro", texto: "Largura de 11000 px, acima do máximo de 10240 px." }] },
  { nome: "H9", screens: ["Arena"], problemas: [] }
] });
b.igual([pr.erros, pr.alertas], [2, 0], "dois problemas no VX1000, nenhum no H9");
b.ok(/^VX1000 \(A, B\): 11 portas em uso/.test(pr.itens[0].texto) && pr.itens[0].area === "Processador", "o item diz o processador e as Screens");

// meio físico (F3): cada problema do trecho vira um item, com a Screen
const mf = checagemPreShow({ trechos: [{ nome: "Igloo", problemas: [{ nivel: "erro", texto: "140 m passa do limite de 100 m do cabo de rede. Use fibra com conversor." }] }, { nome: "Arena", problemas: [] }] });
b.igual([mf.erros, mf.alertas], [1, 0], "um erro de meio físico");
b.ok(mf.itens[0].area === "Meio físico" && /^Igloo, processador até o LED: 140 m/.test(mf.itens[0].texto), "o item diz a Screen e o trecho");

// fluxo do palco (genlock): vira item da área Fluxo
const fx = checagemPreShow({ fluxo: [{ nivel: "alerta", texto: "2 processadores no palco sem genlock: as telas trocam de quadro em momentos diferentes e saem de fase entre si." }] });
b.igual([fx.erros, fx.alertas, fx.itens[0].area], [0, 1, "Fluxo"], "genlock: alerta na área Fluxo");

// limiar das fases
b.igual(FASES_LIMITE, 20, "limiar de desequilíbrio de fases");
const f20 = checagemPreShow({ fases: [{ screen: "S", fases: [{ fase: "R", A: 10 }, { fase: "S", A: 8 }] }] });
b.igual(f20.alertas, 0, "20% de diferença não alerta");
const f21 = checagemPreShow({ fases: [{ screen: "S", fases: [{ fase: "R", A: 10 }, { fase: "S", A: 7.9 }] }] });
b.igual(f21.alertas, 1, "21% de diferença alerta");
b.igual(checagemPreShow({ fases: [{ screen: "S", fases: [{ fase: "R", A: 0 }, { fase: "S", A: 0 }] }] }).alertas, 0, "sem carga: sem alerta de fase");

// lista longa é encurtada
const muitas = checagemPreShow({ margem: 90, portas: Array.from({ length: 15 }, (_, i) => ({ nome: "Porta " + (i + 1), estado: "alerta", pct: 100, saltos: 0 })) });
b.ok(/e mais 9/.test(muitas.itens[0].texto), "15 portas: mostra 6 nomes e 'e mais 9'");
b.igual(muitas.itens[0].nomes.length, 15, "mas guarda os 15 nomes");

// Prime Rock: Arena distribuída no Contínuo dá 15 portas em alerta e nenhum erro de sinal
const o = lerProjeto("../exemplos/prime-rock-arena-h9.json"), cells = celulasDoProjeto(o), lim = limitePx(o.cabeamento.sinal);
const portas = A.planejar(cells, lim, false, { routing: "updown", corner: "bl", salto: 0 }).map((p, i) => {
  const load = A.areaRet(p), e = estadoCarga(load, lim, 90);
  return { nome: "Porta " + (i + 1), estado: e === "excede" ? "bad" : e, pct: Math.round(load / lim * 100), saltos: A.diagnostico(p, 40).saltos };
});
const arena = checagemPreShow({ margem: 90, portas, semPorta: 0, screens: [{ nome: "H9", usadas: 15, min: 15, max: 20 }] });
b.igual([arena.erros, arena.alertas], [0, 1], "Arena: nenhum erro, um alerta (margem)");
b.igual(arena.itens[0].nomes.length, 15, "Arena: as 15 portas no alerta de margem");


// erro da elétrica nunca some em silêncio; fases do palco inteiro
const ee = checagemPreShow({ erroEletrica: "x is not defined" });
b.igual([ee.erros, /cálculo da elétrica falhou/.test(ee.itens[0].texto)], [1, true], "cálculo da elétrica que falha vira erro na checagem");
const palcoDesq = checagemPreShow({ fasesTotal: [{ fase: "RS", A: 0 }, { fase: "R", A: 30 }, { fase: "S", A: 10 }], fases: [{ screen: "A", fases: [{ fase: "R", A: 10, cabos: 1 }, { fase: "S", A: 0, cabos: 0 }, { fase: "T", A: 0, cabos: 0 }] }] });
b.igual([palcoDesq.alertas, /Palco inteiro/.test(palcoDesq.itens[0].texto)], [1, true], "fases do palco inteiro desequilibradas; Screen de um cabo só não alerta sozinha");

// gabinete com dados a confirmar
const gc1 = checagemPreShow({ gabsAConfirmar: ["P4.8 120×120"] });
b.igual([gc1.alertas, /P4\.8 120×120/.test(gc1.itens[0].texto), /a confirmar/.test(gc1.itens[0].texto)], [1, true, true], "gabinete a confirmar em uso vira alerta com o nome");
b.igual([checagemPreShow({ gabsAConfirmar: [] }).alertas, checagemPreShow({}).alertas], [0, 0], "sem gabinete a confirmar: nenhum alerta");

b.fim();

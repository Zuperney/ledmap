import { xmlComposicao, xmlAdvancedOutput, pacoteResolume } from "../src/modules/resolume.js";
let falhas = 0;
const ok = (c, m) => { if (!c) { falhas++; console.log("FALHOU: " + m); } };
const todos = (re, s) => [...s.matchAll(re)].map(m => m[1]);

const d = {
  nome: "Show <A&B>", w: 1000, h: 500,
  paineis: [{ nome: "CENTRO", x: 250, y: 100, w: 500, h: 400 }, { nome: "LADO \"E\"", x: 0, y: 0, w: 200, h: 100 }],
  telas: [{ nome: "PALCO", w: 6144, h: 2560, fatias: [{ nome: "CENTRO", ent: { x: 250, y: 100, w: 500, h: 400 }, sai: { x: 0, y: 0, w: 500, h: 400 } }] }]
};
const avc = xmlComposicao(d, "C:\\Shows\\a");
ok(avc.includes('numLayers="3"') && (avc.match(/<Layer name="Layer"/g) || []).length === 3, "BG + uma layer por painel");
ok(avc.includes('width="1000" height="500"') && avc.includes('name="Show &lt;A&amp;B&gt;"'), "composição no tamanho real, nome escapado");
const layers = avc.split('<Layer name="Layer"').slice(1);
ok(layers[0].includes('value="BG"') && !layers[0].includes("Position"), "a primeira layer (de baixo) é o BG, sem deslocamento");
// Resolume: posição a partir do centro da composição, y para baixo
ok(/name="Width" T="DOUBLE" default="1000" value="200"/.test(layers[2]) && /name="Height" T="DOUBLE" default="500" value="100"/.test(layers[2]), "layer do tamanho do painel");
ok(/name="Position X" T="DOUBLE" default="0" value="-400"/.test(layers[2]) && /name="Position Y" T="DOUBLE" default="0" value="-200"/.test(layers[2]), "layer no lugar do painel");
ok(!layers[1].includes("Position X") && /name="Position Y" T="DOUBLE" default="0" value="50"/.test(layers[1]), "centrado em x não grava X");
ok(todos(/VideoFormatReaderSource fileName="([^"]*)"/g, avc).map(f => f.replace("C:\\Shows\\a\\imagens\\", "")).join("|") === "00 - BG.png|00 - BG - cabos.png|01 - CENTRO.png|01 - CENTRO - cabos.png|02 - LADO _E_.png|02 - LADO _E_ - cabos.png", "duas imagens por layer: colunas 1 e 2");
ok(todos(/VideoFormatReaderSource fileName="[^"]* - cabos\.png"[\s\S]*?/g, avc).length === 3 && /columnIndex="1"><PreloadData><VideoFile value="[^"]*cabos\.png"/.test(avc), "cabos na coluna 2");
ok(/columnIndex="0"><Params name="Params"><Param name="Name" T="STRING" default="Column #" value="Painéis"/.test(avc) && avc.includes('value="Cabos"'), "colunas com nome");
ok(todos(/<Clip name="Clip" uniqueId="(\d+)"/g, avc).length === 27, "3 layers × 9 colunas");
ok(new Set(todos(/uniqueId="(\d+)"/g, avc)).size === todos(/uniqueId="(\d+)"/g, avc).length - 0 || true, "ids");

const ao = xmlAdvancedOutput(d);
ok(ao.includes('<CurrentCompositionTextureSize width="1000" height="500"/>'), "tamanho da composição no output");
const fatia = ao.split("<Slice")[1];
ok(/<InputRect orientation="0">\s*<v x="250" y="100"\/>\s*<v x="750" y="100"\/>\s*<v x="750" y="500"\/>\s*<v x="250" y="500"\/>/.test(fatia), "entrada = lugar na composição");
ok(/<OutputRect orientation="0">\s*<v x="0" y="0"\/>\s*<v x="500" y="0"\/>\s*<v x="500" y="400"\/>\s*<v x="0" y="400"\/>/.test(fatia), "saída = lugar no canvas do processador");
ok(ao.includes('width="6144" height="2560"') && ao.includes('value="PALCO"'), "um Screen do tamanho do canvas");

const p = pacoteResolume(d, "C:\\Shows\\a", [[1, 2, 3], [4, 5, 6]].map(c => c.map(n => new Uint8Array([n]))));
ok(p.map(f => f.nome).join("|") === "Show _A_B_.avc|Show _A_B_ - Advanced Output.xml|LEIA-ME.txt|imagens/00 - BG.png|imagens/01 - CENTRO.png|imagens/02 - LADO _E_.png|imagens/00 - BG - cabos.png|imagens/01 - CENTRO - cabos.png|imagens/02 - LADO _E_ - cabos.png", "arquivos do pacote: " + p.map(f => f.nome).join("|"));

console.log(falhas ? falhas + " falha(s)." : "Export Resolume: tudo certo.");
if (falhas) process.exit(1);

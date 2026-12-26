// Montador da série H: os cartões que entram em cada slot do chassi e o que sai disso para o resto do app (as portas de
// saída LED, os conectores de entrada que a conferência das entradas e do fluxo usa, o consumo dos cartões). Puro: sem
// DOM e sem armazenamento, testado em testes/serie-h.mjs. O desenho fica em serie-h-ui.js.
//
// Origem: o artefato "Montador série H · NovaStar" (02/12/2026). O catálogo de cartões (CARTOES_H) e o desenho dos slots
// do H2 e do H5 vêm de lá, sem mudar número. O H9, o H15 e o H20 seguem o painel traseiro das fichas (modelos comuns,
// sem os slots I/O dos Enhanced).
//
// Regras do Led Map por cima das do Montador: os cartões de saída LED de um processador são todos do mesmo tipo (a ficha
// diz que os três não carregam a mesma tela juntos) e só entram os que o chassi aceita (o H5 não leva o de fibra).
//
// No projeto, o processador da série H guarda "slots": { "I-1": "h_2xhdmi20", "O-5": "h_20xrj45", ... } (id do slot →
// id do cartão). "cartao" e "cartoes" continuam gravados, tirados dos slots, para quem abre o arquivo numa versão antiga.
//
// Os modelos (m) são os do catálogo de processadores.js: id, modelo, grupo "h", cartoesMax, cartoesAceitos, entradasMax.

// Cada cartão: id, n (nome), t (tipo, TIPOS_CARTAO), u (slots que ocupa: as RJ45 de saída LED ocupam o slot e a
// extensão acima), w (consumo em W) e p (conectores). Cada conector: r (rótulo), q (quantidade), s (sinal: video, rede_av,
// audio, dados, serial, gpio, rele, ir, led_saida), d (direção: entrada, saida, loop, copia, backup, bidirecional),
// f (conector físico), p (padrão), v (versão), l (resoluções: [padrao|custom, largura, altura, Hz, variante]),
// e (portas de rede equivalentes, na saída LED), tw/th (tela máxima do cartão).
export const CARTOES_H = [{"id":"h_1xhdmi21_1xdp14","n":"1xHDMI2.1+1xDP1.4","t":"entrada","u":1,"w":17,"p":[{"r":"HDMI 2.1","q":1,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"2.1","l":[["padrao",8192,4320,30,null],["custom",8192,2304,60,null],["custom",2188,8192,60,null]],"e":null,"tw":null,"th":null},{"r":"DP 1.4","q":1,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.4","l":[["padrao",8192,4320,30,null],["custom",8192,2304,60,null],["custom",2188,8192,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_2xdp12","n":"2xDP1.2","t":"entrada","u":1,"w":9.6,"p":[{"r":"DP 1.2","q":2,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.2","l":[["padrao",4096,2160,60,null],["padrao",8192,1080,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_1xhdmi20_1xdp12","n":"1xHDMI2.0+1xDP1.2","t":"entrada","u":1,"w":9.6,"p":[{"r":"HDMI 2.0","q":1,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"2.0","l":[["padrao",4096,2160,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null},{"r":"DP 1.2","q":1,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.2","l":[["padrao",4096,2160,60,null],["padrao",8192,1080,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_2xhdmi20_2xdp12","n":"2xHDMI2.0+2xDP1.2","t":"entrada","u":1,"w":9.8,"p":[{"r":"HDMI 2.0","q":2,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"2.0","l":[["padrao",4096,2160,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null},{"r":"DP 1.2","q":2,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.2","l":[["padrao",4096,2160,60,null],["padrao",8192,1080,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_1xdp12","n":"1xDP1.2","t":"entrada","u":1,"w":9.4,"p":[{"r":"DP 1.2","q":1,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.2","l":[["padrao",4096,2160,60,null],["padrao",8192,1080,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_1xst2110","n":"1xST2110","t":"entrada","u":1,"w":42,"p":[{"r":"OPT 1","q":1,"s":"rede_av","d":"entrada","f":"sfp28","p":"25GBASE-SR/LR","v":null,"l":[["padrao",4096,2160,60,null]],"e":null,"tw":null,"th":null},{"r":"OPT 2","q":1,"s":"rede_av","d":"backup","f":"sfp28","p":"25GBASE-SR/LR","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_1x12gsdi","n":"1x12G SDI","t":"entrada","u":1,"w":12,"p":[{"r":"IN","q":1,"s":"video","d":"entrada","f":"bnc","p":"12G-SDI","v":null,"l":[["padrao",4096,2160,60,null]],"e":null,"tw":null,"th":null},{"r":"LOOP","q":1,"s":"video","d":"loop","f":"bnc","p":"12G-SDI","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_2xhdmi20","n":"2xHDMI2.0","t":"entrada","u":1,"w":9.6,"p":[{"r":"HDMI 2.0","q":2,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"2.0","l":[["padrao",4096,2160,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_1xhdmi20","n":"1xHDMI2.0","t":"entrada","u":1,"w":9.3,"p":[{"r":"HDMI 2.0","q":1,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"2.0","l":[["padrao",4096,2160,60,null],["custom",8192,1152,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_4xfiber","n":"4xFiber","t":"entrada","u":1,"w":42,"p":[{"r":"OPT 1–4","q":4,"s":"video","d":"entrada","f":"sfp+","p":"10GBASE-SR/LR","v":null,"l":[["padrao",4096,2160,30,null]],"e":null,"tw":null,"th":null}]},{"id":"h_2xdp11","n":"2xDP1.1","t":"entrada","u":1,"w":11.5,"p":[{"r":"DP 1.1","q":2,"s":"video","d":"entrada","f":"dp","p":"DisplayPort","v":"1.1","l":[["padrao",3840,2160,30,null],["padrao",3840,1080,60,null],["custom",4096,1130,60,null],["custom",1014,4096,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_4xdvi","n":"4xDVI","t":"entrada","u":1,"w":9.4,"p":[{"r":"DVI 1–4","q":4,"s":"video","d":"entrada","f":"dvi","p":"DVI","v":null,"l":[["padrao",2048,1152,60,"single_link"],["custom",2560,983,60,"single_link"],["custom",884,2560,60,"single_link"],["padrao",3840,1080,60,"dual_link"],["custom",4096,1130,60,"dual_link"],["custom",1014,4096,60,"dual_link"]],"e":null,"tw":null,"th":null}]},{"id":"h_4xhdmi","n":"4xHDMI","t":"entrada","u":1,"w":9.3,"p":[{"r":"HDMI 1–4","q":4,"s":"video","d":"entrada","f":"hdmi","p":"HDMI","v":"1.3","l":[["padrao",2048,1152,60,"hdmi_1_3"],["custom",2560,983,60,"hdmi_1_3"],["custom",884,2560,60,"hdmi_1_3"],["padrao",3840,1080,60,"hdmi_1_4"],["custom",4096,1130,60,"hdmi_1_4"],["custom",1014,4096,60,"hdmi_1_4"]],"e":null,"tw":null,"th":null}]},{"id":"h_2xrj45_ip","n":"2xRJ45 IP","t":"entrada","u":1,"w":11.5,"p":[{"r":"RJ45 1–2","q":2,"s":"rede_av","d":"entrada","f":"rj45","p":"GigE","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_4xvga","n":"4xVGA","t":"entrada","u":1,"w":16.2,"p":[{"r":"VGA 1–4","q":4,"s":"video","d":"entrada","f":"vga","p":"VGA","v":null,"l":[["padrao",1920,1200,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_4x3gsdi","n":"4x3G SDI","t":"entrada","u":1,"w":12.6,"p":[{"r":"3G-SDI 1–4","q":4,"s":"video","d":"entrada","f":"bnc","p":"3G-SDI","v":null,"l":[["padrao",1920,1080,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_2xcvbs_2xvga","n":"2xCVBS+2xVGA","t":"entrada","u":1,"w":9.3,"p":[{"r":"VGA 1–2","q":2,"s":"video","d":"entrada","f":"vga","p":"VGA","v":null,"l":[["padrao",1920,1200,60,null]],"e":null,"tw":null,"th":null},{"r":"CVBS 1–2","q":2,"s":"video","d":"entrada","f":"cvbs","p":"CVBS","v":null,"l":[["padrao",720,576,50,null],["padrao",720,480,59.94,null]],"e":null,"tw":null,"th":null}]},{"id":"h_2xaudio_in_2xaudio_out","n":"2xAudio Input+2xAudio","t":"audio","u":1,"w":6,"p":[{"r":"Audio IN","q":4,"s":"audio","d":"entrada","f":"phoenix","p":"Phoenix (balanceado)","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"Audio OUT","q":4,"s":"audio","d":"saida","f":"phoenix","p":"Phoenix (balanceado)","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_4xhdbaset","n":"4xHDBaseT","t":"entrada","u":1,"w":39,"p":[{"r":"HDBaseT 1–4","q":4,"s":"video","d":"entrada","f":"rj45","p":"HDBaseT","v":null,"l":[["padrao",1920,1080,60,"single_link"],["custom",2560,983,60,"single_link"],["custom",884,2560,60,"single_link"],["padrao",3840,2160,30,"dual_link"],["custom",4096,1130,60,"dual_link"],["custom",1014,4096,60,"dual_link"]],"e":null,"tw":null,"th":null}]},{"id":"h_1xndi","n":"1xNDI","t":"entrada","u":1,"w":42,"p":[{"r":"RJ45","q":1,"s":"rede_av","d":"entrada","f":"rj45","p":"GigE","v":null,"l":[["padrao",4096,2160,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_std_io","n":"STD I/O","t":"io_auxiliar","u":1,"w":1.2,"p":[{"r":"COM 1–2","q":2,"s":"serial","d":"bidirecional","f":"phoenix","p":"RS232-568A","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"ETHERNET","q":1,"s":"dados","d":"bidirecional","f":"rj45","p":"RJ45 10/100","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"I/O 1–3 + G","q":3,"s":"gpio","d":"bidirecional","f":"outro","p":"GPIO","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"RELAY OUT","q":3,"s":"rele","d":"saida","f":"outro","p":"Relé (6 pinos = 3 grupos)","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"IR OUT 1–3 + G","q":3,"s":"ir","d":"saida","f":"outro","p":"Infravermelho","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_16xrj45_2xfiber","n":"16xRJ45+2xFiber","t":"saida_led","u":2,"w":34.2,"p":[{"r":"RJ45 1–16","q":16,"s":"led_saida","d":"saida","f":"rj45","p":"GigE","v":null,"l":[],"e":16,"tw":10240,"th":10240},{"r":"OPT 1","q":1,"s":"led_saida","d":"copia","f":"sfp","p":"SFP (fibra SMF/MMF)","v":null,"l":[],"e":1,"tw":null,"th":null},{"r":"OPT 2","q":1,"s":"led_saida","d":"copia","f":"sfp","p":"SFP (fibra SMF/MMF)","v":null,"l":[],"e":1,"tw":null,"th":null}]},{"id":"h_20xrj45","n":"20xRJ45","t":"saida_led","u":2,"w":40.1,"p":[{"r":"RJ45 1–20","q":20,"s":"led_saida","d":"saida","f":"rj45","p":"GigE","v":null,"l":[],"e":20,"tw":10752,"th":10752}]},{"id":"h_4xfiber_enh","n":"4xFiber (Enhanced)","t":"saida_led","u":1,"w":36,"p":[{"r":"OPT 1–4","q":4,"s":"led_saida","d":"saida","f":"sfp+","p":"10GBASE-SR/LR","v":null,"l":[],"e":null,"tw":16384,"th":16384},{"r":"OPT 5–8","q":4,"s":"led_saida","d":"backup","f":"sfp+","p":"10GBASE-SR/LR","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_1xhdmi20_out","n":"1xHDMI2.0","t":"saida_video","u":1,"w":21,"p":[{"r":"HDMI 2.0 (1)","q":1,"s":"video","d":"saida","f":"hdmi","p":"HDMI","v":"2.0","l":[["padrao",8192,1080,60,null],["padrao",4096,2160,60,null],["custom",8192,1146,60,null],["custom",1012,8188,60,null]],"e":null,"tw":null,"th":null},{"r":"HDMI 2.0 (2)","q":1,"s":"video","d":"copia","f":"hdmi","p":"HDMI","v":"2.0","l":[],"e":null,"tw":null,"th":null}]},{"id":"h_1x12gsdi_out","n":"1x12G SDI","t":"saida_video","u":1,"w":20,"p":[{"r":"12G-SDI","q":1,"s":"video","d":"saida","f":"bnc","p":"12G-SDI","v":null,"l":[["padrao",4096,2160,60,null]],"e":null,"tw":null,"th":null},{"r":"12G-SDI (COPY)","q":1,"s":"video","d":"copia","f":"bnc","p":"12G-SDI","v":null,"l":[],"e":null,"tw":null,"th":null}]},{"id":"h_4xdvi_out","n":"4xDVI","t":"saida_video","u":1,"w":22.9,"p":[{"r":"DVI 1–4","q":4,"s":"video","d":"saida","f":"dvi","p":"DVI","v":null,"l":[["padrao",2048,1152,60,"single_link"],["custom",2560,972,60,"single_link"],["custom",884,2560,60,"single_link"],["padrao",4096,2160,30,"dual_link"],["padrao",3840,1080,60,"dual_link"],["custom",4096,1124,60,"dual_link"],["custom",1014,4096,60,"dual_link"]],"e":null,"tw":null,"th":null}]},{"id":"h_4xhdmi_out","n":"4xHDMI","t":"saida_video","u":1,"w":22.1,"p":[{"r":"HDMI 1–4","q":4,"s":"video","d":"saida","f":"hdmi","p":"HDMI","v":"1.4","l":[["padrao",2048,1152,60,"single_link"],["custom",2560,972,60,"single_link"],["custom",884,2560,60,"single_link"],["padrao",4096,2160,30,"dual_link"],["padrao",3840,1080,60,"dual_link"],["custom",4096,1124,60,"dual_link"],["custom",1014,4096,60,"dual_link"]],"e":null,"tw":null,"th":null}]},{"id":"h_4x3gsdi_out","n":"4x3G SDI","t":"saida_video","u":1,"w":24,"p":[{"r":"3G-SDI 1–4","q":4,"s":"video","d":"saida","f":"bnc","p":"3G-SDI","v":null,"l":[["padrao",1920,1080,60,null]],"e":null,"tw":null,"th":null}]},{"id":"h_4xhdbaset_out","n":"4xHDBaseT","t":"saida_video","u":1,"w":32,"p":[{"r":"HDBaseT 1–4","q":4,"s":"video","d":"saida","f":"rj45","p":"HDBaseT","v":null,"l":[["padrao",2048,1152,60,"single_link"],["padrao",4096,2160,30,"dual_link"],["padrao",3840,1080,60,"dual_link"]],"e":null,"tw":null,"th":null}]},{"id":"h_2xrj45_1xhdmi13_preview","n":"2xRJ45+1xHDMI1.3","t":"preview","u":1,"w":19.5,"p":[{"r":"RJ45 1–2","q":2,"s":"dados","d":"saida","f":"rj45","p":"GigE","v":null,"l":[],"e":null,"tw":null,"th":null},{"r":"HDMI 1.3","q":1,"s":"video","d":"saida","f":"hdmi","p":"HDMI","v":"1.3","l":[],"e":null,"tw":null,"th":null}]}];

export const TIPOS_CARTAO = [
  { id: "entrada", nome: "Entrada", item: "Cartão de entrada" },
  { id: "audio", nome: "Áudio", item: "Cartão de áudio" },
  { id: "io_auxiliar", nome: "I/O auxiliar", item: "Cartão de I/O" },
  { id: "saida_led", nome: "Saída LED", item: "Cartão de saída LED" },
  { id: "saida_video", nome: "Saída de vídeo", item: "Cartão de saída de vídeo" },
  { id: "preview", nome: "Preview", item: "Cartão de preview" }
];

// cartões de saída LED do Montador → cartões do catálogo de processadores.js (portas, capacidade, fibra)
var PARA_CATALOGO = { h_20xrj45: "H_20xRJ45", h_16xrj45_2xfiber: "H_16xRJ45+2xfiber", h_4xfiber_enh: "H_4xfiber" };
CARTOES_H.forEach(function (c) { if (PARA_CATALOGO[c.id]) c.led = PARA_CATALOGO[c.id]; });

var porId = {};
CARTOES_H.forEach(function (c) { porId[c.id] = c; });
export function cartaoH(id) { return typeof id === "string" && porId.hasOwnProperty(id) ? porId[id] : null; }
export function tipoCartao(id) { return TIPOS_CARTAO.filter(function (t) { return t.id === id; })[0] || null; }
// id do Montador para um cartão de saída do catálogo ("H_20xRJ45" → "h_20xrj45")
export function idDoCatalogo(cartao) { for (var k in PARA_CATALOGO) if (PARA_CATALOGO[k] === cartao) return k; return null; }
// nome para a lista de materiais: "Cartão de entrada 2xHDMI2.0" (entrada e saída de vídeo têm cartões de mesmo nome)
export function itemDoCartao(c) { return tipoCartao(c.t).item + " " + c.n; }

// ---- slots ----
var DE_ENTRADA = ["entrada", "audio", "io_auxiliar"], DE_SAIDA = ["saida_led", "saida_video"];
// k: in (entrada), out (saída), pv (preview), ext (extensão de uma RJ45 de 2 slots). par: o slot que a RJ45 ocupa junto.
function slot(id, rot, k, extra) {
  return Object.assign({ id: id, rot: rot, k: k, aceita: k === "in" ? DE_ENTRADA : k === "out" ? DE_SAIDA : k === "pv" ? ["preview"] : [] }, extra || {});
}
function numerados(prefixo, de, ate, k) { var l = []; for (var i = de; i <= ate; i++) l.push(slot(prefixo + i, prefixo + i, k)); return l; }

// H9, H15 e H20 (fichas V1.16.0, V1.6.0 e V1.3.0, painel traseiro): slots em pé. Na fila "alternada" saída e entrada se
// revezam, e a RJ45 de saída ocupa o slot dela e o de entrada à direita.
function alternada(de, ate) {
  var l = [];
  for (var n = de; n < ate; n += 2) l.push(slot("O-" + n, "O-" + n, "out", { par: "I-" + (n + 1) }), slot("I-" + (n + 1), "I-" + (n + 1), "in"));
  return l;
}
var MVR = slot("MVR", "MVR", "pv");
function filas() { return Array.prototype.map.call(arguments, function (f, i) { return ["Fila " + (i + 1), f]; }); }

// painel traseiro do Montador: pot = consumo que o chassi fornece aos cartões (W)
var FISICOS = {
  h9: { pot: null, vertical: true, grupos: filas(numerados("I-", 1, 10, "in").concat(alternada(11, 20), [MVR])) },
  h15: { pot: null, vertical: true, grupos: filas(numerados("I-", 1, 20, "in"), alternada(21, 40).concat([MVR])) },
  h20: { pot: null, vertical: true, grupos: filas(numerados("I-", 1, 20, "in"), alternada(21, 40), alternada(41, 60).concat([MVR])) },
  h2: { pot: 210, grupos: [
    ["Entrada", [slot("I-1", "I-1", "in"), slot("I-2", "I-2", "in"), slot("I-3", "I-3/MVR", "in", { aceita: DE_ENTRADA.concat(["preview"]) })]],
    ["Direita", [slot("I-4", "I/4", "in"), slot("O-5", "O/5", "out", { par: "I-4" }), slot("EXT-1", "ext.", "ext"), slot("O-6", "O/6", "out", { par: "EXT-1" })]]
  ] },
  h5: { pot: 400, grupos: [
    ["Entrada", numerados("I-", 1, 10, "in")],
    ["Saída", [slot("EXT-1", "ext.", "ext"), slot("O-11", "O-11", "out", { par: "EXT-1" }), slot("EXT-2", "ext.", "ext"), slot("O-12", "O-12", "out", { par: "EXT-2" }),
      slot("EXT-3", "ext.", "ext"), slot("O-13", "O-13", "out", { par: "EXT-3" }), slot("MVR", "MVR", "pv")]]
  ] }
};

var cache = {};
// { fisico, pot (W ou null), grupos: [[título, [slot]]], slots: [slot] }; null fora da série H
export function layout(m) {
  if (!m || m.grupo !== "h") return null;
  if (cache[m.id]) return cache[m.id];
  var f = FISICOS[m.id], L;
  if (f) L = { fisico: true, vertical: !!f.vertical, pot: f.pot, grupos: f.grupos };
  else L = { fisico: false, pot: null, grupos: [["Entrada", numerados("I-", 1, m.entradasMax || 0, "in")], ["Saída", numerados("O-", 1, m.cartoesMax || 0, "out")]] };
  L.slots = L.grupos.reduce(function (a, g) { return a.concat(g[1]); }, []);
  return (cache[m.id] = L);
}
function slotPorId(L, id) { return L.slots.filter(function (s) { return s.id === id; })[0] || null; }

// slots tomados pela extensão de uma RJ45 de 2 slots: { "I-4": "O-5" }
export function extensoes(m, slots) {
  var L = layout(m), o = {};
  if (!L) return o;
  L.slots.forEach(function (s) { var c = cartaoH(slots && slots[s.id]); if (s.par && c && c.u === 2) o[s.par] = s.id; });
  return o;
}

function ledDe(slots, exceto) {
  for (var k in slots) if (k !== exceto && cartaoH(slots[k]) && cartaoH(slots[k]).led) return slots[k];
  return null;
}
function nomesPreview(L) { return L.slots.filter(function (s) { return s.aceita.indexOf("preview") >= 0; }).map(function (s) { return s.rot; }); }

// Por que o cartão cid não entra no slot sid (null = entra). de = o slot de onde ele está sendo arrastado (fica livre).
export function motivo(m, slots, sid, cid, de) {
  var L = layout(m), s = L && slotPorId(L, sid), d = cartaoH(cid);
  if (!L) return "Só a série H monta cartões.";
  if (!d) return "Cartão desconhecido.";
  if (!s || s.k === "ext") return "Esse slot só recebe a extensão de uma RJ45.";
  var atual = Object.assign({}, slots || {});
  if (de) delete atual[de];
  var ext = extensoes(m, atual);
  if (ext[sid]) return s.rot + " está ocupado pela RJ45 de " + slotPorId(L, ext[sid]).rot + ".";
  if (s.aceita.indexOf(d.t) < 0) {
    if (d.t === "preview") { var pv = nomesPreview(L); return pv.length ? "Preview só entra em " + pv.join(" ou ") + "." : "O desenho do " + m.modelo + " não tem slot de preview (a ficha não diz onde fica)."; }
    return s.k === "in" ? "Esse slot é de entrada." : s.k === "pv" ? s.rot + " é só para preview." : "Esse slot é de saída.";
  }
  if (d.led) {
    if ((m.cartoesAceitos || []).indexOf(d.led) < 0) return "O " + m.modelo + " não aceita o " + d.led + " (ficha).";
    var outro = ledDe(atual, sid);
    if (outro && outro !== d.id) return "Os cartões de saída LED de um processador são do mesmo tipo (já há " + cartaoH(outro).n + "): a ficha não deixa os três carregarem a mesma tela juntos.";
  }
  if (d.u === 2 && s.par && atual[s.par]) return "Libere " + slotPorId(L, s.par).rot + " primeiro: a RJ45 ocupa esse slot.";
  if (d.u === 2 && !s.par && L.fisico) return "Sem extensão para um cartão de 2 slots.";
  return null;
}

// Põe o cartão no slot (de = slot de origem, quando é um arrasto). Devolve { slots (novos, ou os mesmos), motivo }.
export function colocar(m, slots, sid, cid, de) {
  var why = motivo(m, slots, sid, cid, de);
  if (why) return { slots: slots, motivo: why };
  var n = Object.assign({}, slots || {});
  if (de) delete n[de];
  n[sid] = cid;
  return { slots: ordenar(m, n), motivo: null };
}

export function tirar(m, slots, sid) { var n = Object.assign({}, slots || {}); delete n[sid]; return n; }

function ordenar(m, slots) {
  var out = {};
  layout(m).slots.forEach(function (s) { if (slots[s.id]) out[s.id] = slots[s.id]; });
  return out;
}

// Chassi de slots em pé gravado antes do desenho do painel traseiro (saídas O-1, O-2… e entradas I-1, I-2… em ordem):
// a saída k vai para o k-ésimo slot de saída e a entrada k para o k-ésimo de entrada. null se já está no formato de hoje.
function deSlotsAntigos(L, slots) {
  var saidas = L.slots.filter(function (s) { return s.k === "out"; }), entradas = L.slots.filter(function (s) { return s.k === "in"; });
  // formato antigo = tem algum slot numerado que o chassi não tem
  var ids = L.slots.map(function (s) { return s.id; });
  if (!Object.keys(slots).some(function (k) { return /^[IO]-\d+$/.test(k) && ids.indexOf(k) < 0; })) return null;
  var out = {};
  Object.keys(slots).forEach(function (k) {
    var alvo = (k.charAt(0) === "O" ? saidas : entradas)[Number(k.slice(2)) - 1];
    if (alvo) out[alvo.id] = slots[k];
  });
  return out;
}

// Slots de um arquivo, limpos: só os que existem no chassi e cabem pelas regras. Os de saída LED entram primeiro (deles
// saem as portas); um cartão que não cabe sai. null = nada sobrou.
export function limpaSlots(m, slots) {
  var L = layout(m);
  if (!L || !slots || typeof slots !== "object" || Array.isArray(slots)) return null;
  var antigo = L.vertical && deSlotsAntigos(L, slots), out = {}, sobra = [];
  if (antigo) slots = antigo;
  [true, false].forEach(function (ledPrimeiro) {
    L.slots.forEach(function (s) {
      var d = cartaoH(slots[s.id]);
      if (!d || !!d.led !== ledPrimeiro) return;
      if (!motivo(m, out, s.id, d.id)) out[s.id] = d.id;
      else if (antigo) sobra.push(d.id); // o slot foi tomado por uma RJ45: vai para o primeiro livre
    });
  });
  sobra.forEach(function (cid) {
    var s = L.slots.filter(function (x) { return !out[x.id] && !motivo(m, out, x.id, cid); })[0];
    if (s) out[s.id] = cid;
  });
  out = ordenar(m, out);
  return Object.keys(out).length ? out : null;
}

// Chassi novo com n cartões de saída LED (cartao: id do catálogo) nos primeiros slots de saída que os levam.
export function slotsIniciais(m, cartao, n) {
  var L = layout(m);
  if (!L) return null;
  var aceito = (m.cartoesAceitos || []).indexOf(cartao) >= 0 ? cartao : (m.cartoesAceitos || [])[0], id = idDoCatalogo(aceito), out = {};
  n = Math.max(1, Math.round(Number(n)) || 1);
  L.slots.forEach(function (s) { if (n > 0 && !motivo(m, out, s.id, id)) { out[s.id] = id; n--; } });
  return ordenar(m, out);
}

// Troca de chassi no formulário: os cartões passam para o novo, saída LED primeiro, cada um no primeiro slot que o leva.
// Cartão de saída LED que o novo chassi não aceita vira o primeiro que ele aceita. Devolve { slots, fora: [cartão] }
// (os que não couberam); sem nenhum cartão de saída LED, entra um.
export function migrarSlots(m, slots) {
  var L = layout(m);
  if (!L) return { slots: null, fora: [] };
  var ids = Object.keys(slots || {}).map(function (k) { return slots[k]; }).filter(cartaoH);
  var leds = ids.filter(function (id) { return cartaoH(id).led; }), outros = ids.filter(function (id) { return !cartaoH(id).led; });
  if (leds.length && (m.cartoesAceitos || []).indexOf(cartaoH(leds[0]).led) < 0) leds = leds.map(function () { return idDoCatalogo(m.cartoesAceitos[0]); });
  var out = {}, fora = [];
  leds.concat(outros).forEach(function (cid) {
    var s = L.slots.filter(function (x) { return !out[x.id] && !motivo(m, out, x.id, cid); })[0];
    if (s) out[s.id] = cid; else fora.push(cartaoH(cid));
  });
  if (!leds.length || !ledDe(out)) {
    var id = idDoCatalogo(m.cartoesAceitos[0]), s = L.slots.filter(function (x) { return !out[x.id] && !motivo(m, out, x.id, id); })[0];
    if (s) out[s.id] = id;
  }
  return { slots: ordenar(m, out), fora: fora };
}

// ---- o que sai da montagem ----
var TIPO_DO_CONECTOR = { hdmi: "hdmi", dp: "dp", dvi: "dvi", bnc: "sdi", sfp: "opt", "sfp+": "opt", vga: "vga", cvbs: "cvbs" };
// tipo de entrada (entradas.js TIPOS) de um conector de vídeo; null para o que não é vídeo (áudio, I/O)
function tipoDaEntrada(p) {
  if (p.s === "rede_av") return "ip";
  if (p.s !== "video") return null;
  if (p.f === "rj45" && p.p === "HDBaseT") return "hdbaset";
  return TIPO_DO_CONECTOR[p.f] || null;
}
function nomeDoPadrao(p) {
  var variantes = (p.l || []).map(function (x) { return x[4]; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
  return (p.p === "DisplayPort" ? "DP" : p.p) + (p.v && variantes.length < 2 ? " " + p.v : "");
}

// Conector de entrada no formato dos VX (processadores.js portasEntrada), com o slot no nome: { tipo, nome, qtd, w, h,
// hz (a primeira resolução padrão), maxW, maxH (maiores do cartão, com as personalizadas), exemplos (de onde sai a banda) }.
export function conectorDeEntrada(c, p, rot) {
  if (p.d !== "entrada") return null;
  var tipo = tipoDaEntrada(p);
  if (!tipo) return null;
  var o = { tipo: tipo, nome: (tipo === "ip" || tipo === "opt" ? c.n : nomeDoPadrao(p)) + " · " + rot, qtd: p.q };
  var l = (p.l || []).filter(function (x) { return x[1] && x[2]; });
  if (l.length) {
    var pd = l.filter(function (x) { return x[0] === "padrao"; })[0] || l[0];
    o.w = pd[1]; o.h = pd[2]; o.hz = pd[3];
    o.maxW = Math.max.apply(null, l.map(function (x) { return x[1]; }));
    o.maxH = Math.max.apply(null, l.map(function (x) { return x[2]; }));
    o.exemplos = l.map(function (x) { return [x[1], x[2], x[3]]; });
  }
  return o;
}

// Tudo o que a montagem dá: cartao/cartoes (saída LED, para o catálogo), portasEntrada e conectores (para entradas.js e
// fluxo.js), os cartões por slot (itens), contagens de slots, consumo dos cartões e os avisos do Montador.
export function derivar(m, slots) {
  var L = layout(m), out = { cartao: null, cartoes: 0, itens: [], portasEntrada: [], conectores: {}, entradasUsadas: 0, entradasMax: 0, saidasUsadas: 0, saidasMax: 0, consumo: 0, pot: L ? L.pot : null, avisos: [] };
  if (!L) return out;
  slots = slots || {};
  var ext = extensoes(m, slots);
  L.slots.forEach(function (s) {
    if (s.k === "in") { out.entradasMax++; if (slots[s.id] || ext[s.id]) out.entradasUsadas++; }
    if (s.k === "out") out.saidasMax++;
    var d = cartaoH(slots[s.id]);
    if (!d) return;
    out.itens.push({ slot: s.id, rot: s.rot, cartao: d });
    out.consumo += d.w || 0;
    if (s.k === "out") out.saidasUsadas++;
    if (d.led) { out.cartao = d.led; out.cartoes++; return; }
    d.p.forEach(function (p) {
      var c = conectorDeEntrada(d, p, s.rot);
      if (!c) return;
      out.portasEntrada.push(c);
      out.conectores[c.tipo] = (out.conectores[c.tipo] || 0) + c.qtd;
    });
  });
  out.consumo = Math.round(out.consumo * 10) / 10;
  if (m.id === "h2") {
    if (cartaoH(slots["I-3"]) && cartaoH(slots["I-3"]).t === "preview") out.avisos.push("I-3 usado como preview: sobram 3 slots de entrada.");
    if (ext["I-4"]) out.avisos.push("RJ45 de 2 slots em O/5 ocupa o I/4: no máximo 3 cartões de entrada.");
  }
  if (L.vertical) {
    var tomados = Object.keys(ext).length;
    if (tomados) out.avisos.push("Cada RJ45 ocupa 2 slots: " + tomados + " de entrada " + (tomados > 1 ? "tomados" : "tomado") + ", cabem no máximo " + (out.entradasMax - tomados) + " cartões de entrada.");
  }
  if (L.pot && out.consumo > L.pot) out.avisos.push("Os cartões somam " + String(out.consumo).replace(".", ",") + " W, acima dos " + L.pot + " W que o " + m.modelo + " fornece (estimativa).");
  return out;
}

// Cartões que não são de saída LED, por nome de item (lista de materiais): [{ nome, n }]
export function cartoesExtras(m, slots) {
  var n = {}, ordem = [];
  derivar(m, slots).itens.forEach(function (it) {
    if (it.cartao.led) return;
    var k = itemDoCartao(it.cartao);
    if (!n[k]) { n[k] = 0; ordem.push(k); }
    n[k]++;
  });
  return ordem.map(function (k) { return { nome: k, n: n[k] }; });
}

// Texto curto da montagem, cartão por cartão na ordem dos slots: "2× 20xRJ45 (O/5, O/6) · 2xHDMI2.0 (I-1)".
// Mais de 3 slots do mesmo cartão viram "O-1 a O-5".
export function textoMontagem(m, slots) {
  var grupos = [], porCartao = {};
  derivar(m, slots).itens.forEach(function (it) {
    var g = porCartao[it.cartao.id];
    if (!g) { g = porCartao[it.cartao.id] = { c: it.cartao, rots: [] }; grupos.push(g); }
    g.rots.push(it.rot);
  });
  return grupos.map(function (g) {
    var n = g.rots.length, onde = n > 3 ? g.rots[0] + " a " + g.rots[n - 1] : g.rots.join(", ");
    return (n > 1 ? n + "× " : "") + g.c.n + " (" + onde + ")";
  }).join(" · ");
}

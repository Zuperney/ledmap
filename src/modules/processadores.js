// Catálogo de processadores (Fase 3 do roadmap, F2). Puro: sem DOM e sem armazenamento, testado em testes/processadores.mjs.
//
// Os números vêm das fichas de especificação da NovaStar (versão e data em "fonte"), lidas em 03/12/2026. Não entra
// número de memória: o que a ficha não diz fica de fora. Confira a ficha atual antes do show; a NovaStar revisa as fichas.
//
// Tudo-em-um (VX): portas e capacidade fixas. Série H: chassi modular; as portas e a capacidade vêm dos cartões de saída
// (um tipo de cartão por processador: a ficha diz que os três cartões não carregam a mesma tela juntos).
//
// No projeto, um processador é uma instância { id: "p1", nome, modelo, cartao, cartoes, slots, reserva }, guardada no topo
// do projeto v3 ("processadores"); cada Screen aponta a sua pelo id ("processador"). Vários Screens podem usar o mesmo.
// Série H montada no Montador (serie-h.js): "slots" diz o cartão de cada slot, e cartao/cartoes saem dos slots.
// A capacidade por porta continua sendo a do painel Sinal (655.360 px a 8 bits e 60 Hz, regra do app); a da ficha
// (650.000 px na série H) aparece só como informação.

import { limpaEntradas, verificarEntradas } from "./entradas.js";
import { fluxoDasEntradas } from "./fluxo.js";
import { limpaSlots, derivar } from "./serie-h.js";

// Cartões de saída da série H (fichas H9 V1.12.0, H2 V1.14.0, H20 V1.3.0, H15 V1.6.0, H5 V1.6.0: mesmos números)
export const CARTOES = [
  {
    id: "H_20xRJ45", nome: "H_20xRJ45 (20 portas)", rj45: 20, opt: 0, portas: 20, capacidade: 13000000, maxW: 10752, maxH: 10752,
    pxPorta: { 8: 650000, 10: 320000 },
    fibra: "Sem fibra.", redundancia: "Backup entre portas de rede."
  },
  {
    id: "H_16xRJ45+2xfiber", nome: "H_16xRJ45+2xfiber (16 portas + 2 OPT)", rj45: 16, opt: 2, portas: 16, capacidade: 10400000, maxW: 10240, maxH: 10240,
    pxPorta: { 8: 650000, 10: 320000 },
    fibra: "2 OPT que copiam a saída: OPT 1 = portas 1–8, OPT 2 = portas 9–16.", redundancia: "Backup entre portas de rede; OPT como cópia para longas distâncias."
  },
  {
    id: "H_4xfiber", nome: "H_4xfiber (4 OPT 10G)", rj45: 0, opt: 4, portas: 32, capacidade: 20800000, maxW: 16384, maxH: 16384,
    pxPorta: null,
    fibra: "4 OPT 10G; cada OPT carrega o mesmo que 8 portas de rede (32 portas equivalentes, com conversor de fibra no palco). Em cópia ou backup, OPT 3 e 4 repetem OPT 1 e 2 (16 portas).",
    redundancia: "Modos independente, cópia e backup entre OPTs."
  }
];

// grupo: "vx" (tudo-em-um) ou "h" (modular). Para a série H: entradas = cartões de entrada; cartoesMax = cartões de saída LED.
// entradasMax (só série H): quantos cartões de entrada o chassi leva, pela ficha (o Montador, serie-h.js, numera os slots).
// portasEntrada (só VX; na série H montada vêm dos cartões, serie-h.js): cada conector de entrada da ficha, com a resolução padrão (w × h @ hz), a largura e a altura
// máximas em resolução personalizada (maxW, maxH), os exemplos da ficha (de onde sai a banda: o maior w × h × hz) e as
// taxas de quadro aceitas, quando a ficha lista. Sem número na ficha (OPT como entrada), o conector entra só na contagem.
// conectores: quantas entradas de cada tipo (entradas.js), somando portasEntrada (calculado abaixo do catálogo).
var TAXAS_HDMI_VX = [23.98, 24, 25, 29.97, 30, 47.95, 48, 50, 56, 59.94, 60, 70, 71.93, 72, 75, 85, 100, 119.88, 120, 144];
export const CATALOGO = [
  {
    id: "vx400pro", grupo: "vx", fabricante: "NovaStar", modelo: "VX400 Pro", portas: 4, capacidade: 2600000, maxW: 10240, maxH: 8192,
    entradas: ["1× HDMI 2.0 (com loop)", "2× HDMI 1.3", "1× 3G-SDI (com loop)", "1× USB 3.0 (mídia)", "OPT 1 (10G) como entrada ou saída"],
    portasEntrada: [
      { tipo: "hdmi", nome: "HDMI 2.0", qtd: 1, w: 4096, h: 2160, hz: 60, maxW: 8192, maxH: 8188, exemplos: [[4096, 2160, 60], [8192, 1080, 60], [1080, 8188, 60]], taxas: TAXAS_HDMI_VX },
      { tipo: "hdmi", nome: "HDMI 1.3", qtd: 2, w: 1920, h: 1080, hz: 60, maxW: 2048, maxH: 2048, exemplos: [[1920, 1080, 60], [2048, 1080, 60], [1080, 2048, 60]], taxas: TAXAS_HDMI_VX.slice(0, -1) },
      { tipo: "sdi", nome: "3G-SDI", qtd: 1, w: 1920, h: 1080, hz: 60, maxW: 1920, maxH: 1080, exemplos: [[1920, 1080, 60]] },
      { tipo: "usb", nome: "USB 3.0 (mídia, 1920×1080@60 fixo)", qtd: 1 },
      { tipo: "opt", nome: "OPT 1", qtd: 1 }
    ],
    fibra: "2 OPT: OPT 1 envia as portas 1–4 (ou é entrada); OPT 2 copia ou faz backup das 4 portas (ou é loop da OPT 1).",
    redundancia: "Backup entre portas de rede, entre OPT e portas, entre fontes e entre aparelhos.",
    fonte: "NovaStar VX400 Pro All-in-One Controller Specifications V1.0.1 (05/03/2025)"
  },
  {
    id: "vx600pro", grupo: "vx", fabricante: "NovaStar", modelo: "VX600 Pro", portas: 6, capacidade: 3900000, maxW: 10240, maxH: 8192,
    entradas: ["1× HDMI 2.0", "2× HDMI 1.3", "1× 3G-SDI", "1× USB 3.0 (mídia)", "OPT 1 (10G) como entrada ou saída"],
    portasEntrada: [
      { tipo: "hdmi", nome: "HDMI 2.0", qtd: 1, w: 4096, h: 2160, hz: 60, maxW: 8192, maxH: 8188, exemplos: [[4096, 2160, 60], [8192, 1080, 60], [1080, 8188, 60]], taxas: TAXAS_HDMI_VX.concat([240]) },
      { tipo: "hdmi", nome: "HDMI 1.3", qtd: 2, w: 1920, h: 1080, hz: 60, maxW: 2048, maxH: 2048, exemplos: [[1920, 1080, 60], [2048, 1080, 60], [1080, 2048, 60]], taxas: TAXAS_HDMI_VX.concat([240]) },
      { tipo: "sdi", nome: "3G-SDI", qtd: 1, w: 1920, h: 1080, hz: 60, maxW: 1920, maxH: 1080, exemplos: [[1920, 1080, 60]] },
      { tipo: "usb", nome: "USB 3.0 (mídia, 1920×1080@60 fixo)", qtd: 1 },
      { tipo: "opt", nome: "OPT 1", qtd: 1 }
    ],
    fibra: "2 OPT: OPT 1 envia as portas 1–6 (ou é entrada); OPT 2 copia ou faz backup das 6 portas.",
    redundancia: "Backup entre portas de rede, entre OPT e portas, entre fontes e entre aparelhos.",
    fonte: "NovaStar VX600 Pro All-in-One Controller Specifications V1.3.0 (11/02/2026)"
  },
  {
    id: "vx600", grupo: "vx", fabricante: "NovaStar", modelo: "VX600", portas: 6, capacidade: 3900000, maxW: 10240, maxH: 8192,
    entradas: ["2× HDMI 1.3", "1× DVI", "1× 3G-SDI", "OPT 1 (10G) como entrada ou saída"],
    portasEntrada: [
      { tipo: "hdmi", nome: "HDMI 1.3", qtd: 2, w: 1920, h: 1200, hz: 60, maxW: 3840, maxH: 3840, exemplos: [[1920, 1200, 60], [3840, 648, 60], [800, 2784, 60], [600, 3840, 60]] },
      { tipo: "dvi", nome: "DVI", qtd: 1, w: 1920, h: 1200, hz: 60, maxW: 3840, maxH: 3840, exemplos: [[1920, 1200, 60], [3840, 648, 60], [800, 2784, 60], [600, 3840, 60]] },
      { tipo: "sdi", nome: "3G-SDI", qtd: 1, w: 1920, h: 1080, hz: 60, maxW: 1920, maxH: 1080, exemplos: [[1920, 1080, 60]] },
      { tipo: "opt", nome: "OPT 1", qtd: 1 }
    ],
    fibra: "2 OPT: OPT 1 copia as 6 portas (ou é entrada); OPT 2 copia ou faz backup das 6 portas.",
    redundancia: "Backup entre portas de rede, entre fontes e entre aparelhos.",
    fonte: "NovaStar VX600 All-in-One Controller Specifications V1.7.1 (28/04/2025)"
  },
  {
    id: "vx1000", grupo: "vx", fabricante: "NovaStar", modelo: "VX1000", portas: 10, capacidade: 6500000, maxW: 10240, maxH: 8192,
    entradas: ["2× HDMI 1.4", "2× DVI", "1× 3G-SDI", "OPT 1 (10G) como entrada ou saída"],
    portasEntrada: [
      { tipo: "hdmi", nome: "HDMI 1.4", qtd: 2, w: 3840, h: 1080, hz: 60, maxW: 4092, maxH: 3981, exemplos: [[3840, 1080, 60], [3840, 2160, 30], [4092, 1136, 60], [1060, 3981, 60]] },
      { tipo: "dvi", nome: "DVI (HDMI 1.4)", qtd: 2, w: 3840, h: 1080, hz: 60, maxW: 4092, maxH: 3981, exemplos: [[3840, 1080, 60], [3840, 2160, 30], [4092, 1136, 60], [1060, 3981, 60]] },
      { tipo: "sdi", nome: "3G-SDI", qtd: 1, w: 1920, h: 1080, hz: 60, maxW: 1920, maxH: 1080, exemplos: [[1920, 1080, 60]] },
      { tipo: "opt", nome: "OPT 1", qtd: 1 }
    ],
    fibra: "2 OPT: OPT 1 copia as 10 portas (ou é entrada); OPT 2 copia ou faz backup das 10 portas.",
    redundancia: "Backup entre portas de rede, entre fontes e entre aparelhos.",
    fonte: "NovaStar VX1000 All-in-One Controller Specifications V1.6.0 (08/07/2024)"
  },
  {
    id: "vx2000pro", grupo: "vx", fabricante: "NovaStar", modelo: "VX2000 Pro", portas: 20, capacidade: 13000000, maxW: 16384, maxH: 8192,
    entradas: ["1× DP 1.2", "2× HDMI 2.0", "4× HDMI 1.3", "1× 12G-SDI", "OPT 1 e 2 (10G) como entrada ou saída"],
    portasEntrada: [
      { tipo: "dp", nome: "DP 1.2", qtd: 1, w: 4096, h: 2160, hz: 60, maxW: 8192, maxH: 8188, exemplos: [[4096, 2160, 60], [8192, 1080, 60], [1080, 8188, 60]], taxas: TAXAS_HDMI_VX },
      { tipo: "hdmi", nome: "HDMI 2.0", qtd: 2, w: 4096, h: 2160, hz: 60, maxW: 8192, maxH: 8188, exemplos: [[4096, 2160, 60], [8192, 1080, 60], [1080, 8188, 60]], taxas: TAXAS_HDMI_VX },
      { tipo: "hdmi", nome: "HDMI 1.3", qtd: 4, w: 1920, h: 1080, hz: 60, maxW: 2048, maxH: 2048, exemplos: [[1920, 1080, 60], [2048, 1080, 60], [1080, 2048, 60]], taxas: TAXAS_HDMI_VX.slice(0, -1) },
      { tipo: "sdi", nome: "12G-SDI", qtd: 1, w: 4096, h: 2160, hz: 60, maxW: 4096, maxH: 2160, exemplos: [[4096, 2160, 60]] },
      { tipo: "opt", nome: "OPT 1/2", qtd: 2 }
    ],
    fibra: "4 OPT 10G: OPT 1/2 entrada ou saída (portas 1–10 e 11–20); OPT 3/4 copiam ou fazem backup das portas 1–10 e 11–20.",
    redundancia: "Backup entre portas de rede, entre OPT e portas, entre fontes e entre aparelhos.",
    fonte: "NovaStar VX2000 Pro All-in-One Controller Specifications V1.0.3 (19/06/2025)"
  },
  {
    id: "h2", grupo: "h", fabricante: "NovaStar", modelo: "H2", entradasMax: 4, cartoesMax: 2, cartoesAceitos: ["H_20xRJ45", "H_16xRJ45+2xfiber", "H_4xfiber"],
    entradas: ["até 4 cartões de entrada (16 canais)"],
    redundancia: "Fonte única.",
    fonte: "NovaStar H2 Video Wall Splicer Specifications V1.14.0 (14/09/2024)"
  },
  {
    id: "h5", grupo: "h", fabricante: "NovaStar", modelo: "H5", entradasMax: 10, cartoesMax: 3, cartoesAceitos: ["H_20xRJ45", "H_16xRJ45+2xfiber"],
    entradas: ["até 10 cartões de entrada (40 canais)"],
    redundancia: "Fonte única; fonte redundante opcional.",
    fonte: "NovaStar H5 Video Wall Splicer Specifications V1.6.0 (30/04/2022)"
  },
  {
    id: "h9", grupo: "h", fabricante: "NovaStar", modelo: "H9", entradasMax: 15, cartoesMax: 5, cartoesAceitos: ["H_20xRJ45", "H_16xRJ45+2xfiber", "H_4xfiber"],
    entradas: ["até 15 cartões de entrada (60 canais)"],
    redundancia: "Fonte única; fonte redundante opcional.",
    fonte: "NovaStar H9 Video Wall Splicer Specifications V1.12.0 (31/01/2024)"
  },
  {
    id: "h15", grupo: "h", fabricante: "NovaStar", modelo: "H15", entradasMax: 30, cartoesMax: 10, cartoesAceitos: ["H_20xRJ45", "H_16xRJ45+2xfiber", "H_4xfiber"],
    entradas: ["até 30 cartões de entrada (120 canais)"],
    redundancia: "Duas fontes.",
    fonte: "NovaStar H15 Video Wall Splicer Specifications V1.6.0 (17/02/2023)"
  },
  {
    id: "h20", grupo: "h", fabricante: "NovaStar", modelo: "H20", entradasMax: 40, cartoesMax: 20, cartoesAceitos: ["H_20xRJ45", "H_16xRJ45+2xfiber", "H_4xfiber"],
    entradas: ["até 40 cartões de entrada (160 canais)"],
    redundancia: "Três fontes.",
    fonte: "NovaStar H20 Video Wall Splicer Specifications V1.3.0 (31/01/2024)"
  }
];

// conectores por tipo, somados dos conectores de entrada de cada VX
CATALOGO.forEach(function (m) {
  if (!m.portasEntrada) return;
  m.conectores = {};
  m.portasEntrada.forEach(function (c) { m.conectores[c.tipo] = (m.conectores[c.tipo] || 0) + c.qtd; });
});

export function modeloPorId(id) { for (var i = 0; i < CATALOGO.length; i++) if (CATALOGO[i].id === id) return CATALOGO[i]; return null; }
export function cartaoPorId(id) { for (var i = 0; i < CARTOES.length; i++) if (CARTOES[i].id === id) return CARTOES[i]; return null; }

function inteiro(v, lo, hi, def) { var n = Math.round(Number(v)); return isFinite(n) && n >= lo && n <= hi ? n : def; }

// instância do projeto, limpa. Modelo fora do catálogo (arquivo de uma versão futura) é mantido como veio, para não perder
// o dado; resolver() devolve null para ele e a Screen volta ao limite manual.
export function limpaProcessador(p) {
  if (!p || typeof p !== "object" || typeof p.id !== "string" || !/^p\d{1,6}$/.test(p.id)) return null;
  var out = { id: p.id, nome: typeof p.nome === "string" ? p.nome.trim().slice(0, 40) : "", modelo: typeof p.modelo === "string" ? p.modelo.slice(0, 40) : "" };
  var m = modeloPorId(out.modelo);
  if (m && m.grupo === "h") {
    // montagem por slot: vale o que está nos slots; sem cartão de saída LED neles, a montagem sai e fica cartão × quantidade
    var sl = limpaSlots(m, p.slots), mt = sl && derivar(m, sl);
    if (mt && mt.cartoes) { out.cartao = mt.cartao; out.cartoes = mt.cartoes; out.slots = sl; }
    else {
      out.cartao = m.cartoesAceitos.indexOf(p.cartao) >= 0 ? p.cartao : m.cartoesAceitos[0];
      out.cartoes = Math.min(m.cartoesMax, inteiro(p.cartoes, 1, 256, 1)); // mais cartões que o chassi leva: o máximo
    }
  } else if (!m) {
    if (typeof p.cartao === "string") out.cartao = p.cartao.slice(0, 40);
    if (p.cartoes !== undefined) out.cartoes = inteiro(p.cartoes, 1, 256, 1);
    if (p.slots && typeof p.slots === "object" && !Array.isArray(p.slots)) { // de uma versão futura: guardado como veio
      var sv = {};
      Object.keys(p.slots).slice(0, 128).forEach(function (k) { if (typeof p.slots[k] === "string") sv[k.slice(0, 20)] = p.slots[k].slice(0, 60); });
      if (Object.keys(sv).length) out.slots = sv;
    }
  }
  out.reserva = inteiro(p.reserva, 0, 256, 0);
  // entradas de vídeo (F6): só aparecem quando há alguma; o preview aponta uma delas
  var ents = limpaEntradas(p.entradas);
  if (ents.length) {
    out.entradas = ents;
    if (ents.some(function (e) { return e.id === p.preview; })) out.preview = p.preview;
  }
  return out;
}

export function limpaProcessadores(l) {
  var vistos = {};
  return (Array.isArray(l) ? l : []).map(limpaProcessador).filter(function (p) {
    if (!p || vistos[p.id]) return false;
    vistos[p.id] = 1;
    return true;
  });
}

// px por porta que a ficha dá para o cartão de saída da instância ({ 8: px, 10: px }), sem montar a instância inteira
// (é chamado a cada limite de porta). null = a ficha não dá (VX, ou cartão sem o número).
export function pxPortaDaFicha(inst) {
  var m = inst && modeloPorId(inst.modelo);
  if (!m || m.grupo !== "h") return null;
  var c = cartaoPorId(inst.cartao) || cartaoPorId(m.cartoesAceitos && m.cartoesAceitos[0]);
  return c && c.pxPorta ? c.pxPorta : null;
}

// números de uma instância: { modelo, cartao, portas (todas), uteis (tirando a reserva), capacidade, maxW, maxH (só VX),
// pxPorta (ficha), nome (o dado pelo usuário ou o do modelo), descricao }. null se o modelo não está no catálogo.
export function resolver(inst) {
  var p = limpaProcessador(inst), m = p && modeloPorId(p.modelo);
  if (!m) return null;
  var r = { id: p.id, modelo: m, cartao: null, reserva: p.reserva, entradas: p.entradas || [], preview: p.preview || "", conectores: m.conectores || null, portasEntrada: m.portasEntrada || null };
  if (m.grupo === "h") {
    var c = cartaoPorId(p.cartao);
    r.cartao = c; r.cartoes = p.cartoes;
    r.portas = c.portas * p.cartoes; r.capacidade = c.capacidade * p.cartoes;
    r.maxW = null; r.maxH = null; r.pxPorta = c.pxPorta;
    r.descricao = m.modelo + " com " + p.cartoes + "× " + c.id;
    if (p.slots) { // montagem: os conectores de entrada vêm dos cartões, como a ficha dá os dos VX
      var mt = derivar(m, p.slots);
      r.slots = p.slots; r.montagem = mt;
      r.portasEntrada = mt.portasEntrada; r.conectores = mt.conectores; r.cartoesEntrada = true;
    }
  } else {
    r.portas = m.portas; r.capacidade = m.capacidade; r.maxW = m.maxW; r.maxH = m.maxH; r.pxPorta = null;
    r.descricao = m.modelo;
  }
  r.uteis = Math.max(0, r.portas - p.reserva);
  r.nome = p.nome || r.descricao;
  return r;
}

// Uso dos processadores no palco aberto. telas = [{ nome, processador (id ou ""), usadas, min, w, h }], com w × h = o
// retângulo que envolve os painéis da Screen no canvas (a ficha: o retângulo da tela carregada pelo aparelho precisa
// caber na capacidade). Devolve uma linha por processador em uso, com os problemas (nivel "erro" ou "alerta").
// Backup de porta (backup.js): t.backup = portas de backup da tela neste processador, somadas às usadas.
// opcoes = { vj: palco com programação de VJ } entra na conferência das entradas (entradas.js); o hz de cada tela entra
// na conferência do fluxo (fluxo.js: resolução × entrada, adaptador, Hz da fonte × tela).
export function usoDosProcessadores(instancias, telas, opcoes) {
  var porId = {}, ordem = [];
  (instancias || []).forEach(function (i) { var r = resolver(i); if (r) porId[r.id] = r; });
  var uso = {};
  (telas || []).forEach(function (t) {
    var r = t.processador && porId[t.processador];
    if (!r) return;
    if (!uso[r.id]) { uso[r.id] = { proc: r, screens: [], usadas: 0, backup: 0, min: 0, area: 0, w: 0, h: 0, hz: [] }; ordem.push(r.id); }
    var u = uso[r.id];
    u.screens.push(t.nome); u.usadas += (t.usadas || 0) + (t.backup || 0); u.backup += t.backup || 0; u.min += t.min || 0;
    u.area += (t.w || 0) * (t.h || 0); u.w = Math.max(u.w, t.w || 0); u.h = Math.max(u.h, t.h || 0);
    if (t.hz && u.hz.indexOf(t.hz) < 0) u.hz.push(t.hz);
  });
  return ordem.map(function (id) {
    var u = uso[id], r = u.proc, probs = [];
    if (u.usadas > r.uteis) probs.push({ nivel: "erro", texto: u.usadas + " portas em uso" + (u.backup ? " (" + u.backup + " de backup)" : "") + ", o processador tem " + r.uteis + (r.reserva ? " (" + r.reserva + " de reserva)" : "") + "." });
    else if (u.min > r.uteis) probs.push({ nivel: "erro", texto: "Precisa de pelo menos " + u.min + " portas pela área, o processador tem " + r.uteis + (r.reserva ? " (" + r.reserva + " de reserva)" : "") + "." });
    // VX: a capacidade da ficha é a 60 Hz e acompanha a taxa (conferido no Unico: 5120 × 2688 passa a 50 Hz e não a 60)
    var hz = r.pxPorta || !u.hz.length ? 60 : Math.max.apply(null, u.hz), teto = Math.round(r.capacidade * 60 / hz);
    if (u.area > teto) probs.push({ nivel: "erro", texto: "O retângulo da tela tem " + u.area + " px, acima da capacidade de " + teto + " px a " + hz + " Hz." + (!r.pxPorta ? " Cabe com " + Math.floor(r.capacidade * 60 / u.area) + " Hz ou menos." : "") });
    if (r.maxW && u.w > r.maxW) probs.push({ nivel: "erro", texto: "Largura de " + u.w + " px, acima do máximo de " + r.maxW + " px." });
    if (r.maxH && u.h > r.maxH) probs.push({ nivel: "erro", texto: "Altura de " + u.h + " px, acima do máximo de " + r.maxH + " px." });
    probs = probs.concat(verificarEntradas(r, opcoes)).concat(fluxoDasEntradas(r, { hzTelas: u.hz }).problemas);
    return { id: id, nome: r.nome, descricao: r.descricao, screens: u.screens, usadas: u.usadas, backup: u.backup, min: u.min, uteis: r.uteis, portas: r.portas, reserva: r.reserva, area: u.area, hz: hz, hzMax: !r.pxPorta && u.area ? Math.floor(r.capacidade * 60 / u.area) : 0, capacidade: teto, livres: Math.max(0, r.uteis - u.usadas), problemas: probs };
  });
}

// Escolha automática: o menor processador do catálogo que leva a tela. pedido = { portas (mínimo), w, h, reserva (portas
// a deixar livres) }. Primeiro os tudo-em-um (menos portas primeiro); se nenhum leva, o menor chassi H com cartões
// H_20xRJ45 (o de mais portas e capacidade por cartão). Devolve uma instância sem id ({ modelo, cartao, cartoes }) com
// os números, ou null se nem o maior leva.
export function sugerirProcessador(pedido) {
  var precisa = Math.max(1, Math.ceil(Number(pedido.portas) || 0)) + Math.max(0, Math.round(Number(pedido.reserva) || 0));
  var w = Math.max(0, Number(pedido.w) || 0), h = Math.max(0, Number(pedido.h) || 0), area = w * h;
  var vx = CATALOGO.filter(function (m) { return m.grupo === "vx"; }).slice().sort(function (a, b) { return a.portas - b.portas || a.capacidade - b.capacidade; });
  for (var i = 0; i < vx.length; i++) {
    var m = vx[i];
    if (m.portas >= precisa && m.capacidade >= area && w <= m.maxW && h <= m.maxH)
      return { modelo: m.id, portas: m.portas, capacidade: m.capacidade, descricao: m.modelo };
  }
  var c = cartaoPorId("H_20xRJ45"), n = Math.max(Math.ceil(precisa / c.portas), Math.ceil(area / c.capacidade), 1);
  var hs = CATALOGO.filter(function (m) { return m.grupo === "h" && m.cartoesAceitos.indexOf(c.id) >= 0; }).slice().sort(function (a, b) { return a.cartoesMax - b.cartoesMax; });
  for (var j = 0; j < hs.length; j++) {
    if (hs[j].cartoesMax >= n) return { modelo: hs[j].id, cartao: c.id, cartoes: n, portas: n * c.portas, capacidade: n * c.capacidade, descricao: hs[j].modelo + " com " + n + "× " + c.id };
  }
  return null;
}

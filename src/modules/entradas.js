// Entradas e fontes dos processadores (Fase 4 do roadmap, F6). Puro: sem DOM e sem armazenamento, testado em
// testes/entradas.mjs.
//
// Cada processador do projeto tem a lista das entradas de vídeo ligadas nele: { id: "e1", tipo, rotulo, origem, papel },
// e qual delas vai no preview ("preview": id). Para conferir o fluxo (fluxo.js), a entrada pode dizer também o sinal da
// fonte (w × h @ hz), o conector de saída da fonte ("saida", quando não é o mesmo da entrada) e se há conversor ativo no
// caminho ("ativo"). Esses campos só aparecem quando preenchidos. A origem é de onde o sinal sai (sala de vídeo, house, palco ou unidade
// móvel): cada origem é um ponto da cadeia de sinal no Caderno. O papel marca a entrada de programa e a de load-in.
//
// Regra do roadmap: palco com programação de VJ precisa, em cada processador dele, de pelo menos duas entradas (programa
// e load-in) e de um preview. Nos tudo-em-um (VX), as entradas marcadas não podem passar dos conectores da ficha.

export const TIPOS = [
  { id: "hdmi", nome: "HDMI" },
  { id: "dp", nome: "DisplayPort" },
  { id: "dvi", nome: "DVI" },
  { id: "sdi", nome: "SDI" },
  { id: "opt", nome: "Fibra (OPT)" },
  { id: "usb", nome: "USB (mídia)" },
  { id: "ip", nome: "Rede (IP)" },
  // dos cartões de entrada da série H (serie-h.js)
  { id: "hdbaset", nome: "HDBaseT" },
  { id: "vga", nome: "VGA" },
  { id: "cvbs", nome: "CVBS (composto)" }
];

export const ORIGENS = [
  { id: "sala", nome: "Sala de vídeo" },
  { id: "house", nome: "House (FOH)" },
  { id: "palco", nome: "Palco" },
  { id: "um", nome: "Unidade móvel (UM)" }
];

export const PAPEIS = [
  { id: "programa", nome: "Programa" },
  { id: "loadin", nome: "Load-in" },
  { id: "", nome: "Outra" }
];

export const MAX_ENTRADAS = 32;

function porId(lista, id) { return lista.filter(function (x) { return x.id === id; })[0] || null; }
export function tipoPorId(id) { return porId(TIPOS, id); }
export function origemPorId(id) { return porId(ORIGENS, id); }
export function papelPorId(id) { return porId(PAPEIS, id); }

function px(v) { var n = Math.round(Number(v)); return v !== null && v !== "" && v !== undefined && isFinite(n) && n >= 1 && n <= 32768 ? n : null; }

export function limpaEntrada(e) {
  if (!e || typeof e !== "object" || typeof e.id !== "string" || !/^e\d{1,4}$/.test(e.id)) return null;
  var o = {
    id: e.id,
    tipo: tipoPorId(e.tipo) ? e.tipo : "hdmi",
    rotulo: typeof e.rotulo === "string" ? e.rotulo.trim().slice(0, 40) : "",
    origem: origemPorId(e.origem) ? e.origem : "sala",
    papel: e.papel === "programa" || e.papel === "loadin" ? e.papel : ""
  };
  var w = px(e.w), h = px(e.h), hz = Number(e.hz);
  if (w && h) { o.w = w; o.h = h; }
  if (e.hz !== null && e.hz !== "" && e.hz !== undefined && isFinite(hz) && hz >= 1 && hz <= 480) o.hz = Math.round(hz * 100) / 100;
  if (tipoPorId(e.saida) && e.saida !== o.tipo) o.saida = e.saida;
  if (e.ativo === true) o.ativo = true;
  return o;
}

export function limpaEntradas(l) {
  var vistos = {};
  return (Array.isArray(l) ? l : []).map(limpaEntrada).filter(function (e) {
    if (!e || vistos[e.id]) return false;
    vistos[e.id] = 1;
    return true;
  }).slice(0, MAX_ENTRADAS);
}

export function proximoIdEntrada(l) {
  return "e" + ((l || []).reduce(function (a, e) { return Math.max(a, parseInt(String(e.id).slice(1), 10) || 0); }, 0) + 1);
}

// nome para mostrar: o rótulo, ou o papel, ou "Entrada n"
export function nomeEntrada(e) {
  if (e.rotulo) return e.rotulo;
  if (e.papel) return papelPorId(e.papel).nome;
  return "Entrada " + String(e.id).slice(1);
}

export function contarPorTipo(entradas) {
  var n = {};
  (entradas || []).forEach(function (e) { n[e.tipo] = (n[e.tipo] || 0) + 1; });
  return n;
}

// Problemas das entradas de um processador. p = { nome, entradas, preview, conectores (da ficha nos VX; dos cartões de
// entrada montados na série H, com cartoesEntrada = true; null na série H sem montagem) }, opcoes = { vj: palco com
// programação de VJ }.
export function verificarEntradas(p, opcoes) {
  var probs = [], ents = (p && p.entradas) || [], nome = (p && p.nome) || "O processador";
  if (p && p.conectores) {
    var n = contarPorTipo(ents), cart = !!p.cartoesEntrada;
    TIPOS.forEach(function (t) {
      var usa = n[t.id] || 0, tem = p.conectores[t.id] || 0;
      if (usa > tem) probs.push({ nivel: "erro", texto: tem ? usa + " entradas " + t.nome + " marcadas; " + (cart ? "os cartões de entrada dão " : "a ficha dá ") + tem + "." : "Sem entrada " + t.nome + (cart ? " nos cartões de entrada" : " na ficha") + ", e " + (usa === 1 ? "uma está marcada" : usa + " estão marcadas") + "." });
    });
  }
  if (opcoes && opcoes.vj) {
    var falta = [];
    if (!ents.some(function (e) { return e.papel === "programa"; })) falta.push("a entrada de programa");
    if (!ents.some(function (e) { return e.papel === "loadin"; })) falta.push("a entrada de load-in");
    if (!p || !p.preview) falta.push("o preview");
    if (ents.length < 2) probs.push({ nivel: "erro", texto: "Palco com VJ pede pelo menos duas entradas (programa e load-in) e um preview; " + (ents.length ? "só há uma." : "nenhuma está marcada.") });
    else if (falta.length) probs.push({ nivel: "erro", texto: "Palco com VJ: " + (falta.length > 1 ? "faltam " : "falta ") + falta.join(", ").replace(/, ([^,]*)$/, " e $1") + "." });
  }
  return probs;
}

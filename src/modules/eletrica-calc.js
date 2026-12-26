// Cálculo elétrico (funções puras), portado do LED Lab Core.
// Dimensiona SEMPRE pelo consumo máximo. O app entrega corrente e kVA; a proteção é dimensionada pelo eletricista do quadro.
var SQRT3 = Math.sqrt(3);

export var FASE_V = 220; // tensão de cada circuito de gabinete (F+N a 220 V)

// div = divisor de corrente (I = S / div); ph = nº de fases; g = grupo de tensão
export var VOLT = {
  "220_bi":   { div: 220,         label: "Bifásico (F+F)",      ph: 2, g: "220" },
  "220_tri":  { div: 220 * SQRT3, label: "Trifásico (F+F+F)",   ph: 3, g: "220" },
  "380_mono": { div: 220,         label: "Monofásico (F+N)",    ph: 1, g: "380" },
  "380_bi":   { div: 440,         label: "Bifásico (F+F+N)",    ph: 2, g: "380" },
  "380_tri":  { div: 380 * SQRT3, label: "Trifásico (F+F+F+N)", ph: 3, g: "380" }
};

// cores dos condutores. A NBR 5410 reserva azul-claro ao neutro e verde / verde-amarelo à proteção; a das fases é livre
// (fora essas). O padrão é R vermelho, S preto (grafite) e T marrom, em tom pastel; o usuário pode trocar na Energia.
export var CORES_PADRAO = { R: "#c97474", S: "#6e737d", T: "#a3836c", N: "#a9cdea" };
export var COR_FASE = {};
export function definirCores(c) {
  Object.keys(CORES_PADRAO).forEach(function (k) { var v = c && c[k]; COR_FASE[k] = /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : CORES_PADRAO[k]; });
  ["RS", "ST", "TR"].forEach(function (p) { COR_FASE[p] = COR_FASE[p.charAt(0)]; }); // cabo entre duas fases: a cor da primeira
}
definirCores();

export function voltNome(vk) { var v = VOLT[vk] || VOLT["220_tri"]; return v.g + " V · " + v.label; }

// fase do cabo n (1 em diante): rodízio contínuo no palco todo (eletrica.js passa o número corrido, não o da Screen)
export function phaseOf(n, vc) {
  if (!vc || !(n >= 1)) return null;
  if (vc.ph === 3) { var seq = vc.g === "220" ? ["RS", "ST", "TR"] : ["R", "S", "T"]; return seq[(n - 1) % 3]; }
  if (vc.ph === 2 && vc.g === "380") return ["R", "S"][(n - 1) % 2];
  return null;
}

// corrente somada por fase (o par RS soma em R e em S)
export function phaseBalance(cabos, vc) {
  var letras = ["R", "S", "T"].slice(0, vc && vc.ph === 3 ? 3 : vc && vc.ph === 2 && vc.g === "380" ? 2 : 0);
  if (!letras.length) return [];
  var acc = {};
  letras.forEach(function (f) { acc[f] = { fase: f, cabos: 0, A: 0 }; });
  cabos.forEach(function (c) {
    var f = c.fase !== undefined ? c.fase : phaseOf(c.n, vc);
    if (!f) return;
    f.split("").forEach(function (l) { acc[l].cabos += 1; acc[l].A += c.A || 0; });
  });
  // em 220 V trifásico cada circuito fica entre duas fases: no fio, as duas correntes somam com 60° entre si, não direto
  if (vc.g === "220" && vc.ph === 3) {
    var par = { RS: 0, ST: 0, TR: 0 };
    cabos.forEach(function (c) { var f = c.fase !== undefined ? c.fase : phaseOf(c.n, vc); if (f in par) par[f] += c.A || 0; });
    acc.R.A = emLinha(par.RS, par.TR); acc.S.A = emLinha(par.ST, par.RS); acc.T.A = emLinha(par.TR, par.ST);
  }
  return letras.map(function (f) { return { fase: f, cabos: acc[f].cabos, A: Math.round(acc[f].A * 10) / 10 }; });
}
function emLinha(a, b) { return Math.sqrt(a * a + b * b + a * b); }

// ---- comparativo de tensões ----
// circuitos de cada ligação, na ordem em que o cabo n roda por eles
export function circuitos(vk) { return { "220_tri": ["RS", "ST", "TR"], "380_tri": ["R", "S", "T"], "380_bi": ["R", "S"], "380_mono": ["F"], "220_bi": ["F-F"] }[vk]; }

// corrente em cada fio para uma potência aparente S (VA) repartida em "partes" (uma fração por circuito, somando 1)
export function correntes(vk, S, partes) {
  // no trifásico 380 a fase vale 380/√3 (219,4 V): o mesmo divisor da tabela VOLT, para os números baterem com o resumo
  var I = partes.map(function (p) { return p * S / tensaoFase(vk); });
  if (vk === "220_tri") return { nomes: ["R", "S", "T"], linhas: [emLinha(I[0], I[2]), emLinha(I[1], I[0]), emLinha(I[2], I[1])], neutro: null };
  if (vk === "380_tri") { var a = I[0], b = I[1], c = I[2]; return { nomes: ["R", "S", "T"], linhas: I, neutro: Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a)) }; }
  if (vk === "380_bi") return { nomes: ["R", "S"], linhas: I, neutro: Math.sqrt(Math.max(0, I[0] * I[0] + I[1] * I[1] - I[0] * I[1])) };
  return { nomes: circuitos(vk), linhas: I, neutro: vk === "380_mono" ? I[0] : null };
}

function tensaoFase(vk) { return vk === "380_tri" ? 380 / SQRT3 : FASE_V; }

// gerador trifásico mínimo (kVA): quem manda é a fase mais carregada, com 25% de folga
export function geradorMin(vk, c) { var m = Math.max.apply(null, c.linhas); return (VOLT[vk].g === "220" ? SQRT3 : 3) * tensaoFase(vk) * m * 1.25 / 1000; }

// como os cabos do projeto se repartem pelos circuitos nesta ligação (cabos na ordem do rodízio)
export function partesDoPalco(cabos, vk) {
  var nomes = circuitos(vk), soma = nomes.map(function () { return 0; }), total = 0;
  cabos.forEach(function (c, i) { var f = phaseOf(i + 1, VOLT[vk]), k = f ? nomes.indexOf(f) : 0; soma[k] += c.A || 0; total += c.A || 0; });
  return soma.map(function (v) { return total ? v / total : 1 / nomes.length; });
}

// regra dos 80% (carga contínua): acima de 80% atenção, acima de 100% estouro
export function acTone(pct) { return pct > 100 ? "over" : pct > 80 ? "warn" : "ok"; }

export function ampCab(g) { return g.pw / (FASE_V * g.fp); }

// consumo típico por gabinete: preto + (máx − preto) × brilho × conteúdo
export function typicalPerTile(pw, pb, brilho, conteudo) {
  var max = Math.max(0, Number(pw) || 0);
  if (max <= 0) return 0;
  var black = Number(pb) || 0;
  if (black <= 0 || black >= max) black = max * 0.15;
  var c01 = function (n) { return Math.min(1, Math.max(0, Number(n))); };
  return black + (max - black) * c01(brilho) * c01(conteudo);
}

// divide a sequência de células em cabos contíguos e equilibrados, nenhum acima do limite (A)
export function dividirPorAmp(cels, limiteA) {
  var L = cels.length;
  if (!L) return [];
  var total = cels.reduce(function (a, c) { return a + c.a; }, 0);
  for (var n = Math.max(1, Math.ceil(total / Math.max(limiteA, 0.1) - 1e-9)); n <= L; n++) {
    var base = Math.floor(L / n), extra = L - base * n, out = [], i = 0, ok = true;
    for (var k = 0; k < n; k++) {
      var size = base + (k < extra ? 1 : 0), seg = cels.slice(i, i + size);
      i += size;
      if (seg.reduce(function (a, c) { return a + c.a; }, 0) > limiteA + 1e-9 && seg.length > 1) ok = false;
      out.push(seg);
    }
    if (ok) return out;
  }
  return cels.map(function (c) { return [c]; });
}

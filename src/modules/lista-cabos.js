// Lista de cabos (loomex) numerada, com comprimento (Fase 5 do roadmap). Puro: sem DOM e sem armazenamento, testado em
// testes/materiais.mjs.
//
// Um número por cabo, para a etiqueta das duas pontas: S = sinal (cabo de rede), F = fibra, E = energia. Para cada
// Screen, na ordem das portas:
// - cabo de rede direto: um cabo por porta, do processador ao primeiro gabinete, com o comprimento do trecho (F3);
// - fibra: uma fibra duplex por conversor, com o comprimento do trecho; cabos curtos do conversor no LED a cada primeiro
//   gabinete e, quando o processador não tem saída de fibra, do processador ao conversor do lado dele. O backup tem
//   fibras e conversores próprios (o mesmo conversor e a mesma fibra para o principal e o backup cairiam juntos num
//   corte), saindo do processador de backup quando for outro;
// - backup de porta: o cabo de backup sai do último gabinete de cada porta e volta ao processador (o mesmo ou o de
//   backup), pelo mesmo trecho;
// - energia: um cabo por linha da Elétrica, da distro ao primeiro gabinete da linha (comprimento a medir: o app não
//   sabe onde fica a distro).

function pad(n, w) { var s = String(n); while (s.length < w) s = "0" + s; return s; }

// d = {
//   screens: [{ nome, proc (nome do processador ou ""), meio: { curto, fibra }, comprimento (m ou null),
//     conversor (nome ou ""), porConversor (portas por conversor no LED), semFibraNoProc (o processador não tem saída
//     de fibra: conversor também do lado dele), portas: [{ nome, primeiro, ultimo }], backup ("" | "mesmo" | "outro"),
//     backupProc (nome do processador de backup) }],
//   energia: [{ screen, n, conector, fase, primeiro, gabinetes }]
// }
// Devolve { linhas: [{ num, tipo, de, para, comprimento (m, "curto" ou null = a medir), screen, obs }], totais }.
export function listaDeCabos(d) {
  d = d || {};
  var brutas = [];
  function add(tipo, cat, de, para, comp, screen, obs) { brutas.push({ cat: cat, tipo: tipo, de: de, para: para, comprimento: comp, screen: screen, obs: obs || "" }); }
  (d.screens || []).forEach(function (s) {
    var proc = s.proc || "Processador", ps = s.portas || [], ligs = [];
    if (!ps.length) return;
    // as ligações da Screen: as portas e, com backup, a volta de cada uma (do último gabinete)
    ps.forEach(function (p) { ligs.push({ de: proc + " · " + p.nome, gab: p.primeiro, porta: p.nome, bk: false }); });
    if (s.backup) ps.forEach(function (p) {
      var pr = s.backup === "outro" && s.backupProc ? s.backupProc : proc;
      ligs.push({ de: pr + " · backup de " + p.nome, gab: p.ultimo, porta: p.nome, bk: true });
    });
    var comp = s.comprimento > 0 ? s.comprimento : null;
    if (!s.meio || !s.meio.fibra) {
      ligs.forEach(function (l) { add("Cabo de rede (Cat6)", "S", l.de, l.gab, comp, s.nome, l.bk ? "backup (loop)" : ""); });
      return;
    }
    var cv = s.conversor || "Conversor", por = s.porConversor > 0 ? s.porConversor : 10, seq = 0;
    // principal e backup em fibras separadas; o backup em outro processador sai das saídas dele
    [{ bk: false, procF: proc }, { bk: true, procF: s.backup === "outro" && s.backupProc ? s.backupProc : proc }].forEach(function (parte) {
      var lista = ligs.filter(function (l) { return l.bk === parte.bk; }), q = Math.ceil(lista.length / por);
      for (var k = 0; k < q; k++) {
        var grupo = lista.slice(k * por, (k + 1) * por), n = ++seq, nLed = cv + " " + n + " no LED", nProc = cv + " " + n + " no processador";
        if (s.semFibraNoProc) grupo.forEach(function (l, j) { add("Cabo de rede curto", "S", l.de, nProc + " · porta " + (j + 1), "curto", s.nome, l.bk ? "backup (loop)" : ""); });
        add(s.meio.curto + " duplex", "F", s.semFibraNoProc ? nProc : parte.procF + " · saída de fibra " + (k + 1) + (parte.bk ? " (backup)" : ""), nLed, comp, s.nome, (parte.bk ? "backup · " : "") + grupo.length + (grupo.length === 1 ? " porta" : " portas"));
        grupo.forEach(function (l, j) { add("Cabo de rede curto", "S", nLed + " · porta " + (j + 1), l.gab, "curto", s.nome, l.bk ? "backup de " + l.porta : l.porta); });
      }
    });
  });
  (d.energia || []).forEach(function (e) {
    add("Cabo de alimentação · " + (e.conector || "conector do gabinete"), "E", "Distro" + (e.fase ? " (fase " + e.fase + ")" : ""), e.primeiro, null, e.screen, "linha " + e.n + " · " + e.gabinetes + (e.gabinetes === 1 ? " gabinete" : " gabinetes"));
  });
  var tot = { S: 0, F: 0, E: 0 };
  brutas.forEach(function (b) { tot[b.cat]++; });
  var larg = {};
  Object.keys(tot).forEach(function (k) { larg[k] = Math.max(2, String(tot[k]).length); });
  var cont = { S: 0, F: 0, E: 0 };
  return {
    totais: { sinal: tot.S, fibra: tot.F, energia: tot.E },
    linhas: brutas.map(function (b) {
      cont[b.cat]++;
      return { num: b.cat + pad(cont[b.cat], larg[b.cat]), tipo: b.tipo, de: b.de, para: b.para, comprimento: b.comprimento, screen: b.screen, obs: b.obs };
    })
  };
}

export function textoComprimento(c) { return c === "curto" ? "curto" : c > 0 ? String(c).replace(".", ",") + " m" : "a medir"; }

export function cabosCsv(lista) {
  return [["Nº", "Tipo", "De", "Para", "Comprimento (m)", "Screen", "Observação"]].concat(lista.linhas.map(function (l) {
    return [l.num, l.tipo, l.de, l.para, l.comprimento > 0 ? l.comprimento : l.comprimento === "curto" ? "curto" : "a medir", l.screen, l.obs];
  }));
}

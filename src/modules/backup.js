// Backup de porta (Fase 4 do roadmap). Puro: sem DOM e sem armazenamento, testado em testes/backup.mjs.
//
// Cada Screen escolhe o backup das portas dela:
// - "" (sem backup): um cabo ou uma porta com defeito apaga a corrente daquela porta, do ponto da falha até o fim;
// - "mesmo" (loop no mesmo processador): a última placa de cada corrente volta para outra porta do mesmo processador;
//   as placas recebem pelos dois lados, então um cabo partido ou uma porta parada não apaga nada, mas o processador
//   parado apaga a Screen inteira. Usa uma porta a mais por porta da Screen;
// - id de outro processador ("p2"): o loop volta para uma porta dele; cobre também o processador parado. As portas de
//   backup e a imagem inteira passam a contar no processador de backup.
// O cabo de backup sai do último gabinete de cada porta (muitas vezes do outro lado da tela).

export function limpaBackup(v) {
  if (v === "mesmo") return "mesmo";
  if (typeof v === "string" && /^p\d{1,6}$/.test(v)) return v;
  return "";
}

// modo (limpo), portas = [{ nome, n (gabinetes) }] da Screen, opcoes = { proc (id do processador da Screen),
// backupNome (nome do processador de backup; vazio se ele não existe) }.
// Devolve { modo (efetivo), portasExtra, apagam: { cabo, processador }, texto }.
export function avaliarBackup(modo, portas, opcoes) {
  opcoes = opcoes || {};
  var ps = (portas || []).filter(function (p) { return p.n > 0; });
  var total = ps.reduce(function (a, p) { return a + p.n; }, 0), pior = ps.reduce(function (a, p) { return p.n > a.n ? p : a; }, { nome: "", n: 0 });
  var m = limpaBackup(modo), aviso = "";
  if (m && m !== "mesmo" && m === opcoes.proc) m = "mesmo"; // backup apontando o próprio processador é loop no mesmo
  if (m && m !== "mesmo" && !opcoes.backupNome) { aviso = "O processador de backup escolhido não existe mais. "; m = ""; }
  var r = { modo: m, portasExtra: m ? ps.length : 0, apagam: { cabo: 0, processador: 0 }, texto: "" };
  if (!ps.length) { r.portasExtra = 0; r.texto = aviso + (m ? "Backup marcado; trace as portas para contar." : "Sem portas traçadas."); return r; }
  var cabo = " O cabo de backup sai do último gabinete de cada porta.";
  if (!m) {
    r.apagam = { cabo: pior.n, processador: total };
    r.texto = aviso + "Sem backup: um cabo ou porta com defeito apaga até " + pior.n + (pior.n === 1 ? " gabinete" : " gabinetes") + " (" + pior.nome + "); o processador parado apaga os " + total + ".";
  } else if (m === "mesmo") {
    r.apagam = { cabo: 0, processador: total };
    r.texto = "Loop no mesmo processador (+" + ps.length + (ps.length === 1 ? " porta" : " portas") + "): cabo ou porta com defeito não apaga nada; o processador parado apaga os " + total + " gabinetes." + cabo;
  } else {
    r.texto = "Loop no " + opcoes.backupNome + " (+" + ps.length + (ps.length === 1 ? " porta" : " portas") + " nele): cabo, porta ou processador com defeito não apagam nada." + cabo;
  }
  return r;
}

// Desenho curto de como ligar: ida do processador pela corrente de placas e, com backup, o cabo de volta tracejado da
// última placa para outra porta (do mesmo processador ou do segundo). modo = o efetivo de avaliarBackup.
export function desenhoBackup(modo, nomeProc, nomeBk) {
  var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var curto = function (t) { t = String(t); return esc(t.length > 14 ? t.slice(0, 13) + "…" : t); };
  var outro = !!modo && modo !== "mesmo";
  var caixa = function (y, h, nome) { return '<rect class="bk-proc" x="1" y="' + y + '" width="96" height="' + h + '" rx="4"/><text x="49" y="' + (y + h / 2 + 4) + '" text-anchor="middle">' + curto(nome) + "</text>"; };
  var s = caixa(8, outro || !modo ? 34 : 68, nomeProc || "Processador");
  if (outro) s += caixa(50, 34, nomeBk || "Backup");
  s += '<path class="bk-ida" d="M97 25 H128"/>';
  for (var i = 0; i < 4; i++) s += '<rect class="bk-gab" x="' + (128 + i * 32) + '" y="13" width="24" height="24" rx="2"/>' + (i ? '<path class="bk-ida" d="M' + (120 + i * 32) + " 25 h8" + '"/>' : "");
  if (modo) s += '<path class="bk-volta" d="M236 37 V' + (outro ? 67 : 60) + ' H97"/>';
  return '<svg class="bk-svg" viewBox="0 0 250 ' + (modo ? 86 : 50) + '" role="img" aria-label="' + (modo ? "Ida do processador e volta da última placa para " + (outro ? "o processador de backup" : "outra porta do mesmo processador") : "Só a ida: sem cabo de volta") + '">' + s + "</svg>";
}

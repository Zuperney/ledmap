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

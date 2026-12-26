// Desenho de como ligar o backup de porta: node testes/backup-desenho.mjs
import { desenhoBackup } from "../src/modules/backup.js";

var falhas = 0;
function ok(c, msg) { if (!c) { falhas++; console.log("FALHOU:", msg); } }
var sem = desenhoBackup("", "VX <1>", ""), mesmo = desenhoBackup("mesmo", "Principal", ""), outro = desenhoBackup("p2", "Principal", "Reserva");
ok(!sem.includes("bk-volta"), "sem backup: não há cabo de volta");
ok(sem.includes("VX &lt;1&gt;"), "o nome do processador é escapado");
ok(mesmo.includes("bk-volta") && !mesmo.includes("Reserva"), "no mesmo: volta para o próprio processador");
ok(outro.includes("bk-volta") && outro.includes("Reserva"), "em outro: aparece o segundo processador");

console.log(falhas ? falhas + " falha(s)." : "Desenho do backup: tudo certo.");
process.exitCode = falhas ? 1 : 0;

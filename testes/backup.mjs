// Backup de porta (node testes/backup.mjs): os três modos, quantos gabinetes apagam em cada falha, as portas a mais e
// como o backup entra na conta de portas e capacidade dos processadores.
import { limpaBackup, avaliarBackup } from "../src/modules/backup.js";
import { usoDosProcessadores } from "../src/modules/processadores.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Backup de porta");

b.igual([limpaBackup("mesmo"), limpaBackup("p2"), limpaBackup("x"), limpaBackup(null)], ["mesmo", "p2", "", ""], "limpeza do modo");

const portas = [{ nome: "Porta 1", n: 48 }, { nome: "Porta 2", n: 80 }, { nome: "Porta 3", n: 0 }];
let r = avaliarBackup("", portas, { proc: "p1" });
b.igual([r.modo, r.portasExtra, r.apagam.cabo, r.apagam.processador], ["", 0, 80, 128], "sem backup: um cabo apaga até 80 (a porta mais longa), o processador apaga 128");
b.ok(/^Sem backup: um cabo ou porta com defeito apaga até 80 gabinetes \(Porta 2\); o processador parado apaga os 128\.$/.test(r.texto), "texto sem backup");
r = avaliarBackup("mesmo", portas, { proc: "p1" });
b.igual([r.modo, r.portasExtra, r.apagam.cabo, r.apagam.processador], ["mesmo", 2, 0, 128], "loop no mesmo: +2 portas (as traçadas), cabo não apaga, processador apaga 128");
b.ok(/último gabinete de cada porta/.test(r.texto), "o texto lembra de onde sai o cabo de backup");
r = avaliarBackup("p2", portas, { proc: "p1", backupNome: "Igloo B" });
b.igual([r.modo, r.portasExtra, r.apagam.cabo, r.apagam.processador], ["p2", 2, 0, 0], "segundo processador: nada apaga");
b.ok(/^Loop no Igloo B \(\+2 portas nele\)/.test(r.texto), "texto com o processador de backup");
b.igual(avaliarBackup("p1", portas, { proc: "p1", backupNome: "Igloo" }).modo, "mesmo", "backup no próprio processador vira loop no mesmo");
r = avaliarBackup("p9", portas, { proc: "p1", backupNome: "" });
b.ok(r.modo === "" && /não existe mais/.test(r.texto), "processador de backup apagado: volta a sem backup, com aviso");
b.igual(avaliarBackup("mesmo", [], {}).portasExtra, 0, "sem portas traçadas: nada a contar");

// ---- na conta dos processadores ----
const insts = [{ id: "p1", nome: "A", modelo: "vx1000" }, { id: "p2", nome: "B", modelo: "vx1000" }];
let u = usoDosProcessadores(insts, [{ nome: "Tela", processador: "p1", usadas: 6, backup: 6, min: 10, w: 1000, h: 1000 }]);
b.ok(u[0].usadas === 12 && /^12 portas em uso \(6 de backup\), o processador tem 10\.$/.test(u[0].problemas[0].texto), "loop no mesmo: 6 + 6 passam das 10 portas do VX1000");
u = usoDosProcessadores(insts, [{ nome: "Tela", processador: "p1", usadas: 6, min: 5, w: 1000, h: 1000 }, { nome: "Tela (backup)", processador: "p2", usadas: 0, backup: 6, min: 0, w: 1000, h: 1000 }]);
b.igual(u.map(x => [x.nome, x.usadas, x.backup, x.area]), [["A", 6, 0, 1000000], ["B", 6, 6, 1000000]], "segundo processador: as portas e a imagem contam nele");

b.fim();

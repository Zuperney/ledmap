// Marca das rotas de um painel: diz se os cabos ainda são os que o Cabear fez (aí trocar um ícone recabeia na hora) ou se alguém mexeu à mão.
import { marcaPainel } from "../src/modules/auto-cabos.js";

let falhas = 0;
function ok(nome, passou) { if (!passou) falhas++; console.log((passou ? "ok   " : "FALHOU ") + nome); }
const base = () => ({
  ports: [{ id: "p1", n: 1, name: "" }, { id: "p2", n: 2, name: "" }, { id: "p3", n: 3, name: "" }, { id: "p4", n: 4, name: "" }],
  routes: { p1: ["1:0:0", "1:0:1"], p2: ["1:1:0", "2:0:0"], p3: ["2:0:1", "2:0:2"], p4: ["11:0:0"] }
});
const m = (b, id) => marcaPainel(b.ports, b.routes, id);
const a = base();

ok("mesmas rotas, mesma marca", m(a, "1") && m(a, "1") === m(base(), "1"));
ok("painel sem cabo não tem marca", m(a, "9") === "");
let b = base(); b.routes.p1.reverse();
ok("inverter a cadeia à mão muda a marca", m(b, "1") !== m(a, "1"));
b = base(); b.routes.p1.pop();
ok("tirar um gabinete muda a marca", m(b, "1") !== m(a, "1"));
b = base(); b.ports[0].name = "Esquerda";
ok("dar nome à porta muda a marca", m(b, "1") !== m(a, "1"));
b = base(); b.routes.p3.reverse();
ok("mexer no painel 2 não muda a do painel 1", m(b, "1") === m(a, "1") && m(b, "2") !== m(a, "2"));
b = base(); b.routes.p2.reverse();
ok("porta que atravessa dois painéis conta para os dois", m(b, "1") !== m(a, "1") && m(b, "2") !== m(a, "2"));
b = base(); b.routes.p4 = ["11:0:1"];
ok("painel 1 não se confunde com o 11", m(b, "1") === m(a, "1") && m(b, "11") !== m(a, "11"));
b = base(); b.ports[0].fixa = true;
ok("travar a porta não conta como mexer nos cabos", m(b, "1") === m(a, "1"));

if (falhas) { console.log(falhas + " FALHOU"); process.exit(1); }

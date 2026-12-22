// Números das portas novas: recabear só um painel devolve os números que eram dele, em vez de seguir contando.
import * as A from "../src/modules/auto-cabos.js";

let ok = 0, falhou = 0;
const eq = (nome, tem, quer) => {
  const a = JSON.stringify(tem), b = JSON.stringify(quer);
  if (a === b) { ok++; console.log("ok      " + nome); } else { falhou++; console.log("FALHOU  " + nome + "\n        tem  " + a + "\n        quer " + b); }
};
const porta = (n, id) => ({ id: id || "p" + n, n, name: "" });

eq("projeto vazio começa em 1", A.numerosLivres([], 4), [1, 2, 3, 4]);
eq("painel recabeado pega de volta os números dele", A.numerosLivres([1, 2, 3, 4, 9, 10].map(n => porta(n)), 4), [5, 6, 7, 8]);
eq("sobrou buraco: usa os menores livres e segue depois da última", A.numerosLivres([porta(2), porta(4)], 4), [1, 3, 5, 6]);
eq("porta travada guarda o número dela", A.numerosLivres([{ ...porta(1), fixa: true }], 2), [2, 3]);
eq("número diferente do id: nenhum dos dois é repetido", A.numerosLivres([porta(3, "p1")], 3), [2, 4, 5]);
eq("nenhuma porta nova", A.numerosLivres([porta(1)], 0), []);

console.log(ok + " ok, " + falhou + " falhou");
if (falhou) process.exit(1);

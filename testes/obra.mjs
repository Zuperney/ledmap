// Pranchas e fichas (node testes/obra.mjs): escala que cabe na folha, quebra de tabela e pesos sem cadastro.
import * as O from "../src/modules/obra-dados.js";
import { bancada } from "./util-projeto.mjs";

const b = bancada("Pranchas e fichas");
b.igual(O.escalaQueCabe(10, 4, 310, 150, 22, 27), 40, "10 × 4 m numa área de 310 × 150 mm sai em 1:40");
b.igual(O.escalaQueCabe(2, 1, 310, 150, 22, 27), 20, "conjunto pequeno usa a maior escala da lista");
b.igual(O.escalaQueCabe(30, 6, 310, 150, 22, 27), 150, "30 m de largura sai em 1:150");
b.igual(O.paginar([1, 2, 3, 4, 5, 6, 7], 3, 2), [[1, 2, 3], [4, 5], [6, 7]], "continuação");
b.igual(O.paginar([], 3, 2), [[]], "sem linhas: só a folha do desenho");
b.igual(O.totais([{ n: 10, peso: 8, pw: 200 }, { n: 2, peso: 10, pw: 100 }]), { n: 12, kg: 100, W: 2200 }, "peso e potência somados");
b.igual(O.totais([{ n: 10, peso: 0, pw: 200 }]), { n: 10, kg: null, W: 2000 }, "sem peso no cadastro não inventa zero");
b.fim();

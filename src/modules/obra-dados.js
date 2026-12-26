// Contas das pranchas e fichas (funções puras, testadas em testes/obra.mjs): escala que cabe, quebra de tabelas e pesos.
export const ESCALAS_OBRA = [20, 25, 40, 50, 75, 100, 150, 200, 300, 500];

// maior desenho (menor n de 1:n) em que o conjunto (w × h metros) mais as margens cabe na área (mm de papel)
export function escalaQueCabe(w, h, areaW, areaH, margemW, margemH, escalas) {
  var lista = escalas || ESCALAS_OBRA;
  for (var i = 0; i < lista.length; i++) {
    var n = lista[i];
    if (w * 1000 / n + margemW <= areaW && h * 1000 / n + margemH <= areaH) return n;
  }
  return Math.ceil(Math.max(w * 1000 / (areaW - margemW), h * 1000 / (areaH - margemH)));
}

// parte as linhas de uma tabela: as primeiras na folha do desenho, o resto em folhas de continuação
export function paginar(linhas, naPrimeira, nasDemais) {
  var out = [linhas.slice(0, naPrimeira)];
  for (var i = naPrimeira; i < linhas.length; i += nasDemais) out.push(linhas.slice(i, i + nasDemais));
  return out;
}

// itens = [{n, peso, pw}] por modelo. Sem peso ou potência no cadastro, o total não é inventado: fica null.
export function totais(itens) {
  var t = { n: 0, kg: 0, W: 0 }, semKg = false, semW = false;
  itens.forEach(function (i) {
    t.n += i.n;
    if (i.peso > 0) t.kg += i.n * i.peso; else semKg = true;
    if (i.pw > 0) t.W += i.n * i.pw; else semW = true;
  });
  return { n: t.n, kg: semKg ? null : t.kg, W: semW ? null : t.W };
}

// o que cada equipe leva de cada documento (pr = pranchas, fi = checklists, et = etiquetas). Sem regra = leva tudo.
const DA_EQUIPE = {
  pr: { estrutural: ["vistas", "montagem"], energia: ["vistas", "energia"], video: ["vistas", "sinal"], estoque: [] },
  fi: { estrutural: ["montagem"], energia: ["eletrica"], video: ["video"], estoque: [] },
  et: { estrutural: [], energia: ["E"], video: ["S"] }
};
export function daEquipe(doc, equipe, tipo) { var l = (DA_EQUIPE[doc] || {})[equipe]; return !l || l.indexOf(tipo) >= 0; }
export function docVale(doc, equipe) { var l = (DA_EQUIPE[doc] || {})[equipe]; return !l || l.length > 0; }

// Checagem pré-show: junta num lugar só o que precisa de atenção antes do show (sinal, canvas e elétrica).
// Pura: recebe os números já calculados pelo app (caderno.js monta) e devolve a lista, erros antes de alertas.
// Um item por assunto, com os nomes envolvidos, para 15 portas em alerta virarem uma linha e não quinze.
//
// d = {
//   margem,                                   margem de carga (%) do projeto, para o texto
//   portas: [{ nome, screen, estado, pct, saltos }],   estado: "ok" | "alerta" | "oc" | "bad"
//   semPorta,                                 gabinetes sem porta de sinal
//   screens: [{ nome, usadas, min, max }],    portas das Screens sem processador e o máximo manual
//   processadores: [{ nome, screens, problemas: [{ nivel, texto }] }],   uso de cada processador (processadores.js)
//   trechos: [{ nome, problemas: [{ nivel, texto }] }],   meio físico do processador até o LED de cada Screen (meios.js)
//   fluxo: [{ nivel, texto }],                problemas do fluxo do palco como um todo (genlock, fluxo.js)
//   telas: [{ nome, fora, sobreposta }],      painel fora do canvas do processador / sobreposto a outro
//   fases: [{ screen, fases: [{ fase, A }] }],
//   cabosEnergia: [{ nome, screen, pct }]     corrente do cabo ÷ corrente do conector (%)
// }
export const FASES_LIMITE = 20; // % de diferença entre a fase mais e a menos carregada que pede atenção

function lista(nomes, max) {
  max = max || 6;
  return nomes.length > max ? nomes.slice(0, max).join(", ") + " e mais " + (nomes.length - max) : nomes.join(", ");
}
function plural(n, um, varios) { return n + " " + (n === 1 ? um : varios); }

export function checagemPreShow(d) {
  var itens = [];
  function add(nivel, area, texto, nomes) { itens.push({ nivel: nivel, area: area, texto: texto, nomes: nomes || [] }); }
  var portas = d.portas || [];

  var excede = portas.filter(function (p) { return p.estado === "bad"; });
  if (excede.length) add("erro", "Sinal", plural(excede.length, "porta passa", "portas passam") + " do limite de pixels: " + lista(excede.map(function (p) { return p.nome + " (" + p.pct + "%)"; })) + ".", excede.map(function (p) { return p.nome; }));
  if (d.semPorta > 0) add("erro", "Sinal", plural(d.semPorta, "gabinete está", "gabinetes estão") + " sem porta de sinal.");
  // nada cabeado ainda é etapa por fazer, não engano: a tela mostra como "Falta cabear"; o relatório segue contando erro
  if (d.semPorta > 0 && !portas.length) itens[itens.length - 1].falta = true;
  var estouro = (d.screens || []).filter(function (s) { return s.usadas > s.max; });
  if (estouro.length) add("erro", "Sinal", "Mais portas que o processador tem: " + lista(estouro.map(function (s) { return s.nome + " (" + s.usadas + " de " + s.max + ")"; })) + ".");
  (d.processadores || []).forEach(function (u) {
    u.problemas.forEach(function (p) { add(p.nivel, "Processador", u.nome + " (" + lista(u.screens) + "): " + p.texto); });
  });
  (d.fluxo || []).forEach(function (p) { add(p.nivel, "Fluxo", p.texto); });
  (d.hub || []).forEach(function (p) { add(p.nivel, "Hub", p.texto); });
  (d.trechos || []).forEach(function (t) {
    t.problemas.forEach(function (p) { add(p.nivel, "Meio físico", t.nome + ", processador até o LED: " + p.texto); });
  });
  var oc = portas.filter(function (p) { return p.estado === "oc"; });
  if (oc.length) add("alerta", "Sinal", plural(oc.length, "porta depende", "portas dependem") + " de overclock: " + lista(oc.map(function (p) { return p.nome + " (" + p.pct + "%)"; })) + ".", oc.map(function (p) { return p.nome; }));
  var alerta = portas.filter(function (p) { return p.estado === "alerta"; });
  if (alerta.length) add("alerta", "Sinal", plural(alerta.length, "porta está", "portas estão") + " acima da margem de " + (d.margem || 90) + "% (sem folga): " + lista(alerta.map(function (p) { return p.nome + " (" + p.pct + "%)"; })) + ".", alerta.map(function (p) { return p.nome; }));
  var saltos = portas.filter(function (p) { return p.saltos > 0; });
  if (saltos.length) add("alerta", "Sinal", "Cabo atravessando vão entre gabinetes que não se encostam: " + lista(saltos.map(function (p) { return p.nome + " (" + plural(p.saltos, "salto", "saltos") + ")"; })) + ".", saltos.map(function (p) { return p.nome; }));

  var telas = d.telas || [];
  var fora = telas.filter(function (t) { return t.fora; });
  if (fora.length) add("erro", "Canvas", plural(fora.length, "painel está", "painéis estão") + " fora do canvas do processador: " + lista(fora.map(function (t) { return t.nome; })) + ".", fora.map(function (t) { return t.nome; }));
  var sob = telas.filter(function (t) { return t.sobreposta; });
  if (sob.length) add("erro", "Canvas", plural(sob.length, "painel sobreposto", "painéis sobrepostos") + " no canvas (mostram os mesmos pixels): " + lista(sob.map(function (t) { return t.nome; })) + ".", sob.map(function (t) { return t.nome; }));

  var cabos = d.cabosEnergia || [];
  var estoura = cabos.filter(function (c) { return c.pct > 100; });
  if (estoura.length) add("erro", "Elétrica", plural(estoura.length, "cabo de energia passa", "cabos de energia passam") + " da corrente do conector: " + lista(estoura.map(function (c) { return c.nome + " (" + Math.round(c.pct) + "%)"; })) + ".");
  var quente = cabos.filter(function (c) { return c.pct > 80 && c.pct <= 100; });
  if (quente.length) add("alerta", "Elétrica", plural(quente.length, "cabo de energia está", "cabos de energia estão") + " acima de 80% do conector (carga contínua): " + lista(quente.map(function (c) { return c.nome + " (" + Math.round(c.pct) + "%)"; })) + ".");
  if (d.erroEletrica) add("erro", "Elétrica", "O cálculo da elétrica falhou (" + d.erroEletrica + "): cabos de energia, distros, gerador e fases não entram nos materiais, na lista de cabos nem nesta checagem.");
  var gc = d.gabsAConfirmar || [];
  if (gc.length) add("alerta", "Gabinetes", plural(gc.length, "gabinete usado tem", "gabinetes usados têm") + " dados a confirmar: " + lista(gc) + ". Confira potência, FP e tamanho no datasheet e salve a ficha na aba Gabinetes.");
  var ft = d.fasesTotal || [];
  if (ft.length > 1) {
    var at = ft.map(function (f) { return f.A; }), mxt = Math.max.apply(null, at), mnt = Math.min.apply(null, at);
    var dift = mxt > 0 ? Math.round((mxt - mnt) / mxt * 100) : 0;
    if (dift > FASES_LIMITE) add("alerta", "Elétrica", "Palco inteiro: fases desequilibradas (" + ft.map(function (f) { return f.fase + " " + f.A + " A"; }).join(", ") + "; diferença de " + dift + "%).");
  }
  (d.fases || []).forEach(function (s) {
    if (s.fases.length < 2) return;
    // uma Screen com menos cabos que fases não tem como se equilibrar sozinha: vale o balanço do palco inteiro (acima)
    if (s.fases.reduce(function (a, f) { return a + f.cabos; }, 0) < s.fases.length) return;
    var a = s.fases.map(function (f) { return f.A; }), mx = Math.max.apply(null, a), mn = Math.min.apply(null, a);
    if (mx <= 0) return;
    var dif = Math.round((mx - mn) / mx * 100);
    if (dif > FASES_LIMITE) add("alerta", "Elétrica", s.screen + ": fases desequilibradas (" + s.fases.map(function (f) { return f.fase + " " + f.A + " A"; }).join(", ") + "; diferença de " + dif + "%).");
  });

  var ordem = { erro: 0, alerta: 1 };
  itens.sort(function (x, y) { return ordem[x.nivel] - ordem[y.nivel]; });
  var erros = itens.filter(function (i) { return i.nivel === "erro"; }).length;
  return { itens: itens, erros: erros, alertas: itens.length - erros };
}

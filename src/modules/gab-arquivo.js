// Biblioteca de gabinetes em arquivo (F9): exportar, conferir e mesclar. Sem DOM e sem armazenamento: testável no Node.
// Formato: { tipo: "ledmap-gabinetes", versao: 1, app, gerado, gabinetes: [ { id, marca, nome, rx, ry, mw, mh, pitch, ... } ] }.
// "pitch" (mm) vai no arquivo só para conferência: ao importar, tem de bater com tamanho ÷ pixels.
// Também aceita um projeto do Led Map (tipo "ledmap"): importa os gabinetes que ele guarda.
import { limpaGab, pitchMm } from "./gabinetes.js";

export const TIPO_ARQ = "ledmap-gabinetes";
export const VERSAO_ARQ = 1;
const TOL = 0.03; // 3 %: diferença aceita entre o pitch declarado e o calculado, e entre pitch horizontal e vertical

function mm(v) { return String(Math.round(v * 100) / 100).replace(".", ","); }

export function arquivoGabinetes(lista, quando) {
  return {
    tipo: TIPO_ARQ, versao: VERSAO_ARQ, app: "Led Map", gerado: quando || new Date().toISOString(),
    aviso: "Confira cada gabinete no datasheet do fabricante antes de usar num evento.",
    gabinetes: lista.map(function (g) { return Object.assign({}, g, { pitch: pitchMm(g) }); })
  };
}

// confere um gabinete do arquivo. Recusa (motivo) se faltar o essencial, se o pitch sair da faixa plausível ou se o
// pitch declarado não bater com tamanho ÷ pixels; aceita com aviso se o pixel não for quadrado ou o preto passar do máximo.
export function conferirGab(bruto) {
  var nome = bruto && typeof bruto.nome === "string" && bruto.nome.trim() ? bruto.nome.trim() : "(sem nome)";
  var g = limpaGab(bruto);
  if (!g) return { gab: null, nome: nome, motivo: "faltam id, nome, pixels (1 a 4096) ou tamanho (50 a 5000 mm)", aviso: "" };
  var ph = g.mw / g.rx * 1000, pv = g.mh / g.ry * 1000;
  if (ph < 0.3 || ph > 50) return { gab: null, nome: nome, motivo: "pitch de " + mm(ph) + " mm fora da faixa de 0,3 a 50 mm: confira pixels e tamanho", aviso: "" };
  var dec = Number(bruto.pitch);
  if (bruto.pitch != null && bruto.pitch !== "" && (!isFinite(dec) || dec <= 0 || Math.abs(ph - dec) / dec > TOL))
    return { gab: null, nome: nome, motivo: "pitch declarado de " + mm(dec) + " mm não bate com tamanho ÷ pixels (" + mm(ph) + " mm)", aviso: "" };
  var avisos = [];
  if (Math.abs(pv - ph) / ph > TOL) avisos.push("pixel não quadrado (" + mm(ph) + " × " + mm(pv) + " mm)");
  if (g.pw > 0 && g.pb > g.pw) avisos.push("consumo no preto maior que a potência máxima");
  if (g.aconf) avisos.push("dados a confirmar no datasheet do fabricante");
  return { gab: g, nome: g.nome, motivo: "", aviso: avisos.join("; ") };
}

// lê o conteúdo do arquivo (já convertido de JSON). Devolve { erro } ou { itens: [{ gab, aviso }], recusados: [{ nome, motivo }] }.
export function lerArquivoGabinetes(o) {
  if (!o || typeof o !== "object") return { erro: "O arquivo não é um JSON de gabinetes." };
  var lista;
  if (Array.isArray(o)) lista = o;
  else if (o.tipo === TIPO_ARQ) {
    if (Number(o.versao) > VERSAO_ARQ) return { erro: "Este arquivo é de uma versão mais nova do Led Map. Atualize o app para importar." };
    lista = o.gabinetes;
  } else if (o.tipo === "ledmap") lista = o.gabinetes;
  else return { erro: "O arquivo não é uma biblioteca de gabinetes do Led Map." };
  if (!Array.isArray(lista) || !lista.length) return { erro: "O arquivo não traz nenhum gabinete." };
  var itens = [], recusados = [], ids = {};
  lista.forEach(function (b) {
    var c = conferirGab(b);
    if (!c.gab) { recusados.push({ nome: c.nome, motivo: c.motivo }); return; }
    if (ids[c.gab.id]) { recusados.push({ nome: c.nome, motivo: "id " + c.gab.id + " repetido no arquivo" }); return; }
    ids[c.gab.id] = 1;
    itens.push({ gab: c.gab, aviso: c.aviso });
  });
  return { erro: "", itens: itens, recusados: recusados };
}

// assinatura dos dados sem o id, sempre na forma limpa (os de fábrica guardados antes do campo fonte não o têm)
function semId(g) { var c = Object.assign({}, limpaGab(g) || g); delete c.id; return JSON.stringify(c); }
function mesmoNome(a, b) { return a.nome.trim().toLowerCase() === b.nome.trim().toLowerCase(); }
function mesmaGeometria(a, b) { return a.rx === b.rx && a.ry === b.ry && a.mw === b.mw && a.mh === b.mh; }

// como cada gabinete do arquivo entra na biblioteca. Nunca apaga nem troca o id de quem já está lá:
//  - igual a um que já existe (mesmos dados, qualquer id): "igual", ignorado;
//  - mesmo id e mesmo nome, dados diferentes: "atualiza" (se for um gabinete em uso e mudar pixels ou tamanho,
//    entra como "copia" com id novo, para não mexer nos painéis do projeto aberto);
//  - mesmo id e outro nome (outra biblioteca numerou igual): "copia" com id novo — o "5" e o "6" de fábrica ficam;
//  - id que a biblioteca não tem: "novo".
// emUso = { id: true } dos gabinetes do projeto aberto; novoId() = gerador de ids livres.
export function planejarMescla(biblio, itens, emUso, novoId) {
  var porId = {}, assinaturas = {}, acoes = [];
  biblio.forEach(function (g) { porId[g.id] = g; assinaturas[semId(g)] = g.id; });
  itens.forEach(function (it) {
    var g = it.gab, atual = porId[g.id], ass = semId(g);
    if (assinaturas[ass]) { acoes.push({ tipo: "igual", gab: g, de: assinaturas[ass], aviso: it.aviso }); return; }
    var acao;
    if (!atual) acao = { tipo: "novo", gab: g };
    else if (mesmoNome(atual, g) && !(emUso[g.id] && !mesmaGeometria(atual, g))) acao = { tipo: "atualiza", gab: g, emUso: !!emUso[g.id] };
    else {
      var id = novoId();
      while (porId[id]) id = novoId();
      var nome = mesmoNome(atual, g) ? (g.nome + " (importado)").slice(0, 60) : g.nome;
      acao = { tipo: "copia", gab: Object.assign({}, g, { id: id, nome: nome }), de: g.id };
    }
    acao.aviso = it.aviso;
    acoes.push(acao);
    porId[acao.gab.id] = acao.gab;
    assinaturas[semId(acao.gab)] = acao.gab.id;
  });
  var n = { novo: 0, atualiza: 0, copia: 0, igual: 0 };
  acoes.forEach(function (a) { n[a.tipo]++; });
  return { acoes: acoes, n: n };
}

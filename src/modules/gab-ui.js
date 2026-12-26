// Aba Gabinetes: biblioteca (Meus gabinetes e Nativos), ficha com lotes, importar arquivo e RCFG.
import { GABINETES, GAB, salvarGab, removerGab, novoIdGab, corGab, pitchMm, cabDe, limparGabs, restaurarFabrica } from "./gabinetes.js";
import { arquivoGabinetes, lerArquivoGabinetes, conferirGab, planejarMescla } from "./gab-arquivo.js";
import { nativos, usarNativo } from "./gab-nativos.js";
import { lerRcfg } from "./gab-rcfg.js";
import { tiles, fmt, nf, save } from "./core.js";
import { twoStep } from "./cabeamento.js";
import { pmsg, saveFile } from "./exportar.js";
import { preencherCabs, commitAndReload } from "./telas.js";
import { curTab, showTab } from "./abas.js";

var atual = null, doAdd = false, abaAnterior = "m", origemNova = "";
var CAMPOS = { marca: "g-marca", nome: "g-nome", rx: "g-rx", ry: "g-ry", mw: "g-mw", mh: "g-mh", peso: "g-peso", pw: "g-pw", pb: "g-pb", fp: "g-fp", tensao: "g-tensao", ano: "g-ano", conector: "g-con", amp: "g-amp", fonte: "g-fonte", placa: "g-placa", placas: "g-placas", porCase: "g-case" };

function $(id) { return document.getElementById(id); }
function emUso(id) { return tiles.some(function (t) { return cabDe(t).id === id; }); }

// relatório da importação, ao lado da lista (some ao exportar ou ao abrir a aba)
function relatorio(linhas) {
  var box = $("gab-rel");
  box.textContent = "";
  box.hidden = !linhas.length;
  linhas.forEach(function (l) { var p = document.createElement("p"); p.textContent = l; box.appendChild(p); });
}

function exportar() {
  if (!GABINETES.length) { pmsg("A biblioteca está vazia."); return; }
  relatorio([]);
  saveFile("gabinetes-ledmap.json", JSON.stringify(arquivoGabinetes(GABINETES), null, 2));
}

// junta os gabinetes do arquivo à biblioteca (regras em planejarMescla: nada some, nenhum id existente é trocado)
function importar(o) {
  var lido = lerArquivoGabinetes(o);
  if (lido.erro) { relatorio([lido.erro]); return; }
  var usados = {};
  tiles.forEach(function (t) { usados[cabDe(t).id] = true; });
  var base = novoIdGab(), k = 0;
  var plano = planejarMescla(GABINETES, lido.itens, usados, function () { return base + (k++).toString(36); });
  var emUsoN = 0;
  plano.acoes.forEach(function (a) { if (a.tipo !== "igual" && salvarGab(a.gab) && a.emUso) emUsoN++; });
  var n = plano.n, linhas = [];
  linhas.push("Importados: " + n.novo + (n.novo === 1 ? " novo" : " novos") + ", " + n.atualiza + (n.atualiza === 1 ? " atualizado" : " atualizados") +
    ", " + n.copia + (n.copia === 1 ? " como cópia" : " como cópias") + " e " + n.igual + (n.igual === 1 ? " igual ao que já havia (ignorado)." : " iguais aos que já havia (ignorados)."));
  plano.acoes.filter(function (a) { return a.tipo === "copia"; }).forEach(function (a) { linhas.push("Cópia: " + a.gab.nome + " (o id " + a.de + " já é de outro gabinete ou está em uso com outro tamanho)."); });
  plano.acoes.filter(function (a) { return a.aviso; }).forEach(function (a) { linhas.push("Aviso, " + a.gab.nome + ": " + a.aviso + "."); });
  lido.recusados.forEach(function (r) { linhas.push("Recusado, " + r.nome + ": " + r.motivo + "."); });
  // um gabinete em uso só é atualizado com a mesma geometria (senão vira cópia): os painéis não mudam, mas peso,
  // potência e conector sim. A elétrica lê a biblioteca na hora; o save() regrava a cópia que o projeto guarda.
  if (emUsoN) { save(); linhas.push(emUsoN + (emUsoN === 1 ? " gabinete em uso neste projeto foi atualizado" : " gabinetes em uso neste projeto foram atualizados") + ": confira a Elétrica."); }
  preencherCabs(null); lista(); relatorio(linhas);
  pmsg(linhas[0]);
}

function jaTem(g) { return !!GAB[g.id] || GABINETES.some(function (x) { return x.origem === g.id; }); }
function pitchChave(g) { return String(Math.round(pitchMm(g) * 10) / 10); }

function passa(g, q, p) {
  return (!q || (g.nome + " " + g.marca).toLowerCase().indexOf(q) >= 0) && (!p || pitchChave(g) === p);
}

// opções do filtro de pitch: os pitches de todos os gabinetes (meus e nativos), do menor para o maior
function opcoesPitch(todos) {
  var sel = $("gab-pitch"), v = sel.value, vistos = {}, ps = [];
  todos.forEach(function (g) { var k = pitchChave(g); if (!vistos[k]) { vistos[k] = 1; ps.push(k); } });
  ps.sort(function (a, b) { return Number(a) - Number(b); });
  sel.textContent = "";
  var o0 = document.createElement("option"); o0.value = ""; o0.textContent = "Todos os pitches"; sel.appendChild(o0);
  ps.forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = "P" + k.replace(".", ","); sel.appendChild(o); });
  sel.value = vistos[v] ? v : "";
}

function textoSub(g) {
  return g.rx + " × " + g.ry + " px · " + nf(Math.round(g.mw * 1000)) + " × " + nf(Math.round(g.mh * 1000)) + " mm · pitch " + fmt(pitchMm(g)) + " mm" +
    (g.ano ? " · " + g.ano : "") + " · " + (g.pw ? nf(g.pw) + " W" : "sem potência") + (g.porCase ? " · " + g.porCase + " por case" : "") + (g.placa ? " · " + (g.placas > 1 ? g.placas + "× " : "") + g.placa : "");
}

function pill(txt) { var u = document.createElement("span"); u.className = "pill"; u.textContent = txt; return u; }

function linha(g, nativo) {
  var li = document.createElement("div"); li.className = "gv-linha";
  var b = document.createElement(nativo ? "div" : "button");
  if (!nativo) b.type = "button";
  b.className = "grow" + (atual && atual.id === g.id ? " sel" : "");
  var dot = document.createElement("i"); dot.style.background = corGab(g.id);
  var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = g.nome;
  var sb = document.createElement("span"); sb.className = "sb"; sb.textContent = textoSub(g);
  nm.appendChild(sb);
  b.appendChild(dot); b.appendChild(nm);
  if (g.aconf) b.appendChild(pill("a confirmar"));
  if (!nativo && emUso(g.id)) b.appendChild(pill("neste projeto"));
  li.appendChild(b);
  if (nativo) {
    var u = document.createElement("button"); u.type = "button"; u.className = "btn"; u.textContent = "Usar";
    u.title = "Copia este gabinete para os seus e abre a ficha para você completar os dados";
    u.addEventListener("click", function () { usar(g); });
    li.appendChild(u);
  } else b.addEventListener("click", function () { editar(g); });
  return li;
}

function grupo(titulo, itens, vazio, nativo) {
  var box = $("gab-lista");
  var h = document.createElement("h3"); h.className = "gv-grupo"; h.textContent = titulo + " (" + itens.length + ")";
  box.appendChild(h);
  if (!itens.length) { var p = document.createElement("p"); p.className = "empty"; p.textContent = vazio; box.appendChild(p); return; }
  itens.forEach(function (g) { box.appendChild(linha(g, nativo)); });
}

function lista() {
  var box = $("gab-lista"), q = $("gab-busca").value.trim().toLowerCase();
  var nat = nativos().filter(function (g) { return !jaTem(g); });
  opcoesPitch(GABINETES.concat(nat));
  var p = $("gab-pitch").value;
  box.textContent = "";
  grupo("Meus gabinetes", GABINETES.filter(function (g) { return passa(g, q, p); }),
    GABINETES.length ? "Nenhum gabinete seu encontrado." : "A biblioteca está vazia. Use um nativo, crie um gabinete ou restaure os de fábrica.", false);
  grupo("Nativos", nat.filter(function (g) { return passa(g, q, p); }),
    nat.length ? "Nenhum nativo encontrado." : "Todos os nativos já estão nos seus gabinetes.", true);
}

function usar(g) {
  var c = usarNativo(g.id, novoIdGab);
  if (!c) { pmsg("Este gabinete já está nos seus."); lista(); return; }
  var s = salvarGab(c);
  if (!s) { pmsg("Não consegui copiar o gabinete."); return; }
  preencherCabs(null);
  relatorio([]);
  lista(); editar(s);
  pmsg("Copiado para os seus: " + s.nome + (s.aconf ? ". Complete potência, FP e tamanho e salve a ficha." : "."));
}

// ficha
function addLote(l) {
  var r = document.createElement("div"); r.className = "gv-lote";
  function inp(tipo, ph, v, extra) {
    var i = document.createElement("input"); i.type = tipo; i.placeholder = ph; i.value = v == null ? "" : v; i.autocomplete = "off";
    i.setAttribute("aria-label", ph);
    if (extra) Object.keys(extra).forEach(function (k) { i.setAttribute(k, extra[k]); });
    return i;
  }
  r.appendChild(inp("text", "Lote", l && l.nome, { maxlength: 40 }));
  r.appendChild(inp("number", "Ano", l && l.ano ? l.ano : "", { min: 1990, max: 2100, step: 1, inputmode: "numeric" }));
  r.appendChild(inp("text", "Observação", l && l.obs, { maxlength: 120 }));
  var x = document.createElement("button"); x.type = "button"; x.className = "btn"; x.textContent = "×"; x.setAttribute("aria-label", "Remover lote");
  x.addEventListener("click", function () { r.remove(); });
  r.appendChild(x);
  $("g-lotes").appendChild(r);
  return r;
}

function lerLotes() {
  return Array.prototype.map.call($("g-lotes").children, function (r) {
    var i = r.querySelectorAll("input");
    return { nome: i[0].value, ano: i[1].value, obs: i[2].value };
  });
}

function lerForm() {
  var o = { id: atual ? atual.id : novoIdGab(), origem: atual ? atual.origem : origemNova };
  Object.keys(CAMPOS).forEach(function (k) { o[k] = $(CAMPOS[k]).value; });
  o.mw = Number(o.mw) / 1000; o.mh = Number(o.mh) / 1000;
  o.lotes = lerLotes();
  return o; // sem "aconf": salvar a ficha é o usuário confirmando os dados
}

function prev() {
  var o = lerForm(), rx = Number(o.rx), ry = Number(o.ry);
  if (!(rx > 0 && ry > 0 && o.mw > 0 && o.mh > 0)) { $("g-prev").textContent = "Informe pixels e tamanho do gabinete."; return; }
  var txt = "Pitch " + fmt(Math.round(o.mw / rx * 100000) / 100) + " mm · " + nf(rx * ry) + " px por gabinete";
  if (Math.abs(o.mw / rx - o.mh / ry) > 0.00005) txt += " · pitch vertical " + fmt(Math.round(o.mh / ry * 100000) / 100) + " mm";
  if (atual && GAB[atual.id] && emUso(atual.id)) txt += ". Em uso neste projeto: mudar o tamanho ajusta os painéis que usam este gabinete.";
  if (atual && atual.aconf) txt += ". Dados a confirmar: salvar a ficha confirma.";
  $("g-prev").textContent = txt;
}

// modo: undefined = editar g; "copia" = duplicar g; "novo" = ficha nova já preenchida com g
function editar(g, modo) {
  atual = g && !modo ? g : null;
  origemNova = "";
  var base = g || { marca: "", nome: "", rx: 128, ry: 128, mw: 0.5, mh: 0.5, peso: 8, pw: 200, pb: 40, fp: 0.9, tensao: 220, conector: "PowerCON TRUE1", amp: 16 };
  Object.keys(CAMPOS).forEach(function (k) {
    var v = base[k];
    if ((k === "mw" || k === "mh") && v != null) v = Math.round(v * 10000) / 10;
    if (k === "nome" && modo === "copia") v = (v + " (cópia)").slice(0, 60);
    if (k === "placas" && !(v > 0)) v = 1;
    if (k === "tensao" && !(v > 0)) v = 220;
    if ((k === "ano" || k === "porCase") && !(v > 0)) v = "";
    $(CAMPOS[k]).value = v == null ? "" : v;
  });
  $("g-lotes").textContent = "";
  (base.lotes || []).forEach(addLote);
  $("gab-tit").textContent = atual ? "Editar gabinete" : "Novo gabinete";
  $("g-del").hidden = !atual; $("g-dup").hidden = !atual;
  $("g-err").textContent = "";
  $("gab-vazio").hidden = true; $("gab-v-form").hidden = false;
  prev();
  lista();
  $("g-nome").focus();
}

function fecharFicha() {
  atual = null;
  $("gab-v-form").hidden = true; $("gab-vazio").hidden = false;
}

function sairDoAdd() {
  doAdd = false;
  $("g-add-volta").hidden = true;
  showTab(abaAnterior);
  $("add-modal").hidden = false;
}

function salvar() {
  var o = lerForm(), eraUsado = atual && emUso(atual.id);
  var c = conferirGab(o); // a mesma conferência da importação: pitch plausível (0,3 a 50 mm)
  if (!c.gab) { $("g-err").textContent = /pitch/.test(c.motivo) ? "Confira: " + c.motivo + "." : "Preencha nome, pixels (1 a 4096) e tamanho (50 a 5000 mm)."; return; }
  var s = salvarGab(o);
  if (!s) { $("g-err").textContent = "Preencha nome, pixels (1 a 4096) e tamanho (50 a 5000 mm)."; return; }
  if (eraUsado) {
    // painéis deste projeto mudam: recarrega para redesenhar tudo com o gabinete novo
    if (!commitAndReload(curTab)) $("g-err").textContent = "Não consegui salvar neste navegador.";
    return;
  }
  preencherCabs(doAdd ? s.id : null);
  pmsg("Gabinete salvo: " + s.nome + ".");
  if (doAdd) { fecharFicha(); sairDoAdd(); return; }
  editar(s);
}

// abre a aba; vindoDoAdd: veio da janela Adicionar painel, que fica escondida e volta ao salvar ou em "Voltar ao novo painel"
export function abrirGabinetes(vindoDoAdd) {
  doAdd = !!vindoDoAdd;
  if (curTab !== "g") abaAnterior = curTab;
  $("g-add-volta").hidden = !doAdd;
  $("gab-busca").value = "";
  relatorio([]);
  fecharFicha();
  lista();
  if (doAdd) $("add-modal").hidden = true;
  showTab("g");
}

function lerArquivo(arq, aoLer) {
  var f = arq.files && arq.files[0];
  if (!f) return;
  if (f.size > 5 * 1024 * 1024) { relatorio(["Arquivo grande demais para esta importação."]); arq.value = ""; return; }
  var rd = new FileReader();
  rd.onload = function () { aoLer(String(rd.result), f); arq.value = ""; };
  rd.onerror = function () { relatorio(["Não consegui ler o arquivo."]); arq.value = ""; };
  rd.readAsText(f);
}

function arquivoOculto(accept) {
  var arq = document.createElement("input");
  arq.type = "file"; arq.accept = accept; arq.hidden = true; document.body.appendChild(arq);
  return arq;
}

function importarRcfg(texto, f) {
  var r = lerRcfg(texto);
  if (r.erro) { relatorio([r.erro]); return; }
  var linhas = ["RCFG lido: " + r.rx + " × " + r.ry + " px" + (r.scan ? ", scan " + r.scan : "") + ". Preencha o tamanho em mm, a potência e a tensão e salve."];
  if (r.brilho < 100) linhas.push("Aviso: este arquivo traz brilho gravado baixo (" + r.brilho + " de 255). Ao carregá-lo na placa receptora o painel fica apagado.");
  relatorio(linhas);
  editar({ marca: "", nome: "", rx: r.rx, ry: r.ry, mw: null, mh: null, peso: 8, pw: 0, pb: 0, fp: 0.9, tensao: 220, conector: "PowerCON TRUE1", amp: 16, fonte: "RCFG " + f.name }, "novo");
}

export function init() {
  $("gab-open").addEventListener("click", function () { abrirGabinetes(false); });
  $("a-gabs").addEventListener("click", function () { abrirGabinetes(true); });
  $("tab-g").addEventListener("click", function () { doAdd = false; $("g-add-volta").hidden = true; relatorio([]); lista(); });
  $("gab-novo").addEventListener("click", function () { editar(null); });
  $("gab-exportar").addEventListener("click", exportar);
  var arq = arquivoOculto(".json,application/json");
  $("gab-importar").addEventListener("click", function () { arq.click(); });
  arq.addEventListener("change", function () {
    lerArquivo(arq, function (txt) {
      var o;
      try { o = JSON.parse(txt); } catch (e) { relatorio(["O arquivo não é um JSON válido."]); return; }
      importar(o);
    });
  });
  var rc = arquivoOculto(".rcfg,.rcfgx,.xml,.dat");
  $("gab-rcfg").addEventListener("click", function () { rc.click(); });
  rc.addEventListener("change", function () { lerArquivo(rc, importarRcfg); });
  $("gab-busca").addEventListener("input", lista);
  $("gab-pitch").addEventListener("change", lista);
  $("g-lote-add").addEventListener("click", function () { addLote(null).querySelector("input").focus(); });
  $("g-voltar").addEventListener("click", function () { fecharFicha(); lista(); });
  $("g-add-volta").addEventListener("click", function () { fecharFicha(); sairDoAdd(); });
  $("g-ok").addEventListener("click", salvar);
  $("g-dup").addEventListener("click", function () { if (atual) editar(atual, "copia"); });
  twoStep($("g-del"), "Excluir", "Confirmar?", function () {
    if (!atual) return;
    if (emUso(atual.id)) { $("g-err").textContent = "Este gabinete está em uso neste projeto. Troque o gabinete desses painéis antes de excluir."; return; }
    if (!removerGab(atual.id)) return;
    pmsg("Gabinete excluído.");
    preencherCabs(null);
    fecharFicha(); lista();
  });
  twoStep($("gab-limpar"), "Limpar biblioteca", "Confirmar?", function () {
    var manter = {};
    tiles.forEach(function (t) { manter[cabDe(t).id] = 1; });
    var n = limparGabs(manter);
    preencherCabs(null); fecharFicha(); lista();
    pmsg(n ? n + (n === 1 ? " gabinete removido" : " gabinetes removidos") + " da biblioteca" + (Object.keys(manter).length ? ". Ficaram os usados neste projeto." : ".") : "Nada para limpar: todos os gabinetes estão em uso neste projeto.");
  });
  $("gab-fabrica").addEventListener("click", function () {
    var n = restaurarFabrica();
    preencherCabs(null); lista();
    pmsg(n ? n + (n === 1 ? " gabinete de fábrica voltou" : " gabinetes de fábrica voltaram") + " para a biblioteca." : "Os gabinetes de fábrica já estão todos na biblioteca.");
  });
  Object.keys(CAMPOS).forEach(function (k) { $(CAMPOS[k]).addEventListener("input", prev); });
  lista();
}
